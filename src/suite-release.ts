// Deploy as the station Release of the GOcontroll Suite (entrypoint SuiteRelease, service binding
// DEPLOY of gocontroll-suite-intranet and gocontroll-suite-portal): a customer with a release
// subscription there gets an App ID, and the Suite publishes that application's S1 releases here,
// and withdraws or restores them. The same rules as the page: publish() of src/release.ts writes the binary and the manifest and
// logs it, setWithdrawn() of src/policy.ts withdraws and restores; nothing is checked less.
//
// Like AdminApi this trusts the binding: only a Worker in this account with a service binding
// reaches it. The Suite has verified the colleague it names as actor (its own Access
// application); the owner decided on 2026-11-23 that every colleague of the Suite may publish
// from it, so DEPLOY_GROUPS is not asked here. The audit log names the Suite (`via`).
//
// What comes in: an App ID to create for a customer, a first public key, and a release as a
// GOCO container the browser made (and signed, when the application has a public key), and which
// release is withdrawn. Never a private key. Only S1 applications; nothing is deleted or moved from
// here. Since 0.18.0 a public key is replaced from here too (the owner, 2026-12-03: a project of the Suite makes its key
// pair in its properties, and a new pair after an explicit warning there), only over the key the Suite names as the one
// it replaces, and the old key is kept as the page keeps it (keys-retired/).
//
// An error the page would answer over HTTP comes back as { ok: false, status, error, field }: a
// thrown error loses its status on the way through RPC.

import { WorkerEntrypoint } from 'cloudflare:workers';
import { manifestKind, readManifest, s1Entries, distributionUrls, newestNotWithdrawn } from './bucket';
import { deleteUnderWay } from './delete';
import type { Env, User } from './env';
import { KeyFormatError, checkedPublicKey } from './keys';
import { HttpError } from './lib/http';
import { s1AppId, versionField } from './lib/validate';
import { setWithdrawn } from './policy';
import { publish } from './release';
import { checkCustomer, folderExists } from './routes/folders';
import { audit, loadFolderSettings, loadKey, saveFolderSettings, saveKey, type FolderSettings, type StoredKey } from './state';

/** The colleague the Suite acts for; it verified them. */
export interface SuiteActor { email: string; name: string }

type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string; field: string | null };

const VIA = 'suite';

async function guard<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...(await run()) };
  } catch (err) {
    if (err instanceof HttpError) return { ok: false, status: err.status, error: err.message, field: err.field ?? null };
    throw err;
  }
}

const userOf = (actor: SuiteActor): User => ({ email: String(actor.email).toLowerCase(), name: String(actor.name), groups: [], groupIds: [] });

/** An S1 application as the Suite shows it. */
async function describe(env: Env, appId: string) {
  const [key, settings, manifest, exists] = await Promise.all([loadKey(env, appId), loadFolderSettings(env, appId), readManifest(env.DEPLOY_BUCKET, appId), folderExists(env, appId)]);
  if (manifestKind(manifest?.doc ?? {}) === 'linux' || (settings?.controller && settings.controller !== 'S1')) {
    throw new HttpError(422, `${appId} is not an S1 application.`, 'appId');
  }
  return {
    appId, exists, customerId: settings?.customer_id ?? null, publicKey: key?.value.public_key ?? null,
    latest: newestNotWithdrawn(manifest?.doc), releases: s1Entries(manifest?.doc),
  };
}

export class SuiteRelease extends WorkerEntrypoint<Env> {
  /** The application of an App ID: whether it exists, its public key and its releases, newest first. */
  application(appId: string) {
    return guard(() => describe(this.env, s1AppId(appId)));
  }

  /** A new S1 application for a customer, before its first release: only its settings. */
  create(appId: string, customerId: number, actor: SuiteActor) {
    return guard(async () => {
      const id = s1AppId(appId);
      const dist = distributionUrls(this.env.DISTRIBUTION_URLS)[0];
      if (!dist) throw new HttpError(503, 'No distribution host is configured.');
      if ((await folderExists(this.env, id)) || (await deleteUnderWay(this.env, id))) throw new HttpError(409, `${id} already exists.`, 'appId');
      if (!Number.isInteger(customerId) || customerId <= 0) throw new HttpError(422, 'That customer does not exist.', 'customerId');
      await checkCustomer(this.env, customerId);
      const user = userOf(actor);
      const now = new Date().toISOString();
      const settings: FolderSettings = { customer_id: customerId, controller: 'S1', distribution_url: dist, created_at: now, created_by: user.email, updated_at: now, updated_by: user.email };
      if (!(await saveFolderSettings(this.env, id, settings, 'absent'))) throw new HttpError(409, `${id} already exists.`, 'appId');
      await audit(this.env, { action: 'create-folder', app_id: id, actor: user.email, customer_id: customerId, controller: 'S1', distribution_url: dist, via: VIA }).catch((err) => console.error('audit', err));
      return describe(this.env, id);
    });
  }

