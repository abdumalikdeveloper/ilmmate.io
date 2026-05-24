/**
 * SM-2 spaced repetition algorithm.
 *
 * Reference: https://super-memory.com/english/ol/sm2.htm
 *
 * The user grades each card after seeing it. The grade updates three fields
 * on the card:
 *   - ease (factor): how easy the card is. Starts at 2.5.
 *   - interval: days until next review.
 *   - repetitions: count of successful recalls in a row.
 *
 * We accept 4 grades (0=again, 1=hard, 2=good, 3=easy) — slightly simpler
 * than the canonical 6-grade SM-2 to fit a clean 4-button UI.
 */

export type ReviewGrade = 0 | 1 | 2 | 3 // again | hard | good | easy

export type CardSchedulingState = {
  ease: number
  interval: number // days
  repetitions: number
}

export type SchedulingResult = CardSchedulingState & {
  /** Next review date in ms since epoch. Add to current time. */
  dueInMs: number
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/**
 * Compute next scheduling state from previous state + user's grade.
 *
 * Grades:
 *   0 (again) — couldn't recall. Reset repetitions, show again in 1 min.
 *   1 (hard)  — recalled with effort. Smaller interval, ease drops.
 *   2 (good)  — solid recall. Standard interval, ease stable.
 *   3 (easy)  — instant recall. Bigger interval, ease grows.
 */
export function scheduleNext(
  prev: CardSchedulingState,
  grade: ReviewGrade,
): SchedulingResult {
  let { ease, interval, repetitions } = prev

  // Ease floor — never below 1.3 (SM-2 standard)
  const MIN_EASE = 1.3

  if (grade === 0) {
    // Again — reset and show in ~1 minute
    return {
      ease: Math.max(MIN_EASE, ease - 0.2),
      interval: 0,
      repetitions: 0,
      dueInMs: 60 * 1000, // 1 minute
    }
  }

  // Successful recall (grade >= 1)
  repetitions += 1

  // Adjust ease based on grade
  if (grade === 1) ease = Math.max(MIN_EASE, ease - 0.15)
  else if (grade === 3) ease = ease + 0.15
  // grade === 2 (good): ease stays the same

  // Compute new interval
  if (repetitions === 1) {
    interval = grade === 1 ? 1 : grade === 3 ? 4 : 1 // hard=1d, good=1d, easy=4d
  } else if (repetitions === 2) {
    interval = grade === 1 ? 3 : grade === 3 ? 7 : 6
  } else {
    // Standard SM-2 formula: I(n) = I(n-1) * EF
    const multiplier = grade === 1 ? 1.2 : grade === 3 ? ease * 1.3 : ease
    interval = Math.round(interval * multiplier)
  }

  // Cap at ~1 year to avoid runaway intervals
  interval = Math.min(interval, 365)

  return {
    ease,
    interval,
    repetitions,
    dueInMs: interval * MS_PER_DAY,
  }
}

/**
 * Initial state for a freshly-generated card.
 * dueAt is "now" so it shows up immediately in the queue.
 */
export function initialSchedulingState(): CardSchedulingState {
  return {
    ease: 2.5,
    interval: 0,
    repetitions: 0,
  }
}
