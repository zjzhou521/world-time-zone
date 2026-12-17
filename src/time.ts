import moment from 'moment-timezone'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const formatOptions = {
  parts: {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  },
  time12: { hour: 'numeric', minute: '2-digit', hourCycle: 'h12' },
  time24: { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' },
  shortDate: { weekday: 'short', month: 'short', day: 'numeric' },
  longDate: { weekday: 'long', month: 'long', day: 'numeric' },
} satisfies Record<string, Intl.DateTimeFormatOptions>

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string, format: keyof typeof formatOptions) {
  const key = `${timeZone}/${format}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone, ...formatOptions[format] })
    formatters.set(key, formatter)
  }
  return formatter
}

type ZonedParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
}

function partsInZone(date: Date, timeZone: string): ZonedParts {
  const parts = formatterFor(timeZone, 'parts').formatToParts(date)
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
  const year = String(parts.year).padStart(4, '0')
  return `${year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`
}

export function normalizeClockTime(input: string): string | null {
  const match = /^(\d{1,2}):?(\d{2})\s*(am|pm)?$/i.exec(input.trim())
  if (!match) return null
  let hour = Number(match[1])
  const minute = Number(match[2])
  const period = match[3]?.toLowerCase()
  if (minute > 59 || hour > 23) return null
  if (period) {
    if (hour < 1 || hour > 12) return null
    hour = (hour % 12) + (period === 'pm' ? 12 : 0)
  }
  return pad(hour) + ':' + pad(minute)
}

export function inputValueToDate(value: string, timeZone: string, reference?: Date) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const wallTime = Date.parse(`${value}:00Z`)
  if (!Number.isFinite(wallTime)) return null

  // A repeated hour has two valid offsets. Try the displayed instant's offset
  // first, then the offsets on either side of a possible transition.
  const samples = [wallTime - DAY, wallTime + DAY]
  if (reference) samples.unshift(reference.getTime())
  for (const sample of samples) {
    const offset = getOffsetMinutes(new Date(sample), timeZone)
    const candidate = new Date(wallTime - offset * MINUTE)
    if (localInputValue(candidate, timeZone) === value) return candidate
  }
  return null
}

export function getOffsetMinutes(date: Date, timeZone: string) {
  const parts = partsInZone(date, timeZone)
  const asUtc = new Date(0)
  asUtc.setUTCFullYear(parts.year, parts.month - 1, parts.day)
  asUtc.setUTCHours(parts.hour, parts.minute)
  const instantAtStartOfMinute = Math.floor(date.getTime() / MINUTE) * MINUTE
  return Math.round((asUtc.getTime() - instantAtStartOfMinute) / MINUTE)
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
  const parts = formatterFor(timeZone, use24Hour ? 'time24' : 'time12').formatToParts(date)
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
  return formatterFor(timeZone, long ? 'longDate' : 'shortDate').format(date)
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

export function workHoursStatus(hour: number) {
  if (hour >= 8 && hour < 17) return { state: 'working', label: 'Within work hours' }
  if (hour >= 6 && hour < 19) return { state: 'near', label: 'Near work hours' }
  return { state: 'off', label: 'Outside work hours' }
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
