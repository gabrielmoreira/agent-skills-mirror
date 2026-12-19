/** Stable material provenance, with narrowly reconstructed historical cast prompts. */
import { readJson, sha256, sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';

export type MaterialProvider = 'popost.ai' | 'external';

export interface MaterialReceipt {
  version: 1;
  pipeline: 'popost video materials';
  provider: MaterialProvider;
  sha256: string;
  requestHash: string;
  continues?: string;
  continueAt?: number;
}

export const materialReceiptFile = (clip: string): string => clip + '.material.json';

export const readMaterialReceipt = async (rt: Runtime, full: string): Promise<MaterialReceipt | undefined> => {
  const receipt = await readJson<MaterialReceipt>(rt, materialReceiptFile(full)).catch(() => undefined);
  if (receipt?.version !== 1 || receipt.pipeline !== 'popost video materials' || !['popost.ai', 'external'].includes(receipt.provider) ||
      typeof receipt.requestHash !== 'string' || !/^[0-9a-f]{64}$/.test(receipt.requestHash)) return undefined;
  const hash = await sha256File(rt, full).catch(() => undefined);
  if (!hash || hash !== receipt.sha256) return undefined;
  return {
    version: 1, pipeline: receipt.pipeline, provider: receipt.provider, sha256: hash, requestHash: receipt.requestHash,
    ...(typeof receipt.continues === 'string' ? { continues: receipt.continues } : {}),
    ...(Number.isInteger(receipt.continueAt) && (receipt.continueAt ?? -1) >= 0 ? { continueAt: receipt.continueAt } : {}),
  };
};

export interface MaterialProvenance {
  request: object;
  voiceHash?: string;
  dependencies: readonly (readonly [string, string | null])[];
  lines?: readonly object[];
  /** A real generation constraint, never removed by the historical-prompt compatibility path. */
  separateMusic?: true;
}

export const materialSignature = (value: MaterialProvenance): string => sha256(JSON.stringify(value));

/** Alternatives change only a verified cast-evidence rendering; all other context stays exact. */
export const materialSignatures = (value: MaterialProvenance, legacyRequests: readonly object[] = []): string[] =>
  [...new Set([materialSignature(value), ...legacyRequests.map(request => materialSignature({ ...value, request }))])];
