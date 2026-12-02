import test from 'node:test';
import assert from 'node:assert/strict';
import { mountTraining, trainingProgress, trainingView } from '../public/civic-training.mjs';
import { trainingTracks } from '../public/civic-training-data.mjs';
import { workingWorkspacePath } from '../public/workspace-navigation.mjs';
import { teamGamesIndex } from '../public/team-games-index.mjs';

const lesson = trainingTracks[0].modules[0];
const helpers = { e: String, heading: () => '' };

function storage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map(), reads = [], writes = [];
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem(key) { reads.push(key); return values.get(key) ?? null; },
    setItem(key, value) { writes.push([key, value]); values.set(key, value); },
  } });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return { values, reads, writes };
}

function exercise(options) {
  const button = { disabled: false }, status = { textContent: '' }, feedback = { textContent: '', dataset: {} };
  let submit;
  const form = {
    dataset: { trainingModule: lesson.id },
    elements: { answer: { value: String(lesson.exercise.options.findIndex(option => option.correct)) } },
    querySelector(selector) {
      return selector === 'button[type="submit"]' ? button : selector === '[data-training-status]' ? status : feedback;
    },
    addEventListener(event, handler) { assert.equal(event, 'submit'); submit = handler; },
  };
  mountTraining({ querySelector: () => form }, options.actorId, options);
  return { button, status, feedback, submit: () => submit({ preventDefault() {} }) };
}

test('read-only training checks an answer without changing local progress or the profile', async t => {
  const local = storage(t);
  let saves = 0;
  const view = exercise({ actorId: 'example-member', readOnly: true, completeModule: async () => { saves++; } });
  await view.submit();
  assert.equal(view.status.textContent, 'Example answer checked');
  assert.match(view.feedback.textContent, /^Correct\./);
  assert.match(view.feedback.textContent, /does not save progress/);
  assert.doesNotMatch(view.feedback.textContent, /could not be updated|retry/);
  assert.equal(view.button.disabled, false);
  assert.equal(saves, 0);
  assert.deepEqual(local.writes, []);
  assert.equal(trainingProgress('example-member').completed, 0);
});

test('fictional training displays only fixture completions, ignoring previous browser progress', t => {
  const local = storage(t);
  local.values.set(`p4a-training-v1/example-member/${lesson.id}`, 'complete');
  assert.equal(trainingProgress('example-member', [], { readOnly: true }).completed, 0);
  assert.equal(trainingProgress('example-member', [lesson.id], { readOnly: true }).completed, 1);
  const html = trainingView(lesson.id, 'example-member', { ...helpers, readOnly: true, sharedCompleted: [] });
  assert.match(html, /Answers do not change the fictional profile or save learning progress/);
  assert.match(html, /data-training-status><\/small>/);
  assert.deepEqual(local.reads, []);
});

test('working training still saves a successful answer once to the signed-in profile', async t => {
  const local = storage(t), saved = [];
  const view = exercise({ actorId: 'working-member', completeModule: async id => saved.push(id) });
  await view.submit();
  await view.submit();
  assert.deepEqual(saved, [lesson.id]);
  assert.equal(view.status.textContent, 'Complete');
  assert.equal(trainingProgress('working-member').completed, 1);
  assert.ok(local.writes.length > 0);
});

test('returning from examples retains personal routes and drops fictional object identifiers', () => {
  for (const hash of ['#home', '#tools', '#profile', '#gamify', '#gamify/games', '#training/start-here']) {
    assert.equal(workingWorkspacePath(hash), '/index.html' + hash);
  }
  for (const hash of ['#committee/committee-1/overview', '#project/project-1', '#webmaster', '#training/start-here?role=member', '//example.invalid']) {
    assert.equal(workingWorkspacePath(hash), '/index.html#home');
  }
  const html = teamGamesIndex({ ...helpers, actor: { id: 'example-member' }, readOnly: true, actionButton: (label, action) => `<button data-action="${action}">${label}</button>`, workingGamesUrl: workingWorkspacePath('#gamify/games') });
  assert.match(html, /href="\/index\.html#gamify\/games">Record in my workspace/);
  assert.doesNotMatch(html, /data-action="team-game-played"/);
});
