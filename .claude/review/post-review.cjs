#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { fail, assertNumber, runGh } = require('./_gh.cjs');

const VERDICTS = { 'request-changes': '--request-changes', comment: '--comment' };
const ALLOWED_BODY_FILE = path.resolve(process.env.REVIEW_BODY_FILE || 'review-body.md');

const [verdict, pr, bodyFlag, bodyFile] = process.argv.slice(2);

if (!Object.prototype.hasOwnProperty.call(VERDICTS, verdict)) {
  fail(
    `verdict must be one of: ${Object.keys(VERDICTS).join(', ')}. ` +
      `The review bot does not approve — a human approval is required to merge. Got: ${JSON.stringify(verdict)}`
  );
}
assertNumber(pr, 'PR number');
if (bodyFlag !== '--body-file') {
  fail(`expected --body-file as the third argument, got: ${JSON.stringify(bodyFlag)}`);
}
if (path.resolve(String(bodyFile || '')) !== ALLOWED_BODY_FILE) {
  fail(`--body-file must be ${ALLOWED_BODY_FILE}, got: ${JSON.stringify(bodyFile)}`);
}
if (!fs.existsSync(ALLOWED_BODY_FILE)) {
  fail(`body file ${ALLOWED_BODY_FILE} does not exist — write the review summary there first`);
}

runGh(['pr', 'review', pr, VERDICTS[verdict], '--body-file', ALLOWED_BODY_FILE]);
process.stdout.write(`Submitted ${verdict} review on PR #${pr}.\n`);

try {
  const { reviews } = JSON.parse(runGh(['pr', 'view', pr, '--json', 'reviews']));
  const latest = (reviews || [])
    .filter((r) => r.submittedAt)
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .slice(-5)
    .map((r) => `  ${r.submittedAt}  ${(r.author && r.author.login) || '?'}  ${r.state}`);
  process.stdout.write(`Resulting review state (most recent last):\n${latest.join('\n') || '  (none)'}\n`);
} catch {
  process.stdout.write('Posted, but could not read back the resulting review state.\n');
}
