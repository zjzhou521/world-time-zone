import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import {
  SortableContext,
  rectSortingStrategy,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowRight,
  ArrowUp,
  ArrowDown,
  GripHorizontal,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Check,
  Clock3,
  Github,
  Globe2,
  MapPin,
  LayoutGrid,
  List,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react'
import {
  CITIES,
  CITY_BY_ID,
  DEFAULT_CITY_IDS,
  cityLocation,
  searchCities,
  type City,
} from './cities'
import { moveCityInOrder, promoteCity, restrictToVerticalAxis } from './order'
import { TimeWheel } from './TimeWheel'
import {
  dayDifference,
  dayPeriod,
  describeDifference,
  formatDate,
  formatOffset,
  formatTime,
  formatZoneAbbreviation,
  getOffsetMinutes,
  hourInZone,
  inputValueToDate,
  localInputValue,
} from './time'

const CITY_STORAGE_KEY = 'worldline-cities'
const BASE_STORAGE_KEY = 'worldline-base-city'
const FORMAT_STORAGE_KEY = 'worldline-24-hour'
const VIEW_STORAGE_KEY = 'worldline-clock-view'

const verticalKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') return undefined
  return sortableKeyboardCoordinates(event, args)
}

const flagAssets = import.meta.glob<string>('../node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})

function flagUrl(city: City) {
  // Generated IANA locations have region abbreviations, not ISO country codes.
  if ((city.id.startsWith('iana-') && city.code !== 'CN') || !/^[A-Z]{2}$/.test(city.code))
    return undefined
  return flagAssets[`../node_modules/flag-icons/flags/4x3/${city.code.toLowerCase()}.svg`]
}

function CountryFlag({ city }: { city: City }) {
  const url = flagUrl(city)
  return (
    <span className="country-flag" aria-hidden="true">
      {url ? <img src={url} alt="" /> : <Globe2 size={17} />}
    </span>
  )
}

function SortableClock({
  city,
  className,
  children,
  disabled,
}: {
  city: City
  className: string
  children: (handle: ReactNode) => ReactNode
  disabled: boolean
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: city.id, disabled })
  const handle = (
    <button
      className="drag-handle"
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Reorder ${city.name}`}
      title="Drag to reorder"
      disabled={disabled}
    >
      <GripHorizontal size={19} />
    </button>
  )
  return (
    <article
      ref={setNodeRef}
      className={`${className}${isDragging ? ' is-dragging' : ''}`}
      style={{
        transform: CSS.Transform.toString(transform),
        // Do not fall back to the card's CSS transform transition on drop: the
        // DOM has already moved to its new slot when the drag transform clears.
        transition: isDragging ? 'none' : (transition ?? 'box-shadow 180ms ease, border-color 180ms ease'),
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      {children(handle)}
    </article>
  )
}

function dateParts(value: string) {
  const [year = 0, month = 1, day = 1] = value.split('-').map(Number)
  return { year, month, day }
}

function dateValue(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function calendarLabel(value: string) {
  const { year, month, day } = dateParts(value)
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

function storedCities() {
  try {
    const stored = JSON.parse(localStorage.getItem(CITY_STORAGE_KEY) ?? 'null') as unknown
    if (!Array.isArray(stored)) return [...DEFAULT_CITY_IDS]
    const valid = stored.filter((id): id is string => typeof id === 'string' && CITY_BY_ID.has(id))
    return valid.length ? Array.from(new Set(valid)) : [...DEFAULT_CITY_IDS]
  } catch {
    return [...DEFAULT_CITY_IDS]
  }
}

function storedBase() {
  try {
    return localStorage.getItem(BASE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function storedFormat() {
  try {
    return localStorage.getItem(FORMAT_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function previewDuration(previewAt: Date, now: Date) {
  const minutes = Math.max(0, Math.round((previewAt.getTime() - now.getTime()) / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const remainder = minutes % 60
  const pieces = [
    days ? `${days}d` : '',
    hours ? `${hours}h` : '',
    !days && remainder ? `${remainder}m` : '',
  ].filter(Boolean)
  return pieces.length ? `In ${pieces.join(' ')}` : 'Now'
}

function relativeDayLabel(dayDifferenceFromBase: number) {
  if (dayDifferenceFromBase === -1) return 'Previous day'
  if (dayDifferenceFromBase === 1) return 'Next day'
  return dayDifferenceFromBase === 0
    ? 'Same day'
    : `${dayDifferenceFromBase > 0 ? '+' : ''}${dayDifferenceFromBase} days`
}

function App() {
  const [cityIds, setCityIds] = useState<string[]>(storedCities)
  const [baseId, setBaseId] = useState(storedBase)
  const [use24Hour, setUse24Hour] = useState(storedFormat)
  const [clockView, setClockView] = useState<'grid' | 'list'>(() => {
    try {
      return localStorage.getItem(VIEW_STORAGE_KEY) === 'list' ? 'list' : 'grid'
    } catch {
      return 'grid'
    }
  })
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 720px)').matches)
  const effectiveClockView = isMobile ? 'list' : clockView
  const [now, setNow] = useState(() => new Date())
  const [previewAt, setPreviewAt] = useState<Date | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [orderAnnouncement, setOrderAnnouncement] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: effectiveClockView === 'list' ? verticalKeyboardCoordinates : sortableKeyboardCoordinates,
    }),
  )
  const [inputError, setInputError] = useState('')
  const [draftDirty, setDraftDirty] = useState(false)
  const [draftDate, setDraftDate] = useState('')
  const [draftHour, setDraftHour] = useState('')
  const [draftMinute, setDraftMinute] = useState('')
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState({ year: 0, month: 1 })
  const calendarRef = useRef<HTMLDivElement>(null)
  const dateTriggerRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const clockSectionRef = useRef<HTMLElement>(null)
  const scrollToClocksOnPreview = useRef(false)

  const cities = useMemo(
    () => cityIds.map((id) => CITY_BY_ID.get(id)).filter((city): city is City => Boolean(city)),
    [cityIds],
  )
  const selectedIds = useMemo(() => new Set(cityIds), [cityIds])
  const availableCities = useMemo(() => searchCities(query, selectedIds), [query, selectedIds])
  const baseCity = CITY_BY_ID.get(baseId) ?? cities[0] ?? CITY_BY_ID.get(DEFAULT_CITY_IDS[0]!)!
  const displayTime = previewAt ?? now
  const isPreview = previewAt !== null

  useLayoutEffect(() => {
    if (!scrollToClocksOnPreview.current) return
    scrollToClocksOnPreview.current = false
    clockSectionRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
  }, [previewAt])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 720px)')
    const update = () => setIsMobile(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(cityIds))
  }, [cityIds])

  useEffect(() => {
    if (!cityIds.includes(baseCity.id)) {
      const next = cityIds[0] ?? DEFAULT_CITY_IDS[0]!
      setBaseId(next)
      localStorage.setItem(BASE_STORAGE_KEY, next)
    }
  }, [baseCity.id, cityIds])

  useEffect(() => {
    localStorage.setItem(BASE_STORAGE_KEY, baseId)
  }, [baseId])

  useEffect(() => {
    localStorage.setItem(FORMAT_STORAGE_KEY, String(use24Hour))
  }, [use24Hour])

  useEffect(() => {
    localStorage.setItem(VIEW_STORAGE_KEY, clockView)
  }, [clockView])

  useEffect(() => {
    const value = localInputValue(previewAt ?? new Date(), baseCity.timeZone)
    setDraftDate(value.slice(0, 10))
    setDraftHour(value.slice(11, 13))
    setDraftMinute(value.slice(14, 16))
    setInputError('')
    setDraftDirty(false)
    setCalendarOpen(false)
  }, [previewAt, baseCity.timeZone])

  useEffect(() => {
    if (previewAt || draftDirty) return
    const value = localInputValue(now, baseCity.timeZone)
    setDraftDate(value.slice(0, 10))
    setDraftHour(value.slice(11, 13))
    setDraftMinute(value.slice(14, 16))
  }, [now, previewAt, draftDirty, baseCity.timeZone])

  useEffect(() => {
    if (!calendarOpen) return
    const dismiss = (event: PointerEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node))
        setCalendarOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCalendarOpen(false)
        dateTriggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [calendarOpen])

  useEffect(() => {
    if (!pickerOpen) return
    if (window.matchMedia('(pointer: fine)').matches) searchRef.current?.focus()
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setPickerOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPickerOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [pickerOpen])

  function addCity(city: City) {
    setCityIds((current) => [...current, city.id])
    setQuery('')
    setPickerOpen(false)
  }

  function removeCity(id: string) {
    if (cityIds.length === 1) return
    setCityIds((current) => current.filter((cityId) => cityId !== id))
  }

  function chooseBase(id: string) {
    setBaseId(id)
    setCityIds((current) => promoteCity(current, id))
    const city = CITY_BY_ID.get(id)
    setOrderAnnouncement(`${city?.name ?? 'City'} is now the base and first in the lineup.`)
    setInputError('')
  }

  function moveCity(id: string, direction: -1 | 1) {
    const index = cityIds.indexOf(id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= cityIds.length) return
    setCityIds((current) => moveCityInOrder(current, id, direction))
    setOrderAnnouncement(
      `${CITY_BY_ID.get(id)?.name ?? 'City'} moved to position ${target + 1} of ${cityIds.length}.`,
    )
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = cityIds.indexOf(String(active.id))
    const to = cityIds.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    setCityIds((current) => {
      const currentFrom = current.indexOf(String(active.id))
      const currentTo = current.indexOf(String(over.id))
      return currentFrom < 0 || currentTo < 0 ? current : arrayMove(current, currentFrom, currentTo)
    })
    setOrderAnnouncement(
      `${CITY_BY_ID.get(String(active.id))?.name ?? 'City'} moved to position ${to + 1} of ${cityIds.length}.`,
    )
  }

  function setPreviewMinutes(minutes: number) {
    setInputError('')
    setPreviewAt(minutes === 0 ? null : new Date(Date.now() + minutes * 60_000))
  }

  function applyPreview() {
    if (
      !draftDate ||
      !/^\d{1,2}$/.test(draftHour) ||
      !/^\d{1,2}$/.test(draftMinute) ||
      Number(draftHour) > 23 ||
      Number(draftMinute) > 59
    ) {
      setInputError('Enter a valid time between 00:00 and 23:59.')
      return
    }
    const value = `${draftDate}T${draftHour.padStart(2, '0')}:${draftMinute.padStart(2, '0')}`
    const next = inputValueToDate(value, baseCity.timeZone)
    if (!next) {
      setInputError('That local time does not exist around a daylight-saving change.')
      return
    }
    if (next.getTime() < Date.now() - 60_000) {
      setInputError('Choose a future date and time for this preview.')
      return
    }
    setInputError('')
    scrollToClocksOnPreview.current = true
    setPreviewAt(next)
  }

  const baseFormatted = formatTime(displayTime, baseCity.timeZone, use24Hour)
  const baseOffset = getOffsetMinutes(displayTime, baseCity.timeZone)
  const basePeriod = dayPeriod(hourInZone(displayTime, baseCity.timeZone))
  const todayValue = localInputValue(now, baseCity.timeZone).slice(0, 10)
  const calendarStart = new Date(
    Date.UTC(calendarMonth.year, calendarMonth.month - 1, 1),
  ).getUTCDay()
  const daysInMonth = new Date(Date.UTC(calendarMonth.year, calendarMonth.month, 0)).getUTCDate()

  function shiftMonth(amount: number) {
    const date = new Date(Date.UTC(calendarMonth.year, calendarMonth.month - 1 + amount, 1))
    setCalendarMonth({ year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 })
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#" aria-label="Worldline home">
          <span className="brand-icon" aria-hidden="true">
            <Globe2 size={22} strokeWidth={1.8} />
          </span>
          <span>worldline</span>
        </a>
        <div className="header-actions">
          <a
            className="icon-button github-link"
            href="https://github.com/zjzhou521/world-time-zone"
            target="_blank"
            rel="noreferrer"
            aria-label="View source on GitHub"
          >
            <Github size={19} />
          </a>
          <button
            className="primary-button compact"
            type="button"
            onClick={() => setPickerOpen(true)}
          >
            <Plus size={17} strokeWidth={2.4} />
            <span>Add a city</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" />
              {isPreview ? 'Future preview' : 'Live across the world'}
            </div>
            <h1>
              Time, wherever
              <br />
              <span>you need it.</span>
            </h1>
            <p>
              Keep your people, places, and plans in sync. Compare now or move through time to find
              the perfect moment.
            </p>
            <div className="hero-meta">
              <span>
                <MapPin size={15} />
                {baseCity.name}
              </span>
              <span>
                <Clock3 size={15} />
                {formatZoneAbbreviation(displayTime, baseCity.timeZone)}
                {formatZoneAbbreviation(displayTime, baseCity.timeZone) !==
                  formatOffset(baseOffset) && <> · {formatOffset(baseOffset)}</>}
              </span>
            </div>
          </div>

          <div
            className={`hero-clock ${basePeriod.isNight ? 'hero-night' : 'hero-day'}`}
            aria-label={`Time in ${baseCity.name}`}
          >
            <div className="hero-clock-topline">
              <span>{isPreview ? 'Previewing in' : 'Right now in'}</span>
              <strong>{baseCity.name}</strong>
            </div>
            <div className="hero-time">
              {baseFormatted.time}
              <span>{baseFormatted.period}</span>
            </div>
            <div className="hero-date">{formatDate(displayTime, baseCity.timeZone, true)}</div>
            <div className="orbit orbit-large" />
            <div className="orbit orbit-small" />
            {basePeriod.isNight ? (
              <Moon className="hero-sun" size={25} />
            ) : (
              <Sun className="hero-sun" size={25} />
            )}
          </div>
        </section>

        <section ref={clockSectionRef} className="clock-section" aria-labelledby="clock-heading">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Your lineup</span>
              <h2 id="clock-heading">World clocks</h2>
            </div>
            <div className="clock-controls">
              <span>
                {cities.length} {cities.length === 1 ? 'city' : 'cities'}
              </span>
              <div className="format-toggle view-toggle" role="group" aria-label="Clock view">
                <button
                  type="button"
                  className={clockView === 'grid' ? 'active' : ''}
                  aria-label="Card view"
                  aria-pressed={clockView === 'grid'}
                  onClick={() => setClockView('grid')}
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  type="button"
                  className={clockView === 'list' ? 'active' : ''}
                  aria-label="List view"
                  aria-pressed={clockView === 'list'}
                  onClick={() => setClockView('list')}
                >
                  <List size={17} />
                </button>
              </div>
              <div className="format-toggle" aria-label="Time format">
                <button
                  type="button"
                  className={!use24Hour ? 'active' : ''}
                  onClick={() => setUse24Hour(false)}
                >
                  12h
                </button>
                <button
                  type="button"
                  className={use24Hour ? 'active' : ''}
                  onClick={() => setUse24Hour(true)}
                >
                  24h
                </button>
              </div>
            </div>
          </div>

          {isPreview && (
            <div className="clock-preview-banner">
              <span className="clock-preview-icon" aria-hidden="true">
                <CalendarClock size={20} />
              </span>
              <div className="clock-preview-copy" role="status">
                <strong>Future time preview</strong>
                <span>
                  All clocks show {formatDate(previewAt, baseCity.timeZone, true)} at{' '}
                  {baseFormatted.time} {baseFormatted.period} in {baseCity.name} — not the current time.
                </span>
              </div>
              <button className="clock-preview-reset" type="button" onClick={() => setPreviewAt(null)}>
                <RotateCcw size={15} />
                Back to now
              </button>
            </div>
          )}

          <p className="sr-only" role="status" aria-live="polite">
            {orderAnnouncement}
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={effectiveClockView === 'list' ? [restrictToVerticalAxis] : undefined}
            accessibility={{
              screenReaderInstructions: {
                draggable: `Press Space or Enter to pick up a clock. Use the ${effectiveClockView === 'list' ? 'up and down' : 'arrow'} keys to move it, then press Space or Enter to drop it, or Escape to cancel.`,
              },
            }}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={cityIds}
              strategy={effectiveClockView === 'list' ? verticalListSortingStrategy : rectSortingStrategy}
            >
              <div className={`clock-grid ${effectiveClockView === 'list' ? 'clock-list' : ''}`}>
                {cities.map((city, index) => {
                  const formatted = formatTime(displayTime, city.timeZone, use24Hour)
                  const hour = hourInZone(displayTime, city.timeZone)
                  const period = dayPeriod(hour)
                  const offset = getOffsetMinutes(displayTime, city.timeZone)
                  const zoneAbbreviation = formatZoneAbbreviation(displayTime, city.timeZone)
                  const isBase = city.id === baseCity.id
                  const dayDiff = dayDifference(displayTime, city.timeZone, baseCity.timeZone)

                  return (
                    <SortableClock
                      city={city}
                      disabled={cities.length === 1}
                      className={`clock-card ${period.className}${period.isNight ? ' is-night' : ' is-day'}${isBase ? ' base-card' : ''}`}
                      key={city.id}
                    >
                      {(dragHandle) => (
                        <>
                          <div className="card-top">
                            <div className="city-identity">
                              <CountryFlag city={city} />
                              <div>
                                <h3>{city.name}</h3>
                                <p>
                                  {cityLocation(city)}
                                  {flagUrl(city) && (
                                    <span className="city-code"> · {city.code}</span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="card-actions">
                              <button
                                className="move-button"
                                type="button"
                                aria-label={`Move ${city.name} earlier`}
                                title="Move earlier"
                                disabled={index === 0}
                                onClick={() => moveCity(city.id, -1)}
                              >
                                <ArrowUp size={16} />
                              </button>
                              <button
                                className="move-button"
                                type="button"
                                aria-label={`Move ${city.name} later`}
                                title="Move later"
                                disabled={index === cities.length - 1}
                                onClick={() => moveCity(city.id, 1)}
                              >
                                <ArrowDown size={16} />
                              </button>
                              {dragHandle}
                              <button
                                className="card-remove"
                                type="button"
                                aria-label={`Remove ${city.name}`}
                                onClick={() => removeCity(city.id)}
                                disabled={cities.length === 1}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>

                          <div className="card-time-row">
                            <div className="card-time">
                              {formatted.time}
                              <span>{formatted.period}</span>
                            </div>
                            <span
                              className="period-icon"
                              aria-label={period.label}
                              title={period.label}
                            >
                              {period.isNight ? <Moon size={18} /> : <Sun size={19} />}
                            </span>
                          </div>
                          <p className="card-date">{formatDate(displayTime, city.timeZone)}</p>

                          <div className="card-divider" />
                          <div className="card-bottom">
                            <div className="card-stats">
                              <span title={city.timeZone}>{zoneAbbreviation}</span>
                              {zoneAbbreviation !== formatOffset(offset) && (
                                <>
                                  <span className="stat-separator" />
                                  <span>{formatOffset(offset)}</span>
                                </>
                              )}
                              <span className="stat-separator" />
                              <span>{relativeDayLabel(dayDiff)}</span>
                            </div>
                            {isBase ? (
                              <span className="base-label">
                                <Check size={13} />
                                Base
                              </span>
                            ) : (
                              <button
                                className="base-button"
                                type="button"
                                onClick={() => chooseBase(city.id)}
                              >
                                Set base
                              </button>
                            )}
                          </div>
                          <div className="difference-label">
                            {isBase ? period.label : describeDifference(offset - baseOffset)}
                          </div>
                        </>
                      )}
                    </SortableClock>
                  )
                })}

                <button className="add-city-card" type="button" onClick={() => setPickerOpen(true)}>
                  <span className="add-city-icon">
                    <Plus size={24} />
                  </span>
                  <strong>Add another city</strong>
                  <span>Keep your next timezone close</span>
                </button>
              </div>
            </SortableContext>
          </DndContext>
        </section>

        <section
          className={`preview-panel${isPreview ? ' active' : ''}`}
          aria-labelledby="preview-heading"
        >
          <div className="preview-header">
            <div className="preview-title">
              <span className="preview-icon">
                <CalendarClock size={21} />
              </span>
              <div>
                <div className="preview-kicker">
                  <Sparkles size={13} />
                  Plan ahead
                </div>
                <h2 id="preview-heading">See a moment in the future</h2>
                <p>Choose a local date and time to see it everywhere.</p>
              </div>
            </div>
            {isPreview && (
              <button className="reset-button" type="button" onClick={() => setPreviewAt(null)}>
                <RotateCcw size={15} />
                Back to now
              </button>
            )}
          </div>

          <div className="planner-body">
            <div className="planner-context">
              <span className="planner-context-label">REFERENCE CITY</span>
              <strong>{baseCity.name}</strong>
              <span>
                {formatOffset(baseOffset)} ·{' '}
                {isPreview ? previewDuration(previewAt, now) : 'Current time'}
              </span>
            </div>
            <div className="planner-fields">
              <div className="planner-field calendar-field" ref={calendarRef}>
                <label id="date-label">Date</label>
                <button
                  className="date-trigger"
                  ref={dateTriggerRef}
                  type="button"
                  aria-labelledby="date-label selected-date"
                  aria-expanded={calendarOpen}
                  aria-haspopup="dialog"
                  onClick={() => {
                    if (!calendarOpen) {
                      const { year, month } = dateParts(draftDate || todayValue)
                      setCalendarMonth({ year, month })
                    }
                    setCalendarOpen(!calendarOpen)
                  }}
                >
                  <CalendarDays size={17} />
                  <span id="selected-date">
                    {draftDate ? calendarLabel(draftDate) : 'Choose a date'}
                  </span>
                  <ChevronRight size={15} />
                </button>
                {calendarOpen && (
                  <div className="calendar-popover" role="dialog" aria-label="Choose a date">
                    <div className="calendar-heading">
                      <strong>
                        {new Intl.DateTimeFormat('en-US', {
                          month: 'long',
                          year: 'numeric',
                          timeZone: 'UTC',
                        }).format(
                          new Date(Date.UTC(calendarMonth.year, calendarMonth.month - 1, 1)),
                        )}
                      </strong>
                      <div>
                        <button
                          type="button"
                          aria-label="Previous month"
                          onClick={() => shiftMonth(-1)}
                        >
                          <ChevronLeft size={17} />
                        </button>
                        <button type="button" aria-label="Next month" onClick={() => shiftMonth(1)}>
                          <ChevronRight size={17} />
                        </button>
                      </div>
                    </div>
                    <div className="calendar-grid" aria-label="Calendar days">
                      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                        <span className="calendar-weekday" key={index}>
                          {day}
                        </span>
                      ))}
                      {Array.from({ length: calendarStart }, (_, index) => (
                        <span key={`empty-${index}`} />
                      ))}
                      {Array.from({ length: daysInMonth }, (_, index) => {
                        const day = index + 1
                        const value = dateValue(calendarMonth.year, calendarMonth.month, day)
                        return (
                          <button
                            type="button"
                            key={value}
                            disabled={value < todayValue}
                            className={`${value === draftDate ? 'selected' : ''} ${value === todayValue ? 'today' : ''}`}
                            aria-label={calendarLabel(value)}
                            aria-pressed={value === draftDate}
                            onClick={() => {
                              setDraftDate(value)
                              setDraftDirty(true)
                              setCalendarOpen(false)
                              dateTriggerRef.current?.focus()
                              setInputError('')
                            }}
                          >
                            {day}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
              <div className="planner-field time-field">
                <label htmlFor="preview-hour">
                  Time <span>24-hour</span>
                </label>
                <div className="time-entry">
                  <input
                    id="preview-hour"
                    inputMode="numeric"
                    type="text"
                    maxLength={2}
                    placeholder="HH"
                    value={draftHour}
                    aria-label="Hour, 00 to 23"
                    aria-describedby={inputError ? 'preview-error' : undefined}
                    onChange={(event) => {
                      setDraftHour(event.target.value.replace(/\D/g, ''))
                      setDraftDirty(true)
                    }}
                  />
                  <span>:</span>
                  <input
                    inputMode="numeric"
                    type="text"
                    maxLength={2}
                    placeholder="MM"
                    value={draftMinute}
                    aria-label="Minute, 00 to 59"
                    aria-describedby={inputError ? 'preview-error' : undefined}
                    onChange={(event) => {
                      setDraftMinute(event.target.value.replace(/\D/g, ''))
                      setDraftDirty(true)
                    }}
                  />
                </div>
                <div className="mobile-time-picker">
                  <div className="mobile-time-heading">
                    Time <span>24-hour</span>
                  </div>
                  <div className="wheel-caption">
                    <span>Hour</span>
                    <span>Minute</span>
                  </div>
                  <div className="time-wheel-frame">
                    <div className="wheel-selection" aria-hidden="true" />
                    <TimeWheel
                      label="Hour"
                      value={Math.min(23, Number(draftHour) || 0)}
                      count={24}
                      onInteraction={() => setDraftDirty(true)}
                      onChange={(value) => {
                        setDraftDirty(true)
                        setDraftHour(String(value).padStart(2, '0'))
                      }}
                    />
                    <span className="wheel-colon" aria-hidden="true">
                      :
                    </span>
                    <TimeWheel
                      label="Minute"
                      value={Math.min(59, Number(draftMinute) || 0)}
                      count={60}
                      onInteraction={() => setDraftDirty(true)}
                      onChange={(value) => {
                        setDraftDirty(true)
                        setDraftMinute(String(value).padStart(2, '0'))
                      }}
                    />
                  </div>
                  <p className="wheel-hint">Scroll to set the time</p>
                </div>
              </div>
              <button className="planner-apply" type="button" onClick={applyPreview}>
                Show times <ArrowRight size={16} />
              </button>
            </div>
            {inputError && (
              <p id="preview-error" className="input-error" role="alert">
                {inputError}
              </p>
            )}
          </div>

          <div className="preview-presets" aria-label="Quick future times">
            <span>QUICK SELECT</span>
            {[120, 360, 1440, 2880, 10080].map((minutes) => (
              <button type="button" key={minutes} onClick={() => setPreviewMinutes(minutes)}>
                {minutes === 120 && 'In 2 hours'}
                {minutes === 360 && 'In 6 hours'}
                {minutes === 1440 && 'In 24 hours'}
                {minutes === 2880 && 'In 48 hours'}
                {minutes === 10080 && 'In 7 days'}
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <Globe2 size={16} />
          Worldline
        </div>
        <p>All time stays in your browser. No account, no data sent.</p>
        <span>Built for a world in motion.</span>
      </footer>

      {pickerOpen && (
        <div className="picker-backdrop" role="presentation">
          <div
            className="city-picker"
            ref={pickerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="picker-title"
          >
            <div className="picker-header">
              <div>
                <span className="section-kicker">Expand your world</span>
                <h2 id="picker-title">Add a city</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                aria-label="Close city picker"
                onClick={() => setPickerOpen(false)}
              >
                <X size={19} />
              </button>
            </div>
            <div className="search-wrap">
              <Search size={18} />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search city, country, or timezone"
                aria-label="Search cities"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="city-results">
              {availableCities.map((city) => (
                <button type="button" key={city.id} onClick={() => addCity(city)}>
                  <CountryFlag city={city} />
                  <span>
                    <strong>{city.name}</strong>
                    <small>
                      {cityLocation(city)}
                      {flagUrl(city) && <> · {city.code}</>}
                    </small>
                  </span>
                  <span className="result-zone">
                    {formatZoneAbbreviation(displayTime, city.timeZone)}
                    {formatZoneAbbreviation(displayTime, city.timeZone) !==
                      formatOffset(getOffsetMinutes(displayTime, city.timeZone)) && (
                      <> · {formatOffset(getOffsetMinutes(displayTime, city.timeZone))}</>
                    )}
                  </span>
                  <Plus size={17} />
                </button>
              ))}
              {!availableCities.length && (
                <div className="no-results">
                  <Globe2 size={28} />
                  <strong>{query ? 'No matching cities' : 'Your whole world is here'}</strong>
                  <p>
                    {query
                      ? 'Try a country or another spelling.'
                      : 'You have added every available city.'}
                  </p>
                </div>
              )}
            </div>
            <p className="picker-note">
              Search {CITIES.length.toLocaleString()} cities and IANA timezones. Results are ranked
              as you type.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
