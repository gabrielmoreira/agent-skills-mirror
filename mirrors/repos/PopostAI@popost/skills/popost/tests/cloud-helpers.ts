/** Shared fixtures for the cloud-save tests (not a test file itself). */
import { Project } from '../src/core/project';
import type { DeckSession } from '../src/deck/types';
import { deviceLocation } from '../src/device-login';
import { createServiceState } from '../src/editor/server';
import type { ServiceState } from '../src/editor/http-types';
import { SKILL_ROOT, type TestRuntime } from '../src/testing/memory';
import { EDITOR_INDEX } from './editor-helpers';
import { newScene, tinyPng, type PopostStub, type Scene, type SceneOptions } from './image-helpers';

export const RED = tinyPng([200, 0, 0]);
export const BLUE = tinyPng([0, 0, 200]);

/** What the converter would write for the project: one `.slide` per page, naming the pictures given. */
export const deckDocument = (images: readonly string[], extra = ''): string =>
  '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
  `<div class="slide" data-popost-page="p1" data-popost-width="300" data-popost-height="400" style="width:300px;height:400px">${extra}` +
  images.map((name) => `<img src="../assets/${name}" alt="">`).join('') +
  '</div></body></html>';

/** A converter that needs no browser: the document is whatever `html()` returns when the export runs. */
export const fakeSession =
  (html: () => string): DeckSession =>
  (fn) =>
    fn({
      compile: async () => html(),
      split: async () => {
        throw new Error('not used');
      },
      baseline: async () => {
        throw new Error('not used');
      },
    });

export interface CloudScene extends Scene {
  readonly project: Project;
  /** Replace the document the next export produces. */
  document: string;
  readonly session: DeckSession;
}

/** A scene with the platform stub and a one-page project `P` (300x400) whose assets are `a.png`, `b.png` (same bytes) and `c.png`. */
export const cloudScene = async (options: SceneOptions = {}): Promise<CloudScene> => {
  const scene = await newScene(options);
  const project = await Project.create(scene.rt, 'P', 'Cloud test brief', 'original', 300, 400);
  await project.addAssetBytes(RED, 'a.png');
  await project.addAssetBytes(RED, 'b.png');
  await project.addAssetBytes(BLUE, 'c.png');
  const state = { ...scene, project, document: deckDocument(['a.png', 'b.png', 'c.png']) } as CloudScene & { document: string };
  return Object.assign(state, { session: fakeSession(() => state.document) });
};

/** The runtime with a recording clock-free `sleep`, for the rate-limit waits. */
export const withSleep = (rt: TestRuntime, waited: number[]): TestRuntime => ({
  ...rt,
  sleep: async (ms: number) => void waited.push(ms),
});

export interface CloudEditorOptions extends SceneOptions {
  readonly enabled?: boolean;
  readonly loginOnly?: boolean;
  readonly now?: () => Date;
  readonly debounceMs?: number;
  /** The system browser of the desktop: what the service asks it to open (absent: a host that cannot open one). */
  readonly openExternal?: (url: string) => Promise<boolean>;
}

export interface CloudEditor extends CloudScene {
  readonly state: ServiceState;
}

/** The editor service state over a cloud scene: the platform stub behind `rt.fetch`, the fake editor build, a fake converter. */
export const cloudEditor = async (options: CloudEditorOptions = {}): Promise<CloudEditor> => {
  const scene = await cloudScene(options);
  await scene.rt.fs.writeFile(`${SKILL_ROOT}/assets/canvas/index.html`, EDITOR_INDEX);
  const rt: TestRuntime = options.now || options.openExternal ? { ...scene.rt, ...(options.now ? { now: options.now } : {}), ...(options.openExternal ? { openExternal: options.openExternal } : {}) } : scene.rt;
  const state = createServiceState(rt, scene.project.root, { session: scene.session, enabled: options.enabled, loginOnly: options.loginOnly, debounceMs: options.debounceMs });
  return Object.assign(scene, { rt, state }) as unknown as CloudEditor;
};

/** Let queued promise work (the background push) run until `done()` holds. */
export const settled = async (done: () => Promise<boolean> | boolean, what = 'the background push'): Promise<void> => {
  for (let i = 0; i < 400; i++) {
    if (await done()) return;
    await new Promise((resolve) => setImmediate(resolve));
  }
  throw new Error(`timed out waiting for ${what}`);
};

