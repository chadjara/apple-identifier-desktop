# Tech Identifier — App Store release readiness (iPhone)

As of November 13, 2026. Independent app. Bundle ID: `com.chadjara.techidentifier`. **Public release is not yet approved or completed.** Do not publish until every applicable check is complete.

## Already prepared in GitHub
- [x] Independent branding and Apple non-affiliation disclosure (the icon contains no Apple logo).
- [x] Bundled offline search (no developer-hosted device lookup requests).
- [x] Source links and AppleDB / apple_data MIT notices retained in the app.
- [x] The upstream `apple_data` MIT copyright placeholder is reproduced unchanged, not attributed to Tech Identifier. No external contact is required to preserve the existing license text.
- [x] In-app Privacy policy accessible from footer. Public-facing policy draft: `docs/APP_STORE_PRIVACY_POLICY.md`.
- [x] Original source artwork, app icon, search-box readability, mobile modal and offline-catalog tests.
- [x] TestFlight build pipeline, with Apple Silicon runner and proper iOS icon opacity.

## Complete before App Store submission
- [ ] **Public privacy URL.** Publish the exact reviewed privacy policy as a publicly readable HTTPS page, then enter that URL in App Store Connect → App Privacy. A private repository URL is not an acceptable public privacy-policy link.
- [ ] **Public support URL + reliable contact.** Set up a working support page with a way for customers to contact the developer. Do not invent an email address. Add the URL to the product page. Confirm both privacy/support links open on an ordinary, signed-out browser.
- [ ] **Privacy questionnaire.** Confirm the shipping build truly has no developer/third-party data collection (check native plugins and SDK changes), then answer App Privacy accurately. App Store/OS-level information handled solely by Apple is separate.
- [ ] **MIT attribution.** Keep both original source notices. The `apple_data` copyright placeholder belongs to its upstream license, not the app developer. If upstream updates its legal notice, verify the change and synchronize the notice in this repo and the in-app Legal & licenses screen. Do not overwrite upstream attribution with a guessed owner.
- [ ] **Dependency license audit.** Inventory deployed npm and Rust/Tauri dependencies and include required license/NOTICE files in the distribution. The MIT catalog notices alone do not discharge all compiled dependency obligations.
- [ ] **Device record QA.** Spot-check representative A-model, part/order, EMC and ambiguous shared numbers. Confirm date and model facts, including records from community catalogs; do not advertise 100% completeness.
- [ ] **External reference links.** Ensure referenced Apple Support, manufacturer, FCC and repository links still open and note that external internet access is optional. No copyrighted support-article text, unlicensed photos, product images or full regulatory documents may be republished merely because identifiers are factual.
- [ ] **App Store icon/splash/branding.** Verify independently-created app icon, non-affiliation disclaimer, screenshots, real-device behavior and accessibility on iPhone; test iPad if the shipped app lists iPad compatibility.
- [ ] **App Store Connect listing.** Set name, description, subtitle, keywords, category, screenshots (iPhone and iPad as applicable), age rating and country/region availability. Include specific App Review notes for how to test A-numbers and part numbers offline.
- [ ] **App Store export compliance.** Answer encryption questions accurately for the actual shipping version and set any supported Info.plist declaration only after verifying usage.
- [ ] **Review current functionality rule 4.2.** Explain in review notes why the local, offline searchable database is a useful standalone app beyond a mere webpage wrapper. Apple's approval cannot be guaranteed.
- [ ] **TestFlight readiness.** Make the next iOS build and run a complete manual smoke test on a physical iPhone: back navigation, search after selecting a family, paste, copy, modal scroll + X, offline airplane mode, rotation, Dynamic Island safe areas and large type. Validate App Review build version number.
- [ ] **Release controls.** Keep the App Store price at **Free** for initial launch. Confirm the selected storefronts, release method and whether auto-release or manual release is desired.

## Pricing later
- Apple allows app prices to change after release: https://developer.apple.com/help/app-store-connect/update-your-app/overview-of-maintaining-an-app .
- Changing from free to paid applies to future downloads; it does **not** charge people who obtained the app when it was free. Existing users retain their entitlement. An app price switch is not the same thing as charging existing users for new features.
- Paid download pricing requires the **Paid Apps Agreement** and tax/banking setup in App Store Connect: https://developer.apple.com/help/app-store-connect/manage-app-pricing/set-a-price .
- If adding optional paid features to a free app later, review StoreKit in-app purchase requirements and the App Review rules before implementing access controls. Do not add payment screens or data collection now.

## Reviewer notes (suggested)
Tech Identifier is an independent offline catalog for identifying Apple hardware by A-numbers, model identifiers, EMC numbers, part numbers and device names. No login, network or paid access is required. Example searches: `A3240`, `A3472`, `MJW44LL/A`. Catalog provenance and the third-party MIT licenses are available through Legal & licenses. The app is not affiliated with Apple Inc.

## References
- App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- App Privacy: https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy
- Screenshots: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
- Pricing and availability: https://developer.apple.com/help/app-store-connect/manage-app-pricing/set-a-price
- Offline source license notices: `app/THIRD_PARTY_NOTICES.md`
