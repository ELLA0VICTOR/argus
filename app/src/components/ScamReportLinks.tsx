export function ScamReportLinks({ value }: { value: unknown }) {
  if (!value || typeof value !== 'object' || !('status' in value)) return null;
  if (value.status === 'no_matches') return <p>No matching public reports found. This does not establish safety.</p>;
  if (value.status !== 'matches' || !('sources' in value) || !Array.isArray(value.sources)) return null;
  const sources = value.sources.slice(0, 5).flatMap(s => {
    try {
      const url = new URL(s?.url);
      if (url.protocol !== 'https:' || url.username || url.password || typeof s.title !== 'string') return [];
      const hosts = ['chainabuse.com', 'scamsniffer.io', 'slowmist.com', 'slowmist.io', 'certik.com', 'rekt.news', 'blockaid.io'];
      return hosts.some(h => url.hostname === h || url.hostname.endsWith('.' + h)) ? [{ url: url.href, title: s.title.slice(0, 160) }] : [];
    } catch { return []; }
  });
  if (!sources.length) return null;
  return <div><p>Public reports mention this address. A mention can concern a victim as well as an attacker.</p>
    <ul>{sources.map(s => <li key={s.url}><a className="inline-flex min-h-11 items-center underline underline-offset-4" href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a></li>)}</ul>
  </div>;
}
