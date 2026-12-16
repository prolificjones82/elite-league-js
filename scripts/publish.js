#!/usr/bin/env node
/**
 * Publish the package to npm. Run by .github/workflows/publish.yml when a version tag is pushed,
 * with npm trusted publishing, so no npm token or one-time password is needed.
 *
 *   node scripts/publish.js            # in CI: GITHUB_REF_NAME is the pushed tag
 *   node scripts/publish.js --dry-run  # anywhere: show what would be published
 *
 * Steps:
 *   1. Require the tag to match the version in package.json, and that version to be unpublished.
 *   2. `npm publish` under the prerelease id as dist-tag (e.g. `rc`) or `latest`. Trusted
 *      publishing adds a provenance statement.
 *   3. Until the first stable version is published, also move `latest` to a prerelease.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { publishedVersions } from './published-versions.js';
import { distTagFor, movesLatest } from './release-version.js';

const dryRun = process.argv.includes('--dry-run');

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

function main() {
    const { name, version } = JSON.parse(
        readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    );
    const tag = process.env.GITHUB_REF_NAME ?? version;

    if (tag !== version) {
        throw new Error(`The tag ${tag} doesn't match the version in package.json (${version}).`);
    }

    const published = publishedVersions(name);
    if (published.includes(version)) {
        throw new Error(`${name}@${version} is already published to npm.`);
    }

    const distTag = distTagFor(version);
    const moveLatest = movesLatest(version, published);

    console.log(
        `Publishing ${name}@${version} under "${distTag}"${moveLatest ? ' and moving "latest"' : ''}${dryRun ? ' (dry run)' : ''}.`,
    );

    run('npm', ['publish', '--tag', distTag, ...(dryRun ? ['--dry-run'] : [])]);

    if (moveLatest) {
        const latest = ['dist-tag', 'add', `${name}@${version}`, 'latest'];
        if (dryRun) console.log(`\nDry run: would run npm ${latest.join(' ')}`);
        else run('npm', latest);
    }
}

try {
    main();
} catch (error) {
    console.error(`\nPublish failed: ${error.message}`);
    process.exit(1);
}
