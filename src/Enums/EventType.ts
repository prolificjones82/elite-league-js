import type { PeriodEvent, ShootoutEvent } from '../Response/index.js';

/**
 * Display text for a match event, keyed by the `type` the API sends:
 * `EventType[event.type]` gives e.g. "Goal". Events keep their raw `type`.
 */
export enum EventType {
    goal = 'Goal',
    penalty = 'Penalty',
    goalkeeperChange = 'Goalkeeper Change',
    timeout = 'Timeout',
    videoReview = 'Video Review',
    /** A penalty shot during play, not the shootout. */
    penaltyShootout = 'Penalty Shot',
    shootout = 'Shootout',
}

// Fails to compile if EventType's keys and the event types' `type` values drift apart
type ApiEventType = PeriodEvent['type'] | ShootoutEvent['type'];
type Expect<T extends true> = T;
type SameKeys<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type EventTypeMatchesEvents = Expect<SameKeys<keyof typeof EventType, ApiEventType>>;
