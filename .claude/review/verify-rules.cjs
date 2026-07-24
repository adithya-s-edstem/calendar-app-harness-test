#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const REVIEW = '.claude/review';
const GUARD = '.claude/hooks/review-guard.cjs';
const SKILL = '.claude/skills/pr-review-ci/SKILL.md';
const LOCAL_SKILL = '.claude/skills/pr-review/SKILL.md';
const CONVENTIONS = '.claude/conventions/review-conventions.md';
const TEMPLATE = '.claude/conventions/review-template.md';
const WORKFLOW = '.github/workflows/claude-pr-review.yml';

const BODY_NAME = 'review-body.md';
const BODY_ENV_VAR = 'REVIEW_BODY_FILE';
const TEST_BODY = path.join(ROOT, REVIEW, BODY_NAME);
const BODY_ENV = { [BODY_ENV_VAR]: TEST_BODY };

const FETCH_SCRIPTS = ['fetch-pr.cjs', 'fetch-diff.cjs', 'fetch-issue.cjs', 'fetch-discussion.cjs'];
const BACKLOG_SCRIPT = 'fetch-backlog.cjs';
const POST_SCRIPT = 'post-review.cjs';

let failures = 0;
function check(name, fn) {
  try {
    fn();
    process.stdout.write(`PASS  ${name}\n`);
  } catch (err) {
    failures += 1;
    process.stdout.write(`FAIL  ${name}\n        ${err.message}\n`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
function assertRejects(result, reasonRe) {
  assert(result.status !== 0, `expected non-zero exit, got ${result.status}`);
  assert(reasonRe.test(result.stderr), `expected stderr to match ${reasonRe}, got: ${result.stderr.trim()}`);
}

function runScript(script, args, env) {
  const res = spawnSync('node', [`${REVIEW}/${script}`, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return { status: res.status, stderr: res.stderr || '', stdout: res.stdout || '' };
}

function readProfile(file) {
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const perms = json.permissions || {};
  return { allow: perms.allow || [], deny: perms.deny || [] };
}

check('all wrapper scripts exist and syntax-check', () => {
  for (const s of [...FETCH_SCRIPTS, BACKLOG_SCRIPT, POST_SCRIPT, '_gh.cjs']) {
    const p = path.join(ROOT, REVIEW, s);
    assert(fs.existsSync(p), `missing ${REVIEW}/${s}`);
    const res = spawnSync('node', ['--check', p], { encoding: 'utf8' });
    assert(res.status === 0, `syntax error in ${s}: ${res.stderr}`);
  }
});

for (const s of FETCH_SCRIPTS) {
  check(`${s} rejects a non-numeric identifier`, () => {
    assertRejects(runScript(s, ['not-a-number']), /must be a positive integer/);
  });
  check(`${s} rejects 0 (a PR/issue number is a positive integer)`, () => {
    assertRejects(runScript(s, ['0']), /must be a positive integer/);
  });
}

check('post-review.cjs rejects the approve verdict (the bot never approves)', () => {
  assertRejects(runScript(POST_SCRIPT, ['approve', '1', '--body-file', TEST_BODY], BODY_ENV), /verdict must be one of/);
});

check('post-review.cjs rejects an unknown verdict', () => {
  assertRejects(runScript(POST_SCRIPT, ['merge', '1', '--body-file', TEST_BODY], BODY_ENV), /verdict must be one of/);
});

for (const verdict of ['request-changes', 'comment']) {
  check(`post-review.cjs rejects a non-numeric PR for ${verdict}`, () => {
    assertRejects(runScript(POST_SCRIPT, [verdict, 'abc', '--body-file', TEST_BODY], BODY_ENV), /must be a positive integer/);
  });
}

check('post-review.cjs rejects a body-file path other than the locked one', () => {
  assertRejects(runScript(POST_SCRIPT, ['comment', '1', '--body-file', '../../etc/passwd'], BODY_ENV), /--body-file must be/);
});

check('post-review.cjs rejects an inline --body (body must come from the locked file)', () => {
  assertRejects(runScript(POST_SCRIPT, ['comment', '1', '--body', 'inline text'], BODY_ENV), /expected --body-file/);
});

check('post-review.cjs refuses to post when the body file is absent (no gh call)', () => {
  assert(!fs.existsSync(TEST_BODY), `precondition: ${TEST_BODY} must not exist during CI`);
  assertRejects(runScript(POST_SCRIPT, ['comment', '1', '--body-file', TEST_BODY], BODY_ENV), /does not exist/);
});

function runGuard(payload, extraEnv) {
  const res = spawnSync('node', [GUARD], {
    cwd: ROOT,
    encoding: 'utf8',
    input: JSON.stringify(payload),
    env: { ...process.env, ...extraEnv },
  });
  return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}
const bashPayload = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const writePayload = (filePath) => ({ tool_name: 'Write', tool_input: { file_path: filePath, content: 'x' } });

check('guard does NOT block the post wrapper (the load-bearing post must run)', () => {
  const { status } = runGuard(bashPayload(`node ${REVIEW}/${POST_SCRIPT} comment 1 --body-file ${TEST_BODY}`), BODY_ENV);
  assert(status === 0, `expected exit 0, got ${status}`);
});

check('guard AUTHORISES the Write to exactly REVIEW_BODY_FILE (permissionDecision allow)', () => {
  const { status, stdout } = runGuard(writePayload(TEST_BODY), BODY_ENV);
  assert(status === 0, `expected exit 0, got ${status}`);
  let decision;
  try {
    decision = JSON.parse(stdout).hookSpecificOutput.permissionDecision;
  } catch (e) {
    throw new Error(`expected a JSON permission decision on stdout, got: ${stdout.trim()}`);
  }
  assert(decision === 'allow', `expected permissionDecision "allow", got ${JSON.stringify(decision)}`);
});

check('guard refuses a Write to any path other than REVIEW_BODY_FILE', () => {
  const other = path.join(ROOT, 'not-the-body.md');
  const { status } = runGuard(writePayload(other), BODY_ENV);
  assert(status === 2, `expected exit 2 (block), got ${status}`);
});

check('guard refuses Edit even to the body path (only a Write may create it)', () => {
  const { status } = runGuard({ tool_name: 'Edit', tool_input: { file_path: TEST_BODY, new_string: 'x' } }, BODY_ENV);
  assert(status === 2, `expected exit 2 (block), got ${status}`);
});

check('guard blocks network tools (WebFetch)', () => {
  const { status } = runGuard({ tool_name: 'WebFetch', tool_input: { url: 'https://example.com' } }, BODY_ENV);
  assert(status === 2, `expected exit 2 for WebFetch, got ${status}`);
});

const review = readProfile(`${REVIEW}/review.settings.json`);

check('review profile denies all raw gh (Bash(gh:*))', () => {
  assert(review.deny.includes('Bash(gh:*)'), 'missing "Bash(gh:*)" in deny');
});
check('review profile allows no raw gh command', () => {
  const rawGh = review.allow.filter((r) => /^Bash\(gh[ :]/.test(r));
  assert(rawGh.length === 0, `raw gh still allowed: ${rawGh.join(', ')}`);
});
check('review profile allows every fetch wrapper', () => {
  for (const s of FETCH_SCRIPTS) {
    assert(review.allow.includes(`Bash(node ${REVIEW}/${s}:*)`), `missing allow for ${s}`);
  }
});
check('review profile allows the backlog wrapper', () => {
  assert(
    review.allow.includes(`Bash(node ${REVIEW}/${BACKLOG_SCRIPT}:*)`),
    `missing allow for ${BACKLOG_SCRIPT}`
  );
});
check('review profile: every allowed wrapper script exists on disk', () => {
  const re = new RegExp(`^Bash\\(node ${REVIEW.replace(/[.]/g, '\\.')}/([\\w.-]+\\.cjs):\\*\\)$`);
  for (const rule of review.allow) {
    const m = rule.match(re);
    if (m) assert(fs.existsSync(path.join(ROOT, REVIEW, m[1])), `allow rule points at missing ${m[1]}`);
  }
});

check('review profile allows the post wrapper', () => {
  assert(review.allow.includes(`Bash(node ${REVIEW}/${POST_SCRIPT}:*)`), 'missing post-review.cjs allow');
});

check('review profile lets the session read the body path from the environment', () => {
  assert(review.allow.includes(`Bash(printenv ${BODY_ENV_VAR})`), `missing "Bash(printenv ${BODY_ENV_VAR})" allow`);
});

check('review profile carries NO Write allow rule (the hook authorises the body Write)', () => {
  const writeAllows = review.allow.filter((r) => /^Write\(/.test(r));
  assert(writeAllows.length === 0, `review profile must not allow Write via a profile rule, found: ${writeAllows.join(', ')}`);
});

check('review profile does NOT blanket-deny Write (would override the hook allow)', () => {
  assert(!review.deny.includes('Write'), 'a bare "Write" deny outranks the hook permissionDecision allow');
});

check('review profile wires the review-guard PreToolUse hook on the write/network/bash tools', () => {
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, REVIEW, 'review.settings.json'), 'utf8'));
  const pre = (json.hooks && json.hooks.PreToolUse) || [];
  const wired = pre.some(
    (entry) =>
      /Write/.test(entry.matcher || '') &&
      (entry.hooks || []).some((h) => /review-guard\.cjs/.test(h.command || ''))
  );
  assert(wired, 'review profile must wire review-guard.cjs on a matcher that includes Write');
});

check('every wrapper command in the skill is a prefix of a review allow rule (no silent denial)', () => {
  const skill = fs.readFileSync(path.join(ROOT, SKILL), 'utf8');
  const cmds = [...new Set([...skill.matchAll(/node \.claude\/review\/[\w.-]+\.cjs/g)].map((m) => m[0]))];
  assert(cmds.length > 0, 'no wrapper commands found in the skill — did the skill change shape?');
  const prefixes = review.allow
    .filter((r) => r.startsWith('Bash(node '))
    .map((r) => r.slice('Bash('.length, r.indexOf(':*)')));
  for (const c of cmds) {
    assert(prefixes.includes(c), `skill uses "${c}" but no review allow rule matches it`);
  }
});

const skillText = fs.readFileSync(path.join(ROOT, SKILL), 'utf8');

check('the skill reads the body path from the environment and posts with --body-file', () => {
  assert(skillText.includes(`printenv ${BODY_ENV_VAR}`), `skill must read the body path via printenv ${BODY_ENV_VAR}`);
  assert(/post-review\.cjs\s+\S+\s+\S+\s+--body-file/.test(skillText), 'skill must post with --body-file');
});

check('the skill no longer Writes the body to a sensitive .claude/ dotfile path', () => {
  const sensitive = [...skillText.matchAll(/Write\s+(\.claude\/[\w./-]+)/g)].map((m) => m[1]);
  assert(sensitive.length === 0, `skill Writes to sensitive path(s) that would be denied: ${JSON.stringify(sensitive)}`);
});

check('the review-body template exists and the conventions point to it', () => {
  assert(fs.existsSync(path.join(ROOT, TEMPLATE)), `missing ${TEMPLATE}`);
  const conv = fs.readFileSync(path.join(ROOT, CONVENTIONS), 'utf8');
  assert(conv.includes(TEMPLATE), `${CONVENTIONS} must reference the body template at ${TEMPLATE}`);
});

check('the shared review conventions exist and both skills reference them', () => {
  assert(fs.existsSync(path.join(ROOT, CONVENTIONS)), `missing ${CONVENTIONS}`);
  for (const s of [SKILL, LOCAL_SKILL]) {
    assert(fs.existsSync(path.join(ROOT, s)), `missing ${s}`);
    const text = fs.readFileSync(path.join(ROOT, s), 'utf8');
    assert(text.includes(CONVENTIONS), `${s} must reference ${CONVENTIONS}`);
  }
});

const workflowText = fs.readFileSync(path.join(ROOT, WORKFLOW), 'utf8');

check('the workflow exports REVIEW_BODY_FILE under the per-run workdir', () => {
  assert(/mktemp -d \/tmp\/pr-review\./.test(workflowText), 'workflow workdir must be mktemp -d /tmp/pr-review.<rand>');
  const m = workflowText.match(new RegExp(`${BODY_ENV_VAR}="\\$workdir/([\\w.-]+)"`));
  assert(m, `workflow must export ${BODY_ENV_VAR}="$workdir/<file>"`);
  assert(m[1] === BODY_NAME, `workflow body file "${m[1]}" must match the shared name "${BODY_NAME}"`);
});

check('the workflow runs the session under the review profile', () => {
  assert(workflowText.includes(`${REVIEW}/review.settings.json`), 'workflow must select the review profile');
});

check('the workflow fails a run that posted no review', () => {
  assert(/pulls\/\$\{PR_NUMBER\}\/reviews/.test(workflowText), 'verification must query the PR reviews endpoint');
  assert(workflowText.includes('commit_id') && /grep -c "\^\$\{HEAD_SHA\}\$"/.test(workflowText),
    'verification must confirm a review pinned to the reviewed HEAD_SHA');
  assert(/posted no review/.test(workflowText) && /exit 1/.test(workflowText),
    'verification must fail the job (exit 1) when no review was posted');
});

if (failures > 0) {
  process.stdout.write(`\n${failures} check(s) FAILED\n`);
  process.exit(1);
}
process.stdout.write('\nAll review-harness rule checks passed.\n');
