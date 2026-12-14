import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTreeModel } from './tree-model.js';

test('sorts working and attention states before finished workers', () => {
  const records = [
    { terminalId: 'd', title: 'Done', state: 'done' },
    { terminalId: 'w', title: 'Waiting', state: 'waiting' },
    { terminalId: 'b', title: 'Blocked', state: 'blocked' },
    { terminalId: 'a', title: 'Active', state: 'working' },
  ];
  const model = buildTreeModel(records);
  assert.deepEqual(model.workers.map(w => w.state), ['working', 'blocked', 'waiting', 'done']);
  assert.deepEqual(model.workers.map(w => w.label), ['Working', 'Needs you', 'Needs you', 'Finished']);
  assert.deepEqual(model.workers.map(w => w.ornamentIndex), [0, 1, 2, 3]);
  assert.deepEqual(model.counts, { working: 1, waiting: 2, done: 1, total: 4 });
  assert.deepEqual(buildTreeModel([...records].reverse()), model);
});

test('retains stable terminal and session identities across title or state changes', () => {
  const first = buildTreeModel([{ terminalId: 't', sessionId: 's', title: 'Old', state: 'working' }]);
  const next = buildTreeModel([{ terminalId: 't', sessionId: 's', title: 'New', state: 'done' }]);
  assert.equal(first.workers[0].id, next.workers[0].id);
  assert.equal(first.workers[0].id, 'terminal:t');
  assert.equal(buildTreeModel([{ sessionId: 's', state: 'waiting' }]).workers[0].id, 'session:s');
});

test('deduplicates terminals and keeps the newest state', () => {
  const model = buildTreeModel([
    { terminalId: 't', title: 'Current', state: 'waiting', stateStartedAt: 20 },
    { terminalId: 't', title: 'Old', state: 'working', stateStartedAt: 10 },
  ]);
  assert.equal(model.workers.length, 1);
  assert.equal(model.workers[0].title, 'Current');
  assert.deepEqual(model.counts, { working: 0, waiting: 1, done: 0, total: 1 });
});

test('uses task title then terminal title then agent or an unnamed label', () => {
  const model = buildTreeModel([
    { terminalId: '1', title: 'Terminal', task: { title: '  Build gifts  ' }, state: 'working' },
    { terminalId: '2', title: 'Terminal', task: { title: null }, state: 'working' },
    { terminalId: '3', title: null, agent: 'codex', state: 'working' },
    { terminalId: '4', title: null, agent: null, state: 'working' },
  ]);
  const titles = Object.fromEntries(model.workers.map(w => [w.terminalId, w.title]));
  assert.deepEqual(titles, { 1: 'Build gifts', 2: 'Terminal', 3: 'codex', 4: 'Untitled worker' });
});

test('does not present unknown states as completed', () => {
  const model = buildTreeModel([{ terminalId: 't', state: 'exploded' }]);
  assert.equal(model.workers[0].state, 'unknown');
  assert.equal(model.workers[0].label, 'Unknown');
  assert.deepEqual(model.counts, { working: 0, waiting: 0, done: 0, total: 1 });
});

test('handles empty inputs and anonymous records without random IDs', () => {
  assert.deepEqual(buildTreeModel(null), { workers: [], counts: { working: 0, waiting: 0, done: 0, total: 0 } });
  assert.equal(buildTreeModel([null, 3, undefined]).workers.length, 0);
  const records = [{ title: 'Elf', state: 'working' }, { title: 'Elf', state: 'working' }];
  const model = buildTreeModel(records);
  assert.deepEqual(model, buildTreeModel(records));
  assert.notEqual(model.workers[0].id, model.workers[1].id);
  assert.equal(model.workers[0].stateStartedAt, 0);
});
