import listings from '../data/service-status.json';

// Reviewed against Apple's worldwide lists, 17 December 2026.
// Only map catalog names with evidence. Never infer service status from age.
const statuses: Record<string,string> = listings;
export function ServiceStatus({name}:{name:string}) {
  const status = statuses[name];
  const standard = status === 'Vintage' || status === 'Obsolete';
  if (import.meta.env.MODE === 'ios') {
    if (!standard) return null;
    return <section className="service-status" aria-label="Apple hardware service">
      <strong>{status}</strong>
    </section>;
  }
  return <section className="service-status">
    <strong>Apple hardware service · {standard ? status : status ? 'Varies by configuration' : 'Unconfirmed'}</strong>
    <p>{status === 'Vintage' ? 'Service may be available while parts last.'
      : status === 'Obsolete' ? 'Apple generally ends hardware service. Some Mac laptops may still qualify for battery service.'
      : status || 'No verified vintage or obsolete match. Check Apple’s list for your exact model.'}</p>
    <a href="https://support.apple.com/en-us/102772" target="_blank" rel="noreferrer">Apple’s worldwide list ↗</a> · Dec 17, 2026
  </section>
}
