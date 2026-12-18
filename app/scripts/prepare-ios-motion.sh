#!/bin/sh
set -eu
# Run only in the disposable iOS checkout, after tauri ios init.
# Xcode links the Swift entry point to the static archive. Building a
# standalone Android-style cdylib here attempts to resolve it too early.
python3 - <<'PY'
from pathlib import Path
manifest = Path("src-tauri/Cargo.toml")
text = manifest.read_text().replace('"staticlib", "cdylib", "rlib"', '"staticlib", "rlib"')
if 'crate-type = ["staticlib", "rlib"]' not in text:
    raise SystemExit("Unexpected Rust library types for iOS")
manifest.write_text(text)
PY
cp src-tauri/ios/SearchMotion.swift src-tauri/gen/apple/Sources/
