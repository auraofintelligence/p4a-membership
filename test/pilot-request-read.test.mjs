import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import worker from '../src/pilot-worker.mjs';
import { emptyState } from '../src/domain.mjs';
import { createShowcaseState } from '../src/webmaster-preview.mjs';

globalThis.crypto ??= webcrypto;
const origin = 'https://pilot-read-test.example.invalid';
const issuer = 'https://pilot-read-test.cloudflareaccess.com';
const owner = { id: 'pilot-organiser', name: 'Fictional request owner', role: 'organiser' };
function ownerState() {
  const state = emptyState();
  state.people.push({ ...owner });
  return state;
}

function database(initial = ownerState()) {
  const db = { state: structuredClone(initial), reads: 0, writes: 0, failRead: false, beforeWrite: null };
  db.prepare = sql => ({
    values: [],
    bind(...values) { this.values = values; return this; },
    async first() {
      assert.match(sql, /^SELECT revision, snapshot_json, data_mode/);
      db.reads++;
      if (db.failRead) throw new Error('Fictional D1 failure');
      return { revision: db.state.revision, snapshot_json: JSON.stringify(db.state), data_mode: 'private' };
    },
    async run() {
      assert.match(sql, /^UPDATE p4a_private_pilot_snapshot/);
      if (db.beforeWrite) { const action = db.beforeWrite; db.beforeWrite = null; action(db.state); }
      const [nextRevision, payload, expectedRevision] = this.values;
      if (db.state.revision !== expectedRevision) return { success: true, meta: { changes: 0 } };
      db.state = JSON.parse(payload);
      assert.equal(db.state.revision, nextRevision);
      db.writes++;
      return { success: true, meta: { changes: 1 } };
    },
  });
  return db;
}

function privateHeaders(response) {
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
}

