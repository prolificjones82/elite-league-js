import assert from 'node:assert/strict';
import test from 'node:test';

import { toDate } from '../dist/index.js';

/** Run fn with the process time zone set to tz, then restore it. */
function inTimeZone(tz, fn) {
    const original = process.env.TZ;
    process.env.TZ = tz;

    try {
        return fn();
    } finally {
        if (original === undefined) delete process.env.TZ;
        else process.env.TZ = original;
    }
}

test('toDate reads a date and time as UK summer time (BST)', () => {
    assert.equal(toDate('2025-09-17 19:46:59').toISOString(), '2025-09-17T18:46:59.000Z');
});

test('toDate reads a date and time as UK winter time (GMT)', () => {
    assert.equal(toDate('2026-01-10 19:00:00').toISOString(), '2026-01-10T19:00:00.000Z');
});

test('toDate gives the same moment whatever the machine time zone', () => {
    for (const tz of ['UTC', 'America/New_York', 'Asia/Tokyo', 'Europe/London']) {
        const iso = inTimeZone(tz, () => toDate('2025-09-17 19:46:59').toISOString());

        assert.equal(iso, '2025-09-17T18:46:59.000Z', tz);
    }
});

test('toDate handles the days the clocks change', () => {
    // Clocks go forward at 01:00 GMT on 30 March 2025
    assert.equal(toDate('2025-03-30 00:30:00').toISOString(), '2025-03-30T00:30:00.000Z');
    assert.equal(toDate('2025-03-30 02:30:00').toISOString(), '2025-03-30T01:30:00.000Z');
    // Clocks go back at 01:00 GMT on 26 October 2025
    assert.equal(toDate('2025-10-26 00:30:00').toISOString(), '2025-10-25T23:30:00.000Z');
    assert.equal(toDate('2025-10-26 02:30:00').toISOString(), '2025-10-26T02:30:00.000Z');
});

test('toDate keeps the calendar day of a date in any time zone', () => {
    for (const tz of ['UTC', 'America/New_York', 'Pacific/Auckland']) {
        const day = inTimeZone(tz, () => {
            const date = toDate('1999-02-15');

            return [date.getFullYear(), date.getMonth() + 1, date.getDate()];
        });

        assert.deepEqual(day, [1999, 2, 15], tz);
    }
});

test('toDate rejects values that are not API dates', () => {
    for (const value of ['', '2025-09-17T19:46:59', '17/09/2025', '2025-13-01', '2025-02-30']) {
        assert.throws(() => toDate(value), RangeError, value);
    }
});

test('toDate reads a date and time in another time zone when given one', () => {
    // A shot's real_date is Central European time, an hour ahead of UK time all year
    assert.equal(
        toDate('2025-09-17 20:50:15', { timeZone: 'Europe/Prague' }).toISOString(),
        '2025-09-17T18:50:15.000Z',
    );
    assert.equal(
        toDate('2026-01-01 17:04:59', { timeZone: 'Europe/Prague' }).toISOString(),
        '2026-01-01T16:04:59.000Z',
    );
});

test('toDate defaults to UK time', () => {
    assert.equal(
        toDate('2025-09-17 19:46:59').toISOString(),
        toDate('2025-09-17 19:46:59', { timeZone: 'Europe/London' }).toISOString(),
    );
});

test('toDate ignores the time zone for a date without a time', () => {
    const date = toDate('1999-02-15', { timeZone: 'Asia/Tokyo' });

    assert.deepEqual([date.getFullYear(), date.getMonth() + 1, date.getDate()], [1999, 2, 15]);
});

test('toDate rejects an unknown time zone', () => {
    assert.throws(() => toDate('2025-09-17 19:46:59', { timeZone: 'Not/AZone' }), RangeError);
});
