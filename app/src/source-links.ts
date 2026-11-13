// Only sources bundled in the catalog and hosted on these known documentation
// providers may be opened from the app. New domains require explicit review.
const APPROVED_SOURCE_HOSTS = new Set([
  'github.com',
  'support.apple.com',
  'regulatoryinfo.apple.com',
  'www.apple.com',
  'salesdownload.apple.com',
]);

export function approvedSourceUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' ||
        url.username || url.password || url.port ||
        !APPROVED_SOURCE_HOSTS.has(url.hostname.toLowerCase())) return null;
    return url.href;
  } catch {
    return null;
  }
}
