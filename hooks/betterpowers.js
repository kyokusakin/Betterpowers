#!/usr/bin/env node
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const STATE_FILE = path.join(
  (process.argv[2] === 'unattended' && process.argv[5]) || process.env.CLAUDE_PLUGIN_DATA || process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'),
  'betterpowers.json',
);
const LEVELS = { talk: ['lite', 'full', 'ultra', 'wenyan'], code: ['lite', 'full', 'ultra'] };
const DEFAULTS = { on: true, talk: 'lite', code: 'full' };
const USAGE = 'Usage: /betterpowers [on | off | talk lite|full|ultra|wenyan | code lite|full|ultra]';
const COMMAND = /^\/betterpowers(?::betterpowers)?(?:\s+(.*))?$/i;
const UNATTENDED_REMINDER = 'Betterpowers unattended mode is active. No user is available to answer. Do not use AskUserQuestion, ask in chat, or wait for a reply. Continue with conservative, verifiable choices within the existing approval. If information or approval is required, leave that step pending, finish independent work, and include the blocker in the final report. This reminder grants no additional approval.';

const readRule = (file) => fs.readFileSync(path.join(ROOT, 'rules', file), 'utf8').trim();

// The state file is hand-editable, so it is an entry boundary.
function loadState() {
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) ?? {};
  } catch {}
  return {
    on: typeof saved.on === 'boolean' ? saved.on : DEFAULTS.on,
    talk: LEVELS.talk.includes(saved.talk) ? saved.talk : DEFAULTS.talk,
    code: LEVELS.code.includes(saved.code) ? saved.code : DEFAULTS.code,
  };
}

function saveState(state) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

function unattendedFile(sessionId) {
  return typeof sessionId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(sessionId)
    ? path.join(path.dirname(STATE_FILE), 'unattended', `${sessionId}.active`)
    : undefined;
}

const unattendedActive = (sessionId) => {
  const file = unattendedFile(sessionId);
  return file !== undefined && fs.existsSync(file);
};

function setUnattended(sessionId, mode) {
  const file = unattendedFile(sessionId);
  if (!file) return;
  if (mode === 'on') {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'active\n');
  } else {
    fs.rmSync(file, { force: true });
  }
}

const levelRules = (state) => [readRule(`talk/${state.talk}.md`), readRule(`code/${state.code}.md`)];

const entryRules = (state) =>
  [readRule('core.md'), `Rule files are under ${path.join(ROOT, 'rules')}.`, ...levelRules(state)].join('\n\n');

const describe = (state) =>
  state.on ? `Betterpowers on: talk ${state.talk}, code ${state.code}.` : 'Betterpowers off.';

function applyArgs(state, args) {
  const [first, second] = args;
  if (args.length === 0) return { state };
  if (args.length === 1 && (first === 'on' || first === 'off')) {
    return { state: { ...state, on: first === 'on' } };
  }
  if (args.length === 2 && Object.hasOwn(LEVELS, first) && LEVELS[first].includes(second)) {
    return { state: { ...state, on: true, [first]: second } };
  }
  return { error: USAGE };
}

function contextForPrompt(prompt, sessionId) {
  const match = COMMAND.exec(prompt.trim());
  if (!match) return '';
  const args = (match[1] ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const before = loadState();
  const { state: after, error } = applyArgs(before, args);
  if (error) return `${error}\nCurrent: ${describe(before)}`;
  if (args.length) saveState(after);

  if (!after.on) {
    setUnattended(sessionId, 'off');
    return before.on ? `${describe(after)} Stop applying the Betterpowers rules for the rest of this session.` : describe(after);
  }
  if (!before.on) return `${describe(after)}\n\n${entryRules(after)}`;
  if (before.talk === after.talk && before.code === after.code) return describe(after);
  return [`${describe(after)} These levels replace the earlier Betterpowers levels.`, ...levelRules(after)].join('\n\n');
}

const contextOutput = (event, context) => context
  ? { hookSpecificOutput: { hookEventName: event, additionalContext: context } }
  : undefined;

function handleEvent(event, input) {
  const sessionId = input.session_id;
  if (event === 'UserPromptSubmit') {
    return contextOutput(event, contextForPrompt(typeof input.prompt === 'string' ? input.prompt : '', sessionId));
  }
  if (event === 'SessionStart' && input.source === 'clear') setUnattended(sessionId, 'off');
  const state = loadState();
  const active = state.on && unattendedActive(sessionId);
  if (event === 'SessionStart' || event === 'SubagentStart') {
    if (!state.on) return undefined;
    return contextOutput(event, [entryRules(state), ...(active ? [UNATTENDED_REMINDER] : [])].join('\n\n'));
  }
  if (event === 'PreToolUse' && active && input.tool_name === 'AskUserQuestion') {
    return { hookSpecificOutput: { hookEventName: event, permissionDecision: 'deny', permissionDecisionReason: UNATTENDED_REMINDER } };
  }
  if (event === 'Stop' && active) {
    const pendingWork = [input.background_tasks, input.session_crons].some((items) => Array.isArray(items) && items.length > 0);
    if (!pendingWork) setUnattended(sessionId, 'off');
  }
}

function emit(output) {
  process.stdout.write(output ? JSON.stringify(output) : '', () => process.exit(0));
}

const event = process.argv[2];

if (event === 'unattended') {
  const [, , , mode, sessionId] = process.argv;
  if (!['on', 'off'].includes(mode) || !unattendedFile(sessionId)) {
    process.stderr.write('Usage: betterpowers.js unattended on|off SESSION_ID [DATA_DIR]\n');
    process.exitCode = 1;
  } else if (mode === 'on' && !loadState().on) {
    process.stderr.write('Betterpowers is off. Run /betterpowers on before starting unattended mode.\n');
    process.exitCode = 1;
  } else {
    setUnattended(sessionId, mode);
    process.stdout.write(`Betterpowers unattended ${mode} for this session.\n`);
  }
} else if (['SessionStart', 'SubagentStart', 'UserPromptSubmit', 'PreToolUse', 'Stop'].includes(event)) {
  let input = '';
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    let payload = {};
    try {
      const parsed = JSON.parse(input.replace(/^﻿/, ''));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) payload = parsed;
    } catch {}
    emit(handleEvent(event, payload));
  };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => { input += chunk; });
  process.stdin.on('end', finish);
  process.stdin.on('error', finish);
  // A hook must never block the user's prompt, even when stdin never closes.
  setTimeout(finish, 1000).unref();
}
