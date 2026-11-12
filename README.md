# Tech Identifier — Offline macOS and iOS

**Private source repository:** `chadjara/apple-identifier-desktop`

This is an **independent** Tech Identifier desktop/mobile application. Its Apple Bundle ID is `com.chadjara.techidentifier`; it does not require CJaraTech or its domain. The source website is not modified by these GitHub changes.

## Status

The November 12, 2026 export is uploaded under `app/`. GitHub Actions successfully built an **unsigned Apple Silicon macOS test DMG**. No signed/notarized macOS release or iPhone TestFlight IPA has been produced yet. The Bundle ID was subsequently changed for independent future builds.

## Offline catalog

- 1,622 device records and 306 part-number configurations.
- One search box for hardware identifiers such as `A3473`, part numbers such as `MJW44LL/A`, EMC numbers, internal identifiers, and names.
- Entire device catalog and local search worker bundled with the application.
- No network required to identify a device; external source links optionally use the browser.
- Catalog is a snapshot; monthly updates to the live Site do **not** automatically appear in an installed app.

## Browser-only upload

1. Download `Tech-Identifier-GitHub-Upload.zip` from the ChatGPT conversation and **extract it** on the Mac. The ZIP contains exactly one folder, `app/`.
2. Open this private repository in GitHub; select **Add file → Upload files**.
3. Drag the extracted **app** folder onto GitHub's upload area. Confirm GitHub shows nested paths starting with `app/`, *not* `Tech-Identifier-GitHub-Upload/app/`.
4. Confirm at least `app/package.json`, `app/package-lock.json`, `app/data/catalog.json`, `app/src-tauri/tauri.conf.json`, and `app/src/App.tsx`.
5. Commit the upload to `main`. The old starter files in this repository do not need removal.

## First cloud build

Open **Actions → Build Tech Identifier (macOS / iOS Simulator) → Run workflow**. Choose **macos-apple-silicon** to test on a modern MacBook Pro.

The workflow installs build dependencies on a GitHub-hosted Mac, verifies the catalog, builds the actual Tauri app, and uploads an **unsigned DMG** as a downloadable GitHub Actions artifact. This is a **test build**, not yet suited for public distribution: it is not Developer-ID signed or Apple notarized.

The **macos-universal** option makes an Intel + Apple Silicon build. The **ios-simulator** option makes a Simulator-only artifact, **not** an installable iPhone app or TestFlight IPA.

## Release prerequisites

Before publishing standalone Mac downloads: validate on a real Mac with Wi-Fi off, test search and reference links, choose signing/notarization for the downloadable Mac app, and review third-party licenses, branding, accessibility, and App Store rules. A physical iOS/TestFlight build requires Apple Developer signing and provisioning. Keep credentials only in secure developer tooling or GitHub Actions secrets, never in this repository.

Original exported `site-source/` should remain in your archival ZIP; it is not needed for this Tauri build.

For upload instructions, see [docs/UPLOAD_DESKTOP_FILES.md](docs/UPLOAD_DESKTOP_FILES.md).
