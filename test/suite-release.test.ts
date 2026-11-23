// The entrypoint SuiteRelease: what the GOcontroll Suite reaches of Deploy (its station Release).

import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, test } from 'vitest';
import { generateKeyPair, signerFor } from '../public/js/signing.js';
import type { Env } from '../src/env';
import { buildHeader, concat, fromHex } from '../src/goco';
import { SuiteRelease } from '../src/suite-release';
import { appId, call, customer, putManifest, unsignedContainer, zlibPayload } from './helpers';

const ACTOR = { email: 'John.Doe@GOcontroll.com', name: 'John Doe' };
const suite = () => new SuiteRelease(createExecutionContext(), env as Env);

/** A container for `id`, signed with a new pair or with the pair given. */
async function signedContainer(id: string, version: string, pair?: { privatePem: string; publicHex: string }) {
  const keys = pair ?? await generateKeyPair();
  const { payload, rawSize } = await zlibPayload(`image ${id} ${version} `.repeat(30));
  const signer = { privateKey: await signerFor(keys.privatePem, keys.publicHex, id), publicKey: fromHex(keys.publicHex) };
  return { container: concat(await buildHeader({ appId: id, version, payload, rawSize, signer }), payload), keys };
}

async function auditOf(id: string): Promise<any[]> {
  const { objects } = await env.STATE.list({ prefix: 'log/' });
  const all = await Promise.all(objects.filter((o) => o.key.includes(`-${id}-`)).map(async (o) => JSON.parse(await (await env.STATE.get(o.key))!.text())));
  return all.sort((a, b) => (a.at < b.at ? -1 : 1));
}

describe('SuiteRelease', () => {
  test('an App ID is made for a customer, once, and shows as an S1 application without key or release', async () => {
    const api = suite();
    const id = appId('S');
    const cu = await customer('Suite customer');
    expect(await api.application(id)).toMatchObject({ ok: true, appId: id, exists: false, publicKey: null, releases: [] });
    const made = await api.create(id, cu, ACTOR);
    expect(made).toMatchObject({ ok: true, appId: id, exists: true, customerId: cu, publicKey: null, latest: null, releases: [] });
    expect(await api.create(id, cu, ACTOR)).toMatchObject({ ok: false, status: 409, field: 'appId' });
    expect(await api.create(appId('S'), 999_999, ACTOR)).toMatchObject({ ok: false, status: 422, field: 'customerId' });
    expect(await api.create('not an app id', cu, ACTOR)).toMatchObject({ ok: false, status: 400 });
    expect((await auditOf(id))[0]).toMatchObject({ action: 'create-folder', actor: 'john.doe@gocontroll.com', customer_id: cu, controller: 'S1', via: 'suite' });
    // The page sees it as its own.
    expect((await call('GET', `/api/folders/${id}`)).status).toBe(200);
  });

  test('a release is published as the page publishes it, and the log names the Suite', async () => {
    const api = suite();
    const id = appId('S');
    await api.create(id, await customer('Suite publisher'), ACTOR);
    const first = await api.publish(ACTOR, { appId: id, version: '1.0.0', description: 'First' }, await unsignedContainer(id, '1.0.0'));
    expect(first).toMatchObject({ ok: true, result: { version: '1.0.0', latest: '1.0.0', signed: false, replaced: false } });
    const manifest = JSON.parse(await (await env.DEPLOY_BUCKET.get(`${id}/manifest.json`))!.text());
    expect(manifest).toMatchObject({ application_id: id, latest: '1.0.0', binaries: { '1.0.0': { description: 'First' } } });
    expect(await env.DEPLOY_BUCKET.head(`${id}/${id}-1.0.0.bin`)).not.toBeNull();
    expect((await auditOf(id)).at(-1)).toMatchObject({ action: 'publish', version: '1.0.0', actor: 'john.doe@gocontroll.com', signed: false, via: 'suite' });
    expect(await api.application(id)).toMatchObject({ ok: true, latest: '1.0.0', releases: [{ version: '1.0.0', description: 'First', withdrawn: false }] });

    // The same checks as the page: a description, a version once, the container's own App ID and version.
    expect(await api.publish(ACTOR, { appId: id, version: '1.0.1', description: ' ' }, await unsignedContainer(id, '1.0.1'))).toMatchObject({ ok: false, status: 400, field: 'description' });
    expect(await api.publish(ACTOR, { appId: id, version: '1.0.0', description: 'Again' }, await unsignedContainer(id, '1.0.0'))).toMatchObject({ ok: false, status: 409 });
    expect((await api.publish(ACTOR, { appId: id, version: '1.0.2', description: 'Other' }, await unsignedContainer(id, '9.9.9'))).ok).toBe(false);
    expect((await api.publish(ACTOR, { appId: id, version: '1.0.2', description: 'Not a container' }, new Uint8Array(300))).ok).toBe(false);
    expect(await api.publish(ACTOR, { appId: appId('S'), version: '1.0.0', description: 'Nowhere' }, await unsignedContainer(id, '1.0.0'))).toMatchObject({ ok: false, status: 404 });
  });

  test('with a public key only a container signed with that key is published; the key is attached once', async () => {
    const api = suite();
    const id = appId('S');
    await api.create(id, await customer('Suite signer'), ACTOR);
    const { container, keys } = await signedContainer(id, '2.0.0');
    expect(await api.attachKey(id, 'nonsense', ACTOR)).toMatchObject({ ok: false, status: 422, field: 'publicKey' });
    expect(await api.attachKey(appId('S'), keys.publicHex, ACTOR)).toMatchObject({ ok: false, status: 404 });
    expect(await api.attachKey(id, keys.publicHex, ACTOR)).toMatchObject({ ok: true, publicKey: keys.publicHex });
    expect(await api.attachKey(id, (await generateKeyPair()).publicHex, ACTOR)).toMatchObject({ ok: false, status: 409 });
    expect((await auditOf(id)).at(-1)).toMatchObject({ action: 'key-attach', public_key: keys.publicHex, via: 'suite' });

    expect((await api.publish(ACTOR, { appId: id, version: '2.0.0', description: 'Unsigned' }, await unsignedContainer(id, '2.0.0'))).ok).toBe(false);
    expect((await api.publish(ACTOR, { appId: id, version: '2.0.0', description: 'Other key' }, (await signedContainer(id, '2.0.0')).container)).ok).toBe(false);
    expect(await env.DEPLOY_BUCKET.head(`${id}/manifest.json`)).toBeNull(); // nothing was written
    expect(await api.publish(ACTOR, { appId: id, version: '2.0.0', description: 'Signed' }, container)).toMatchObject({ ok: true, result: { version: '2.0.0', signed: true } });
  });

  test('only S1 applications', async () => {
    const api = suite();
    const id = `linux-${crypto.randomUUID().slice(0, 8)}`;
    await putManifest(id, { app_id: id, latest_version: '1.0.0', versions: [{ version: '1.0.0', tarball: `${id}-1.0.0.tar.gz` }] });
    expect((await api.application(id)).ok).toBe(false);
    expect((await api.publish(ACTOR, { appId: id, version: '1.0.0', description: 'No' }, new Uint8Array(100))).ok).toBe(false);
  });
});