test('pilot API uses one fresh authorised snapshot without weakening other request boundaries', async t => {
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  const keys = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
  const jwk = { ...await crypto.subtle.exportKey('jwk', keys.publicKey), kid: 'pilot-request-read-key', alg: 'RS256', use: 'sig' };
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const sign = async (changes = {}) => {
    const claims = { iss: issuer, aud: ['pilot-request-read'], type: 'app', sub: 'owner-subject', email: 'owner@example.invalid', exp: Math.floor(Date.now() / 1000) + 300, ...changes };
    const text = encode({ alg: 'RS256', kid: jwk.kid }) + '.' + encode(claims);
    const signature = await crypto.subtle.sign(algorithm.name, keys.privateKey, new TextEncoder().encode(text));
    return text + '.' + Buffer.from(signature).toString('base64url');
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.equal(url, issuer + '/cdn-cgi/access/certs');
    return Response.json({ keys: [jwk] });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const ownerToken = await sign();
  function setup(initial, extra = {}) {
    const db = database(initial);
    const env = { ACCESS_ISSUER: issuer, ACCESS_AUD: 'pilot-request-read', PILOT_MODE: 'private', PILOT_ORGANISER_EMAILS: '["owner@example.invalid","alias@example.invalid"]', PILOT_ORGANISER_NAME: owner.name, PILOT_DB: db, ASSETS: { fetch: async () => new Response('Static fixture') }, ...extra };
    const call = async (path, { token = ownerToken, body, method = body ? 'POST' : 'GET', requestOrigin = origin } = {}) => {
      const headers = token ? { 'Cf-Access-Jwt-Assertion': token } : {};
      if (body) Object.assign(headers, { 'Content-Type': 'application/json', Origin: requestOrigin });
      return worker.fetch(new Request(origin + path, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }), env);
    };
    return { db, env, call };
  }

  await t.test('verified owner opens the 001 dashboard and dedicated favicon on both supported entries',async()=>{
    const {env}=setup(undefined,{ASSETS:{fetch:async request=>new Response(new URL(request.url).pathname)}});
    for(const [url,asset] of [
      ['https://localcms001.p4a.xyz/','/room001/'],['https://members.p4a.xyz/001','/room001/'],
      ['https://localcms001.p4a.xyz/favicon.ico','/room001/mark.svg'],['https://members.p4a.xyz/','/']
    ]){
      const response=await worker.fetch(new Request(url,{headers:{'Cf-Access-Jwt-Assertion':ownerToken}}),env);
      assert.equal(response.status,200);assert.equal(await response.text(),asset);privateHeaders(response);
    }
  });

  await t.test('counted API reads fall from two to one, while assets and intake keep their one-read preflight', async () => {
    const { db, call } = setup();
    for (const path of ['/api/bootstrap', '/api/public', '/api/gamify', '/api/export', '/api/access', '/api/access/preview?role=member&view=workspace']) {
      db.reads = 0;
      const response = await call(path);
      assert.equal(response.status, 200, path);
      assert.equal(db.reads, 1, path);
      privateHeaders(response);
      if (path.includes('/preview')) {
        const preview = await response.json();
        assert.equal(preview.readOnly, true);
        assert.equal(preview.fictional, true);
        assert.equal(JSON.stringify(preview).includes(owner.name), false);
      }
    }
    for (const path of ['/', '/app.mjs', '/styles.css']) {
      db.reads = 0;
      const response = await call(path);
      assert.equal(response.status, 200);
      assert.equal(db.reads, 1);
      privateHeaders(response);
    }
    db.reads = 0;
    assert.equal((await call('/api/applications')).status, 503, 'Missing application binding remains closed');
    assert.equal(db.reads, 1);
    db.reads = 0;
    assert.equal((await call('/api/demo/session', { body: { role: 'member' } })).status, 404);
    assert.equal(db.reads, 1);
    assert.equal(db.writes, 0);
  });

  await t.test('missing or invalid JWT and uninvited accounts stay denied before D1', async () => {
    const { db, call } = setup();
    const tokens = [null, 'forged', await sign({ exp: 1 }), await sign({ aud: ['different'] }), await sign({ iss: 'https://different.cloudflareaccess.com' }), await sign({ email: 'uninvited@example.invalid' })];
    for (const token of tokens) {
      for (const path of ['/', '/api/bootstrap', '/api/public', '/api/gamify']) {
        const response = await call(path, { token });
        assert.equal(response.status, 401);
        privateHeaders(response);
      }
    }
    assert.equal(db.reads, 0);
  });

  await t.test('disabled or migrated owner cannot use legacy email aliases, including early public projections', async () => {
    const { db, call } = setup();
    assert.equal((await call('/api/bootstrap')).status, 200);
    db.state.accessControl = { version: 1, accounts: [{ id: 'migrated-owner', personId: owner.id, identities: [{ issuer, subject: 'owner-subject' }], status: 'disabled' }], grants: [], reservations: [], audit: [], receipts: [] };
    const alias = await sign({ sub: 'alias-subject', email: 'alias@example.invalid' });
    for (const token of [ownerToken, alias]) {
      for (const path of ['/', '/app.mjs', '/api/bootstrap', '/api/public', '/api/gamify', '/api/access/preview?role=member&view=workspace', '/api/applications']) {
        db.reads = 0;
        const response = await call(path, { token });
        assert.equal(response.status, 401, path);
        assert.deepEqual(await response.json(), { error: 'Sign in with an authorised account.' });
        assert.equal(db.reads, 1);
        privateHeaders(response);
      }
    }
  });

  await t.test('scoped projections and commands respect current grants, expiry and account revocation', async () => {
    const initial = createShowcaseState();
    for (const account of initial.accessControl.accounts) for (const identity of account.identities) identity.issuer = issuer;
    const { db, call } = setup(initial, { PILOT_SCOPED_ACCESS: 'enabled' });
    const token = await sign({ sub: 'subject-member', email: 'member@example.invalid' });
    const bootstrap = await (await call('/api/bootstrap', { token })).json();
    assert.deepEqual(bootstrap.groups.map(group => group.id), ['group-1']);
    assert.equal(bootstrap.projects.some(project => project.id === 'project-other'), false);
    const task = projectId => ({ id: crypto.randomUUID(), revision: db.state.revision, type: 'task.add', data: { projectId, title: 'Fictional task' } });
    assert.equal((await call('/api/commands', { token, body: task('project-other') })).status, 403);
    assert.equal((await call('/api/commands', { token, body: task('project-1') })).status, 200);
    const grant = db.state.accessControl.grants.find(row => row.id === 'grant-member-group-1');
    grant.status = 'revoked';
    assert.equal((await call('/api/commands', { token, body: task('project-1') })).status, 403);
    grant.status = 'active'; grant.endsAt = '2021-01-01T00:00:00.000Z';
    assert.equal((await call('/api/commands', { token, body: task('project-1') })).status, 403);
    db.state.accessControl.accounts.find(row => row.id === 'account-member').status = 'disabled';
    for (const path of ['/', '/api/bootstrap', '/api/public', '/api/gamify']) assert.equal((await call(path, { token })).status, 401);
  });

  await t.test('CAS conflict does not overwrite a concurrent change and retry reads a new snapshot', async () => {
    const { db, call } = setup();
    const body = { id: crypto.randomUUID(), revision: 0, type: 'training.complete', data: { moduleId: 'start-here' } };
    db.beforeWrite = snapshot => { snapshot.people[0].place = 'Concurrent update'; snapshot.revision++; };
    assert.equal((await call('/api/commands', { body })).status, 409);
    assert.equal(db.reads, 1);
    assert.equal(db.writes, 0);
    assert.equal(db.state.learningCompletions.length, 0);
    db.reads = 0;
    const retried = await call('/api/commands', { body: { ...body, revision: db.state.revision } });
    assert.equal(retried.status, 200);
    assert.equal(db.reads, 1);
    assert.equal(db.writes, 1);
    assert.equal(db.state.people[0].place, 'Concurrent update');
    db.reads = 0;
    const replay = await call('/api/commands', { body });
    assert.equal(replay.status, 200);
    assert.equal((await replay.json()).replayed, true);
    assert.equal(db.reads, 1);
    assert.equal(db.writes, 1);
  });

  await t.test('revocation during a conflicting write is enforced on the fresh retry', async () => {
    const { db, call } = setup();
    const body = { id: crypto.randomUUID(), revision: 0, type: 'training.complete', data: { moduleId: 'start-here' } };
    db.beforeWrite = snapshot => {
      snapshot.accessControl = { version: 1, accounts: [{ id: 'migrated-owner', personId: owner.id, identities: [{ issuer, subject: 'owner-subject' }], status: 'disabled' }], grants: [], reservations: [], audit: [], receipts: [] };
      snapshot.revision++;
    };
    assert.equal((await call('/api/commands', { body })).status, 409);
    db.reads = 0;
    assert.equal((await call('/api/commands', { body: { ...body, revision: db.state.revision } })).status, 401);
    assert.equal(db.reads, 1);
    assert.equal(db.writes, 0);
    assert.equal(db.state.learningCompletions.length, 0);
  });

  await t.test('database and access-register failures remain 503; same-origin and preview writes remain blocked', async () => {
    const { db, call } = setup();
    db.failRead = true;
    for (const path of ['/', '/api/bootstrap', '/api/public', '/api/gamify']) {
      const response = await call(path);
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), { error: 'The pilot database is unavailable.' });
      privateHeaders(response);
    }
    db.failRead = false; db.state.accessControl = { version: 0 };
    assert.equal((await call('/api/bootstrap')).status, 503);
    delete db.state.accessControl;
    const body = { id: crypto.randomUUID(), revision: 0, type: 'training.complete', data: { moduleId: 'start-here' } };
    assert.equal((await call('/api/commands', { body, requestOrigin: 'https://outside.example.invalid' })).status, 403);
    assert.equal((await call('/api/access/preview?role=member&view=workspace', { body })).status, 403);
    assert.equal(db.writes, 0);
  });
});
