const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatDate(isoDateTime: string): string {
  return dateFormat.format(new Date(isoDateTime));
}

// The API counts days in UTC, so the label must not move to the reader's time zone.
const utcDayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/** `2026-12-30` as `Dec 30`. */
export function formatUtcDay(isoDate: string): string {
  return utcDayFormat.format(new Date(isoDate));
}

const dateAndTimeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatDateAndTime(isoDateTime: string): string {
  return dateAndTimeFormat.format(new Date(isoDateTime));
}
