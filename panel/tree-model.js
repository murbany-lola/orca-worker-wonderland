const STATES = new Set(['working', 'blocked', 'waiting', 'done']);
const PRIORITY = { working: 0, blocked: 1, waiting: 1, unknown: 2, done: 3 };
const LABELS = { working: 'Working', blocked: 'Needs you', waiting: 'Needs you', done: 'Finished', unknown: 'Unknown' };

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Convert Orca agent records into plain display values. */
export function buildTreeModel(agents) {
  const records = new Map();
  const anonymous = new Map();
  for (const input of Array.isArray(agents) ? agents : []) {
    if (!input || typeof input !== 'object') continue;
    const terminalId = text(input.terminalId) || null;
    const sessionId = text(input.sessionId) || null;
    const agent = text(input.agent) || 'unknown';
    const title = text(input.task?.title) || text(input.title) || (agent === 'unknown' ? 'Untitled worker' : agent);
    let id;
    if (terminalId) id = `terminal:${terminalId}`;
    else if (sessionId) id = `session:${sessionId}`;
    else {
      const base = `anonymous:${JSON.stringify([agent, title])}`;
      const occurrence = anonymous.get(base) || 0;
      anonymous.set(base, occurrence + 1);
      id = `${base}:${occurrence}`;
    }
    const state = STATES.has(input.state) ? input.state : 'unknown';
    const stateStartedAt = Number.isFinite(input.stateStartedAt) ? input.stateStartedAt : 0;
    const worker = { id, terminalId, sessionId, title, agent, state, label: LABELS[state], stateStartedAt };
    const previous = records.get(id);
    if (!previous || stateStartedAt >= previous.stateStartedAt) records.set(id, worker);
  }
  const workers = [...records.values()]
    .sort((a, b) => PRIORITY[a.state] - PRIORITY[b.state] || compare(a.title, b.title) || compare(a.id, b.id))
    .map((worker, ornamentIndex) => ({ ...worker, ornamentIndex }));
  const counts = { working: 0, waiting: 0, done: 0, total: workers.length };
  for (const worker of workers) {
    if (worker.state === 'blocked' || worker.state === 'waiting') counts.waiting++;
    else if (worker.state === 'working' || worker.state === 'done') counts[worker.state]++;
  }
  return { workers, counts };
}
