# Offline software compatibility

The 1.2 iOS catalog uses the December 17, 2026 snapshot. Search for a release such as iOS 27, iOS 27.3, iPadOS 18, macOS 10.15, Sonoma, watchOS 11, HomePod 27, tvOS 26, visionOS 2 or firmware 9B47. Device detail panels include a snapshot date. Searches and details work without a network connection.

## Refresh

Run from app with Python 3.10 or newer. Review changes in the source pages and release histories before shipping. A refresh uses public data only and sends no user queries.

```sh
inputs=$(mktemp -d)
for key in device ios; do
  curl --fail --location "https://api.appledb.dev/$key/main.json" -o "$inputs/$key.json" || exit 1
done
for article in 100100 118490 106340 108926; do
  curl --fail --location "https://support.apple.com/en-us/$article" -o "$inputs/$article.html" || exit 1
done
python3 scripts/compatibility.py "$inputs" "$(date -u +%F)"
npm test
npm run build
node tests/worker.test.mjs
```

Use fresh inputs on the stated date. The download endpoints are live. Keep the generated JSON under version control for reproducible offline app builds. Review count drops, changes to Apple's tables, named Mac releases, new watchOS pairing requirements and the date-sensitive tests. Check the signed app on physical hardware before release.

## Evidence and limits

- [AppleDB](https://github.com/littlebyteorg/appledb) supplies device keys, historical release mappings and preinstalled versions under the MIT license included in the app. Match the catalog ID derived from the key and check the device name. Skip ambiguous or unmatched hardware. Original software is the lowest documented preinstalled release for that variant. A particular unit can ship with a newer build.
- List dated numeric public releases mapped to each device. Exclude flagged prerelease, simulator, internal and withdrawn builds. Use actual release membership across numbering gaps and the transition from iOS to iPadOS. Point queries require an exact recorded version. Download availability, signing, downgrade eligibility and individual feature support are separate questions.
- [Apple security releases](https://support.apple.com/en-us/100100) supplies dates for matching OS releases. Skip entries explicitly reporting no published CVEs. Coverage depends on the current page and exact version matches. Absence of a match does not establish end of support.
- [Watch compatibility](https://support.apple.com/en-us/118490) gives baseline pairing requirements. [Update your Apple Watch](https://support.apple.com/en-us/108926) covers the current upgrade. [Apple Watch identification](https://support.apple.com/en-us/108056) confirms the A2353 and A2355 case size.
- [AirPods firmware](https://support.apple.com/en-us/106340) is listed for earbuds and headphones. Charging cases, unsupported vintage hardware, accessories and unreleased devices receive no inferred OS range.
