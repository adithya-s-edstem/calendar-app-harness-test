#!/usr/bin/env node
'use strict';

const { runGh } = require('./_gh.cjs');

const issues = JSON.parse(
  runGh(['issue', 'list', '--state', 'open', '--limit', '100', '--json', 'number,title,labels,milestone,updatedAt'])
);
const pullRequests = JSON.parse(
  runGh(['pr', 'list', '--state', 'open', '--limit', '50', '--json', 'number,title,headRefName'])
);

process.stdout.write(JSON.stringify({ issues, pullRequests }));
