import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { reviewApplications } from '../src/application-review.mjs';
import { listApplicationPage, updateApplicationStatus } from '../src/application-store.mjs';
import intakeWorker from '../src/application-intake.mjs';

// Run the actual migration/query contract when Node provides SQLite. The app's
// normal test suite remains usable on Node 20; local application review uses 24.
const { DatabaseSync } = await import('node:sqlite').catch(() => ({}));
const sqlite = { skip: !DatabaseSync && 'SQLite application checks require Node.js 22.13 or later.' };
const actor = { id: 'fictional-reviewer', role: 'organiser' };
const identity = { subject: actor.id, role: actor.role };
const base = 'https://private.example.test/api/applications';
const idAt = index => `fixture-${String(index).padStart(4, '0')}`;
const ids = (start, count) => Array.from({ length: count }, (_, index) => idAt(start + index));
const recordIds = page => page.records.map(record => record.id);

async function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const directory = new URL('../migrations/applications/', import.meta.url);
  for (const file of (await readdir(directory)).filter(file => file.endsWith('.sql')).sort()) {
    sql.exec(await readFile(new URL(file, directory), 'utf8'));
  }
  const insert = sql.prepare(`INSERT INTO applications
    (id, name, email, jurisdiction, policy_version, status, submitted_at, updated_at)
    VALUES (?, ?, ?, 'qld', 'fictional-test', ?, ?, ?)`);
  const add = (index, status = 'received', timestamp = new Date(Date.UTC(2026, 10, 1, 0, 0, Math.floor(index / 3))).toISOString()) =>
    insert.run(idAt(index), `Fictional applicant ${index}`, `fixture-${index}@example.invalid`, status, timestamp, timestamp);
  for (let index = 0; index < 310; index++) add(index, index < 205 ? 'received' : 'closed');
  const db = {
    queries: [],
    prepare(query) {
      const statement = sql.prepare(query);
      return { bind: (...values) => ({
        run: () => ({ success: true, meta: { changes: Number(statement.run(...values).changes) } }),
        all: () => { db.queries.push({ query, values }); return { success: true, results: statement.all(...values) }; },
      }) };
    },
    batch(statements) {
      sql.exec('BEGIN');
      try { const result = statements.map(statement => statement.run()); sql.exec('COMMIT'); return result; }
      catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
  return { db, sql, add };
}

async function page(db, parameters = {}) {
  const response = await reviewApplications(new Request(`${base}?${new URLSearchParams(parameters)}`), db, identity);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  return response.json();
}

test('review reaches all 205 open applications in bounded pages, including timestamp ties', sqlite, async t => {
  const { db } = await fixture(t);
  const first = await page(db, { limit: '1000000' }); // A client cannot request an unbounded page.
  const second = await page(db, { cursor: first.nextCursor });
  const third = await page(db, { cursor: second.nextCursor });
  assert.deepEqual(recordIds(first), ids(0, 100));
  assert.deepEqual(recordIds(second), ids(100, 100));
  assert.deepEqual(recordIds(third), ids(200, 5));
  assert.equal(third.nextCursor, null);
  assert.equal(new Set([...recordIds(first), ...recordIds(second), ...recordIds(third)]).size, 205);
  assert.ok(db.queries.every(({ values }) => values.at(-1) === 101), '100 records plus one lookahead, no total-count query');
  assert.deepEqual(Object.keys(first.records[0]).sort(), ['id', 'name', 'email', 'jurisdiction', 'policyVersion', 'suggestedGames', 'contactPhone', 'localArea', 'electoralEnrolment', 'membershipIntent', 'status', 'submittedAt', 'updatedAt'].sort());
});

test('newest first reaches older pages without repeats when a new application arrives', sqlite, async t => {
  const { db, add } = await fixture(t);
  const first = await page(db, { order: 'newest' });
  assert.deepEqual(recordIds(first), ids(105, 100).reverse());
  add(500, 'received', '2026-12-02T00:00:00.000Z');
  const second = await page(db, { order: 'newest', cursor: first.nextCursor });
  const third = await page(db, { order: 'newest', cursor: second.nextCursor });
  assert.deepEqual(recordIds(second), ids(5, 100).reverse());
  assert.deepEqual(recordIds(third), ids(0, 5).reverse());
  assert.equal(third.nextCursor, null);
  assert.equal((await page(db, { order: 'newest' })).records[0].id, idAt(500), 'refresh includes the new arrival');
});

test('closing earlier and boundary applications does not skip the following page', sqlite, async t => {
  const { db, sql } = await fixture(t);
  const first = await page(db);
  for (const index of [0, 99]) await updateApplicationStatus(db, actor, {
    id: idAt(index), expectedStatus: 'received', status: 'closed', reason: 'Fictional review completed.',
  });
  assert.deepEqual(recordIds(await page(db, { cursor: first.nextCursor })), ids(100, 100));
  assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM application_audit').get().count, 2);
});

test('status-filtered review can reach more than 100 closed applications', sqlite, async t => {
  const { db } = await fixture(t);
  const first = await page(db, { status: 'closed' });
  const second = await page(db, { status: 'closed', cursor: first.nextCursor });
  assert.deepEqual(recordIds(first), ids(205, 100));
  assert.deepEqual(recordIds(second), ids(305, 5));
  assert.equal(second.nextCursor, null);
  assert.ok([...first.records, ...second.records].every(record => record.status === 'closed'));
});

test('invalid cursors and filter/order changes fail before querying the private register', sqlite, async t => {
  const { db } = await fixture(t);
  const first = await page(db);
  const queryCount = db.queries.length;
  for (const parameters of [
    { cursor: first.nextCursor, order: 'newest' },
    { cursor: first.nextCursor, status: 'closed' },
    { cursor: '' }, { cursor: 'not-json' }, { cursor: 'x'.repeat(513) }, { order: 'newest; DROP TABLE applications;' },
  ]) {
    const response = await reviewApplications(new Request(`${base}?${new URLSearchParams(parameters)}`), db, identity);
    assert.equal(response.status, 400);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  }
  assert.equal(db.queries.length, queryCount);
  await assert.rejects(listApplicationPage(db, actor, { limit: 101 }), error => error.status === 400);
});

test('continuation cursors do not confer reviewer access or expose records through public intake', sqlite, async t => {
  const { db } = await fixture(t);
  const { nextCursor } = await page(db);
  const request = new Request(`${base}?${new URLSearchParams({ cursor: nextCursor, order: 'oldest' })}`);
  const deniedDatabase = { prepare() { assert.fail('Private data must not be accessed.'); } };
  for (const visitor of [null, { role: 'member', subject: 'fictional-member' }, { role: 'organiser' }]) {
    const response = await reviewApplications(request, deniedDatabase, visitor);
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal('records' in await response.json(), false);
  }
  const response = await intakeWorker.fetch(request, {
    APPLICATIONS: deniedDatabase,
    ASSETS: { fetch: () => new Response('Not found', { status: 404 }) },
  });
  assert.equal(response.status, 404);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(await response.text(), 'Not found');
});
