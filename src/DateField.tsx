import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

const monthLabel = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})
const dayLabel = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export function DateField({
  value,
  today,
  min,
  onChange,
}: {
  value: string
  today: string
  min?: string
  onChange: (day: string) => void
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const selectedMonth = (value || today).slice(0, 7)
  const [month, setMonth] = useState<string | null>(null)
  useEffect(() => {
    if (!month) return
    function dismiss(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setMonth(null)
    }
    document.addEventListener('click', dismiss, true)
    return () => document.removeEventListener('click', dismiss, true)
  }, [month])

  function close() {
    setMonth(null)
    trigger.current?.focus({ preventScroll: true })
  }

  return (
    <div
      className="planner-field calendar-field"
      ref={root}
      onKeyDown={(event) => {
        if (month && event.key === 'Escape') {
          event.stopPropagation()
          close()
        }
      }}
    >
      <label id={id + '-label'} htmlFor={id}>
        Date
      </label>
      <button
        id={id}
        ref={trigger}
        type="button"
        className="date-trigger"
        aria-labelledby={id + '-label ' + id + '-value'}
        aria-expanded={Boolean(month)}
        aria-controls={month ? id + '-days' : undefined}
        onClick={() => setMonth(month ? null : selectedMonth)}
      >
        <CalendarDays size={16} aria-hidden="true" />
        <span id={id + '-value'}>
          {value ? dayLabel.format(new Date(value + 'T00:00Z')) : 'Choose a date'}
        </span>
        <ChevronRight size={15} aria-hidden="true" />
      </button>
      {month && (
        <Calendar
          id={id + '-days'}
          month={month}
          setMonth={setMonth}
          value={value}
          today={today}
          min={min}
          onChange={(day) => {
            onChange(day)
            close()
          }}
        />
      )}
    </div>
  )
}

export function Calendar({
  id,
  month,
  setMonth,
  value,
  today,
  min,
  onChange,
}: {
  id: string
  month: string
  setMonth: (month: string) => void
  value: string
  today: string
  min?: string
  onChange: (day: string) => void
}) {
  const first = new Date(month + '-01T00:00Z')
  const last = new Date(first)
  last.setUTCMonth(last.getUTCMonth() + 1, 0)

  function shift(amount: number) {
    const next = new Date(first)
    next.setUTCMonth(next.getUTCMonth() + amount)
    setMonth(next.toISOString().slice(0, 7))
  }

  return (
    <div id={id} className="calendar-popover" role="group" aria-label="Choose a date">
      <div className="calendar-heading">
        <strong aria-live="polite">{monthLabel.format(first)}</strong>
        <div>
          <button
            type="button"
            aria-label="Previous month"
            disabled={month <= (min?.slice(0, 7) ?? '0001-01')}
            onClick={() => shift(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={month >= '9999-12'}
            onClick={() => shift(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
          <span key={i} className="calendar-weekday" aria-hidden="true">
            {day}
          </span>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, i) => (
          <span key={'blank' + i} />
        ))}
        {Array.from({ length: last.getUTCDate() }, (_, i) => {
          const day = month + '-' + String(i + 1).padStart(2, '0')
          return (
            <button
              type="button"
              key={day}
              disabled={Boolean(min && day < min)}
              className={[day === value && 'selected', day === today && 'today']
                .filter(Boolean)
                .join(' ')}
              aria-label={dayLabel.format(new Date(day + 'T00:00Z'))}
              aria-pressed={day === value}
              aria-current={day === today ? 'date' : undefined}
              onClick={() => {
                onChange(day)
              }}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}