  /** The first public key of an application. Replacing one is not done from the Suite. */
  attachKey(appId: string, publicKey: string, actor: SuiteActor) {
    return guard(async () => {
      const id = s1AppId(appId);
      if (!(await folderExists(this.env, id))) throw new HttpError(404, `${id} does not exist.`, 'appId');
      let key: string;
      try {
        key = await checkedPublicKey(String(publicKey));
      } catch (err) {
        if (err instanceof KeyFormatError) throw new HttpError(422, err.message, 'publicKey');
        throw err;
      }
      if (await loadKey(this.env, id)) throw new HttpError(409, `The application ${id} has a public key already.`, 'publicKey');
      const user = userOf(actor);
      const stored: StoredKey = { app_id: id, public_key: key, source: 'attached', created_at: new Date().toISOString(), created_by: user.email };
      await saveKey(this.env, id, stored, null);
      await audit(this.env, { action: 'key-attach', app_id: id, actor: user.email, source: 'attached', public_key: key, via: VIA }).catch((err) => console.error('audit', err));
      return describe(this.env, id);
    });
  }

  /**
   * Replace the public key of an application (since 0.18.0): only when `previous` is the key it has now, so the Suite
   * never replaces a key it did not see. The old key is retired as the page retires it (saveKey: keys-retired/), and the
   * audit log says `key-replace`, `via: "suite"`. Releases signed with the old key stay published; a controller that
   * carries the old key takes no release signed with the new one until it is given the new key.
   */
  replaceKey(appId: string, publicKey: string, previous: string, actor: SuiteActor) {
    return guard(async () => {
      const id = s1AppId(appId);
      if (!(await folderExists(this.env, id))) throw new HttpError(404, `${id} does not exist.`, 'appId');
      let key: string;
      try {
        key = await checkedPublicKey(String(publicKey));
      } catch (err) {
        if (err instanceof KeyFormatError) throw new HttpError(422, err.message, 'publicKey');
        throw err;
      }
      const existing = await loadKey(this.env, id);
      if (!existing) throw new HttpError(409, `The application ${id} has no public key yet: attach one.`, 'publicKey');
      if (existing.value.public_key.toUpperCase() !== String(previous).toUpperCase()) {
        throw new HttpError(409, `The public key of ${id} is not the one named as the key to replace. Reload and look again.`, 'publicKey');
      }
      if (existing.value.public_key.toUpperCase() === key.toUpperCase()) throw new HttpError(409, `${id} has this public key already.`, 'publicKey');
      const user = userOf(actor);
      const stored: StoredKey = { app_id: id, public_key: key, source: 'attached', created_at: new Date().toISOString(), created_by: user.email };
      await saveKey(this.env, id, stored, existing);
      await audit(this.env, { action: 'key-replace', app_id: id, actor: user.email, source: 'attached', public_key: key, via: VIA }).catch((err) => console.error('audit', err));
      return describe(this.env, id);
    });
  }

  /**
   * Publish a release: the GOCO container the browser made for this App ID and version, signed
   * with the application's key when it has one. publish() checks it as it checks the page's.
   */
  publish(actor: SuiteActor, fields: { appId: string; version: string; description: string }, container: Uint8Array) {
    return guard(async () => {
      const id = s1AppId(fields.appId);
      if (!(await folderExists(this.env, id))) throw new HttpError(404, `${id} does not exist.`, 'appId');
      const form = new FormData();
      form.set('appId', id);
      form.set('version', versionField(fields.version));
      form.set('description', String(fields.description ?? ''));
      form.set('container', new File([container as Uint8Array<ArrayBuffer>], `${id}.bin`, { type: 'application/octet-stream' }));
      return { result: await publish(this.env, userOf(actor), form, { via: VIA }) };
    });
  }

  /**
   * Withdraw a release (`true`: no client offers or installs it) or restore it (`false`), as the
   * page does: setWithdrawn() of src/policy.ts. Never the only release that is not withdrawn;
   * `latest` becomes the newest release that is not withdrawn; one write of the manifest, only over
   * the one that was read, every field it does not know kept. Answers the application as it is now.
   */
  withdraw(appId: string, version: string, withdrawn: boolean, actor: SuiteActor) {
    return guard(async () => {
      const id = s1AppId(appId);
      if (typeof withdrawn !== 'boolean') throw new HttpError(400, 'Say whether the release is withdrawn (true) or restored (false).', 'withdrawn');
      // An App ID nobody made, and one that is not S1, are refused as by the other methods.
      if (!(await describe(this.env, id)).exists) throw new HttpError(404, `${id} does not exist.`, 'appId');
      await setWithdrawn(this.env, userOf(actor), id, version, withdrawn, { via: VIA });
      return describe(this.env, id);
    });
  }
}
