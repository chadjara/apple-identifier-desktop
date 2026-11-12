# Apple Identifier — Desktop import checklist

This repository is a separate private workspace. **Do not alter the live ChatGPT Sites project** during export or packaging.

## Source we need from Apple Identifier
- [ ] Frontend source files and dependency manifest (for example, `package.json`)
- [ ] Images, fonts, icons, styling, and static assets that the interface actually uses
- [ ] Complete Apple device records (not only the database schema)
- [ ] Current search and lookup logic, including any server-side code or RPC functions
- [ ] Existing license / attribution information for data and images
- [ ] Any update scripts and their verified sources, if exportable

## Offline acceptance criteria
- [ ] Search by A-number, device family/model, and other identifiers works with Wi-Fi off
- [ ] Result details/specifications load from files or a database bundled on the machine
- [ ] App startup, search, and navigation do not require a server, user account, or API
- [ ] The installer bundles every asset the app needs
- [ ] Missing data and unsupported searches are handled gracefully
- [ ] Optional catalog updates do not block offline use
- [ ] No API keys, signing keys, or secrets are committed

## Build sequence
1. Import and review the exported source; document any web-only dependencies.
2. Adapt the app for local file/database access, preserving its UI and search behavior.
3. Introduce Tauri and desktop-specific configuration.
4. Add a GitHub Actions build for macOS; test the build artifact.
5. Test truly offline and fix missing dependencies.
6. Set up signing/notarization for user-friendly distribution, when ready.
7. Publish the standalone installer on a distribution site of your choosing only after successful testing and signing/notarization.

Do not add a runnable GitHub Actions installer workflow until the real source and database are available. A placeholder app is not an export of Apple Identifier.
