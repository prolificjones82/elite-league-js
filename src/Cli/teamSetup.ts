import type { Standings } from '../Response';

export type TeamChoice = { id: number; name: string };

/** Every team in the standings once, sorted by name, so the list reads like a directory. */
export function teamsFromStandings(standings: Standings): TeamChoice[] {
    const teams = new Map<number, string>();

    for (const group of standings ?? []) {
        for (const club of group?.clubs ?? []) {
            teams.set(club.id, club.name);
        }
    }

    return [...teams]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));
}

/**
 * Set `key=value` in the text of a `.env` file: replace the line that sets `key` (keeping an
 * `export ` in front of it), or add one at the end. Other lines, and Windows line endings, are
 * kept as they are.
 */
export function setEnvValue(text: string, key: string, value: string): string {
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text === '' ? [] : text.split(/\r?\n/);
    const trailing = lines.length > 0 && lines[lines.length - 1] === '';
    if (trailing) lines.pop();

    const pattern = new RegExp(`^(\\s*export\\s+)?${key}\\s*=`);
    let found = false;
    const updated = lines.map((line) => {
        const match = pattern.exec(line);
        if (!match) return line;
        found = true;
        return `${match[1] ?? ''}${key}=${value}`;
    });

    if (!found) updated.push(`${key}=${value}`);

    return updated.join(eol) + eol;
}

/** The year the current season started: seasons run from about September to April. */
export function currentSeason(now: Date): number {
    const year = now.getUTCFullYear();

    return now.getUTCMonth() >= 7 ? year : year - 1;
}
