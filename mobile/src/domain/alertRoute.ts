import { alertIdFromUrl } from '../sentinel/rules.ts';

/** Router intents carry only an alert ID, never transaction parameters. */
export function routeFromIntent(path: string): string {
  const id = alertIdFromUrl(path) ?? (/^\/alert\/([a-zA-Z0-9_-]{1,128})$/.exec(path)?.[1] ?? null);
  return id ? `/alert/${id}` : '/';
}
