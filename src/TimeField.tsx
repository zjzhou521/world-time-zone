import { useId, useLayoutEffect, useRef } from 'react'
import { TimeDial } from './TimeDial'
import { normalizeClockTime } from './time'

export function TimeField({
  value,
  isMobile,
  onChange,
  onInteraction,
  errorId,
}: {
  value: string
  isMobile: boolean
  onChange: (value: string) => void
  onInteraction?: () => void
  errorId?: string
}) {
  const id = useId()
  const time = normalizeClockTime(value)
  const dialTime = time ?? '00:00'
  const latestDialTime = useRef(dialTime)
  useLayoutEffect(() => {
    latestDialTime.current = dialTime
  }, [dialTime])

  function changeWheel(part: 'hour' | 'minute', number: number) {
    // Both wheels can scroll before the parent renders their new time.
    const previous = latestDialTime.current
    const digits = String(number).padStart(2, '0')
    const next = part === 'hour' ? digits + previous.slice(2) : previous.slice(0, 3) + digits
    latestDialTime.current = next
    onChange(next)
  }

  return (
    <div className="planner-field time-field">
      {isMobile ? (
        <TimeDial
          hour={Number(dialTime.slice(0, 2))}
          minute={Number(dialTime.slice(3))}
          onInteraction={onInteraction}
          onHourChange={(hour) => changeWheel('hour', hour)}
          onMinuteChange={(minute) => changeWheel('minute', minute)}
        />
      ) : (
        <>
          <label htmlFor={id}>
            Time <span>24-hour</span>
          </label>
          <div className="time-entry">
            <ClockInput
              id={id}
              value={value}
              onChange={onChange}
              onInteraction={onInteraction}
              errorId={errorId}
            />
          </div>
        </>
      )}
    </div>
  )
}

export function ClockInput({
  id,
  label,
  value,
  onChange,
  onInteraction,
  errorId,
}: {
  id?: string
  label?: string
  value: string
  onChange: (value: string) => void
  onInteraction?: () => void
  errorId?: string
}) {
  const mask = value || '__:__'

  function editSlots(input: HTMLInputElement, digits: string, deletion?: 'back' | 'forward') {
    const slots = mask.split('')
    let start = input.selectionStart ?? 0
    const end = input.selectionEnd ?? start
    const collapsed = start === end
    if (collapsed && deletion === 'back' && start === 0) return
    if (collapsed && deletion === 'back') {
      start = Math.max(0, start - (start === 3 ? 2 : 1))
    }
    if (start === 2) start = 3
    for (let i = start; i < end; i++) {
      if (i !== 2) slots[i] = '_'
    }
    if (deletion && collapsed && start < 5) slots[start] = '_'
    let cursor = start
    for (const digit of digits) {
      if (cursor >= 5) break
      slots[cursor++] = digit
      if (cursor === 2) cursor++
    }
    input.value = slots.join('')
    input.setSelectionRange(cursor, cursor)
    onChange(input.value)
  }

  return (
    <input
      id={id}
      aria-label={label}
      aria-invalid={errorId ? true : undefined}
      type="text"
      autoComplete="off"
      spellCheck={false}
      placeholder="HH:MM"
      title="Type four digits for hours and minutes"
      inputMode="numeric"
      value={mask}
      aria-describedby={errorId}
      onFocus={(event) => {
        onInteraction?.()
        event.target.select()
      }}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return
        const key = event.key
        if (/^\d$/.test(key)) {
          event.preventDefault()
          editSlots(event.currentTarget, key)
        } else if (key === 'Backspace' || key === 'Delete') {
          event.preventDefault()
          editSlots(event.currentTarget, '', key === 'Backspace' ? 'back' : 'forward')
        } else if (key.length === 1) event.preventDefault()
      }}
      onPaste={(event) => {
        event.preventDefault()
        const pasted = event.clipboardData.getData('text').trim()
        const normalized = normalizeClockTime(pasted)
        if (normalized) {
          event.currentTarget.select()
          editSlots(event.currentTarget, normalized.replace(':', ''))
        } else if (/^\d{1,4}$/.test(pasted)) editSlots(event.currentTarget, pasted)
      }}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 4).padEnd(4, '_')
        onChange(digits.slice(0, 2) + ':' + digits.slice(2))
      }}
    />
  )
}
