const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const { test } = require('node:test');

const HOOK = path.join(__dirname, 'betterpowers.js');
const RULES = path.join(__dirname, '..', 'rules');
// Claude Code replaces a hook's additionalContext of this many characters or more with a file path and a preview.
const CONTEXT_SHOWN_WHOLE_BELOW = 10000;
const CONFIGURED = JSON.parse(fs.readFileSync(path.join(__dirname, 'hooks.json'), 'utf8')).hooks;
const configuredArgs = (name) =>
  CONFIGURED[name].flatMap((group) => group.hooks).map(({ command }) => command.split('betterpowers.js" ')[1].split(' '));

function session(dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'betterpowers-'))) {
  const sessionId = randomUUID();
  const run = (args, input = {}) => {
    const { stdout, stderr, status } = spawnSync(process.execPath, [HOOK, ...args], {
      input: JSON.stringify({ session_id: sessionId, ...input }),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PLUGIN_DATA: dataDir },
    });
    assert.strictEqual(status, 0, stderr);
    return stdout ? JSON.parse(stdout) : undefined;
  };
  const event = (name, input) => run([name], input);
  const parts = (name, input) =>
    configuredArgs(name).map((args) => run(args, input)?.hookSpecificOutput?.additionalContext ?? '');
  const context = (name, input) => parts(name, input).filter(Boolean).join('\n\n');
  return {
    dataDir,
    sessionId,
    event,
    parts,
    start: (input) => context('SessionStart', input),
    subagent: () => context('SubagentStart'),
    prompt: (text) => context('UserPromptSubmit', { prompt: text }),
    unattended: (mode = 'on') => {
      const { status, stderr } = spawnSync(process.execPath, [HOOK, 'unattended', mode, sessionId, dataDir], { encoding: 'utf8' });
      assert.strictEqual(status, 0, stderr);
    },
  };
}

