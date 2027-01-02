"""Read-only R19 evidence checks. Uses Python 3.10+ and the standard library."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import struct
import subprocess
import sys
import zipfile
import zlib

CHAR = Path(__file__).resolve().parents[1]
BASE = json.loads((CHAR / 'modeling/baseline.json').read_text(encoding='utf8'))
SOURCES = json.loads((CHAR / 'modeling/sources.json').read_text(encoding='utf8'))
CAST = BASE['characters']
ENGINE = BASE['claudia']


def require(test, message):
    if not test:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_source(key, read):
    """read accepts a relative POSIX path in an unpacked source tree or zip."""
    item = CAST[key]
    names = sorted(name for roles, paths in SOURCES.items() if key in roles.split() for name in paths)
    require(len(set(names)) == len(names) == item['source_files'], key + ': 源文件索引不符')
    hashes = hashlib.sha256()
    for name in names:
        require(not Path(name).is_absolute() and '..' not in Path(name).parts, '源文件路径非法')
        hashes.update(f'{digest(read(name))}  {name}\n'.encode())
    require(hashes.hexdigest() == item['source_tree_sha256'], key + ': 归档所列的源文件有变化')
    raw = read('lin17/upstream/lock.json')
    require(digest(raw) == item['lock_sha256'], f'{key}: lock.json 与记录不符')
    lock = json.loads(raw)
    require(lock['commit'] == ENGINE['pinned'], '渲染器版本不一致')
    deps = lock['dependencies']
    require(len(deps) == item['locked_files'], f'{key}: 锁定文件数有变化')
    for name, info in deps.items():
        require(digest(read(info['path'])) == info['sha256'] == ENGINE['inputs'][name],
                f'{key}: 上游文件变化 {name}')
    sums = read('runtime.sha256')
    require(digest(sums) == item['runtime_manifest_sha256'], f'{key}: 运行清单已改变')
    runtime = {filename: h for h, filename in
               (line.split('  ', 1) for line in sums.decode().splitlines())}
    require(runtime['runtime/avatar.wasm'] == item['wasm_sha256'], f'{key}: WASM 摘要不一致')
    print(f"{item['name']} · 归档 {len(names)} 份源文件、{len(deps)} 份上游输入和运行清单一致")
    return runtime


def check_main():
    manifest = json.loads((CHAR / 'r19/manifest.json').read_text(encoding='utf8'))
    files = manifest['files']
    lin = CAST['lin']
    require(manifest['version'] == lin['edition'] and manifest['active'] == ['林序']
            and manifest['vacant'] == 7, '人物页的版本或人物范围已改变，请复核基线')
    require(manifest['renderer'].endswith('/' + ENGINE['pinned']), '清单中渲染器已变')
    archive = 'r19/source/source.zip'
    require(digest((CHAR / archive).read_bytes()) == files[archive]['sha256'] ==
            lin['source_zip_sha256'], '林序源码包与基线不一致')
    with zipfile.ZipFile(CHAR / archive) as z:
        runtime = check_source('lin', lambda name: z.read('LinXu-R19/' + name))
    require(runtime == {k[4:]: v['sha256'] for k, v in files.items()
                        if k.startswith('r19/runtime/')}, '林序运行清单与展示清单不符')
    names = set(BASE['cameras'])
    require(len(names) == 17 and set(CAST) == {'lin', 'zhou', 'cheng'}, '角色或机位缺失')
    for key, actor in CAST.items():
        frames = actor['frame_sha256']
        require(set(frames) == names and len(set(frames.values())) == 17, key + ': 原帧缺失或重复')
    for name, h in lin['frame_sha256'].items():
        require(files['r19/renders/' + name + '.png']['sha256'] == h, name + ': 林序原帧摘要不符')
    print('主线清单与源码包、17 个机位索引一致。未指定的外部文件不在本次检查内。')


def check_upstream(path, compare):
    target = ENGINE['compared' if compare else 'pinned']
    head = subprocess.check_output(['git', '-C', str(path), 'rev-parse', 'HEAD'], text=True).strip()
    require(head == target, f'{path}: 应为 {target}，实际为 {head}')
    changed = []
    for name, expected in ENGINE['inputs'].items():
        data = (path / name).read_bytes()
        original = subprocess.check_output(['git', '-C', str(path), 'show', 'HEAD:' + name])
        require(data == original, name + ': 本地内容偏离提交')
        if digest(data) != expected:
            changed.append(name)
    require(sorted(changed) == (sorted(ENGINE['changed_inputs']) if compare else []),
            f'上游差异清单不一致 {changed}')
    print(f"{head[:7]} · {len(ENGINE['inputs'])} 个锁定输入中 {len(changed)} 个与原版有差异")


def camera(row, expected):
    label = row['label']
    w, h, yaw, pitch, zoom = expected
    require((row['width'], row['height']) == (w, h), label + ': 画幅不符')
    errors = (math.remainder(row['yaw'] - yaw, math.tau), row['pitch'] - pitch, row['zoom'] - zoom)
    require(all(abs(x) < 1e-6 for x in errors), label + ': 镜头角度或缩放不符')


def check_png(data, row):
    label = row['label']
    require(data[:8] == b'\x89PNG\r\n\x1a\n' and data[12:16] == b'IHDR' and
            struct.unpack_from('>II', data, 16) == (row['width'], row['height']),
            label + ': PNG 文件头或实际画幅不符')
    offset = 8
    image_bytes = 0
    while offset + 12 <= len(data):
        size, tag = struct.unpack_from('>I4s', data, offset)
        end = offset + 8 + size
        require(end + 4 <= len(data), label + ': PNG 数据被截断')
        crc = struct.unpack_from('>I', data, end)[0]
        require(zlib.crc32(data[offset+4:end]) == crc, label + ': PNG 校验码错误')
        offset = end + 4
        if tag == b'IDAT':
            image_bytes += size
        if tag == b'IEND':
            require(size == 0 and image_bytes and offset == len(data), label + ': PNG 数据或结尾异常')
            return
    raise ValueError(label + ': 未找到 PNG 结尾')


def check_frames(dirs, key=None, extra=False):
    shots = BASE['cheng_extra'] if extra else BASE['cameras']
    seen, hashes = set(), set()
    for folder in dirs:
        for row in json.loads((folder / 'shots.json').read_text(encoding='utf8')):
            label = row['label']
            require(label in shots and label not in seen, f'未知或重复机位 {label}')
            camera(row, shots[label])
            data = (folder / (label + '.png')).read_bytes()
            h = digest(data)
            check_png(data, row)
            require(h == row['sha256'] and h not in hashes, label + ': 原帧摘要错误或重复')
            if key:
                expected = BASE['cheng_extra_sha256'] if extra else CAST[key]['frame_sha256']
                require(expected[label] == h, label + ': 与指定旧版原帧不符')
            seen.add(label)
            hashes.add(h)
    require(seen == set(shots), '缺少机位 ' + str(sorted(set(shots) - seen)))
    print(f"{key or '新版本'} · {len(seen)} 个机位及图像摘要一致")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--assets', type=Path, help='另查完整人物目录下的展示资产')
    parser.add_argument('--pinned', type=Path, help='锁定版 Claudia 源码')
    parser.add_argument('--compared', type=Path, help='另行研究的上游版本，不能代替锁定版')
    parser.add_argument('--source', nargs=2, action='append', metavar=('ID', 'DIR'),
                        help='核查指定旧版已构建的角色源码和运行文件')
    parser.add_argument('--frames', type=Path, nargs='+', help='同一轮 17 张 PNG 及 shots.json 所在目录')
    parser.add_argument('--cheng-extra', type=Path, help='另外核查程希 03 原包中 crown 目录的两张俯拍')
    parser.add_argument('--exact', choices=CAST, help='仅复核旧版时使用，连同出图摘要逐张对照')
    args = parser.parse_args()
    if args.exact and not args.frames:
        parser.error('--exact 需要 --frames')
    check_main()
    if args.assets:
        manifest = (CHAR / 'r19/manifest.json').read_bytes()
        require((args.assets / 'r19/manifest.json').read_bytes() == manifest, '展示清单不同')
        files = json.loads(manifest)['files']
        for rel, meta in files.items():
            data = (args.assets / rel).read_bytes()
            require(len(data) == meta['bytes'] and digest(data) == meta['sha256'], rel + ': 资源已变')
        print(f'林序 · {len(files)} 个展示文件一致')
    if args.pinned:
        check_upstream(args.pinned, False)
    if args.compared:
        check_upstream(args.compared, True)
    for key, path in args.source or []:
        require(key in CAST, 'ID 限 lin、zhou、cheng')
        folder = Path(path)
        manifest = check_source(key, lambda name: (folder / name).read_bytes())
        actual = {p.relative_to(folder).as_posix(): digest(p.read_bytes())
                  for p in (folder / 'runtime').rglob('*') if p.is_file()}
        require(actual == manifest, key + ': 运行资源有变化或缺失')
        print(f'{key} · {len(actual)} 个运行文件一致')
    if args.frames:
        check_frames(args.frames, args.exact)
    if args.cheng_extra:
        check_frames([args.cheng_extra], 'cheng', extra=True)
    print('本检查不评判相似度、光照、动态穿插或真机表现。')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, struct.error,
            zipfile.BadZipFile, subprocess.CalledProcessError) as exc:
        sys.exit('检查失败 · ' + str(exc))
