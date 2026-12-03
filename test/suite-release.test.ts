// The entrypoint SuiteRelease: what the GOcontroll Suite reaches of Deploy (its station Release).

import { createExecutionContext, env } from 'cloudflare:test';
import { describe, expect, test } from 'vitest';
import { generateKeyPair, signerFor } from '../public/js/signing.js';
import type { Env } from '../src/env';
import { buildHeader, concat, fromHex } from '../src/goco';
import { SuiteRelease } from '../src/suite-release';
import { appId, call, customer, ok, putManifest, spyBucket, unsignedContainer, zlibPayload } from './helpers';

const ACTOR = { email: 'John.Doe@GOcontroll.com', name: 'John Doe' };
const suite = (overrides: Record<string, unknown> = {}) => new SuiteRelease(createExecutionContext(), { ...env, ...overrides } as Env);
const TECH = 'https://deploy.gocontroll.tech';

/** A manifest with three releases, a field Deploy does not know, and an entry field it does not know. */
function threeReleases(id: string) {
  return {
    application_id: id, latest: '1.0.10', note: { keep: 'me' },
    binaries: {
      '1.0.8': { url: `${TECH}/${id}/${id}-1.0.8.bin?v=0000000000000008`, release_date: '2026-11-08', description: 'Eight', extra: 1 },
      '1.0.9': { url: `${TECH}/${id}/${id}-1.0.9.bin?v=0000000000000009`, release_date: '2026-11-09', description: 'Nine' },
      '1.0.10': { url: `${TECH}/${id}/${id}-1.0.10.bin?v=0000000000000010`, release_date: '2026-11-10', description: 'Ten' },
    },
  };
}

