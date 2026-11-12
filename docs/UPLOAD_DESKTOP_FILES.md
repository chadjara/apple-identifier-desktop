# Upload Tech Identifier and build through GitHub (no local developer tools)

The updated November 12, 2026 export includes a Tauri 2 app for macOS and iOS and a complete bundled catalog. **Only `app/` is needed to build.** The original `site-source/` is preserved in your separate exported ZIP.

## Upload

1. Download **Tech-Identifier-GitHub-Upload.zip** from the ChatGPT response.
2. Double-click it in Finder. You'll see one folder named **app**.
3. Open [chadjara/apple-identifier-desktop](https://github.com/chadjara/apple-identifier-desktop) in your browser.
4. Click **Add file → Upload files**.
5. Drag the **app** folder onto the upload box. GitHub should retain its subfolders. Do **not** upload the ZIP itself or open the app folder and move its contents to the repo root.
6. Confirm `app/package.json`, `app/package-lock.json`, `app/data/catalog.json`, `app/src/App.tsx`, and `app/src-tauri/tauri.conf.json` appear in the upload list.
7. Choose **Commit changes** to the main branch. There are 58 source files, below GitHub's 100-files-per-upload browser limit.

## First Mac build

1. Select **Actions** at the top of the GitHub repository. If GitHub asks to enable Actions, review the prompt.
2. Choose **Build Tech Identifier (macOS / iOS Simulator)** in the sidebar.
3. Select **Run workflow**. Leave the dropdown at **macos-apple-silicon** and start it.
4. After the workflow finishes successfully, open the run → **Artifacts** → **Tech-Identifier-macOS-unsigned-macos-apple-silicon**.
5. Download the GitHub artifact ZIP and extract its **DMG**. It is a test installer, not a signed/notarized release.
6. Run offline QA on a test Mac before public distribution.

If the workflow fails, open its job logs and share the first actual error; no app will have been installed on your computer by the cloud build.

## iOS and public release

You may later choose **ios-simulator**, but that gives an Xcode Simulator app, not an iPhone IPA. Real iPhone installation/TestFlight/App Store submission requires signing, provisioning, and an Apple Developer account. A downloadable Mac DMG must be signed and notarized before distributing broadly from CJaraTech.

The live website and its scheduled updates are not changed by these GitHub actions. The snapshot catalog in the binary is static.
