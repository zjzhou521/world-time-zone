import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar } from './DateField'
import { ClockInput } from './TimeField'
import type { City } from './cities'
import { localInputValue, inputValueToDate, normalizeClockTime } from './time'
import './CityClockEditor.css'

export function CityClockEditor({
  city,
  instant,
  field,
  anchor,
  onClose,
  onPreview,
}: {
  city: City
  instant: Date
  field: 'time' | 'date'
  anchor: HTMLButtonElement
  onClose: (restoreFocus?: boolean) => void
  onPreview: (instant: Date) => void
}) {
  const [local] = useState(() => localInputValue(instant, city.timeZone))
  const date = local.slice(0, 10)
  const [time, setTime] = useState(local.slice(11))
  const [month, setMonth] = useState(date.slice(0, 7))
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const calendar = field === 'date'
  const id = 'clock-editor-' + city.id

  useLayoutEffect(() => {
    const panel = root.current!
    if (!calendar) {
      panel.querySelector('input')?.focus({ preventScroll: true })
      return
    }
    function position() {
      const rect = anchor.getBoundingClientRect()
      const below = rect.bottom + 6
      panel.style.left = Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8)) + 'px'
      panel.style.top =
        (below + panel.offsetHeight <= innerHeight - 8
          ? below
          : Math.max(8, rect.top - panel.offsetHeight - 6)) + 'px'
    }
    position()
    panel.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
    const observer = new ResizeObserver(position)
    observer.observe(panel)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [anchor, calendar])

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const target = event.target as Node
      if (!root.current?.contains(target) && !anchor.contains(target)) onClose(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [anchor, onClose])

  function apply(day: string, clock: string) {
    const valid = normalizeClockTime(clock)
    const next = valid && inputValueToDate(day + 'T' + valid, city.timeZone, instant)
    setError(
      next
        ? ''
        : valid
          ? 'This local time is skipped. Choose another.'
          : 'Enter four digits, 0000–2359.',
    )
    if (next) onPreview(next)
    return Boolean(next)
  }

  const editor = (
    <div
      ref={root}
      id={id}
      className={calendar ? 'floating-clock-calendar' : 'inline-clock-time card-time'}
      onBlur={(event) => {
        if (
          !calendar ||
          (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
        )
          onClose(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || (!calendar && event.key === 'Enter')) {
          event.preventDefault()
          if (event.key === 'Escape' || (normalizeClockTime(time) && !error)) onClose()
          else if (!error) setError('Enter four digits, 0000–2359.')
        }
      }}
    >
      {calendar ? (
        <Calendar
          id={id + '-days'}
          month={month}
          setMonth={setMonth}
          value={date}
          today={localInputValue(new Date(), city.timeZone).slice(0, 10)}
          onChange={(day) => {
            if (apply(day, time)) onClose()
          }}
        />
      ) : (
        <ClockInput
          value={time}
          label={`Time in ${city.name}, 24-hour`}
          onChange={(value) => {
            setTime(value)
            if (!value.includes('_')) apply(date, value)
            else setError('')
          }}
          errorId={error ? id + '-error' : undefined}
        />
      )}
      {error && (
        <small id={id + '-error'} role="status">
          {error}
        </small>
      )}
    </div>
  )
  return calendar ? createPortal(editor, document.body) : editor
}