export const DEVICE_TOKEN = 'pat_device_' + 'a'.repeat(43);
export const DEVICE_CODE = 'device-id-DO-NOT-LEAK';
export const USER_CODE = 'BBBB-2222';

/** The site's account service (`/api/device/*`) as the tests steer it. */
export interface DeviceSite {
  /** What `poll` answers; `approved` also makes `access` issue a token and turns the account's switch on. */
  outcome: 'pending' | 'approved' | 'denied' | 'expired';
  /** Seconds the next code lives. */
  expiresIn: number;
  /** The next polls fail like a dropped connection. */
  pollFailures: number;
  starts: number;
  polls: number;
  /** Labels the editor sent with its requests. */
  readonly labels: string[];
}

export interface DeviceEditor extends CloudEditor {
  readonly site: DeviceSite;
  /** The grant's file; the request waiting for approval is `<file>.pending`. */
  readonly grantFile: string;
  /** How many waits between polls the service has started and not been let out of. */
  readonly waiting: () => number;
  /** Let the service out of its wait between two polls, once. */
  readonly tick: () => void;
}

const deviceRoutes = (site: DeviceSite, stub: PopostStub) => async (request: Request): Promise<Response> => {
  const route = new URL(request.url).pathname;
  const data = (value: unknown) => Response.json({ success: true, data: value });
  if (route === '/api/device/start') {
    site.starts += 1;
    site.labels.push(String(((await request.json()) as { label?: unknown }).label));
    return data({ userCode: USER_CODE, deviceCode: DEVICE_CODE, expiresIn: site.expiresIn, interval: 1 });
  }
  if (route === '/api/device/poll') {
    site.polls += 1;
    if (site.pollFailures > 0) {
      site.pollFailures -= 1;
      throw new TypeError('fetch failed');
    }
    return data({ status: site.outcome });
  }
  if (route === '/api/device/access') {
    if (site.outcome !== 'approved') return Response.json({ success: false }, { status: 401 });
    // As the platform: approving a connection turns the account's cloud sync on.
    stub.me = { user: { id: 'u1', name: 'Tester' }, cloudSync: { enabled: true } };
    return data({ accessToken: DEVICE_TOKEN, expiresIn: 900 });
  }
  return stub.fetch(request);
};

/**
 * An editor service on a desktop without an account: a home directory for the connection, the site's device routes in
 * front of the platform stub, waits between polls that the test releases, and `refreshAccount` as the node runtime has it
 * (the saved grant is the account from then on).
 */
export const deviceEditor = async (options: CloudEditorOptions & { readonly explicitApiKey?: boolean } = {}): Promise<DeviceEditor> => {
  const site: DeviceSite = { outcome: 'pending', expiresIn: 600, pollFailures: 0, starts: 0, polls: 0, labels: [] };
  const scene = await cloudScene({ ...options, env: { POPOST_API_KEY: '', ...options.env }, fetchHandler: (stub) => deviceRoutes(site, stub) });
  const base = scene.rt;
  await base.fs.writeFile(`${SKILL_ROOT}/assets/canvas/index.html`, EDITOR_INDEX);
  const homeDir = '/home/u';
  const grantFile = deviceLocation({ ...base, homeDir })!;
  const sleeps: (() => void)[] = [];
  let granted = false;
  const fs = {
    ...base.fs,
    rename: async (from: string, to: string) => {
      await base.fs.rename(from, to);
      if (to === grantFile) granted = true;
    },
  };
  const rt: TestRuntime = {
    ...base,
    fs,
    homeDir,
    deviceName: 'test-machine',
    ...(options.openExternal ? { openExternal: options.openExternal } : {}),
    ...(options.now ? { now: options.now } : {}),
    ...(options.explicitApiKey ? { explicitApiKey: true } : {}),
    sleep: () => new Promise<void>((resolve) => void sleeps.push(resolve)),
    refreshAccount: () => ({ env: base.env, credentialScope: granted ? 'device' : 'none', ...(granted ? { deviceAccess: async () => DEVICE_TOKEN } : {}) }),
  };
  const state = createServiceState(rt, scene.project.root, { session: scene.session, loginOnly: options.loginOnly, debounceMs: options.debounceMs });
  return Object.assign(scene, { rt, state, site, grantFile, waiting: () => sleeps.length, tick: () => sleeps.shift()?.() }) as unknown as DeviceEditor;
};
