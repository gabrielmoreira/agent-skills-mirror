"""Run with B6 Python. These checks do not need a GPU, network or voice API."""

import json
from pathlib import Path
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parents[1] / "scripts" / "b6_author"
sys.path.insert(0, str(HERE))
from stage import Stage, key  # noqa: E402
from examples import race, echo, wish  # noqa: E402


class StudioAuthorTests(unittest.TestCase):
    def test_two_cameras_per_beat(self):
        for mod, count in [(race, 12), (echo, 12), (wish, 11)]:
            scene = mod.build()
            wide, tall = [scene.data(r)["shots"] for r in ("16:9", "9:16")]
            self.assertEqual(len(wide), count)
            self.assertEqual(len(tall), count)
            for a, b in zip(wide, tall):
                self.assertNotEqual(a["camera"], b["camera"])
                self.assertEqual(a["objects"], b["objects"])
                self.assertEqual(a["start"], b["start"])
            self.assertEqual(scene.tr, mod.build().tr)
            for ratio in ("16:9", "9:16"):
                times = list(map(float, scene.times(ratio).split(",")))
                self.assertEqual(times, sorted(set(times)))
                self.assertTrue(0 <= times[0] < times[-1] < scene.duration)
                for cut in wide[1:]:
                    for sign in (-1, 1):
                        self.assertTrue(
                            any(0 < sign * (t - cut["start"]) < 0.1 for t in times)
                        )

    def test_wish_close_up_is_independent(self):
        s = wish.build()
        self.assertEqual(s.tr["budpos1"][1], 2.81)
        self.assertNotEqual(s.tr["budpos1"], s.tr["pos1"])

    def test_portrait_first_and_no_silent_crop(self):
        scene = Stage("garden", 3, primary="9:16")
        point = scene.track("hand", [0, 0, 1])
        obj = scene.ball(point, 0.1, "abcd00")
        i = scene.shot(0, "Reveal", point, 1.4, 3)
        obj["color"] = "#ffffff"
        self.assertEqual(
            scene.data("9:16")["shots"][0]["objects"][0]["color"], "#abcd00"
        )
        with self.assertRaises(ValueError):
            scene.data("16:9")
        scene.reframe(i, point, 3.3, 4)
        with self.assertRaises(ValueError):
            scene.reframe(i, point, 5, 5)
        with self.assertRaises(ValueError):
            scene.track("hand", [0, 1, 0])
        with self.assertRaises(ValueError):
            key(0, 1, 0, 2)
        with self.assertRaises(ValueError):
            key(0, 1, 2)

    def test_refuse_other_modes_and_overwrites(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            project = p / "project.json"
            meta = {
                "style": "B5",
                "ratio": "16:9",
                "duration": 0,
                "renderer": "b6-studio-62",
                "scene": "shots.json",
            }
            project.write_text(json.dumps(meta))
            (p / "shots.json").write_text('{"shots":[],"tracks":{}}')
            s = echo.build()
            with self.assertRaises(ValueError):
                s.write(p)
            meta["style"] = "B6"
            project.write_text(json.dumps(meta))
            s.write(p)
            with self.assertRaises(FileExistsError):
                s.write(p)


if __name__ == "__main__":
    unittest.main()
