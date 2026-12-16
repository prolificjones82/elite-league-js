#!/usr/bin/env node
/**
 * Release the package: tag a version and push it, so GitHub Actions stages it on npm
 * (.github/workflows/publish.yml, which runs scripts/publish.js) for you to approve.
 *
 *   npm run release              # check, test, build, choose a version, tag, push
 *   npm run release -- --dry-run # everything except bumping, tagging and pushing
 *
 * Steps:
 *   1. Require the `main` branch, a clean working tree, and no difference from origin/main.
 *   2. Run the type check, format check, tests (which build) and package lint.
 *   3. Ask which version to release (the current one is only offered if it isn't on npm yet).
 *   4. Commit the bump and tag it X.Y.Z, with no `v` (`npm version`), or tag the current version.
 *   5. Push the commit and tag to origin. The tag starts the publish workflow, which stages it
 *      under the prerelease id as dist-tag (e.g. `alpha`) or `latest`. It goes live when you
 *      approve it on npmjs.com. Until the first stable version is published, the workflow also
 *      moves `latest` to a prerelease once it's approved.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { publishedVersions } from './published-versions.js';
import { distTagFor, movesLatest, nextVersions, parseVersion } from './release-version.js';

const RELEASE_BRANCH = 'main';
const dryRun = process.argv.includes('--dry-run');

function run(command, args) {
    console.log(`\n$ ${command} ${args.join(' ')}`);
    const result = spawnSync(command, args, { stdio: 'inherit' });

    if (result.status !== 0) {
        throw new Error(`"${command} ${args.join(' ')}" failed (exit code ${result.status}).`);
    }
}

function capture(command, args) {
    const result = spawnSync(command, args, { encoding: 'utf8' });
    return { ok: result.status === 0, stdout: result.stdout.trim(), stderr: result.stderr.trim() };
}

function tagOnGitHub(tag) {
    return capture('git', ['ls-remote', '--exit-code', '--tags', 'origin', `refs/tags/${tag}`]).ok;
}

function readPackage() {
    return JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
}

function checkGitState() {
    const branch = capture('git', ['branch', '--show-current']).stdout;
    if (branch !== RELEASE_BRANCH) {
        throw new Error(
            `Releases must be made from "${RELEASE_BRANCH}" (currently on "${branch}").`,
        );
    }

    if (capture('git', ['status', '--porcelain']).stdout !== '') {
        throw new Error('The working tree has uncommitted changes. Commit or stash them first.');
    }

    run('git', ['fetch', 'origin', RELEASE_BRANCH]);
    const local = capture('git', ['rev-parse', 'HEAD']).stdout;
    const remote = capture('git', ['rev-parse', `origin/${RELEASE_BRANCH}`]).stdout;
    if (local !== remote) {
        throw new Error(
            `Local ${RELEASE_BRANCH} differs from origin/${RELEASE_BRANCH}. Pull or push first.`,
        );
    }
}

async function chooseVersion(current, published) {
    const options = [];

    if (!published.includes(current)) {
        // A pushed tag means the Publish workflow may have staged it already, waiting for approval
        const label = tagOnGitHub(current)
            ? 'current (not live: tag already pushed, so it may be staged on npmjs.com waiting for approval)'
            : 'current (not yet published)';
        options.push({ label, version: current });
    }
    options.push(...nextVersions(current).filter(({ version }) => !published.includes(version)));

    console.log(`\nCurrent version: ${current}`);
    console.log(
        `Published versions: ${published.length ? published.slice(-5).join(', ') : 'none'}`,
    );
    console.log('\nWhich version do you want to release?');
    options.forEach(({ label, version }, index) =>
        console.log(`  ${index + 1}) ${version}  (${label})`),
    );
    console.log(`  ${options.length + 1}) enter a version`);
    console.log('  q) cancel');

    // Read answers line by line so none are lost when input is piped
    const rl = createInterface({ input: process.stdin });
    const lines = rl[Symbol.asyncIterator]();
    const ask = async (prompt) => {
        process.stdout.write(prompt);
        const { value, done } = await lines.next();
        if (done) throw new Error('No answer given.');
        return value;
    };

    try {
        const answer = (await ask('\n> ')).trim().toLowerCase();
        if (answer === 'q' || answer === '') return null;

        const choice = Number(answer);
        let version;

        if (choice >= 1 && choice <= options.length) {
            version = options[choice - 1].version;
        } else if (choice === options.length + 1) {
            version = (await ask('Version: ')).trim();
            parseVersion(version);
        } else {
            throw new Error(`"${answer}" isn't one of the options.`);
        }

        if (published.includes(version)) {
            throw new Error(`${version} is already published to npm.`);
        }

        const distTag = distTagFor(version);
        const moveLatest = movesLatest(version, published);
        const alsoLatest = moveLatest
            ? ' (and move "latest", as there\'s no stable release yet)'
            : '';
        const confirm = await ask(
            `\nRelease ${version} under the "${distTag}" tag${alsoLatest}${dryRun ? ' (dry run)' : ''}? [y/N] `,
        );

        return confirm.trim().toLowerCase() === 'y' ? { version, distTag, moveLatest } : null;
    } finally {
        rl.close();
    }
}

async function main() {
    const { name, version: current } = readPackage();
    console.log(`Releasing ${name}${dryRun ? ' (dry run)' : ''}`);

    checkGitState();

    run('npm', ['run', 'check']);
    run('npm', ['run', 'format:check']);
    run('npm', ['test']);
    run('npm', ['run', 'lint:package']);

    const release = await chooseVersion(current, publishedVersions(name));
    if (!release) {
        console.log('\nRelease cancelled.');
        return;
    }

    const { version, distTag, moveLatest } = release;
    const tag = version;
    const publishes = `GitHub Actions stages it under "${distTag}" for you to approve on npmjs.com${moveLatest ? ', then moves "latest"' : ''}`;

    if (dryRun) {
        console.log(
            `\nDry run: would ${version === current ? `tag ${tag}` : `bump to ${version} and tag ${tag}`} and push. ${publishes}.`,
        );
        run('npm', ['publish', '--dry-run', '--tag', distTag]);
        return;
    }

    if (version === current) {
        if (!capture('git', ['rev-parse', '--verify', '--quiet', `refs/tags/${tag}`]).ok) {
            run('git', ['tag', '-a', tag, '-m', `Release ${tag}`]);
        }
    } else {
        // An empty prefix stops npm adding its default `v` to the tag
        run('npm', ['version', version, '--tag-version-prefix=', '-m', 'Release %s']);
    }

    // Pushing a tag that's already on GitHub doesn't start the publish workflow
    const tagWasPushed = tagOnGitHub(tag);

    run('git', ['push', '--follow-tags', 'origin', RELEASE_BRANCH]);

    if (tagWasPushed) {
        console.log(
            `\nThe tag ${tag} was already on GitHub, so the push didn't start a publish. If ${tag} is staged on npmjs.com, approve it there. Otherwise start the workflow by hand: Actions > Publish > Run workflow, with ${tag} under "Use workflow from".`,
        );
    } else {
        console.log(`\nPushed ${tag}. ${publishes}. Follow it in the repository's Actions tab.`);
    }
}

main().catch((error) => {
    console.error(`\nRelease failed: ${error.message}`);
    process.exit(1);
});
