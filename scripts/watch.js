#!/usr/bin/env node
/**
 * Rebuild dist/ whenever a source file changes.
 *
 *   npm start
 *
 * Builds once from an empty dist/, then runs `tsc --watch` and `tsc-alias --watch` side by side:
 * tsc writes the files, and tsc-alias adds the `.js` back to their imports so Node can load them.
 * Ctrl+C stops both, and so does either one exiting.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

/** The path of a package's command-line script, run with this Node so no shell is needed. */
function bin(pkg, name) {
    const manifest = require.resolve(`${pkg}/package.json`);
    const { bin } = require(manifest);

    return join(dirname(manifest), typeof bin === 'string' ? bin : bin[name]);
}

const build = spawnSync('npm', ['run', 'build'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
});
if (build.status !== 0) process.exit(build.status ?? 1);

const watchers = [
    [bin('typescript', 'tsc'), '-p', 'tsconfig.json', '--watch', '--preserveWatchOutput'],
    [bin('tsc-alias', 'tsc-alias'), '-p', 'tsconfig.json', '--watch'],
].map((args) => spawn(process.execPath, args, { stdio: 'inherit' }));

let stopping = false;

function stop(code) {
    if (stopping) return;
    stopping = true;

    for (const watcher of watchers) {
        if (watcher.exitCode === null) watcher.kill();
    }
    process.exitCode = code;
}

for (const watcher of watchers) {
    watcher.on('exit', (code) => stop(code ?? 0));
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
