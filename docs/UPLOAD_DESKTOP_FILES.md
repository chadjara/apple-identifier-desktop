# Upload the offline desktop app (no development software needed)

## Status
The complete desktop project has been prepared from the exported Apple Identifier source and active catalog. A Mac installer has **not** been built yet. Do not run this repository's workflow until the project files are uploaded.

## Upload
1. Download **Apple-Identifier-Desktop-Ready.zip** from the chat where it was generated.
2. Double-click the ZIP in Finder to extract it. You do not need to install programming software.
3. In GitHub, open [this private repository](https://github.com/chadjara/apple-identifier-desktop).
4. Choose **Add file → Upload files**.
5. In Finder, **open the extracted folder** and select its visible contents with **⌘A**, then drag that selection onto the GitHub upload page. Do **not** drag the enclosing folder or the ZIP, because the project must be at the repository root. The hidden `.github` workflow and `.gitignore` are already in the repository. Keep nested paths such as `app/page.tsx`, `database/catalog.json`, and `src-tauri/tauri.conf.json`.
6. Check the upload list includes `database/catalog.json` and the Tauri files, then commit the files.
7. After the upload, open **Actions → Build Apple Identifier for macOS → Run workflow**.
8. Wait for the build to complete, then open its summary and download the desired artifact ZIP. Extract that to access the DMG.

The archived source and catalog passed the export verifier. The desktop package's local search engine passed eight Node tests, but a native macOS app build/runtime test has not happened yet.

## Security and limitations
The workflow runs an **ad-hoc-signed** test build; publishing to ordinary Mac users should wait until Developer ID signing and notarization are configured. The catalog is static in this version; the monthly live website update does not automatically update the installed app. Existing website content is unchanged.
