"""Exercise the Studio export loop without requiring a GPU on the test runner."""
import contextlib
import io
from pathlib import Path
import runpy
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch

from PIL import Image


class ExportTest(unittest.TestCase):
    def export(self, cmd, frames=None):
        runner = Path(__file__).resolve().parents[1] / 'scripts/b6_studio_export.py'
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / 'preview.mp4'
            argv = [str(runner), cmd, tmp, '--out', str(dest)]
            if frames is not None:
                argv += ['--frames', str(frames)]
            studio = MagicMock()
            studio.Image = Image
            studio.need = self.assertTrue
            plan = studio.Plan.return_value
            plan.n, plan.width, plan.height, plan.labels, plan.dir = 120, 4, 4, {}, Path(tmp)
            draw = studio.Screen.return_value.render
            draw.return_value = bytes(4 * 4 * 4)
            log = io.StringIO()
            with patch.dict(sys.modules, studio=studio), patch.object(sys, 'argv', argv), \
                    patch.object(sys, 'path', sys.path.copy()), patch('subprocess.Popen') as ffmpeg, \
                    contextlib.redirect_stderr(log):
                proc = ffmpeg.return_value.__enter__.return_value
                proc.returncode = 0
                dest.with_suffix('.part.mp4').touch()
                runpy.run_path(str(runner), run_name='__main__')
                self.assertTrue(dest.exists())
                self.assertEqual(plan.frame.call_count, 120)
                self.assertEqual(proc.stdin.write.call_count, draw.call_count)
                return draw.call_count, ffmpeg.call_args.args[0], log.getvalue()

    def test_clip_encodes_only_requested_frames_and_limits_audio(self):
        count, args, log = self.export('preview', 30)
        self.assertEqual(count, 30)
        self.assertEqual(float(args[args.index('-t') + 1]), 1)
        self.assertIn('[B6 preview] 0/30 frames', log)
        self.assertIn('[B6 preview] 30/30 frames', log)

    def test_full_exports_keep_all_frames(self):
        for cmd in ('preview', 'render'):
            count, args, log = self.export(cmd)
            self.assertEqual(count, 120)
            self.assertNotIn('-t', args)
            self.assertIn(f'[B6 {cmd}] 120/120 frames', log)
        with self.assertRaisesRegex(AssertionError, 'Invalid preview range'):
            self.export('render', 30)
