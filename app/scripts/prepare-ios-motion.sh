#!/bin/sh
set -eu
# Run only in the disposable iOS checkout, after tauri ios init.
# Xcode links the Swift entry point to the Rust archive. Building a
# standalone Android-style cdylib here attempts to resolve it too early.
python3 - <<'PY'
from pathlib import Path
manifest = Path("src-tauri/Cargo.toml")
text = manifest.read_text().replace('"staticlib", "cdylib", "rlib"', '"staticlib", "rlib"')
if 'crate-type = ["staticlib", "rlib"]' not in text:
    raise SystemExit("Unexpected Rust library types for iOS")
manifest.write_text(text)
PY
cp src-tauri/ios/SearchMotion.swift src-tauri/ios/Appearance.swift src-tauri/gen/apple/Sources/
# Declare the app-local appearance setting and preserve any existing reasons.
python3 - <<'PY'
from pathlib import Path
import plistlib
root = Path("src-tauri/gen/apple")
files = list(root.glob("Sources/**/PrivacyInfo.xcprivacy")) + list(root.glob("*_iOS/PrivacyInfo.xcprivacy"))
path = files[0] if files else root / "Sources/PrivacyInfo.xcprivacy"
info = plistlib.loads(path.read_bytes()) if path.exists() else {}
entries = info.setdefault("NSPrivacyAccessedAPITypes", [])
category = "NSPrivacyAccessedAPICategoryUserDefaults"
entry = next((e for e in entries if e["NSPrivacyAccessedAPIType"] == category), None)
if entry is None:
    entry = {"NSPrivacyAccessedAPIType": category}
    entries.append(entry)
reasons = entry.setdefault("NSPrivacyAccessedAPITypeReasons", [])
if "CA92.1" not in reasons:
    reasons.append("CA92.1")
path.write_bytes(plistlib.dumps(info))
PY
