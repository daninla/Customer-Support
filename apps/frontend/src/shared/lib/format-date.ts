const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatDate(isoDateTime: string): string {
  return dateFormat.format(new Date(isoDateTime));
}
