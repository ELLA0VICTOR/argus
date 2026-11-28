import test from 'node:test';
import assert from 'node:assert/strict';
import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import { creationForWallet, knownVaults, rememberVault } from './knownVaults.ts';
import type { TransactionState } from '../program/transactions.ts';
const address = () => Keypair.generate().publicKey.toBase58();
function store() { const data = new Map<string,string>(); return {data,getItemAsync:async(key:string)=>data.get(key)??null,setItemAsync:async(key:string,value:string)=>{data.set(key,value);} }; }

test('newly confirmed vault addresses persist per wallet and survive restart as discovery hints', async () => {
  const storage=store(); const a=address(), b=address(), first=address(), next=address();
  assert.deepEqual(await knownVaults(storage,a),[]);
  await rememberVault(storage,a,first); await rememberVault(storage,a,next); await rememberVault(storage,a,first);
  assert.deepEqual(await knownVaults(storage,a),[first,next]); assert.deepEqual(await knownVaults(storage,b),[]);
});
test('local discovery hints are bounded, deduplicated and cannot overwrite pending-transaction storage', async () => {
  const storage=store(); const wallet=address(); storage.data.set('argus.pending-devnet-transaction','pending-signature');
  for(let i=0;i<23;i++) await rememberVault(storage,wallet,address());
  assert.equal((await knownVaults(storage,wallet)).length,20);
  assert.equal(storage.data.get('argus.pending-devnet-transaction'),'pending-signature');
  await assert.rejects(rememberVault(storage,wallet,'bad-vault'));
});
test('corrupt discovery hints can be repaired without clearing transaction recovery', async () => {
  const storage=store(), wallet=address(), vault=address();
  storage.data.set(`argus.wallet.${wallet}.vaults`,'{broken');
  await assert.rejects(knownVaults(storage,wallet));
  await rememberVault(storage,wallet,vault); assert.deepEqual(await knownVaults(storage,wallet),[vault]);
});
test('create recovery is shown only for that wallet and an actual signed create action', () => {
  const wallet=address(), vault=address(); const state:TransactionState={phase:'confirmed',action:'createVault',wallet,vault,signature:bs58.encode(new Uint8Array(64).fill(3))};
  assert.equal(creationForWallet(state,wallet),vault);
  assert.equal(creationForWallet(state,address()),null);
  assert.equal(creationForWallet({...state,action:undefined},wallet),null);
  assert.equal(creationForWallet({...state,signature:undefined},wallet),null);
  assert.equal(creationForWallet({...state,phase:'failed'},wallet),null);
  assert.equal(creationForWallet({...state,phase:'unknown'},wallet),vault);
});
