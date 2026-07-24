'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const HOOK = path.resolve(__dirname, '..', 'protect-branches.cjs');

let passed = 0,
  failed = 0;
function ok(cond, msg) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`  FAIL: ${msg}`);
  }
}

function git(args, cwd) {
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' });
}

function bash(command, cwd) {
  const payload = { tool_name: 'Bash', cwd, tool_input: { command } };
  return spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload), encoding: 'utf8' }).status;
}

function edit(filePath, cwd) {
  const payload = { tool_name: 'Edit', cwd, tool_input: { file_path: filePath, new_string: 'x' } };
  return spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload), cwd, encoding: 'utf8' }).status;
}

function main(root) {
  const repo = path.join(root, 'repo');
  const wt = path.join(root, 'feature-wt');
  fs.mkdirSync(repo, { recursive: true });

  git(['init', '-b', 'main'], repo);
  git(['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '--allow-empty', '-m', 'init'], repo);
  git(['worktree', 'add', '-b', 'feat/x', wt, 'HEAD'], repo);

  ok(bash(`cd "${wt}" && git commit -m x`, repo) === 0, 'cd worktree && git commit (shell on main) is allowed');
  ok(bash(`cd "${wt}" ; git commit -m x`, repo) === 0, 'cd worktree ; git commit (semicolon) is allowed');
  ok(bash(`cd "${wt}" && git rebase main`, repo) === 0, 'cd worktree && git rebase is allowed');
  ok(bash(`(cd "${wt}" && git commit -m x)`, repo) === 0, 'subshell (cd worktree && git commit) is allowed');
  ok(bash(`git -C "${wt}" commit -m x`, repo) === 0, 'git -C worktree commit (shell on main) is allowed');
  ok(bash('git commit -m x', wt) === 0, 'plain git commit with cwd already in worktree is allowed');

  ok(bash('git commit -m x', repo) === 2, 'plain git commit while on main is blocked');
  ok(bash('git merge feat/x', repo) === 2, 'git merge while on main is blocked');
  ok(bash('git rebase feat/x', repo) === 2, 'git rebase while on main is blocked');
  ok(bash('git reset --hard HEAD', repo) === 2, 'git reset --hard while on main is blocked');
  ok(bash('git -c core.hooksPath=/x commit -m x', repo) === 2, 'git -c <kv> commit while on main is blocked');
  ok(bash(`git -C "${repo}" commit -m x`, wt) === 2, 'git -C main-repo commit (shell in worktree) is blocked');

  ok(bash('git status', repo) === 0, 'git status on main is allowed');
  ok(bash(`git -C "${wt}" status`, repo) === 0, 'git -C worktree status is allowed');

  ok(edit(path.join(repo, 'backend', 'main.py'), repo) === 0, 'absolute-path edit is handled (allowed, no seeds)');
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-hooktest-'));
try {
  main(root);
} catch (e) {
  failed++;
  console.error(`  FAIL: harness error — ${e.message}`);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}

console.log(`\nprotect-branches: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
