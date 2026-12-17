import snapshot from '../data/compatibility.json';

export type Compatibility = {
  checked: string;
  original?: string;
  revision?: string;
  latest?: string;
  systems?: Record<string, string[]>;
  security?: string;
  pairing?: string;
  upgrade?: string;
  firmware?: string;
};

type Entry = Omit<Compatibility, 'checked'> & { versions?: Record<string, string> };
const entries: Record<string, Entry> = snapshot.devices;

export function compatibilityFor(id: string): Compatibility | undefined {
  if (!Object.hasOwn(entries, id)) return;
  const { versions, ...entry } = entries[id];
  return { ...entry, checked: snapshot.checked };
}

const macNames = ['Big Sur', 'Monterey', 'Ventura', 'Sonoma', 'Sequoia', 'Tahoe', 'Golden Gate'];
const macVersions = ['11', '12', '13', '14', '15', '26', '27'];
const aliases = new Map(macNames.map((name, i) => [name.toLowerCase(), macVersions[i]]));

// A major release matches its whole family. Point releases need a device-specific build.
export function compatibilityFilter(query: string) {
  const key = query.toLowerCase().replace(/\s+/g, ' ').trim();
  const mac = aliases.get(key.replace(/^macos /, ''));
  const parsed = /^(ios|ipados|macos|mac os x|mac os|os x|watchos|tvos|visionos|homepod(?: software)?|homeview software|apple tv software|iphone os|iphone software) *(\d+(?:\.\d+){0,2})$/.exec(key);
  const firmware = /^(?:airpods |firmware )([0-9]+[a-z][0-9]+|6\.8\.8)$/.exec(key);
  if (firmware) return (id: string) => entries[id]?.firmware?.toLowerCase() === firmware[1];
  if (!mac && !parsed) return;
  const os = mac ? 'macos' : parsed![1];
  const version = mac ?? parsed![2];
  return (id: string) => {
    const data = entries[id];
    if (!data?.systems) return false;
    return Object.entries(data.systems).some(([label, majors]) => {
      const name = label.toLowerCase();
      const same = name === os || (os === 'macos' && ['os x','mac os x'].includes(name))
        || (os === 'homepod' && name === 'homepod software')
        || (os === 'ios' && ['iphone software','iphone os'].includes(name));
      return same && (majors.includes(version) || !!data.versions?.[label]?.split(' ').includes(version));
    });
  };
}
