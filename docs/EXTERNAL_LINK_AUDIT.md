# Tech Identifier — External link and destination audit
**Reviewed:** November 13, 2026

## Scope
The actual native React/Tauri app (`app/src`, `app/src-tauri`) and all `app/data/catalog.json` source destinations were reviewed. This is a review of links exposed by the app, not a certification that every third-party site will always respond.

## Results
- **No legacy personal-site sharing URL remains.** The removed `Copy device link` action does not appear in device details.
- **No ads, affiliate redirects, tracking URLs, social links or third-party lookup API endpoints** were found in the app source.
- Search is performed by a bundled worker and data file; it does not contact websites to identify devices.
- The Tech Identifier logo uses a relative `/` link to the local app home, **not** an outside website.
- The `https://local.invalid` string in the search worker is only an inert base for parsing in-app API routes; it is not used for a network request.
- User-facing `Legal & licenses` now has only two license/source sections instead of duplicating all catalog reference links.
- Dynamic source URLs are allowed through `app/src/source-links.ts`, and the native Tauri opener permission is scoped to the corresponding five provider hosts.
- Unreviewed, malformed, non-HTTPS, credential-embedded and alternate-port external URL destinations are rejected.
- The third-party `fcc.report` document mirror is **not shown as a clickable link**, although its historical provenance remains in the offline catalog and is not removed from verified identifier mappings.

## Link destination inventory
| Provider | Sources | App link treatment | Purpose |
|---|---:|---|---|
| `github.com` | 2 | Allowed | Preserve credits to AppleDB and apple_data under their MIT licenses |
| `support.apple.com` | 7 | Allowed | Manufacturer model-identification guides |
| `regulatoryinfo.apple.com` | 1 | Allowed | Apple regulatory document for a particular model |
| `www.apple.com` | 2 | Allowed | Apple education part-number catalog and iPhone product/part-number reference |
| `salesdownload.apple.com` | 1 | Allowed | Apple certification part-number reference |
| `fcc.report` | 1 | **Hidden / disallowed** | Third-party mirror, not required for end users |

**Total:** 14 recorded source destinations; 13 remain eligible for optional user-initiated links. The external domain allowlist accepts only the five approved domains listed above. Some official documentation, including part-number catalogs, is a PDF or a long manufacturer reference: it is optional to open, and searches do not depend on it.

## Validation
GitHub Actions runs `npm test`, compiling the app and running the mobile-browser smoke tests. Tests confirm the catalog-source allowlist, rejection of disallowed URLs, native allowlist alignment, absence of the unnecessary FCC mirror in the UI, preservation of the original two MIT notices and normal search/navigation functionality.

Some Apple Support requests can be rate-limited during automated checks; this audit does **not** claim every individual live link was reachable at all times. External references may later move or redirect; revalidate when updating the catalog.

## Release note
Do not remove the license text for AppleDB or apple_data. The original upstream copyright line in apple_data remains as published and belongs to that repository, not the developer's company name. The app's separate Privacy policy currently exists inside the app; a **public privacy policy URL and working support page** still need to be supplied in App Store Connect before public distribution.

No issue, comment, message, or request was sent to third-party websites in this link audit.
