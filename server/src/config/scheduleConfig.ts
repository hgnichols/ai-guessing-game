export const DAILY_RELEASE_CRON_EXPRESSION = '0 0 * * *';
export const DAILY_RELEASE_TIMEZONE = 'America/New_York';
export const DAILY_RELEASE_DISPLAY_LABEL = '12:00 AM ET';

const offsetRegex = /(GMT|UTC)(?:(\+|-)(\d{1,2})(?::(\d{2}))?)?/;

const parseOffsetMinutes = (label: string): number => {
  const match = label.match(offsetRegex);
  if (!match) {
    return 0;
  }

  const sign = match[2] === '-' ? -1 : 1;
  const hours = match[3] ? parseInt(match[3], 10) : 0;
  const minutes = match[4] ? parseInt(match[4], 10) : 0;
  return sign * (hours * 60 + minutes);
};

const getTimeZoneOffsetMinutes = (date: Date, timeZone: string): number => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZoneName: 'shortOffset',
  });

  const tzName =
    formatter.formatToParts(date).find((part) => part.type === 'timeZoneName')?.value || 'GMT';

  return parseOffsetMinutes(tzName);
};

const getZonedDateParts = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });

  const parts = formatter.formatToParts(date);
  const getPartValue = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value || 0);

  return {
    year: getPartValue('year'),
    month: getPartValue('month'),
    day: getPartValue('day'),
  };
};

const buildMidnightUtcForZone = (reference: Date, timeZone: string): Date => {
  const { year, month, day } = getZonedDateParts(reference, timeZone);

  // Use midday to capture the correct offset for the specific calendar day (handles DST changes)
  const middayUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const offsetMinutes = getTimeZoneOffsetMinutes(middayUtc, timeZone);
  const midnightUtcTimestamp =
    Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMinutes * 60 * 1000;

  return new Date(midnightUtcTimestamp);
};

export const getNextReleaseDate = (reference: Date = new Date()): Date => {
  const candidate = buildMidnightUtcForZone(reference, DAILY_RELEASE_TIMEZONE);

  if (reference >= candidate) {
    const nextDay = new Date(reference);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    return buildMidnightUtcForZone(nextDay, DAILY_RELEASE_TIMEZONE);
  }

  return candidate;
};

export interface ReleaseScheduleMetadata {
  cronExpression: string;
  timeZone: string;
  displayLabel: string;
}

export const getReleaseScheduleMetadata = (): ReleaseScheduleMetadata => ({
  cronExpression: DAILY_RELEASE_CRON_EXPRESSION,
  timeZone: DAILY_RELEASE_TIMEZONE,
  displayLabel: DAILY_RELEASE_DISPLAY_LABEL,
});

export const buildNextReleasePayload = () => {
  const nextReleaseAt = getNextReleaseDate();

  return {
    nextReleaseAt,
    releaseSchedule: getReleaseScheduleMetadata(),
  };
};
