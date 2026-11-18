"""Capture the unmodified app in actual Apple simulators. Run from app/ on macOS.

This verifies installation and launch only; it is not full native UI testing.
Screenshots must be visually reviewed before App Store upload.
"""
import json
from pathlib import Path
import plistlib
import struct
import subprocess
import time

BUNDLE = 'com.chadjara.techidentifier'
OUTPUT = Path('screenshots')
OUTPUT.mkdir(exist_ok=True)


def run(*args, timeout=180):
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT, timeout=timeout).strip()


apps = []
for candidate in Path('src-tauri/gen/apple').rglob('*.app'):
    plist = candidate / 'Info.plist'
    if not plist.exists():
        continue
    info = plistlib.loads(plist.read_bytes())
    if info.get('CFBundleIdentifier') == BUNDLE and info.get('DTPlatformName') == 'iphonesimulator':
        apps.append((candidate, info))
if not apps:
    raise SystemExit('No native simulator app found; a device IPA cannot run in Simulator.')
app, info = sorted(apps, key=lambda item: item[0].stat().st_mtime, reverse=True)[0]
if sorted(info.get('UIDeviceFamily', [])) != [1, 2]:
    raise SystemExit('Simulator app must support both iPhone and iPad.')

devices = json.loads(run('xcrun', 'simctl', 'list', 'devices', 'available', '--json'))
(OUTPUT / 'available-devices.json').write_text(json.dumps(devices, indent=2))
available = [(runtime, device) for runtime, group in devices['devices'].items()
             if 'iOS' in runtime for device in group if device.get('isAvailable', True)]
targets = [
    ('iPad-13-inch', lambda name: 'iPad' in name and '13-inch' in name),
    ('iPhone-Duo', lambda name: 'iPhone Duo' in name),
]
report = {'bundle': BUNDLE, 'version': info.get('CFBundleShortVersionString'),
          'scope': 'Native install and launch smoke check; manual visual review required.', 'captures': []}
errors = []
for label, matches in targets:
    candidates = [(runtime, device) for runtime, device in available if matches(device['name'])]
    if not candidates:
        errors.append(f'{label}: simulator unavailable in this Xcode image; see available-devices.json')
        continue
    runtime, device = sorted(candidates, key=lambda item: (item[0], item[1]['name']), reverse=True)[0]
    udid = device['udid']
    try:
        if device.get('state') != 'Booted':
            run('xcrun', 'simctl', 'boot', udid)
        run('xcrun', 'simctl', 'bootstatus', udid, '-b', timeout=300)
        run('xcrun', 'simctl', 'ui', udid, 'appearance', 'light')
        run('xcrun', 'simctl', 'status_bar', udid, 'override', '--time', '9:41',
            '--batteryState', 'charged', '--batteryLevel', '100')
        run('xcrun', 'simctl', 'install', udid, str(app.resolve()))
        launch = run('xcrun', 'simctl', 'launch', udid, BUNDLE)
        # Let the native WKWebView render the bundled catalog and home screen.
        time.sleep(15)
        path = OUTPUT / f'{label}-home.png'
        run('xcrun', 'simctl', 'io', udid, 'screenshot', '--type=png', str(path.resolve()))
        raw = path.read_bytes()
        if raw[:8] != b'\x89PNG\r\n\x1a\n':
            raise ValueError('Simulator did not produce a PNG')
        width, height = struct.unpack('>II', raw[16:24])
        valid_sizes = ({(2064, 2752), (2752, 2064), (2048, 2732), (2732, 2048)} if label == 'iPad-13-inch'
                       else {(1398, 2034), (2034, 1398), (2007, 2853), (2853, 2007)})
        accepted = (width, height) in valid_sizes
        report['captures'].append({'file': path.name, 'device': device['name'], 'runtime': runtime,
                                   'width': width, 'height': height, 'accepted_dimensions': accepted,
                                   'launch': launch})
        if not accepted:
            errors.append(f'{label}: {width}x{height} is not an expected App Store size; do not upload without review.')
        print(f'Captured {path}: {width}x{height} on {device["name"]}', flush=True)
    except (subprocess.SubprocessError, ValueError, OSError) as error:
        errors.append(f'{label}: {error}')
    finally:
        subprocess.run(['xcrun', 'simctl', 'shutdown', udid], capture_output=True)
report['errors'] = errors
(OUTPUT / 'capture-report.json').write_text(json.dumps(report, indent=2))
if errors:
    raise SystemExit('\n'.join(errors))