test('new install starts with core rules at talk lite and code full', () => {
  const context = session().start();
  assert.match(context, /# Betterpowers/);
  assert.match(context, /Talk level: lite/);
  assert.match(context, /Code level: full/);
});

test('sessions and subagents get one rule index without preloading topic files', () => {
  const topics = fs.readdirSync(path.join(RULES, 'core'));
  const s = session();
  s.prompt('/betterpowers talk wenyan');
  s.unattended();
  for (const name of ['SessionStart', 'SubagentStart']) {
    const contexts = s.parts(name).filter(Boolean);
    assert.strictEqual(contexts.length, 1, name);
    const [context] = contexts;
    assert.ok(context.length < CONTEXT_SHOWN_WHOLE_BELOW, `${name} context of ${context.length} characters`);
    assert.match(context, /# Betterpowers[\s\S]*Talk level: wenyan[\s\S]*unattended/);
    assert.ok(context.includes(`Rule files are under ${RULES}.`));
    for (const topic of topics) {
      assert.ok(context.includes(`(core/${topic})`), `${name} lacks a link to ${topic}`);
      assert.ok(!context.includes(fs.readFileSync(path.join(RULES, 'core', topic), 'utf8').trim()), `${name} preloads ${topic}`);
    }
  }
});

test('changing a level applies now and in later sessions', () => {
  const s = session();
  assert.match(s.prompt('/betterpowers talk ultra'), /Talk level: ultra/);
  assert.match(s.start(), /Talk level: ultra/);
  assert.match(s.prompt('/betterpowers:betterpowers code lite'), /Code level: lite/);
  assert.match(s.start(), /Talk level: ultra[\s\S]*Code level: lite/);
});

test('off stops injection until turned back on', () => {
  const s = session();
  assert.match(s.prompt('/betterpowers off'), /Stop applying/);
  assert.strictEqual(s.start(), '');
  assert.strictEqual(s.subagent(), '');
  assert.strictEqual(s.prompt('/betterpowers on'), `Betterpowers on: talk lite, code full.\n\n${s.start()}`);
});

test('invalid arguments show usage and keep the state', () => {
  const s = session();
  assert.match(s.prompt('/betterpowers talk loud'), /Usage:[\s\S]*talk lite, code full/);
  assert.match(s.prompt('/betterpowers constructor full'), /Usage:/);
  assert.match(s.start(), /Talk level: lite/);
});

test('a hand-corrupted state file falls back to defaults', () => {
  const s = session();
  fs.writeFileSync(path.join(s.dataDir, 'betterpowers.json'), '{"talk":"loud","on":"yes"}');
  assert.match(s.start(), /Talk level: lite/);
  fs.writeFileSync(path.join(s.dataDir, 'betterpowers.json'), 'null');
  assert.match(s.start(), /# Betterpowers/);
});

test('ordinary prompts add nothing', () => {
  const s = session();
  assert.strictEqual(s.prompt('fix the login bug'), '');
  assert.strictEqual(s.prompt('please run /betterpowers off later'), '');
});

test('unattended blocks questions only in its own active session', () => {
  const s = session();
  const other = session(s.dataDir);
  const question = { tool_name: 'AskUserQuestion', tool_input: { questions: [{ question: 'Which branch?' }] } };
  assert.strictEqual(s.event('PreToolUse', question), undefined);
  s.unattended();
  const result = s.event('PreToolUse', question)?.hookSpecificOutput;
  assert.ok(result, 'An active unattended session must return a hook decision.');
  assert.strictEqual(result.hookEventName, 'PreToolUse');
  assert.strictEqual(result.permissionDecision, 'deny');
  assert.match(result.permissionDecisionReason, /[Nn]o (?:one|user).*answer/);
  assert.match(result.permissionDecisionReason, /approv/);
  assert.strictEqual(result.updatedInput, undefined);
  assert.strictEqual(other.event('PreToolUse', question), undefined);
  assert.strictEqual(s.event('PreToolUse', { tool_name: 'Read' }), undefined);
  assert.match(s.start({ source: 'resume' }), /unattended/i);
  assert.match(s.start({ source: 'compact' }), /unattended/i);
  assert.match(s.subagent(), /unattended/i);
  s.unattended('off');
  assert.strictEqual(s.event('PreToolUse', question), undefined);
});

test('subagent completion and pending background work keep the run active', () => {
  const s = session();
  s.unattended();
  assert.strictEqual(s.event('SubagentStop', { last_assistant_message: 'Subtask complete.' }), undefined);
  assert.strictEqual(s.event('Stop', { last_assistant_message: 'Build still running.', background_tasks: [{ id: 'build', status: 'running' }] }), undefined);
  assert.strictEqual(s.event('Stop', { last_assistant_message: 'Waiting for scheduled work.', session_crons: [{ id: 'wake' }] }), undefined);
  assert.strictEqual(s.event('PreToolUse', { tool_name: 'AskUserQuestion' }).hookSpecificOutput.permissionDecision, 'deny');
  assert.strictEqual(s.event('Stop', { last_assistant_message: 'Task complete.', background_tasks: [], session_crons: [] }), undefined);
  assert.strictEqual(s.event('PreToolUse', { tool_name: 'AskUserQuestion' }), undefined);
});

test('turning Betterpowers off or clearing the session cancels unattended', () => {
  const s = session();
  for (const cancel of [() => { s.prompt('/betterpowers off'); s.prompt('/betterpowers on'); }, () => s.start({ source: 'clear' })]) {
    s.unattended();
    cancel();
    assert.strictEqual(s.event('PreToolUse', { tool_name: 'AskUserQuestion' }), undefined);
  }
});

test('unattended ignores malformed session identifiers', () => {
  const s = session();
  s.unattended();
  assert.strictEqual(s.event('PreToolUse', { session_id: '../escape', tool_name: 'AskUserQuestion' }), undefined);
  assert.strictEqual(s.event('PreToolUse', { session_id: null, tool_name: 'AskUserQuestion' }), undefined);
  assert.strictEqual(s.event('PreToolUse', { tool_name: 'AskUserQuestion' }).hookSpecificOutput.permissionDecision, 'deny');
});

test('activation rejects invalid arguments and cannot silently start while Betterpowers is off', () => {
  const s = session();
  const activate = (mode, sessionId) => spawnSync(process.execPath, [HOOK, 'unattended', mode, sessionId, s.dataDir], { encoding: 'utf8' });
  for (const [mode, sessionId] of [['on', '../escape'], ['invalid', s.sessionId]]) {
    const result = activate(mode, sessionId);
    assert.strictEqual(result.status, 1);
    assert.match(result.stderr, /Usage:/);
  }
  s.prompt('/betterpowers off');
  const disabled = activate('on', s.sessionId);
  assert.strictEqual(disabled.status, 1);
  assert.match(disabled.stderr, /Betterpowers is off/);
  s.prompt('/betterpowers on');
  assert.strictEqual(s.event('PreToolUse', { tool_name: 'AskUserQuestion' }), undefined);
});

test('unattended ends on Stop without classifying response text', () => {
  const s = session();
  s.unattended();
  assert.strictEqual(s.event('Stop', { last_assistant_message: 'Would you like me to continue?' }), undefined);
  assert.strictEqual(s.event('PreToolUse', { tool_name: 'AskUserQuestion' }), undefined);
});

test('a prompt hook whose stdin never closes still exits promptly', async () => {
  const started = Date.now();
  const child = spawn(process.execPath, [HOOK, 'UserPromptSubmit'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const code = await new Promise((resolve) => child.on('exit', resolve));
  assert.strictEqual(code, 0);
  assert.ok(Date.now() - started < 3000);
});
