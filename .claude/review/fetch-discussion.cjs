#!/usr/bin/env node
'use strict';

const { assertNumber, runGh } = require('./_gh.cjs');

const pr = process.argv[2];
assertNumber(pr, 'PR number');

const repo = JSON.parse(runGh(['repo', 'view', '--json', 'owner,name']));

const query = `query($owner: String!, $name: String!, $pr: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $pr) {
      comments(first: 100) {
        nodes { author { login } createdAt body }
      }
      reviews(first: 100) {
        nodes { author { login } state submittedAt body }
      }
      reviewThreads(first: 100) {
        nodes {
          isResolved
          isOutdated
          comments(first: 100) {
            nodes { author { login } path line originalLine body }
          }
        }
      }
    }
  }
}`;

process.stdout.write(
  runGh([
    'api',
    'graphql',
    '-f',
    `owner=${repo.owner.login}`,
    '-f',
    `name=${repo.name}`,
    '-F',
    `pr=${pr}`,
    '-f',
    `query=${query}`,
  ])
);
