# Apple Identifier Desktop

**Apple Identifier — The Unofficial Apple Directory**

Private development repository for turning the existing Apple Identifier website into a standalone **macOS desktop application** that searches a bundled Apple device catalog without internet access.

## Status
**Initial setup complete; source export pending.** This repository does **not** yet contain the live website's source code or database, so there is no working installer or offline build yet.

## Goals
- Keep the existing ChatGPT Sites website unchanged.
- Reuse the existing UI, search functionality, and verified Apple model information.
- Bundle the actual device catalog locally, with no online lookups required for search.
- Use Tauri for the desktop package and GitHub Actions for cloud builds.
- Offer optional catalog updates when online, without breaking offline searching.
- Eventually distribute the signed/notarized Mac installer from CJaraTech.

See [docs/IMPORT_CHECKLIST.md](docs/IMPORT_CHECKLIST.md) for the required source export and the steps before an installer can be produced.

## Security
Keep secrets, development certificates, private keys, and environment files out of the repository. Private GitHub repositories are not a substitute for secure secrets storage.

## Ownership and branding
This is an independently developed Apple-device reference project; not an official Apple product. App Store-facing naming, artwork, data rights, and other review requirements need assessment before submission.
