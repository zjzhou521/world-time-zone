import moment from 'moment-timezone'

const MINUTE = 60_000

type ZonedParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

function partsInZone(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  }
}

export function localInputValue(date: Date, timeZone: string) {
  const parts = partsInZone(date, timeZone)
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`
}

export function inputValueToDate(value: string, timeZone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) return null
  const [, year, month, day, hour, minute] = match.map(Number)
  const wallTime = Date.UTC(year!, month! - 1, day!, hour!, minute!)
  let instant = wallTime
  for (let attempt = 0; attempt < 4; attempt += 1) {
    instant = wallTime - getOffsetMinutes(new Date(instant), timeZone) * MINUTE
  }
  const localValue = localInputValue(new Date(instant), timeZone)
  return localValue === value ? new Date(instant) : null
}

export function getOffsetMinutes(date: Date, timeZone: string) {
  const parts = partsInZone(date, timeZone)
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute)
  const instantAtStartOfMinute = Math.floor(date.getTime() / MINUTE) * MINUTE
  return Math.round((asUtc - instantAtStartOfMinute) / MINUTE)
}

export function formatOffset(minutes: number) {
  if (minutes === 0) return 'UTC'
  const sign = minutes > 0 ? '+' : '−'
  const absolute = Math.abs(minutes)
  const hours = Math.floor(absolute / 60)
  const remainder = absolute % 60
  return `UTC${sign}${hours}${remainder ? `:${pad(remainder)}` : ''}`
}

export function formatZoneAbbreviation(date: Date, timeZone: string) {
  const abbreviation = moment.tz.zone(timeZone)?.abbr(date.getTime())
  // Some zones use numeric IANA designations rather than a conventional abbreviation.
  if (!abbreviation || /^[+-]/.test(abbreviation))
    return formatOffset(getOffsetMinutes(date, timeZone))
  return abbreviation
}

export function formatTime(date: Date, timeZone: string, use24Hour: boolean) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: use24Hour ? 'h23' : 'h12',
  }).formatToParts(date)
  return {
    time: parts
      .filter((part) => part.type !== 'dayPeriod')
      .map((part) => part.value)
      .join('')
      .trim(),
    period: parts.find((part) => part.type === 'dayPeriod')?.value ?? '',
  }
}

export function formatDate(date: Date, timeZone: string, long = false) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: long ? 'long' : 'short',
    month: long ? 'long' : 'short',
    day: 'numeric',
  }).format(date)
}

export function hourInZone(date: Date, timeZone: string) {
  return partsInZone(date, timeZone).hour
}

export function dayDifference(date: Date, timeZone: string, referenceZone: string) {
  const target = partsInZone(date, timeZone)
  const reference = partsInZone(date, referenceZone)
  const targetDay = Date.UTC(target.year, target.month - 1, target.day)
  const referenceDay = Date.UTC(reference.year, reference.month - 1, reference.day)
  return Math.round((targetDay - referenceDay) / 86_400_000)
}

export function describeDifference(minutes: number) {
  if (minutes === 0) return 'Same time'
  const absolute = Math.abs(minutes)
  const hours = Math.floor(absolute / 60)
  const remainder = absolute % 60
  const duration = `${hours ? `${hours}h` : ''}${hours && remainder ? ' ' : ''}${
    remainder ? `${remainder}m` : ''
  }`
  return `${duration} ${minutes > 0 ? 'ahead' : 'behind'}`
}

export function dayPeriod(hour: number) {
  if (hour < 6) return { label: 'Night', className: 'night', isNight: true }
  if (hour < 12) return { label: 'Morning', className: 'morning', isNight: false }
  if (hour < 18) return { label: 'Afternoon', className: 'afternoon', isNight: false }
  return { label: 'Evening', className: 'evening', isNight: true }
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}
