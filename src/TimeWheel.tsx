import { useEffect, useId, useRef } from 'react'

const ITEM_HEIGHT = 40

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
      interacting.current = false
      wheelRef.current?.scrollTo({ top: currentValue.current * ITEM_HEIGHT, behavior: 'smooth' })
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
        wheel.scrollTop = currentValue.current * ITEM_HEIGHT
    }
    syncPosition()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncPosition)
    observer?.observe(wheel)
    return () => {
      observer?.disconnect()
      window.clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    if (!interacting.current && wheelRef.current) wheelRef.current.scrollTop = value * ITEM_HEIGHT
  }, [value])

  return (
    <div
      className="time-wheel"
      ref={wheelRef}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${value}`}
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
        const next = Math.max(
          0,
          Math.min(count - 1, Math.round(event.currentTarget.scrollTop / ITEM_HEIGHT)),
        )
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
        onChange(Math.max(0, Math.min(count - 1, next)))
      }}
    >
      {Array.from({ length: count }, (_, option) => (
        <button
          key={option}
          id={`${id}-${option}`}
          type="button"
          role="option"
          tabIndex={-1}
          aria-selected={value === option}
          onClick={() => {
            interacting.current = false
            window.clearTimeout(timer.current)
            onInteraction()
            onChange(option)
          }}
        >
          {String(option).padStart(2, '0')}
        </button>
      ))}
    </div>
  )
}
