import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = join(__dirname, '..', '..', '..');

const readRepoFile = (path: string) =>
  readFileSync(join(repoRoot, path), 'utf8');

const workflow = readRepoFile('.github/workflows/provision_only_release.yml');
const versionAction = readRepoFile(
  '.github/actions/version_artifact/action.yml'
);

const concurrencyBlock = workflow.match(/^concurrency:\n((?: {2}.+\n)+)/m)?.[1];

describe('provision_only_release concurrent merges', () => {
  it('queues release runs per branch instead of giving each run its own group', () => {
    expect(concurrencyBlock).toMatch(
      /group: \$\{\{ github\.workflow \}\}-\$\{\{ github\.head_ref \|\| github\.ref \}\}/
    );
  });

  it('cancels superseded runs only for pull requests, never an in-progress release', () => {
    expect(concurrencyBlock).toMatch(
      /cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/
    );
  });

  it('versions from the branch tip so the bump commit fast-forwards', () => {
    expect(versionAction).toMatch(/ref: \$\{\{ github\.ref \}\}/);
  });

  it('pushes the bump commit and tag atomically', () => {
    expect(versionAction).toMatch(/git push --atomic --follow-tags/);
  });
});
