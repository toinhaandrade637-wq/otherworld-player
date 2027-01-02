"""Regression tests for evidence errors. No browser, GPU or external checkout."""
import json
import math
import struct
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path

import modeling19 as audit


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.expected = audit.BASE['cameras']['back']
        w, h, y, p, z = self.expected
        self.row = dict(label='back', width=w, height=h, yaw=y, pitch=p, zoom=z)

    def test_periodic_angle(self):
        audit.camera(dict(self.row, yaw=self.row['yaw'] - math.tau), self.expected)

    def test_wrong_view(self):
        for key in ('width', 'height', 'yaw', 'pitch', 'zoom'):
            with self.subTest(key=key), self.assertRaises(ValueError):
                audit.camera(dict(self.row, **{key: self.row[key] + 1}), self.expected)

    def test_nonfinite_pitch(self):
        with self.assertRaises(ValueError):
            audit.camera(dict(self.row, pitch=math.nan), self.expected)

    def test_stale_sources(self):
        with zipfile.ZipFile(audit.CHAR / 'r19/source/source.zip') as z:
            def modified(name):
                data = z.read('LinXu-R19/' + name)
                return data + b'# edit' if name == 'scripts17/pack.py' else data
            with self.assertRaisesRegex(ValueError, '源文件有变化'):
                audit.check_source('lin', modified)

    def test_frames(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            png = folder / 'back.png'
            def chunk(tag, content):
                return (struct.pack('>I', len(content)) + tag + content +
                        struct.pack('>I', zlib.crc32(tag + content)))
            width, height = self.expected[:2]
            header = struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0)
            data = (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) +
                    chunk(b'IDAT', zlib.compress(bytes((width + 1) * height))) + chunk(b'IEND', b''))
            png.write_bytes(data)
            self.row['sha256'] = audit.digest(data)

            def reject(rows, msg, exact=None):
                (folder / 'shots.json').write_text(json.dumps(rows), encoding='utf8')
                with self.assertRaisesRegex(ValueError, msg):
                    audit.check_frames([folder], exact)

            reject([self.row], '缺少机位')
            reject([self.row, self.row], '重复机位')
            reject([dict(self.row, label='../other')], '未知')
            reject([self.row], '旧版原帧', 'zhou')
            reject([dict(self.row, sha256='0' * 64)], '摘要错误')
            png.write_bytes(data[:-1])
            reject([self.row], '截断|未找到')
            png.write_bytes(data[:-1] + bytes([data[-1] ^ 1]))
            reject([self.row], '校验码')
            png.write_bytes(data[:16] + struct.pack('>II', 918, 1620))
            reject([self.row], '实际画幅')


if __name__ == '__main__':
    unittest.main()
