// Moving an S1 application to another distribution host (PUT /api/folders/:appId/distribution,
// src/distribution.ts; cloud-r2-distribution.md §2.1, step 2). Since 2026-12-04 (the owner) the bucket
// has one host, deploy.gocontroll.tech (DISTRIBUTION_URLS); deploy.gocontroll.com, the R2 custom domain
// removed that day (RETIRED_DISTRIBUTION_URLS), is still read and moved away from, never written to.

import { env } from 'cloudflare:test';
import { describe, expect, test } from 'vitest';
import { saveFolderSettings } from '../src/state';
import { appId, call, controller, ok, putManifest, spyBucket, unsignedContainer, upload, zlibPayload } from './helpers';

const COM = 'https://deploy.gocontroll.com';
const TECH = 'https://deploy.gocontroll.tech';
/** A second distribution URL next to .tech, for a move between two hosts that both serve the bucket. */
const SECOND = 'https://second.example';
const TWO_HOSTS = { DISTRIBUTION_URLS: `${TECH},${SECOND}` };

const move = (id: string, distributionUrl: string, envOverrides: Record<string, unknown> = {}) =>
  call('PUT', `/api/folders/${id}/distribution`, { distributionUrl }, envOverrides);

async function manifestDoc(id: string) {
  return JSON.parse(await (await env.DEPLOY_BUCKET.get(`${id}/manifest.json`))!.text());
}

async function release(id: string, version: string, envOverrides: Record<string, unknown> = {}) {
  const { payload, rawSize } = await zlibPayload(`image ${id} ${version} `.repeat(30));
  return upload('/api/releases', { appId: id, version, description: `Release ${version}`, replace: '0', payload, rawSize: String(rawSize) }, envOverrides);
}

const logsOf = async (id: string) => (await env.STATE.list({ prefix: 'log/' })).objects.filter((o) => o.key.endsWith(`-${id}-distribution.json`));

describe('the hosts of the bucket', () => {
  test('deploy.gocontroll.tech is the only distribution URL; deploy.gocontroll.com is retired (wrangler.toml)', async () => {
    expect(env.DISTRIBUTION_URLS).toBe(TECH);
    expect(env.RETIRED_DISTRIBUTION_URLS).toBe(COM);
    expect((await ok('GET', '/api/overview')).distributionUrls).toEqual([TECH]);
  });
});

