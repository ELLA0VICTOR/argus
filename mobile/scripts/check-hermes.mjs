import { buildSync } from 'esbuild';
import { transformSync } from '@babel/core';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Connection, PublicKey } from '@solana/web3.js';
import { ArgusClient, integer } from '../src/program/client.ts';

const binary = process.env.ARGUS_HERMES_BIN;
if (!binary) throw new Error('Set ARGUS_HERMES_BIN to a standalone Hermes runtime executable. Use a scratch folder, not docs/audits.');
mkdirSync('.program-check', { recursive: true });
const pk = value => new PublicKey(new Uint8Array(32).fill(value));
const client = new ArgusClient(new Connection('https://api.devnet.solana.com'));
const [address, bump] = client.vaultAddress(pk(1), 7n);
const encoded = await client.program.coder.accounts.encode('vault', {
  version: 1, bump, creator: pk(1), vaultId: integer(7n), mint: pk(2), owner: pk(3), ownerEpoch: 0,
  guardians: [pk(4), PublicKey.default, PublicKey.default, PublicKey.default, PublicKey.default], guardianCount: 1, threshold: 1,
  guardianEpoch: 0, aiGuardian: PublicKey.default, safeAddress: pk(5), delaySeconds: integer(86400n, true), dailyLimit: integer(100000000n),
  windowStart: integer(0n, true), spentInWindow: integer(0n), frozen: false, trustedCount: 0,
  nextWithdrawalId: integer(0n), nextProposalId: integer(0n), reserved: Array(64).fill(0),
});
const fixture = JSON.stringify({address:address.toBase58(),bytes:Array.from(encoded),idl:client.program.idl});
const results = [];
for (const nativeBuffer of [false, true]) {
  const result = buildSync({ entryPoints: ['scripts/hermes-vault.fixture.ts'], bundle: true, write: false, platform: 'browser', format: 'iife', target: 'es2015',
    supported: { bigint: true, 'exponent-operator': true }, define: {__ARGUS_HERMES_FIXTURE__:fixture}, logLevel: 'error',
    external: ['react-native-quick-base64'],
    alias: { buffer: resolve(nativeBuffer ? 'node_modules/@craftzdog/react-native-buffer/index.js' : 'node_modules/buffer/index.js'),
      fs: resolve('src/program/node-files-unavailable.ts'), 'bigint-buffer': resolve('node_modules/bigint-buffer/dist/browser.js') },
    banner: { js: "globalThis.global=globalThis;globalThis.process={env:{NODE_ENV:'production'}};globalThis.console={log:print,warn:print,error:print};globalThis.fetch=function(){throw new Error('Offline test');};" },
  });
  // The standalone v0.13 VM predates Metro's class/loop transformations.
  const transformed = transformSync(result.outputFiles[0].text, {configFile:false,babelrc:false,compact:false,plugins:['@babel/plugin-transform-classes','@babel/plugin-transform-block-scoping']});
  const path = `.program-check/hermes-vault-${nativeBuffer ? 'native' : 'old'}.js`;
  writeFileSync(path, transformed.code);
  const execution = spawnSync(binary, ['-w',path], {encoding:'utf8',maxBuffer:1_000_000});
  if (execution.status !== 0) { console.error(execution.stderr?.slice(0,2000)); throw new Error('Hermes fixture could not execute.'); }
  const output = execution.stdout;
  results.push({nativeBuffer,output:output.trim()});
  console.log((nativeBuffer ? 'NATIVE BUFFER' : 'OLD BUFFER') + ': ' + output.trim());
}
if (!results[0].output.includes('HERMES_VAULT_FAIL:') || !results[1].output.includes('HERMES_VAULT_PASS:')) throw new Error('Hermes regression did not show the expected old failure and corrected decode.');
writeFileSync('.program-check/hermes-vault-results.json', JSON.stringify({scope:'Standalone Hermes runtime, real Anchor/IDL decoder; not Android hardware',results},null,2)+'\n');
