const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatDate(isoDateTime: string): string {
  return dateFormat.format(new Date(isoDateTime));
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
