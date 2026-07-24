#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { fail, assertNumber, runGh } = require('./_gh.cjs');

const ALLOWED_BODY_FILE = path.resolve(process.env.REVIEW_BODY_FILE || 'review-body.md');

const [pr] = process.argv.slice(2);
assertNumber(pr, 'PR number');

const { headRefOid } = JSON.parse(runGh(['pr', 'view', pr, '--json', 'headRefOid']));
if (!headRefOid) {
  fail(`could not resolve the head commit of PR #${pr}`);
}

const reviewedCommits = runGh([
  'api',
  '--paginate',
  `repos/{owner}/{repo}/pulls/${pr}/reviews`,
  '--jq',
  '.[].commit_id',
])
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean);

if (!reviewedCommits.includes(headRefOid)) {
  fail(
    `no review pinned to the current head ${headRefOid.slice(0, 12)} of PR #${pr}; ` +
      `leaving ${ALLOWED_BODY_FILE} in place. Post the review first, then re-run.`
  );
}

const where = `PR #${pr} at ${headRefOid.slice(0, 12)}`;
if (fs.existsSync(ALLOWED_BODY_FILE)) {
  fs.rmSync(ALLOWED_BODY_FILE);
  process.stdout.write(`Verified a review on ${where}; removed ${ALLOWED_BODY_FILE}.\n`);
} else {
  process.stdout.write(`Verified a review on ${where}; ${ALLOWED_BODY_FILE} already gone.\n`);
}
