// Shared config for the Concordium port of MandateMesh.
//
// KEY HYGIENE: no secret material ever lives in this repo. Account records
// (public addresses only) and the seed phrase are read at runtime from the
// private directory OUTSIDE the repo:
//   CCD_PRIVATE_DIR (default ~/workspace/concordium-hackathon-private)
//     agent-account.json            buyer      (credNumber 0)
//     agent-account-seller.json     seller     (credNumber 1)
//     agent-account-facilitator.json facilitator/sponsor (credNumber 2)
//     agent-seed-phrase.txt         agent's OWN testnet seed (never copied out)
// Only the three spike-created agent accounts are used. Yi's personal
// account is never referenced here.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as bip39 from 'bip39';
import * as sdk from '@concordium/web-sdk';
import { ConcordiumGRPCNodeClient, credentials } from '@concordium/web-sdk/nodejs';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PRIVATE_DIR = process.env.CCD_PRIVATE_DIR || join(homedir(), 'workspace/concordium-hackathon-private');

export const GRPC_HOST = process.env.CCD_GRPC_HOST || 'grpc.testnet.concordium.com';
export const GRPC_PORT = Number(process.env.CCD_GRPC_PORT || 20000);
export const EXPLORER_TX = (hash) => `https://ccdexplorer.io/testnet/transaction/${hash}`;
export const EXPLORER_ACCOUNT = (addr) => `https://ccdexplorer.io/testnet/account/${addr}`;

const ACCOUNT_FILES = { buyer: 'agent-account.json', seller: 'agent-account-seller.json', facilitator: 'agent-account-facilitator.json' };

export function loadAccounts() {
  const out = {};
  for (const [role, file] of Object.entries(ACCOUNT_FILES)) {
    const rec = JSON.parse(readFileSync(join(PRIVATE_DIR, file), 'utf8'));
    out[role] = { role, address: rec.address, credNumber: rec.credNumber, deploymentTx: rec.deploymentTx };
  }
  return out;
}

let _wallet = null;
export function wallet() {
  if (_wallet) return _wallet;
  const phrase = readFileSync(join(PRIVATE_DIR, 'agent-seed-phrase.txt'), 'utf8').trim();
  _wallet = sdk.ConcordiumHdWallet.fromSeedPhrase(phrase, 'Testnet');
  return _wallet;
}

export function seedAsHex() {
  const phrase = readFileSync(join(PRIVATE_DIR, 'agent-seed-phrase.txt'), 'utf8').trim();
  return bip39.mnemonicToSeedSync(phrase).toString('hex');
}

/// Basic account signer for a role, derived in-memory from the private seed.
export function signerFor(role) {
  const accounts = loadAccounts();
  const acct = accounts[role];
  if (!acct) throw new Error(`unknown role ${role}`);
  const key = wallet().getAccountSigningKey(0, 0, acct.credNumber).toString('hex');
  return sdk.buildBasicAccountSigner(key);
}

export function makeGrpcClient() {
  return new ConcordiumGRPCNodeClient(GRPC_HOST, GRPC_PORT, credentials.createSsl());
}

export async function balanceMicroCcd(address) {
  const client = makeGrpcClient();
  const info = await client.getAccountInfo(sdk.AccountAddress.fromBase58(address));
  return info.accountAmount.microCcdAmount;
}

export const microToCcd = (micro) => (Number(micro) / 1e6).toString();
