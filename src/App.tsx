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
  Check,
  Clock3,
  Github,
  Globe2,
  MapPin,
  LayoutGrid,
  List,
  Moon,
  Pencil,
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
import { CityClockEditor } from './CityClockEditor'
import { DateField } from './DateField'
import { TimeField } from './TimeField'
import { ThemeSwitch } from './ThemeSwitch'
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
  workHoursStatus,
  inputValueToDate,
  localInputValue,
  normalizeClockTime,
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
  const delta = previewAt.getTime() - now.getTime()
  const minutes = Math.round(Math.abs(delta) / 60_000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const remainder = minutes % 60
  const pieces = [
    days ? `${days}d` : '',
    hours ? `${hours}h` : '',
    !days && remainder ? `${remainder}m` : '',
  ].filter(Boolean)
  if (!pieces.length) return 'Now'
  const duration = pieces.join(' ')
  return delta < 0 ? `${duration} ago` : `In ${duration}`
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
  const [editingClock, setEditingClock] = useState<{
    cityId: string
    field: 'time' | 'date'
    anchor: HTMLButtonElement
  } | null>(null)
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
  const [draftTime, setDraftTime] = useState('')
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
    setDraftTime(value.slice(11, 16))
    setInputError('')
    setDraftDirty(false)
  }, [previewAt, baseCity.timeZone])

  useEffect(() => {
    if (previewAt || draftDirty) return
    const value = localInputValue(now, baseCity.timeZone)
    setDraftDate(value.slice(0, 10))
    setDraftTime(value.slice(11, 16))
  }, [now, previewAt, draftDirty, baseCity.timeZone])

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
    if (editingClock?.cityId === id) setEditingClock(null)
    setCityIds((current) => current.filter((cityId) => cityId !== id))
  }

  function editClock(cityId: string, field: 'time' | 'date', trigger: HTMLButtonElement) {
    setEditingClock(
      editingClock?.cityId === cityId && editingClock.field === field ? null : { cityId, field, anchor: trigger },
    )
  }

  function closeClockEditor(restoreFocus = true) {
    setEditingClock(null)
    if (restoreFocus) editingClock?.anchor.focus({ preventScroll: true })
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

  function previewClockEdit(next: Date) {
    const current = new Date()
    const live = Math.floor(next.getTime() / 60_000) === Math.floor(current.getTime() / 60_000)
    if (live) setNow(current)
    setPreviewAt(live ? null : next)
  }

  function setPreviewMinutes(minutes: number) {
    setEditingClock(null)
    setInputError('')
    if (minutes === 0) setNow(new Date())
    setPreviewAt(minutes === 0 ? null : new Date(Date.now() + minutes * 60_000))
  }

  function applyPreview() {
    const time = normalizeClockTime(draftTime)
    if (!draftDate || !time) {
      setInputError('Enter a time such as 09:30 or 1430.')
      return
    }
    const value = draftDate + 'T' + time
    const next = inputValueToDate(value, baseCity.timeZone, displayTime)
    if (!next) {
      setInputError('That local time does not exist around a daylight-saving change.')
      return
    }
    if (next.getTime() < Date.now() - 60_000) {
      setInputError('Choose a future date and time for this preview.')
      return
    }
    setInputError('')
    setEditingClock(null)
    scrollToClocksOnPreview.current = true
    setPreviewAt(next)
  }

  const baseFormatted = formatTime(displayTime, baseCity.timeZone, use24Hour)
  const baseOffset = getOffsetMinutes(displayTime, baseCity.timeZone)
  const basePeriod = dayPeriod(hourInZone(displayTime, baseCity.timeZone))
  const todayValue = localInputValue(now, baseCity.timeZone).slice(0, 10)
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
          <ThemeSwitch now={now} baseCity={baseCity} />
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" />
              {isPreview ? 'Time preview' : 'Live across the world'}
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
              <div className="section-kicker clock-status">
                <span>{isPreview ? 'Time preview' : 'Your lineup'}</span>
                {isPreview && (
                  <button type="button" onClick={() => setPreviewMinutes(0)}>
                    <RotateCcw size={12} aria-hidden="true" />
                    Back to now
                  </button>
                )}
              </div>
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
                  const localDateLabel = formatDate(displayTime, city.timeZone)
                  const hour = hourInZone(displayTime, city.timeZone)
                  const period = dayPeriod(hour)
                  const work = workHoursStatus(hour)
                  const statusLabel = `${period.label} · ${work.label} (08:00–17:00 local)`
                  const offset = getOffsetMinutes(displayTime, city.timeZone)
                  const zoneAbbreviation = formatZoneAbbreviation(displayTime, city.timeZone)
                  const isBase = city.id === baseCity.id
                  const isEditing = editingClock?.cityId === city.id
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
                          </div>

                          <div className="card-time-row">
                            <button
                              className="card-time clock-edit-trigger"
                              type="button"
                              aria-label={`Edit time in ${city.name}, ${formatted.time} ${formatted.period}`.trim()}
                              title={`Edit time in ${city.name}`}
                              aria-expanded={isEditing && editingClock.field === 'time'}
                              aria-controls={isEditing ? `clock-editor-${city.id}` : undefined}
                              onClick={(event) => editClock(city.id, 'time', event.currentTarget)}
                            >
                              {formatted.time}
                              {formatted.period && <span>{formatted.period}</span>}
                            </button>
                            {isEditing && (
                              <CityClockEditor
                                city={city}
                                instant={displayTime}
                                key={editingClock.field}
                                field={editingClock.field}
                                anchor={editingClock.anchor}
                                onPreview={previewClockEdit}
                                onClose={closeClockEditor}
                              />
                            )}
                            <span
                              className="period-icon"
                              role="img"
                              aria-label={statusLabel}
                              title={statusLabel}
                            >
                              <span className={`work-status ${work.state}`} />
                              {period.isNight ? <Moon size={18} /> : <Sun size={19} />}
                            </span>
                          </div>
                          <button
                            className="card-date clock-edit-trigger"
                            type="button"
                            title={`Edit date in ${city.name}`}
                            aria-label={`Edit date in ${city.name}, ${localDateLabel}`}
                            aria-expanded={isEditing && editingClock.field === 'date'}
                            aria-controls={isEditing ? `clock-editor-${city.id}` : undefined}
                            onClick={(event) => editClock(city.id, 'date', event.currentTarget)}
                          >
                            {localDateLabel}
                            <Pencil size={11} aria-hidden="true" />
                          </button>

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
                          <div className="card-footer">
                            <div className="difference-label">
                              {isBase ? period.label : describeDifference(offset - baseOffset)}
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
              <button className="reset-button" type="button" onClick={() => setPreviewMinutes(0)}>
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
            <form className="planner-fields" onSubmit={(event) => {
              event.preventDefault()
              applyPreview()
            }}>
              <DateField
                key={baseCity.id}
                value={draftDate}
                today={todayValue}
                min={todayValue}
                onChange={(date) => {
                  setDraftDate(date)
                  setDraftDirty(true)
                  setInputError('')
                }}
              />
              <TimeField
                value={draftTime}
                isMobile={isMobile}
                errorId={inputError ? 'preview-error' : undefined}
                onInteraction={() => setDraftDirty(true)}
                onChange={(time) => {
                  setDraftTime(time)
                  setDraftDirty(true)
                  setInputError('')
                }}
              />
              <button className="planner-apply" type="submit">
                Show times <ArrowRight size={16} />
              </button>
            </form>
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

      {isPreview && (
        <div className="preview-tip">
          <CalendarClock size={20} aria-hidden="true" />
          <div role="status">
            <strong>Time preview</strong>
            <span>All clocks are paused at your selected time.</span>
          </div>
          <button type="button" onClick={() => setPreviewMinutes(0)}>Back to now</button>
        </div>
      )}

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
