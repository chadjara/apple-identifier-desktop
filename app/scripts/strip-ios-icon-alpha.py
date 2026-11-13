#!/usr/bin/env python3
"""Make the generated iOS app icons truly opaque for App Store Connect.

Apple rejects app icons whose PNG data has an alpha channel, even when the
design appears to have a solid background (ITMS-90717).
Run this after 'tauri ios init' and 'tauri icon' but before 'tauri ios build'.
This changes generated build assets only; it leaves the source artwork intact.
"""
from pathlib import Path
from PIL import Image

IOS_ICONS = Path("src-tauri/icons/ios")
GENERATED_APPLE = Path("src-tauri/gen/apple")
BACKGROUND = (4, 22, 53)  # Dark navy, matching Tech Identifier branding.


def main() -> None:
    source_icons = sorted(IOS_ICONS.rglob("*.png"))
    generated_icons = sorted(
        p for p in GENERATED_APPLE.rglob("*.png")
        if "AppIcon.appiconset" in p.parts
    )
    if not source_icons:
        raise SystemExit("ERROR: Missing Tauri iOS icons. Run 'npm run icons' first.")
    if not generated_icons:
        raise SystemExit("ERROR: Missing generated Xcode AppIcon asset catalog. Run 'tauri ios init' first.")

    icon_files = list(dict.fromkeys(source_icons + generated_icons))
    large_icons = [p for p in icon_files if "512@2x" in p.name or "1024" in p.name]
    if not large_icons:
        raise SystemExit("ERROR: No 1024px large iOS app icon found. Cannot verify App Store compatibility.")

    for path in icon_files:
        with Image.open(path) as img:
            source = img.convert("RGBA")
            opaque = Image.new("RGB", source.size, BACKGROUND)
            opaque.paste(source, (0, 0), source.getchannel("A"))
            opaque.save(path, format="PNG", optimize=True)
        with Image.open(path) as check:
            if check.mode != "RGB" or "transparency" in check.info:
                raise SystemExit(f"ERROR: iOS icon still contains alpha: {path}")
        print(f"Opaque RGB iOS icon verified: {path}")

    for path in large_icons:
        with Image.open(path) as img:
            if img.size != (1024, 1024):
                raise SystemExit(f"ERROR: Large iOS icon must be 1024x1024: {path} ({img.size})")
    print(
        f"PASS: {len(icon_files)} iOS icon PNGs verified as RGB with no alpha channel; "
        f"{len(generated_icons)} are in the generated Xcode asset catalog."
    )


if __name__ == "__main__":
    main()