const manifestOf = async (id: string) => JSON.parse(await (await env.DEPLOY_BUCKET.get(`${id}/manifest.json`))!.text());
const policyLog = async (id: string) => (await auditOf(id)).filter((e) => e.action === 'withdraw' || e.action === 'restore');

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

  test('a public key is replaced only over the key that is named as the one to replace; the old one is retired (since 0.18.0)', async () => {
    const api = suite();
    const id = appId('S');
    await api.create(id, await customer('Suite rotator'), ACTOR);
    const first = await generateKeyPair();
    const second = await generateKeyPair();
    expect(await api.replaceKey(id, second.publicHex, first.publicHex, ACTOR)).toMatchObject({ ok: false, status: 409, field: 'publicKey' }); // nothing to replace yet
    await api.attachKey(id, first.publicHex, ACTOR);
    expect(await api.replaceKey(id, second.publicHex, second.publicHex, ACTOR)).toMatchObject({ ok: false, status: 409 }); // not the key it has
    expect(await api.replaceKey(id, 'nonsense', first.publicHex, ACTOR)).toMatchObject({ ok: false, status: 422, field: 'publicKey' });
    expect(await api.replaceKey(id, first.publicHex, first.publicHex, ACTOR)).toMatchObject({ ok: false, status: 409 }); // the same key
    expect(await api.replaceKey(appId('S'), second.publicHex, first.publicHex, ACTOR)).toMatchObject({ ok: false, status: 404 });
    expect(await api.replaceKey(id, second.publicHex, first.publicHex.toLowerCase(), ACTOR)).toMatchObject({ ok: true, publicKey: second.publicHex });
    expect((await auditOf(id)).at(-1)).toMatchObject({ action: 'key-replace', public_key: second.publicHex, via: 'suite' });
    const retired = await env.STATE.list({ prefix: `keys-retired/${id}/` });
    expect(retired.objects).toHaveLength(1);
    expect(await (await env.STATE.get(retired.objects[0].key))!.json()).toMatchObject({ public_key: first.publicHex, retired_by: ACTOR.email.toLowerCase() });
    // A container signed with the old key is refused from now on.
    const { container } = await signedContainer(id, '3.0.0', first);
    expect((await api.publish(ACTOR, { appId: id, version: '3.0.0', description: 'Old key' }, container)).ok).toBe(false);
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

describe('SuiteRelease.withdraw: by the rules of the page (setWithdrawn)', () => {
  test('withdrawing latest moves latest to the newest that is not withdrawn; restoring moves it back; unknown fields stay; the log names the Suite', async () => {
    const api = suite();
    const id = appId('S');
    const old = threeReleases(id);
    await putManifest(id, old);

    const out = await api.withdraw(id, '1.0.10', true, ACTOR);
    expect(out).toMatchObject({ ok: true, appId: id, exists: true, latest: '1.0.9' });
    expect(out.ok && out.releases.map((r) => [r.version, r.withdrawn])).toEqual([['1.0.10', true], ['1.0.9', false], ['1.0.8', false]]);
    // One field changed in the entry, latest moved; everything else as it was, in its place.
    const doc = await manifestOf(id);
    expect(doc).toEqual({ ...old, latest: '1.0.9', binaries: { ...old.binaries, '1.0.10': { ...old.binaries['1.0.10'], withdrawn: true } } });
    expect(Object.keys(doc)).toEqual(['application_id', 'latest', 'note', 'binaries']);
    const [withdrawn] = await policyLog(id);
    expect(withdrawn).toMatchObject({
      action: 'withdraw', app_id: id, version: '1.0.10', actor: 'john.doe@gocontroll.com', latest: '1.0.9', previous_latest: '1.0.10',
      previous_manifest: old, via: 'suite',
    });
    // The page sees what the Suite did.
    expect(await ok('GET', `/api/folders/${id}`)).toMatchObject({ latest: '1.0.9', manifestLatest: null });

    // Restored: the flag is gone (not false), latest is back, the manifest is as it was.
    expect(await api.withdraw(id, '1.0.10', false, ACTOR)).toMatchObject({ ok: true, latest: '1.0.10', releases: [{ version: '1.0.10', withdrawn: false }, {}, {}] });
    expect(await manifestOf(id)).toEqual(old);
    expect((await policyLog(id)).find((e) => e.action === 'restore')).toMatchObject({
      version: '1.0.10', actor: 'john.doe@gocontroll.com', latest: '1.0.10', previous_latest: '1.0.9', via: 'suite',
    });

    // Withdrawing an older release leaves latest where it is.
    expect(await api.withdraw(id, '1.0.9', true, ACTOR)).toMatchObject({ ok: true, latest: '1.0.10' });
    expect((await manifestOf(id)).latest).toBe('1.0.10');
  });

  test('the only release that is not withdrawn stays; an unknown version and a wrong flag are refused; nothing is written', async () => {
    const api = suite();
    const id = appId('S');
    const one = {
      application_id: id, latest: '1.0.1',
      binaries: {
        '1.0.0': { url: `${TECH}/${id}/${id}-1.0.0.bin`, release_date: '', description: 'Old', withdrawn: true },
        '1.0.1': { url: `${TECH}/${id}/${id}-1.0.1.bin`, release_date: '', description: 'New' },
      },
    };
    await putManifest(id, one);
    expect(await api.withdraw(id, '1.0.1', true, ACTOR)).toEqual({
      ok: false, status: 422, field: 'version',
      error: `1.0.1 is the only release of ${id} that is not withdrawn: withdrawn, nothing would be left to install. Publish a release, or restore one, first.`,
    });
    expect(await api.withdraw(id, '1.0.7', true, ACTOR)).toEqual({ ok: false, status: 404, error: `${id} has no release 1.0.7.`, field: 'version' });
    expect(await api.withdraw(id, '1.0.1', false, ACTOR)).toEqual({ ok: false, status: 422, error: '1.0.1 is not withdrawn.', field: 'version' });
    expect(await api.withdraw(id, '1.0.0', true, ACTOR)).toEqual({ ok: false, status: 422, error: '1.0.0 is withdrawn already.', field: 'version' });
    expect(await api.withdraw(id, 'latest', true, ACTOR)).toMatchObject({ ok: false, status: 400, field: 'version' });
    expect(await api.withdraw(id, '1.0.1', 'yes' as unknown as boolean, ACTOR)).toMatchObject({ ok: false, status: 400, field: 'withdrawn' });
    expect(await manifestOf(id)).toEqual(one);
    expect(await policyLog(id)).toEqual([]);

    // Restoring the older one makes it installable again; latest stays on the newest.
    expect(await api.withdraw(id, '1.0.0', false, ACTOR)).toMatchObject({ ok: true, latest: '1.0.1', releases: [{ version: '1.0.1', withdrawn: false }, { version: '1.0.0', withdrawn: false }] });
  });

  test('refused as by the other methods: an App ID nobody made, one without a release yet, a Linux application', async () => {
    const api = suite();
    const nobody = appId('S');
    expect(await api.withdraw(nobody, '1.0.0', true, ACTOR)).toEqual({ ok: false, status: 404, error: `${nobody} does not exist.`, field: 'appId' });
    expect(await api.withdraw('not an app id', '1.0.0', true, ACTOR)).toMatchObject({ ok: false, status: 400, field: 'appId' });

    const made = appId('S');
    await api.create(made, await customer('Suite withdrawer'), ACTOR);
    expect(await api.withdraw(made, '1.0.0', true, ACTOR)).toEqual({ ok: false, status: 404, error: `${made} has no releases yet: publish one first.`, field: null });

    const linux = `linux-${crypto.randomUUID().slice(0, 8)}`;
    const linuxDoc = { app_id: linux, latest_version: '1.0.0', versions: [{ version: '1.0.0', tarball: 'v1.0.0/update.tar.gz' }] };
    await putManifest(linux, linuxDoc);
    expect(await api.withdraw(linux, '1.0.0', true, ACTOR)).toEqual({ ok: false, status: 422, error: `${linux} is not an S1 application.`, field: 'appId' });
    expect(await manifestOf(linux)).toEqual(linuxDoc);
    expect(await policyLog(linux)).toEqual([]);
  });

  test('someone else writing the manifest meanwhile: 409, their manifest stays, nothing is logged', async () => {
    const id = appId('S');
    await putManifest(id, threeReleases(id));
    const theirs = { application_id: id, latest: '9.9.9', binaries: {} };
    const racing = spyBucket(env.DEPLOY_BUCKET, async (method, args, target) => {
      if (method === 'put' && String(args[0]).endsWith('/manifest.json')) await target.put(args[0], JSON.stringify(theirs));
    });
    expect(await suite({ DEPLOY_BUCKET: racing }).withdraw(id, '1.0.9', true, ACTOR)).toEqual({
      ok: false, status: 409, error: `Someone else changed the manifest of ${id} a moment ago. Reload the page and try again.`, field: null,
    });
    expect(await manifestOf(id)).toEqual(theirs);
    expect(await policyLog(id)).toEqual([]);
  });
});
