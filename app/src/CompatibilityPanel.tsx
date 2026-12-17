import type { Compatibility } from './compatibility';

export function CompatibilityPanel({ data }: { data: Compatibility }) {
  const date = new Date(data.checked + 'T00:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric'
  });
  return <section className="os-panel" aria-label="Software compatibility">
    <header>
      <h3>{data.firmware ? 'AirPods firmware' : 'OS compatibility'}</h3>
      <span>Checked {date}</span>
    </header>
    {data.firmware ? <p>Latest listed firmware <strong>{data.firmware}</strong></p> : <>
      {data.revision && <p>AppleDB variant <strong>{data.revision}</strong></p>}
      <dl>
        <div><dt>Original software</dt><dd>{data.original ?? 'Unverified'}</dd></div>
        <div><dt>Latest compatible</dt><dd>{data.latest}</dd></div>
      </dl>
      <div className="os-versions">
        {Object.entries(data.systems ?? {}).map(([os, versions]) =>
          <div key={os}><strong>{os}</strong>{versions.map(v => <span key={v}>{v}</span>)}</div>)}
      </div>
      {data.pairing && <p><strong>Minimum at launch</strong> {data.pairing}. {data.upgrade ?? 'Newer watchOS versions may require a newer iPhone and iOS.'}</p>}
      <p><strong>Latest security release on file</strong> {data.security ?? 'No match in this snapshot'}</p>
      <p>Listed versions reflect release history. Installation, downgrades and future security updates aren’t guaranteed.</p>
    </>}
    <footer>{data.firmware ? 'Apple Support 106340' : 'AppleDB · Apple Security Releases 100100' + (data.pairing ? ' · Apple Support 118490' + (data.upgrade ? ' and 108926' : '') : '')}</footer>
  </section>;
}
