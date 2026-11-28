import { Linking, Pressable, View } from 'react-native';
import { Copy, common } from './ui';

export function ScamReports({ value }: { value: unknown }) {
  if (!value || typeof value !== 'object' || !('status' in value)) return null;
  if (value.status === 'no_matches') return <Copy style={common.muted}>No matching public reports found. This does not establish safety.</Copy>;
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
  return <View style={{ gap: 6 }}><Copy style={common.muted}>Public reports mention this address. A mention can concern a victim as well as an attacker.</Copy>
    {sources.map(s => <Pressable accessibilityRole="link" key={s.url} onPress={() => { void Linking.openURL(s.url).catch(() => {}); }} style={{ minHeight: 44, justifyContent: 'center' }}><Copy style={{ textDecorationLine: 'underline' }}>{s.title}</Copy></Pressable>)}
  </View>;
}
