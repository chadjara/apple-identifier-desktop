// Apple documents these endings under individual product headings. Keep the
// catalog record IDs explicit: several unrelated revisions share an A-number.
// https://support.apple.com/en-us/103823 (Identify your iPod model)
// https://support.apple.com/en-us/109525 (Identify your AirPods)
const shuffle2 = ['170cb872aa635da6', '7ca1150d09d2a973', 'e364caf2895b94d8'];
const nano3 = ['e90fc689fe4c5387'];
const classic2007 = ['361f299a05baac3d'];
const proCase = ['3d878e04e3469133'];
const magSafeProCase = ['e4bd6bfa486228aa'];
const products = new Map<string, readonly string[]>([
  ['1ZH', shuffle2], ['1ZK', shuffle2], ['1ZM', shuffle2],
  ['1ZP', shuffle2], ['1ZR', shuffle2],
  ['YOP', nano3], ['YOR', nano3], ['YXR', nano3], ['YXT', nano3],
  ['YXV', nano3], ['YXX', nano3],
  ['Y5N', classic2007], ['YMU', classic2007], ['YMV', classic2007], ['YMX', classic2007],
  ['0C6L', proCase], ['LKKT', proCase], ['1059', magSafeProCase], ['1NRC', magSafeProCase],
]);

// Field layouts, year/week alphabets and base-34 line field:
// https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/macserial/FORMAT.md
const oldFormat = /^[A-Z0-9]{2}[0-9](?:0[1-9]|[1-4][0-9]|5[0-3])[0-9A-HJ-NP-Z]{3}([A-Z0-9]{3})$/;
const newFormat = /^[A-Z0-9]{3}([CDFGHJKLMNPQRSTVWXYZ])([1-9CDFGHJKLMNPQRTVWXY])[0-9A-HJ-NP-Z]{3}([A-Z0-9]{4})$/;

export function legacyProductIds(input: string): readonly string[] {
  const compact = input.replace(/\s/g, '');
  if (!/^[a-zA-Z0-9]+$/.test(compact)) return [];
  const serial = compact.toUpperCase();
  const old = oldFormat.exec(serial);
  if (old) return products.get(old[1]) ?? [];
  const modern = newFormat.exec(serial);
  if (!modern) return [];
  const [, half, week, product] = modern;
  if (week === 'Y' && !'DGJLNQSVXZ'.includes(half)) return [];
  return products.get(product) ?? [];
}
