/** Coalesce background reads; a foreground read supersedes older results. */
export function createVaultRefreshGate() {
  let revision = 0;
  let pending = false;
  return {
    invalidate() { revision++; pending = false; },
    begin(background: boolean) {
      if (background && pending) return null;
      const ownRevision = ++revision;
      pending = true;
      return {
        current: () => ownRevision === revision,
        finish() { if (ownRevision === revision) pending = false; },
      };
    },
  };
}
