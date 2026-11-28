import { ComputeBudgetInstruction, ComputeBudgetProgram, Message, Transaction, TransactionInstruction } from '@solana/web3.js';
import { Buffer } from 'buffer';
import bs58 from 'bs58';

// Devnet policy, in addition to the base fee: at most 0.0001 SOL priority fee.
export const MAX_WALLET_PRIORITY_LAMPORTS = 100_000n;
export const MAX_WALLET_COMPUTE_UNITS = 1_400_000;
const invalid = () => new Error('The wallet returned a changed or invalid transaction.');

/** Accept the exact operation plus canonical, bounded wallet fee instructions. */
export function validateWalletTransaction(requestedMessage: Uint8Array, signed: Transaction) {
  if (!signed?.signature || !signed.verifySignatures()) throw invalid();
  const returnedMessage = signed.serializeMessage();
  const actual = Message.from(returnedMessage);
  const programs = actual.instructions.map(ix => actual.accountKeys[ix.programIdIndex].toBase58());
  if (returnedMessage.equals(Buffer.from(requestedMessage))) return { adjusted: false, programs };
  const requested = Message.from(requestedMessage);
  if (actual.recentBlockhash !== requested.recentBlockhash ||
    !actual.accountKeys[0].equals(requested.accountKeys[0]) ||
    actual.header.numRequiredSignatures !== requested.header.numRequiredSignatures) throw invalid();

  const budget = ComputeBudgetProgram.programId.toBase58();
  // Existing app-authored budget constraints must never be replaced or removed.
  if (requested.instructions.some(ix => requested.accountKeys[ix.programIdIndex].toBase58() === budget)) throw invalid();
  const expectedKeys = new Map(requested.accountKeys.map((key, index) => [key.toBase58(), index]));
  const actualKeys = new Set(actual.accountKeys.map(key => key.toBase58()));
  if (expectedKeys.size !== requested.accountKeys.length || actualKeys.size !== actual.accountKeys.length) throw invalid();
  for (let i = 0; i < actual.accountKeys.length; i++) {
    const key = actual.accountKeys[i].toBase58(); const before = expectedKeys.get(key);
    if (before === undefined) {
      if (key !== budget || actual.isAccountSigner(i) || actual.isAccountWritable(i)) throw invalid();
    } else if (actual.isAccountSigner(i) !== requested.isAccountSigner(before) ||
      actual.isAccountWritable(i) !== requested.isAccountWritable(before)) throw invalid();
  }
  for (const key of expectedKeys.keys()) if (!actualKeys.has(key)) throw invalid();

  let coreIndex = 0; let sawCore = false;
  let units: number | undefined; let price: bigint | undefined;
  for (const ix of actual.instructions) {
    const programId = actual.accountKeys[ix.programIdIndex];
    if (programId.equals(ComputeBudgetProgram.programId)) {
      if (sawCore || ix.accounts.length) throw invalid();
      const instruction = new TransactionInstruction({ programId, keys: [], data: Buffer.from(bs58.decode(ix.data)) });
      // Use web3.js decoders and canonical encoders, not handwritten layouts.
      const kind = ComputeBudgetInstruction.decodeInstructionType(instruction);
      if (kind === 'SetComputeUnitLimit' && units === undefined) {
        const decoded = ComputeBudgetInstruction.decodeSetComputeUnitLimit(instruction);
        units = decoded.units;
        if (units < 1 || units > MAX_WALLET_COMPUTE_UNITS ||
          !instruction.data.equals(ComputeBudgetProgram.setComputeUnitLimit(decoded).data)) throw invalid();
      } else if (kind === 'SetComputeUnitPrice' && price === undefined) {
        const decoded = ComputeBudgetInstruction.decodeSetComputeUnitPrice(instruction);
        price = BigInt(decoded.microLamports);
        if (!instruction.data.equals(ComputeBudgetProgram.setComputeUnitPrice(decoded).data)) throw invalid();
      } else throw invalid();
      continue;
    }
    sawCore = true;
    const before = requested.instructions[coreIndex++];
    if (!before || !programId.equals(requested.accountKeys[before.programIdIndex]) || ix.data !== before.data ||
      ix.accounts.length !== before.accounts.length ||
      ix.accounts.some((index, position) => !actual.accountKeys[index].equals(requested.accountKeys[before.accounts[position]]))) throw invalid();
  }
  if (coreIndex !== requested.instructions.length) throw invalid();
  // Without an explicit limit use the cluster maximum as a conservative bound.
  const priority = ((price ?? 0n) * BigInt(units ?? MAX_WALLET_COMPUTE_UNITS) + 999_999n) / 1_000_000n;
  if (priority > MAX_WALLET_PRIORITY_LAMPORTS) throw new Error('The wallet priority fee is too high for this devnet action. Lower it and retry.');
  return { adjusted: true, programs };
}
