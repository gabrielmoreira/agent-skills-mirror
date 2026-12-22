"""Local 48 kHz stereo music, action cues and narration. No network or TTS."""

import json
import subprocess
import wave
from pathlib import Path

import numpy as np

sr = 48000
pi = np.pi


class Mix:
    def __init__(self, duration, seed=0):
        if duration <= 0 or abs(duration * 30 - round(duration * 30)) > 1e-7:
            raise ValueError("Expected whole frames at 30 fps")
        self.duration = duration
        self.N = round(sr * duration)
        self.music = np.zeros((self.N, 2))
        self.rng = np.random.default_rng(seed)
        self.events = []

    def mark(self, t, name):
        if not 0 <= t < self.duration:
            raise ValueError("Event outside film")
        self.events.append([t, name])

    def note(self, t, m, v=0.04, d=0.3, k="ping", pan=0):
        """MIDI note, gain, duration, instrument, pan."""
        self.tone(t, d, 440 * 2 ** ((m - 69) / 12), None, v, k, pan)

    def tone(self, t, d, h, h2=None, v=0.05, k="ping", pan=0):
        N, rng, music = self.N, self.rng, self.music
        if not (
            0 <= t < self.duration
            and d > 0
            and h > 0
            and -1 <= pan <= 1
            and k in ("ping", "bass", "duck", "wind", "sea", "car", "flute")
        ):
            raise ValueError("Invalid event range, pan or instrument")
        n = min(int(d * sr), N - round(t * sr))
        x = np.arange(n) / sr
        r = x / d
        phase = 2 * pi * (h * x + (h2 - h) * x * r * 0.5 if h2 else h * x)
        wave1 = np.sin(phase)
        env = np.minimum(1, 280 * x) * np.minimum(1, 95 * (d - x))
        if k == "ping":
            z = (wave1 + 0.29 * np.sin(2.01 * phase) + 0.14 * np.sin(3 * phase)) * np.exp(-5 * r)
        if k == "bass":
            z = (wave1 + 0.3 * np.sin(2 * phase)) * np.exp(-3.5 * r)
        if k == "duck":
            z = (
                np.tanh(
                    1.8
                    * (
                        np.sin(phase + 0.92 * np.sin(2 * pi * r))
                        + 0.64 * np.sin(2 * phase)
                        + 0.36 * np.sin(3 * phase)
                        + 0.28 * np.sin(5 * phase)
                    )
                )
                * np.sin(pi * r) ** 0.44
            )
        if k == "wind" or k == "sea":
            f = int(n * h / sr) + 2
            z = np.interp(np.arange(n), np.linspace(0, n, f), rng.normal(0, 1, f))
            z = (z - 0.66 * np.roll(z, 60)) * (
                (np.sin(pi * r) ** 1.5)
                if k == "wind"
                else (
                    (0.6 + 0.2 * np.sin(2 * pi * x * 0.37) + 0.1 * np.sin(2 * pi * x * 0.18))
                    * np.minimum(1, 40 * (1 - r))
                )
            )
        if k == "car":
            z = (wave1 + 0.25 * np.sin(phase * 2.02) + 0.12 * np.sin(phase * 3.6)) * np.sin(pi * r) ** 0.65
        if k == "flute":
            z = (wave1 + 0.19 * np.sin(2 * phase) + 0.12 * np.sin(3 * phase)) * np.sin(pi * r) ** 0.9
        a = round(t * sr)
        music[a : a + n] += np.outer(env * z * v, [1 - pan * 0.5, 1 + pan * 0.5])

    def narration(self, voice, pauses):
        audio = np.frombuffer(
            subprocess.check_output(
                [
                    "ffmpeg",
                    "-nostdin",
                    "-v",
                    "error",
                    "-i",
                    str(Path(voice).resolve(strict=True)),
                    "-f",
                    "f32le",
                    "-ac",
                    "1",
                    "-ar",
                    str(sr),
                    "-",
                ]
            ),
            "<f4",
        ).copy()
        # Optional silence edits use original sample indices. Time subtitles to the edited audio.
        end = 0
        for cut, n in pauses:
            if not (
                isinstance(cut, int)
                and isinstance(n, int)
                and end + 180 <= cut <= len(audio) - 180
                and n > 0
            ):
                raise ValueError("Invalid pause edit")
            end = cut + 180
        if len(audio) + sum(n for cut, n in pauses) > self.N:
            raise ValueError(
                "Narration exceeds duration. Retime the project instead of clipping the voice."
            )
        for cut, n in reversed(pauses):
            audio[cut - 180 : cut] *= np.linspace(1, 0, 180)
            audio[cut : cut + 180] *= np.linspace(0, 1, 180)
            audio = np.concatenate([audio[:cut], np.zeros(n), audio[cut:]])
        if not len(audio) or not np.max(abs(audio)) > 0:
            raise ValueError("Silent narration")
        a = np.pad(audio, (0, self.N - len(audio)))
        return a / np.max(abs(a)) * 0.76

    def write(self, directory, voice, pauses=()):
        dst = Path(directory).resolve(strict=True)
        if json.loads((dst / "project.json").read_text(encoding="utf-8")).get("duration") != self.duration:
            raise ValueError("Write matching B6 shots before the mix")
        out = dst / "mix.wav"
        events = dst / "sound-events.json"
        if any(p.exists() or p.is_symlink() for p in (out, events)):
            raise FileExistsError("Use a fresh mix destination")
        a = self.narration(voice, pauses)[:, None] + self.music
        peak = np.max(abs(a))
        if not np.isfinite(peak) or peak == 0:
            raise ValueError("Invalid audio")
        a *= 0.91 / peak
        with out.open("xb") as stream, wave.open(stream, "wb") as wav:
            wav.setparams((2, 2, sr, 0, "NONE", ""))
            wav.writeframes((a * 32767).astype("<i2").tobytes())
        events.write_text(json.dumps(self.events, ensure_ascii=False, indent=2), encoding="utf-8")
