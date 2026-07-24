#!/usr/bin/env node
'use strict';

const { assertNumber, runGh } = require('./_gh.cjs');

const pr = process.argv[2];
assertNumber(pr, 'PR number');

process.stdout.write(
  runGh(['pr', 'view', pr, '--json', 'number,title,body,headRefName,baseRefName,labels,commits,files'])
);
