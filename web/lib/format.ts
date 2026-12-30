/** "2027-01-10" → "10 Jan 2027". UTC keeps the calendar day the same in every time zone. */
export const formatDate = (ymd: string) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
