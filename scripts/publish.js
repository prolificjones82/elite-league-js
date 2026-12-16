#!/usr/bin/env node
/**
 * Stage the package on npm for a maintainer to approve. Run by .github/workflows/publish.yml when
 * a version tag is pushed, with npm trusted publishing, so no npm token is needed.
 *
 *   node scripts/publish.js            # in CI: GITHUB_REF_NAME is the pushed tag
 *   node scripts/publish.js --dry-run  # anywhere: show what would be staged
 *
 * Steps:
 *   1. Require the tag to match the version in package.json.
 *   2. `npm stage publish` under the prerelease id as dist-tag (e.g. `rc`) or `latest`, with
 *      provenance. The version goes live when a maintainer approves it on npmjs.com.
 *   3. Until the first stable version is published, also move `latest` to a prerelease: wait for
 *      the approval (up to APPROVAL_WAIT_MINUTES), then `npm dist-tag add`.
 *
 * Re-running it for a version that's already live skips staging and only moves `latest`, so a
 * late approval can be finished by re-running the workflow.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { publishedVersions } from './published-versions.js';
import { distTagFor, movesLatest } from './release-version.js';

const dryRun = process.argv.includes('--dry-run');
const APPROVAL_WAIT_MINUTES = 30;

function run(command, args) {
    console.log(`\n$ ${command} ${args.join(' ')}`);
    const result = spawnSync(command, args, {
        stdio: 'inherit',
        shell: process.platform === 'win32',
    });

    if (result.status !== 0) {
        throw new Error(`"${command} ${args.join(' ')}" failed (exit code ${result.status}).`);
    }
}

function isLive(name, version) {
    return publishedVersions(name).includes(version);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntilLive(name, version) {
    const deadline = Date.now() + APPROVAL_WAIT_MINUTES * 60_000;

    while (Date.now() < deadline) {
        if (isLive(name, version)) return true;
        await sleep(30_000);
    }

    return isLive(name, version);
}

async function main() {
    const { name, version } = JSON.parse(
        readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    );
    const tag = process.env.GITHUB_REF_NAME ?? version;

    if (tag !== version) {
        throw new Error(`The tag ${tag} doesn't match the version in package.json (${version}).`);
    }

    const published = publishedVersions(name);
    const live = published.includes(version);
    const distTag = distTagFor(version);
    const moveLatest = movesLatest(
        version,
        published.filter((v) => v !== version),
    );
    const latest = ['dist-tag', 'add', `${name}@${version}`, 'latest'];

    if (live) {
        console.log(`${name}@${version} is already live, so it isn't staged again.`);
    } else {
        console.log(
            `Staging ${name}@${version} under "${distTag}"${moveLatest ? ', then moving "latest" once approved' : ''}${dryRun ? ' (dry run)' : ''}.`,
        );
        try {
            run('npm', [
                'stage',
                'publish',
                '--tag',
                distTag,
                '--provenance',
                ...(dryRun ? ['--dry-run'] : []),
            ]);
        } catch (error) {
            // A version can only be staged once, and CI can't list staged versions to check
            throw new Error(
                `${error.message} If ${version} is already staged, approve it on npmjs.com (the package's Staged Packages tab), then re-run this workflow to finish. To stage it again instead, reject the staged copy first.`,
            );
        }
    }

    if (!moveLatest) {
        if (!live)
            console.log(`\nApprove ${version} on npmjs.com (the package's Staged Packages tab).`);
        return;
    }

    if (dryRun) {
        console.log(`\nDry run: would wait for approval, then run npm ${latest.join(' ')}`);
        return;
    }

    if (!live) {
        console.log(
            `\nApprove ${version} on npmjs.com (the package's Staged Packages tab). Waiting up to ${APPROVAL_WAIT_MINUTES} minutes to move "latest"...`,
        );

        if (!(await waitUntilLive(name, version))) {
            console.log(
                `::warning::${version} wasn't approved within ${APPROVAL_WAIT_MINUTES} minutes, so "latest" hasn't moved. After approving it, re-run this workflow to move "latest".`,
            );
            return;
        }
    }

    run('npm', latest);
}

main().catch((error) => {
    console.error(`\nPublish failed: ${error.message}`);
    process.exit(1);
});
