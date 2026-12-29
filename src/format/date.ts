const format = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });

/** "2023-07-22" to "22 Jul 2023". */
export const formatDate = (isoDate: string): string => format.format(new Date(isoDate));
