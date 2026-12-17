import { useEffect, useId, useRef } from 'react'

const ITEM_HEIGHT = 40
const CYCLE_COUNT = 21
const MIDDLE_CYCLE = Math.floor(CYCLE_COUNT / 2)

export function TimeWheel({
  label,
  value,
  count,
  onChange,
  onInteraction,
}: {
  label: string
  value: number
  count: number
  onChange: (value: number) => void
  onInteraction: () => void
}) {
  const id = useId()
  const wheelRef = useRef<HTMLDivElement>(null)
  const interacting = useRef(false)
  const pointerDown = useRef(false)
  const touching = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const currentValue = useRef(value)
  currentValue.current = value

  function finishLater() {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (pointerDown.current || touching.current) return
      const wheel = wheelRef.current
      if (!wheel) return
      const index = Math.round(wheel.scrollTop / ITEM_HEIGHT)
      interacting.current = false
      // Recenter after scrolling settles so there is always room in either direction.
      wheel.scrollTop = (MIDDLE_CYCLE * count + (index % count)) * ITEM_HEIGHT
    }, 160)
  }

  function beginInteraction() {
    interacting.current = true
    onInteraction()
  }

  useEffect(() => {
    const wheel = wheelRef.current
    if (!wheel) return
    const syncPosition = () => {
      if (!interacting.current && wheel.clientHeight)
        wheel.scrollTop = (MIDDLE_CYCLE * count + currentValue.current) * ITEM_HEIGHT
    }
    syncPosition()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncPosition)
    observer?.observe(wheel)
    return () => {
      observer?.disconnect()
      window.clearTimeout(timer.current)
    }
  }, [count])

  useEffect(() => {
    const wheel = wheelRef.current
    if (!interacting.current && wheel?.clientHeight) {
      const index = Math.round(wheel.scrollTop / ITEM_HEIGHT)
      const nearestCycle = Math.round((index - value) / count)
      wheel.scrollTop =
        (Math.max(0, Math.min(CYCLE_COUNT - 1, nearestCycle)) * count + value) * ITEM_HEIGHT
    }
  }, [count, value])

  return (
    <div
      className="time-wheel"
      ref={wheelRef}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${MIDDLE_CYCLE * count + value}`}
      onPointerDown={() => {
        pointerDown.current = true
        beginInteraction()
      }}
      onPointerUp={() => {
        pointerDown.current = false
        finishLater()
      }}
      onPointerCancel={() => {
        pointerDown.current = false
        finishLater()
      }}
      onTouchStart={() => {
        touching.current = true
        beginInteraction()
      }}
      onTouchEnd={() => {
        touching.current = false
        finishLater()
      }}
      onTouchCancel={() => {
        touching.current = false
        finishLater()
      }}
      onWheel={() => {
        beginInteraction()
        finishLater()
      }}
      onScroll={(event) => {
        if (!interacting.current) return
        const next = Math.round(event.currentTarget.scrollTop / ITEM_HEIGHT) % count
        if (next !== currentValue.current) {
          currentValue.current = next
          onChange(next)
        }
        finishLater()
      }}
      onKeyDown={(event) => {
        let next = value
        if (event.key === 'ArrowUp') next -= 1
        else if (event.key === 'ArrowDown') next += 1
        else if (event.key === 'PageUp') next -= 5
        else if (event.key === 'PageDown') next += 5
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = count - 1
        else return
        event.preventDefault()
        interacting.current = false
        window.clearTimeout(timer.current)
        onInteraction()
        onChange((next + count) % count)
      }}
    >
      {Array.from({ length: count * CYCLE_COUNT }, (_, index) => {
        const option = index % count
        return (
          <button
            key={index}
            id={`${id}-${index}`}
            type="button"
            role="option"
            aria-hidden={Math.floor(index / count) !== MIDDLE_CYCLE || undefined}
            tabIndex={-1}
            aria-selected={value === option}
            onClick={() => {
              interacting.current = false
              window.clearTimeout(timer.current)
              onInteraction()
              if (wheelRef.current) wheelRef.current.scrollTop = index * ITEM_HEIGHT
              onChange(option)
            }}
          >
            {String(option).padStart(2, '0')}
          </button>
        )
      })}
    </div>
  )
}
