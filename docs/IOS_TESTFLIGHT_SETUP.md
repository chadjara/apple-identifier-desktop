# iPhone / TestFlight setup — browser only

The current Tech Identifier bundle identifier in `app/src-tauri/tauri.conf.json` is **`com.chadjara.techidentifier`**. Keep this exact value in both Apple's developer portal and App Store Connect.

## 1. Apple identifiers (your action)

- Sign in to [Apple Developer — Identifiers](https://developer.apple.com/account/resources/identifiers/list).
- Register a new **App ID → App**, description `Tech Identifier`, **Explicit App ID**, bundle ID `com.chadjara.techidentifier`.
- Only enable capabilities you know the app needs.

## 2. Create the App Store Connect record (your action)

- Open [App Store Connect — Apps](https://appstoreconnect.apple.com/apps).
- Click `+` → **New App**, select **iOS**, enter **Tech Identifier** (or an available alternate name), select the matching Bundle ID, **English (U.S.)**, and an internal SKU such as `tech-identifier-ios-001`.
- The display name and SKU can differ from the immutable bundle identifier. This is a private beta setup, not public App Store submission.
- Complete any required Apple agreements before uploading builds.

## 3. Create Apple API credentials (your action — sensitive)

To have GitHub perform automatic iOS signing without local Xcode:

- Open App Store Connect → **Users and Access → Integrations → App Store Connect API → Team Keys**.
- If prompted, have the account holder request API access.
- Create a dedicated team key labeled `Tech Identifier CI`. Tauri's automatic signing guide specifies the **Admin** role for CI signing; this is a high-privilege credential, so keep it secure. An alternative is manual signing with a separate App Store Connect key that has fewer privileges.
- Download the private `.p8` file *once* and store it securely. **Never put it in the repository, upload it to ChatGPT, send it in messages, or share the key's contents.**

## 4. Configure GitHub variables and secret (your action)

Open [GitHub repository → Settings → Secrets and variables → Actions](https://github.com/chadjara/apple-identifier-desktop/settings/secrets/actions).

Under **Variables** create:

| Name | Value |
| --- | --- |
| `APPLE_TEAM_ID` | Team ID from Apple Developer → Membership |
| `APPLE_API_ISSUER` | Issuer ID from App Store Connect API screen |
| `APPLE_API_KEY_ID` | Key ID of the new team key |

Under **Secrets**, create:

| Name | Value |
| --- | --- |
| `APPLE_API_PRIVATE_KEY` | Complete contents of `AuthKey_*.p8`, including BEGIN/END lines |

Do not create variables containing the private key. Values can be entered in GitHub's secure web interface. Never commit certificates, private keys, profiles, or passwords.

## 5. Build in GitHub (later)

- Open [Actions](https://github.com/chadjara/apple-identifier-desktop/actions/workflows/build-ios-testflight.yml), select **Run workflow**.
- Leave `upload_to_testflight` unchecked for a first signing/packaging test. A green build produces a **signed IPA GitHub artifact**, but a raw IPA cannot be installed just by opening it on iPhone.
- For TestFlight, start the workflow again with `upload_to_testflight` checked (use a new build number), so Apple can process the signed IPA.
- Once Apple finishes processing, in App Store Connect → **TestFlight** add your Apple Account as an **internal tester** (if eligible), associate the build with your group, and accept the invitation through the TestFlight iPhone app.

## 6. Test offline

Install from TestFlight on the personal iPhone, enable Airplane Mode, search `A3240` and `MJW44LL/A`, review specifications, check navigation, and verify the interface fits iPhone screens. Links to external sources may need internet.

## Important boundaries

The existing macOS workflow and live Sites project are untouched. This new workflow is **manual only** and will never upload until run explicitly with `upload_to_testflight = true`. First iOS build may require certificate/provisioning adjustments if Apple automatic signing cannot authorize this team; don't claim TestFlight availability until an Apple-processed build is confirmed.

References: https://v2.tauri.app/distribute/sign/ios/ , https://tauri.app/distribute/app-store/ , https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app

## Search animation integration for local Xcode builds

The TestFlight and simulator workflows include the SwiftUI animation driver automatically.
For a manually generated iOS project in a disposable checkout (the script removes the cdylib target), run these commands from `app` after each
`npm run tauri -- ios init --ci` and before opening Xcode or building.

```sh
sh scripts/prepare-ios-motion.sh
(cd src-tauri/gen/apple && xcodegen generate --spec project.yml)
```

The iOS Tauri configuration selects Vite mode `ios`. To test the WebView transport
without Xcode, run `npm run build -- --mode ios`, serve that build with
`npx --no-install vite preview --port 1430` and run `node tests/search-ios.mjs`.
This test supplies simulated frames. On a physical iPhone, check the focus spring,
one warning haptic per unsuccessful submission, the centered arrow and X, and
the ten-second fade. Repeat with VoiceOver, Reduce Motion, and both appearance modes.
