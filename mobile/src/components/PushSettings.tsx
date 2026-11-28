import { useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Button, Copy, Panel, common } from './ui';
import { getExpoPushToken } from '../services/notifications';
import { liveSentinel } from '../sentinel/liveRuntime';
import { isExpoPushToken } from '../domain/push';

export function PushSettings({ vault, wallet, disabled, sign, onBusy }: { vault: string; wallet: string; disabled: boolean; sign: (message: Uint8Array) => Promise<Uint8Array>; onBusy: (busy: boolean) => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const generation = useRef(0); const lock = useRef(false);
  const storageKey = `argus.push.${wallet}.${vault}`;
  useEffect(() => {
    const g = ++generation.current; setToken(null); setMessage(null);
    void SecureStore.getItemAsync(storageKey).then(value => { if (generation.current === g && isExpoPushToken(value)) setToken(value); })
      .catch(() => { if (generation.current === g) setMessage('Could not restore this device registration. Enable alerts again to renew it.'); });
    return () => { ++generation.current; };
  }, [storageKey]);
  async function update(remove = false) {
    if (lock.current || disabled) return;
    lock.current = true; onBusy(true); setBusy(true); setMessage(null); const g = generation.current;
    try {
      const next = remove ? token : await getExpoPushToken();
      if (!next) throw new Error('No saved device registration.');
      await liveSentinel.registerDevice(vault, wallet, next, remove, sign);
      if (remove) await SecureStore.deleteItemAsync(storageKey); else await SecureStore.setItemAsync(storageKey, next);
      if (generation.current === g) { setToken(remove ? null : next); setMessage(remove ? 'Alerts removed from this device for this wallet and vault.' : 'Android alerts registered for 90 days.'); }
    } catch (e) {
      console.info('Notification setup failed', e instanceof Error ? e.message : 'Unknown notification error');
      if (generation.current === g) setMessage('Could not update alerts. Check notification permission and that you have the notification-enabled APK, then retry.');
    } finally { lock.current = false; onBusy(false); if (generation.current === g) setBusy(false); }
  }
  return <Panel><Copy style={common.num}>Android alerts</Copy>
    <Copy style={common.muted}>Get a notification when a withdrawal needs attention, even while Argus is closed. Registration signs a message; it cannot move funds.</Copy>
    <Button title={token ? 'Renew alerts on this phone' : 'Enable alerts on this phone'} tone="secondary" busy={busy} disabled={disabled || busy} onPress={() => { void update(); }} />
    {token && <Button title="Remove alerts from this phone" tone="quiet" disabled={disabled || busy} onPress={() => { void update(true); }} />}
    {message && <Copy style={common.muted}>{message}</Copy>}
  </Panel>;
}