describe('PUT /api/folders/:appId/distribution', () => {
  test('a manifest on the retired deploy.gocontroll.com: read as ever, no release into it, moved to .tech in one go (path, ?v= and other fields stay), never back', async () => {
    const id = appId('H');
    const old = {
      application_id: id, latest: '0.0.2', note: { keep: 'me' },
      binaries: {
        '0.0.1': { url: `${COM}/${id}/${id}-0.0.1.bin`, release_date: '2026-01-01', description: 'One', extra: 1 },
        '0.0.2': { url: `${COM}/${id}/${id}-0.0.2.bin?v=0123456789abcdef`, release_date: '2026-02-01', description: 'Two' },
      },
    };
    await putManifest(id, old);
    await env.DEPLOY_BUCKET.put(`${id}/${id}-0.0.2.bin`, await unsignedContainer(id, '0.0.2'));
    await controller({ app_id: id, app_version: '0.0.2', distribution_url: COM });

    // Read as ever: the binary on the retired host is the bucket's object, its header is read.
    const before = await ok('GET', `/api/folders/${id}`);
    expect(before).toMatchObject({ distributionUrl: COM, mixedHosts: false, distributionUrls: [TECH], otherObjects: [] });
    expect(before.releases[0]).toMatchObject({ version: '0.0.2', objectKey: `${id}/${id}-0.0.2.bin`, headerError: null, header: { appId: id, version: '0.0.2' } });
    expect(before.releases[1]).toMatchObject({ version: '0.0.1', objectKey: `${id}/${id}-0.0.1.bin`, headerError: 'The binary is not in the bucket.' });

    // No release goes into it: the page and the error say to move it first. Nothing written.
    const refused = await release(id, '0.0.3');
    expect(refused.status).toBe(422);
    expect(refused.body.error).toContain(`names ${COM}, which is not one of this bucket’s distribution URLs (${TECH}). Move ${id} to ${TECH} with Change…`);
    expect(await env.DEPLOY_BUCKET.head(`${id}/${id}-0.0.3.bin`)).toBeNull();
    expect(await manifestDoc(id)).toEqual(old);

    expect(await ok('PUT', `/api/folders/${id}/distribution`, { distributionUrl: `${TECH}/` })).toEqual({ appId: id, distributionUrl: TECH, previous: COM, moved: 2 });
    const doc = await manifestDoc(id);
    expect(doc).toEqual({
      ...old,
      binaries: {
        '0.0.1': { ...old.binaries['0.0.1'], url: `${TECH}/${id}/${id}-0.0.1.bin` },
        '0.0.2': { ...old.binaries['0.0.2'], url: `${TECH}/${id}/${id}-0.0.2.bin?v=0123456789abcdef` },
      },
    });

    // The way back is in the log.
    const log = await logsOf(id);
    expect(log.length).toBe(1);
    const entry = JSON.parse(await (await env.STATE.get(log[0].key))!.text());
    expect(entry).toMatchObject({ action: 'distribution', actor: 'jane.doe@gocontroll.com', from: COM, to: TECH, moved: 2, previous_manifest: old });

    const detail = await ok('GET', `/api/folders/${id}`);
    expect(detail).toMatchObject({ distributionUrl: TECH, mixedHosts: false, distributionUrls: [TECH] });
    expect(detail.controllers.hosts).toEqual([{ url: COM, count: 1 }]);

    const next = await release(id, '0.0.3');
    expect(next.status, JSON.stringify(next.body)).toBe(200);
    expect(next.body.binaryUrl.startsWith(`${TECH}/${id}/`)).toBe(true);

    // Never back to the retired host.
    const back = await move(id, COM);
    expect([back.status, back.body.field]).toEqual([422, 'distributionUrl']);
    expect(Object.values((await manifestDoc(id)).binaries).every((b: any) => b.url.startsWith(`${TECH}/`))).toBe(true);
    expect((await logsOf(id)).length).toBe(1);
  });

  test('between two distribution URLs (DISTRIBUTION_URLS with two hosts): there and back the same way', async () => {
    const id = appId('H');
    await putManifest(id, { application_id: id, latest: '1.0.0', binaries: { '1.0.0': { url: `${TECH}/${id}/${id}-1.0.0.bin`, release_date: '', description: '' } } });
    expect(await ok('PUT', `/api/folders/${id}/distribution`, { distributionUrl: SECOND }, 200, TWO_HOSTS)).toEqual({ appId: id, distributionUrl: SECOND, previous: TECH, moved: 1 });
    expect((await manifestDoc(id)).binaries['1.0.0'].url).toBe(`${SECOND}/${id}/${id}-1.0.0.bin`);
    const next = await release(id, '1.0.1', TWO_HOSTS);
    expect(next.body.binaryUrl.startsWith(`${SECOND}/${id}/`)).toBe(true);
    expect((await ok('PUT', `/api/folders/${id}/distribution`, { distributionUrl: TECH }, 200, TWO_HOSTS)).moved).toBe(2);
    expect(Object.values((await manifestDoc(id)).binaries).every((b: any) => b.url.startsWith(`${TECH}/`))).toBe(true);
  });

  test('withdrawn stays and min_version goes (cloud-r2-distribution.md §3); a latest left on a withdrawn release becomes the newest that is not', async () => {
    const id = appId('H');
    const old = {
      application_id: id, latest: '2.0.0', min_version: '1.0.0',
      binaries: {
        '1.0.0': { url: `${COM}/${id}/${id}-1.0.0.bin`, release_date: '', description: 'One' },
        '1.1.0': { url: `${COM}/${id}/${id}-1.1.0.bin`, release_date: '', description: 'One one', withdrawn: true },
        '1.2.0': { url: `${COM}/${id}/${id}-1.2.0.bin`, release_date: '', description: 'One two' },
        '2.0.0': { url: `${COM}/${id}/${id}-2.0.0.bin`, release_date: '', description: 'Two', withdrawn: true },
      },
    };
    await putManifest(id, old);
    expect((await ok('PUT', `/api/folders/${id}/distribution`, { distributionUrl: TECH })).moved).toBe(4);
    const doc = await manifestDoc(id);
    const { min_version: _gone, ...kept } = old;
    expect(doc).toEqual({
      ...kept, latest: '1.2.0',
      binaries: Object.fromEntries(Object.entries(old.binaries).map(([v, e]) => [v, { ...e, url: e.url.replace(COM, TECH) }])),
    });
    const [log] = await logsOf(id);
    expect(JSON.parse(await (await env.STATE.get(log.key))!.text())).toMatchObject({ latest: '1.2.0', previous_latest: '2.0.0', previous_manifest: old });
  });

  test('a manifest with two hosts ends up on one', async () => {
    const id = appId('H');
    await putManifest(id, {
      application_id: id, latest: '1.0.1',
      binaries: {
        '1.0.0': { url: `${TECH}/${id}/${id}-1.0.0.bin`, release_date: '', description: '' },
        '1.0.1': { url: `${COM}/${id}/${id}-1.0.1.bin`, release_date: '', description: '' },
      },
    });
    expect((await ok('GET', `/api/folders/${id}`)).mixedHosts).toBe(true);
    expect((await ok('PUT', `/api/folders/${id}/distribution`, { distributionUrl: TECH })).moved).toBe(1);
    expect(await ok('GET', `/api/folders/${id}`)).toMatchObject({ distributionUrl: TECH, mixedHosts: false });
  });

  test('refused: the host it is on, the retired host, a host outside DISTRIBUTION_URLS, a URL outside the bucket, a Linux folder; nothing written', async () => {
    const id = appId('H');
    await putManifest(id, { application_id: id, latest: '1.0.0', binaries: { '1.0.0': { url: `${TECH}/${id}/${id}-1.0.0.bin`, release_date: '', description: '' } } });
    const same = await move(id, TECH);
    expect([same.status, same.body.field]).toEqual([422, 'distributionUrl']);
    const retired = await move(id, COM);
    expect([retired.status, retired.body.field]).toEqual([422, 'distributionUrl']);
    const evil = await move(id, 'https://evil.example');
    expect([evil.status, evil.body.field]).toEqual([422, 'distributionUrl']);

    const outside = appId('H');
    const foreign = { application_id: outside, latest: '1.0.0', binaries: { '1.0.0': { url: `https://elsewhere.example/${outside}/a.bin`, release_date: '', description: '' } } };
    await putManifest(outside, foreign);
    expect((await move(outside, TECH)).status).toBe(422);
    expect(await manifestDoc(outside)).toEqual(foreign);

    const linux = appId('L');
    await ok('POST', '/api/folders', { appId: linux.toLowerCase(), customerId: null, controller: 'M1' }, 201);
    expect((await move(linux.toLowerCase(), TECH)).status).toBe(422);

    expect((await move(appId('X'), TECH)).status).toBe(404);
    expect(await logsOf(id)).toEqual([]);
  });

  test('a folder without releases made on deploy.gocontroll.com (before 2026-12-04): no first release there; moved, it takes .tech', async () => {
    const id = appId('H');
    const now = new Date().toISOString();
    await saveFolderSettings(env, id, { customer_id: null, controller: 'S1', distribution_url: COM, created_at: now, created_by: 'jane.doe@gocontroll.com', updated_at: now, updated_by: 'jane.doe@gocontroll.com' }, 'absent');
    expect((await ok('GET', `/api/folders/${id}`)).distributionUrl).toBe(COM);
    expect((await ok('GET', '/api/overview')).folders.find((f: any) => f.appId === id)).toMatchObject({ kind: 's1', distributionUrl: COM });

    const refused = await release(id, '1.0.0');
    expect(refused.status).toBe(422);
    expect(refused.body.error).toContain(`${id} is set to ${COM}, which is not one of this bucket’s distribution URLs (${TECH}). Move ${id} to ${TECH} with Change…`);
    expect((await env.DEPLOY_BUCKET.list({ prefix: `${id}/` })).objects).toEqual([]);

    expect(await ok('PUT', `/api/folders/${id}/distribution`, { distributionUrl: TECH })).toEqual({ appId: id, distributionUrl: TECH, previous: COM, moved: 0 });
    expect((await ok('GET', `/api/folders/${id}`)).distributionUrl).toBe(TECH);
    const first = await release(id, '1.0.0');
    expect(first.body.binaryUrl.startsWith(`${TECH}/${id}/`)).toBe(true);
  });

  test('someone else writing the manifest meanwhile: 409, their manifest stays', async () => {
    const id = appId('H');
    await putManifest(id, { application_id: id, latest: '1.0.0', binaries: { '1.0.0': { url: `${COM}/${id}/${id}-1.0.0.bin`, release_date: '', description: '' } } });
    const theirs = { application_id: id, latest: '9.9.9', binaries: {} };
    const racing = spyBucket(env.DEPLOY_BUCKET, async (method, args, target) => {
      if (method === 'put' && String(args[0]).endsWith('/manifest.json')) await target.put(args[0], JSON.stringify(theirs));
    });
    expect((await move(id, TECH, { DEPLOY_BUCKET: racing })).status).toBe(409);
    expect(await manifestDoc(id)).toEqual(theirs);
  });
});
