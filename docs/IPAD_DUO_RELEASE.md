# Tech Identifier 1.1: iPad and iPhone Duo

The iOS workflow targets both iPhone and iPad and uses Xcode 27.1 / iOS 27.1 SDK for adaptive Duo support. The minimum supported iOS version remains 15.0. The iOS-specific Tauri config sets version 1.1.0; desktop version and build workflow are unchanged.

## Build and test

1. Run **Build Tech Identifier for iPhone and iPad TestFlight** on the update branch in GitHub Actions. Enable **upload_to_testflight** to upload the signed build to the existing app. This does not submit it to App Review or release it publicly.
2. Confirm the workflow's signed-IPA checks pass for device families `[1, 2]`, iPad orientations, resizable windows and version 1.1.0.
3. Install through TestFlight on an iPhone, iPad and iPhone Duo. Test offline lookup, paste/copy, filters, detail dialogs and their close buttons, keyboard, rotation, larger text and resized windows. Fold and unfold Duo with a search and detail dialog open. Browser layout tests cannot certify native device behavior.

## Screenshots and submission

1. Use Xcode 27.1's iPad and iPhone Duo simulators (or real devices) to capture the actual 1.1 app. Do not stretch iPhone screenshots to create iPad or Duo assets.
2. Capture the home/search screen and a useful device result. Check the current sizes in [Apple's screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).
3. Create iOS version **1.1.0** in the existing App Store Connect app record, select the processed 1.1.0 build and add the required iPad and Duo screenshots.
4. Suggested release notes: **Added native iPad support and adaptive layouts for iPhone Duo. Improved safe-area spacing and search-field sizing across screen sizes.**
5. Submit only after native testing and screenshots are complete. Keep version 1.0 available while the update is reviewed.

References: [Apple's Duo preparation guide](https://developer.apple.com/iphone-duo/prepare/) and [Xcode supported destinations](https://developer.apple.com/documentation/xcode/configuring-a-multiplatform-app-target).
