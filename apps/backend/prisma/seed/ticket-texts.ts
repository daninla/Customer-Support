export const TICKET_PROBLEMS = [
  {
    title: 'Cannot export invoices',
    description: 'Exporting last month to PDF ends with an empty file.',
  },
  {
    title: 'Password reset email never arrives',
    description: 'I requested a new password twice and nothing reached my inbox or spam folder.',
  },
  {
    title: 'Charged twice for one subscription',
    description: 'My card statement shows two identical payments on the same day.',
  },
  {
    title: 'Dashboard loads very slowly',
    description: 'The first screen takes almost a minute to appear since this week.',
  },
  {
    title: 'Mobile app crashes on start',
    description: 'The app closes right after the splash screen on my phone.',
  },
  {
    title: 'Wrong company name on receipts',
    description: 'We renamed the company, but receipts still show the old name.',
  },
  {
    title: 'Cannot invite a new team member',
    description: 'The invite button does nothing when I enter a colleague address.',
  },
  {
    title: 'CSV import skips rows',
    description: 'Only about half of the contacts from our file appear after the import.',
  },
  {
    title: 'Two-factor code is rejected',
    description: 'The code from my authenticator app is always reported as invalid.',
  },
  {
    title: 'Request to change billing cycle',
    description: 'We would like to pay yearly instead of monthly from the next period.',
  },
  {
    title: 'Notifications arrive in the wrong language',
    description: 'My profile is set to English, but the emails come in German.',
  },
  {
    title: 'Search does not find recent orders',
    description: 'Orders created today are missing from the search results.',
  },
] as const;

export const CUSTOMERS = [
  { name: 'Olena Koval', email: 'olena.koval@example.com' },
  { name: 'James Carter', email: 'james.carter@example.com' },
  { name: 'Marta Nowak', email: 'marta.nowak@example.org' },
  { name: 'Lucas Martin', email: 'lucas.martin@example.net' },
  { name: 'Aisha Bello', email: 'aisha.bello@example.com' },
  { name: 'Kenji Sato', email: 'kenji.sato@example.org' },
  { name: 'Emma Fischer', email: 'emma.fischer@example.net' },
  { name: 'Diego Alvarez', email: 'diego.alvarez@example.com' },
  { name: 'Priya Nair', email: 'priya.nair@example.org' },
  { name: 'Noah Jensen', email: 'noah.jensen@example.net' },
] as const;

export const COMMENT_TEXTS = [
  'Asked the customer for a screenshot and the exact time it happened.',
  'I could reproduce this on a test account.',
  'The customer confirmed the details and is waiting for an update.',
  'Passed the logs to the engineering team.',
  'Sent the customer a workaround for the time being.',
  'Followed up with the customer by email.',
] as const;
