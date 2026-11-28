// Offline runtime regression. Uses the real generated IDL and Anchor decoders.
import { Buffer } from 'buffer';
import { BorshAccountsCoder } from '@anchor-lang/core/dist/cjs/coder/borsh/accounts.js';
import type { Idl } from '@anchor-lang/core';
declare const __ARGUS_HERMES_FIXTURE__: {address:string;bytes:number[];idl:Idl};
const data = __ARGUS_HERMES_FIXTURE__;

declare function print(message: string): void;
globalThis.Buffer = Buffer;
try {
  const coder = new BorshAccountsCoder(data.idl);
  const bytes = Buffer.from(data.bytes);
  const vault = coder.decode<{vaultId:{toString():string};version:number;guardianCount:number}>('vault',bytes);
  if (vault.vaultId.toString() !== '7' || vault.version !== 1 || vault.guardianCount !== 1) throw new Error('Wrong decoded fields');
  if (typeof bytes.subarray(0, 8).equals !== 'function') throw new Error('Buffer methods lost in typed-array subarray');
  print('HERMES_VAULT_PASS: Anchor IDL decode, u64 and Buffer slices');
} catch (error) { print('HERMES_VAULT_FAIL: ' + (error instanceof Error ? error.stack : String(error))); }
