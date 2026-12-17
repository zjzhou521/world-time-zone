import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock3,
  Github,
  Globe2,
  MapPin,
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
import {
  dayDifference,
  dayPeriod,
  describeDifference,
  formatDate,
  formatOffset,
  formatTime,
  getOffsetMinutes,
  hourInZone,
  inputValueToDate,
  localInputValue,
} from './time'

const CITY_STORAGE_KEY = 'worldline-cities'
const BASE_STORAGE_KEY = 'worldline-base-city'
const FORMAT_STORAGE_KEY = 'worldline-24-hour'
const MAX_PREVIEW_MINUTES = 7 * 24 * 60

function localDefaultCities() {
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const localCity = CITIES.find((city) => city.timeZone === localZone)
  return Array.from(new Set([localCity?.id ?? '', ...DEFAULT_CITY_IDS]))
    .filter(Boolean)
    .slice(0, 5)
}

function storedCities() {
  try {
    const stored = JSON.parse(localStorage.getItem(CITY_STORAGE_KEY) ?? 'null') as unknown
    if (!Array.isArray(stored)) return localDefaultCities()
    const valid = stored.filter((id): id is string => typeof id === 'string' && CITY_BY_ID.has(id))
    return valid.length ? Array.from(new Set(valid)) : localDefaultCities()
  } catch {
    return localDefaultCities()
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
  const [now, setNow] = useState(() => new Date())
  const [previewAt, setPreviewAt] = useState<Date | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [inputError, setInputError] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)

  const cities = useMemo(
    () => cityIds.map((id) => CITY_BY_ID.get(id)).filter((city): city is City => Boolean(city)),
    [cityIds],
  )
  const selectedIds = useMemo(() => new Set(cityIds), [cityIds])
  const availableCities = useMemo(() => searchCities(query, selectedIds), [query, selectedIds])
  const baseCity = CITY_BY_ID.get(baseId) ?? cities[0] ?? CITY_BY_ID.get(DEFAULT_CITY_IDS[0]!)!
  const displayTime = previewAt ?? now
  const isPreview = previewAt !== null
  const previewMinutes = isPreview
    ? Math.max(
        0,
        Math.min(MAX_PREVIEW_MINUTES, Math.round((previewAt.getTime() - now.getTime()) / 60_000)),
      )
    : 0

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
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
    if (!pickerOpen) return
    searchRef.current?.focus()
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
    setInputError('')
  }

  function setPreviewMinutes(minutes: number) {
    setInputError('')
    setPreviewAt(minutes === 0 ? null : new Date(Date.now() + minutes * 60_000))
  }

  function setPreviewFromInput(value: string) {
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
    setPreviewAt(next)
  }

  const baseFormatted = formatTime(displayTime, baseCity.timeZone, use24Hour)
  const baseOffset = getOffsetMinutes(displayTime, baseCity.timeZone)
  const sliderProgress = (previewMinutes / MAX_PREVIEW_MINUTES) * 100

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
                {formatOffset(baseOffset)}
              </span>
            </div>
          </div>

          <div className="hero-clock" aria-label={`Time in ${baseCity.name}`}>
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
            <Sun className="hero-sun" size={25} />
          </div>
        </section>

        <section className="clock-section" aria-labelledby="clock-heading">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Your lineup</span>
              <h2 id="clock-heading">World clocks</h2>
            </div>
            <div className="clock-controls">
              <span>
                {cities.length} {cities.length === 1 ? 'city' : 'cities'}
              </span>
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

          <div className="clock-grid">
            {cities.map((city) => {
              const formatted = formatTime(displayTime, city.timeZone, use24Hour)
              const hour = hourInZone(displayTime, city.timeZone)
              const period = dayPeriod(hour)
              const offset = getOffsetMinutes(displayTime, city.timeZone)
              const isBase = city.id === baseCity.id
              const dayDiff = dayDifference(displayTime, city.timeZone, baseCity.timeZone)

              return (
                <article
                  className={`clock-card ${period.className}${isBase ? ' base-card' : ''}`}
                  key={city.id}
                >
                  <div className="card-top">
                    <div className="city-identity">
                      <span className="country-code">{city.code}</span>
                      <div>
                        <h3>{city.name}</h3>
                        <p>{cityLocation(city)}</p>
                      </div>
                    </div>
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

                  <div className="card-time-row">
                    <div className="card-time">
                      {formatted.time}
                      <span>{formatted.period}</span>
                    </div>
                    <span className="period-icon" aria-label={period.label} title={period.label}>
                      {period.className === 'night' ? <Moon size={18} /> : <Sun size={19} />}
                    </span>
                  </div>
                  <p className="card-date">{formatDate(displayTime, city.timeZone)}</p>

                  <div className="card-divider" />
                  <div className="card-bottom">
                    <div className="card-stats">
                      <span>{formatOffset(offset)}</span>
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
                </article>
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
                <p>Move the timeline and every clock follows the same instant.</p>
              </div>
            </div>
            {isPreview && (
              <button className="reset-button" type="button" onClick={() => setPreviewAt(null)}>
                <RotateCcw size={15} />
                Back to now
              </button>
            )}
          </div>

          <div className="timeline-grid">
            <div className="datetime-control">
              <label htmlFor="preview-date">Date & time in {baseCity.name}</label>
              <div className="date-input-wrap">
                <input
                  id="preview-date"
                  type="datetime-local"
                  value={localInputValue(displayTime, baseCity.timeZone)}
                  min={localInputValue(now, baseCity.timeZone)}
                  onChange={(event) => setPreviewFromInput(event.target.value)}
                  aria-describedby={inputError ? 'preview-error' : undefined}
                />
              </div>
              {inputError && (
                <p id="preview-error" className="input-error" role="alert">
                  {inputError}
                </p>
              )}
            </div>

            <div className="timeline-control">
              <div className="timeline-labels">
                <span>Now</span>
                <strong>
                  {isPreview ? previewDuration(previewAt, now) : 'Drag to time travel'}
                </strong>
                <span>7 days</span>
              </div>
              <input
                className="timeline-slider"
                type="range"
                min="0"
                max={MAX_PREVIEW_MINUTES}
                step="15"
                value={previewMinutes}
                onChange={(event) => setPreviewMinutes(Number(event.target.value))}
                style={{ '--progress': `${sliderProgress}%` } as CSSProperties}
                aria-label="Preview offset from now"
              />
              <div className="timeline-ticks" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>

          <div className="preview-presets" aria-label="Quick future times">
            {[120, 360, 1440, 2880, 10080].map((minutes) => (
              <button type="button" key={minutes} onClick={() => setPreviewMinutes(minutes)}>
                {minutes === 120 && 'In 2 hours'}
                {minutes === 360 && 'In 6 hours'}
                {minutes === 1440 && 'Tomorrow'}
                {minutes === 2880 && 'In 2 days'}
                {minutes === 10080 && 'Next week'}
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
                  <span className="result-code">{city.code}</span>
                  <span>
                    <strong>{city.name}</strong>
                    <small>{cityLocation(city)}</small>
                  </span>
                  <span className="result-zone">
                    {formatOffset(getOffsetMinutes(displayTime, city.timeZone))}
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
