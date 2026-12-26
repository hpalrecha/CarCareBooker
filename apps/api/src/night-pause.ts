/**
 * Night pause for session cleanup, so the database can sleep.
 * Off unless TIMERS_NIGHT_PAUSE=true. Quiet from 22:00 to 08:00 IST.
 * Expired sessions are still refused at night; only their deletion waits.
 */
export function nightPauseEnabled(): boolean {
  return process.env.TIMERS_NIGHT_PAUSE === 'true';
}

export function nightPaused(now: number = Date.now()): boolean {
  if (!nightPauseEnabled()) return false;
  const hourIST = new Date(now + 5.5 * 60 * 60 * 1000).getUTCHours();
  return hourIST >= 22 || hourIST < 8;
}
