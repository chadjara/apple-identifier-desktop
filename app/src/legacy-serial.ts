import type {Device} from './catalog-types';
import legacyProducts from '../data/legacy-products.json';

// OpenCorePkg Utilities/macserial/modelinfo_autogen.h, AppleModelDesc
// Git blob ee0c4fb70a82be0d141a9bc26410c5b54af6c5ab (BSD-3-Clause).
// https://github.com/acidanthera/OpenCorePkg/blob/master/Utilities/macserial/modelinfo_autogen.h
// Each group records the original product description and exact catalog names.
// Mac rows also require agreement with AppleModelCode and the catalog's internal
// identifier. Generic iPhone descriptions retain all applicable radio variants.
const modelsByCode = new Map<string, readonly string[]>();
for (const {codes, models} of legacyProducts) {
  for (const code of codes) modelsByCode.set(code, models);
}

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

function productCode(input: string): string {
  const compact = input.replace(/\s/g, '');
  if (!/^[a-zA-Z0-9]+$/.test(compact)) return '';
  const serial = compact.toUpperCase();
  const old = oldFormat.exec(serial);
  if (old) return old[1];
  const modern = newFormat.exec(serial);
  if (!modern) return '';
  const [, half, week, product] = modern;
  if (week === 'Y' && !'DGJLNQSVXZ'.includes(half)) return '';
  return product;
}

export function legacyProductIds(input: string, records: readonly Device[]): readonly string[] {
  const code = productCode(input);
  const documented = products.get(code);
  if (documented) return documented;

  const models = modelsByCode.get(code);
  if (!models) return [];
  const matches = records.filter(record => !record.internal && models.includes(record.name));
  // A later catalog refresh must never turn a missing variant into false certainty.
  if (!models.every(name => matches.some(record => record.name === name))) return [];
  return matches.map(record => record.id);
}
