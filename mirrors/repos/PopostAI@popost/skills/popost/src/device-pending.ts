import type { DeviceGrant } from './device-login';
import type { Runtime } from './runtime';

export interface PendingLogin extends DeviceGrant {
  userCode: string;
  expiresAt: number;
  interval: number;
  browserOpened?: boolean;
}

/** Keep interrupted browser approvals recoverable without exposing the installation signing key. */
export const savePrivate = async (rt: Runtime, file: string, value: unknown): Promise<void> => {
  const tmp = file + '.' + rt.randomUUID() + '.tmp';
  try {
    await rt.fs.writeFile(tmp, JSON.stringify(value), { private: true });
    await rt.fs.rename(tmp, file);
  } finally {
    await rt.fs.rm(tmp);
  }
};

export const readPending = async (rt: Runtime, file: string): Promise<PendingLogin | null> => {
  if (!await rt.fs.stat(file)) return null;
  const p = JSON.parse(await rt.fs.readText(file)) as PendingLogin;
  if (!p || ![p.baseUrl, p.deviceCode, p.publicKey, p.privateKey, p.userCode].every((v) => typeof v === 'string' && v.length > 0)
    || !Number.isFinite(p.expiresAt) || !Number.isFinite(p.interval)) throw new Error('Invalid pending connection');
  return p;
};
