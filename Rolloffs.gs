/**
 * WGC Men's Candlepin — Roll-off night state (lineups saved for each string, and the final reveal).
 *
 * Add this as a NEW script file next to WebApp (Extensions → Apps Script → + → Script, name it Rolloffs),
 * then Deploy → Manage deployments → edit the web app → Version: New version → Deploy, so the link stays the same.
 *
 * The commissioner's phone (Championship tab → Roll-offs) saves the whole roll-off desk here:
 *   - each string's six lineups once they're set (so the TV can show handicap, advantage and starting pins),
 *   - which string is current,
 *   - the reveal step after string 3 (0 = not started, 1 = 6th place shown … 6 = 1st place shown, 7 = champion).
 * The TV scoreboard (rolloffs.html, "Roll-offs LIVE") reads it every few seconds together with getChampionshipBoard().
 * Scores themselves still go to the Championship Night tab through submitChampionship(), as before.
 * Saving needs the commissioner PIN (set below); reading is open to everyone, for the Live Leaderboard.
 */

const RO_STATE_KEY = 'wgcRolloffState';

/** Saves the roll-off desk state sent from the phone. Returns the time it was saved. */
function saveRolloffState(json) {
  const s = JSON.parse(json || '{}');
  if (!s || typeof s !== 'object') throw new Error('Nothing to save.');
  if (!pinOk_(s.pin)) throw new Error('Sign in as commissioner on the Championship tab first.');
  delete s.pin;
  s.savedAt = Date.now();
  const text = JSON.stringify(s);
  if (text.length > 8500) throw new Error('The roll-off lineups are too large to save.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    PropertiesService.getScriptProperties().setProperty(RO_STATE_KEY, text);
  } finally {
    lock.releaseLock();
  }
  return JSON.stringify({ savedAt: s.savedAt });
}

/** The latest roll-off desk state, plus the server time so the TV can say how fresh it is. */
function getRolloffState() {
  const text = PropertiesService.getScriptProperties().getProperty(RO_STATE_KEY);
  const s = text ? JSON.parse(text) : {};
  s.now = Date.now();
  return JSON.stringify(s);
}

/** Run this from the Apps Script editor to clear last year's roll-off night before a new one. */
function clearRolloffState() {
  PropertiesService.getScriptProperties().deleteProperty(RO_STATE_KEY);
}

/* ---------- Commissioner sign-in for the Championship scoring desks ----------
 * Change this PIN before you paste the file in. Only someone with the PIN can open the roll-in and roll-off
 * scoring on the Championship tab or save roll-off lineups; everyone else gets the Live Leaderboard. */
const COMMISSIONER_PIN = '1917';

function pinOk_(pin) {
  return String(pin || '').trim() === String(COMMISSIONER_PIN).trim();
}

/** Called by the app's sign-in box. Throws if the PIN is wrong, so the app can say so. */
function checkCommissionerPin(pin) {
  Utilities.sleep(400); // slows down guessing
  if (!pinOk_(pin)) throw new Error('That PIN isn’t right.');
  return 'ok';
}
