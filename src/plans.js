// Pro is on sale only where the PAYMENTS_LIVE environment variable is 1 (see vite.config.js). The server reads the
// same variable and is what actually enforces the limits; these numbers are for what the app says.
export const PAYMENTS_LIVE = typeof __PAYMENTS_LIVE__ !== 'undefined' && __PAYMENTS_LIVE__;

export const PRO_PRICE = '$7.99';
export const PRO_QUESTIONS = 100; // a month
export const FREE_QUESTIONS = PAYMENTS_LIVE ? 10 : 5;
export const FREE_PERIOD = PAYMENTS_LIVE ? 'this month' : 'today';
export const RESETS = PAYMENTS_LIVE ? 'Resets on the 1st (UTC).' : 'Resets at midnight UTC.';

// What the free question count is stored against: the month when Pro is on sale, otherwise the day.
export const questionPeriod = () => new Date().toISOString().slice(0, PAYMENTS_LIVE ? 7 : 10);
