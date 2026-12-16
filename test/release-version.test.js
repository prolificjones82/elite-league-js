import assert from 'node:assert/strict';
import test from 'node:test';
import {
    distTagFor,
    movesLatest,
    nextVersions,
    parseVersion,
    publishPlan,
} from '../scripts/release-version.js';

test('parseVersion reads stable and prerelease versions', () => {
    assert.deepEqual(parseVersion('1.2.3'), {
        major: 1,
        minor: 2,
        patch: 3,
        preid: null,
        prenum: null,
    });
    assert.deepEqual(parseVersion('1.0.0-alpha.1'), {
        major: 1,
        minor: 0,
        patch: 0,
        preid: 'alpha',
        prenum: 1,
    });
});

test('parseVersion rejects versions it cannot bump safely', () => {
    for (const version of ['1.2', 'v1.2.3', '1.2.3-alpha', '1.2.3-alpha.x', '1.2.3+build']) {
        assert.throws(() => parseVersion(version), /Unsupported version/, version);
    }
});

test('nextVersions from a stable version offers patch, minor and major', () => {
    assert.deepEqual(nextVersions('1.2.3'), [
        { label: 'patch', version: '1.2.4' },
        { label: 'minor', version: '1.3.0' },
        { label: 'major', version: '2.0.0' },
    ]);
});

test('nextVersions from a prerelease offers the next prerelease and the stable release', () => {
    assert.deepEqual(nextVersions('1.0.0-alpha.1'), [
        { label: 'next alpha', version: '1.0.0-alpha.2' },
        { label: 'release', version: '1.0.0' },
    ]);
    assert.deepEqual(nextVersions('1.4.0-beta.0'), [
        { label: 'next beta', version: '1.4.0-beta.1' },
        { label: 'release', version: '1.4.0' },
    ]);
});

test('distTagFor uses the prerelease id, or latest for stable versions', () => {
    assert.equal(distTagFor('1.0.0-alpha.2'), 'alpha');
    assert.equal(distTagFor('2.0.0-rc.0'), 'rc');
    assert.equal(distTagFor('1.0.0'), 'latest');
});

test('movesLatest is true for a prerelease while no stable version is published', () => {
    // The real published list when 1.0.0-rc.4 would be next, including an odd early version
    const published = ['0.0.0-stage', '1.0.0-rc.1', '1.0.0-rc.2', '1.0.0-rc.3'];

    assert.equal(movesLatest('1.0.0-rc.4', published), true);
    assert.equal(movesLatest('1.0.0-rc.1', []), true);
});

test('movesLatest is false once a stable version is published', () => {
    assert.equal(movesLatest('1.1.0-rc.1', ['1.0.0-rc.3', '1.0.0']), false);
});

test('movesLatest is false for a stable version, which is published under latest anyway', () => {
    assert.equal(movesLatest('1.0.0', ['1.0.0-rc.3']), false);
});

test('publishPlan stages a new prerelease, then waits for approval to move latest', () => {
    assert.deepEqual(publishPlan('1.0.0-rc.5', ['1.0.0-rc.3', '1.0.0-rc.4']), {
        stage: true,
        distTag: 'rc',
        moveLatest: true,
        waitForApproval: true,
    });
});

test('publishPlan only moves latest for a prerelease that is already live', () => {
    // A re-run after a late approval
    assert.deepEqual(publishPlan('1.0.0-rc.5', ['1.0.0-rc.4', '1.0.0-rc.5']), {
        stage: false,
        distTag: 'rc',
        moveLatest: true,
        waitForApproval: false,
    });
});

test('publishPlan stages a stable version under latest without moving anything', () => {
    assert.deepEqual(publishPlan('1.0.0', ['1.0.0-rc.5']), {
        stage: true,
        distTag: 'latest',
        moveLatest: false,
        waitForApproval: false,
    });
});

test('publishPlan leaves latest alone for a prerelease after a stable release', () => {
    assert.deepEqual(publishPlan('1.1.0-rc.1', ['1.0.0']), {
        stage: true,
        distTag: 'rc',
        moveLatest: false,
        waitForApproval: false,
    });
});

test('publishPlan does nothing for a stable version that is already live', () => {
    assert.deepEqual(publishPlan('1.0.0', ['1.0.0-rc.5', '1.0.0']), {
        stage: false,
        distTag: 'latest',
        moveLatest: false,
        waitForApproval: false,
    });
});
