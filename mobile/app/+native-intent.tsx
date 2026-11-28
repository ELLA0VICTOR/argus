import { routeFromIntent } from '../src/domain/alertRoute';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return routeFromIntent(path);
}
