import { spawnSync } from 'node:child_process';

/**
 * The versions of a package already on npm, oldest first, or [] if it has never been published.
 * @param {string} name
 * @returns {string[]}
 */
export function publishedVersions(name) {
    const result = spawnSync('npm', ['view', name, 'versions', '--json'], {
        encoding: 'utf8',
        shell: process.platform === 'win32',
    });

    if (result.status !== 0) {
        if (/E404/.test(result.stderr)) return [];
        throw new Error(`Could not read published versions of ${name}:\n${result.stderr.trim()}`);
    }

    const versions = JSON.parse(result.stdout.trim() || '[]');
    return Array.isArray(versions) ? versions : [versions];
}
