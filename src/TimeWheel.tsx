import { memo, useLayoutEffect, useRef } from 'react'

const ITEM_HEIGHT = 40
const CYCLE_COUNT = 5
const MIDDLE_CYCLE = Math.floor(CYCLE_COUNT / 2)

function centeredIndex(wheel: HTMLDivElement, count: number) {
  const index = Math.round(wheel.scrollTop / ITEM_HEIGHT)
  return Math.max(0, Math.min(index, CYCLE_COUNT * count - 1))
}

const WheelRows = memo(function WheelRows({ count }: { count: number }) {
  return Array.from({ length: count * CYCLE_COUNT }, (_, index) => (
    <span key={index} data-index={index} aria-hidden="true">
      {String(index % count).padStart(2, '0')}
    </span>
  ))
})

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
  onInteraction?: () => void
}) {
  const wheelRef = useRef<HTMLDivElement>(null)
  const selected = useRef(value)
  const touching = useRef(false)
  const settleTimer = useRef<number | undefined>(undefined)

  useLayoutEffect(() => {
    const wheel = wheelRef.current
    if (!wheel) return
    let visible = false
    const syncVisibility = () => {
      const hasHeight = wheel.clientHeight > 0
      if (hasHeight && !visible) {
        wheel.scrollTop = (MIDDLE_CYCLE * count + selected.current) * ITEM_HEIGHT
      }
      visible = hasHeight
    }
    syncVisibility()
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncVisibility)
    if (observer) observer.observe(wheel)
    else window.addEventListener('resize', syncVisibility)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', syncVisibility)
      window.clearTimeout(settleTimer.current)
    }
  }, [count])

  useLayoutEffect(() => {
    // A value just emitted by scrolling is already under the selection band.
    // Writing scrollTop again here would stop native momentum on touch devices.
    if (selected.current === value) return
    selected.current = value
    const wheel = wheelRef.current
    if (wheel?.clientHeight) wheel.scrollTop = (MIDDLE_CYCLE * count + value) * ITEM_HEIGHT
  }, [count, value])

  function publish(next: number) {
    if (selected.current === next) return
    selected.current = next
    onChange(next)
  }

  function recenterAtEdge(wheel: HTMLDivElement) {
    if (touching.current || !wheel.clientHeight) return
    const index = centeredIndex(wheel, count)
    if (index < count || index >= (CYCLE_COUNT - 1) * count) {
      wheel.scrollTop = (MIDDLE_CYCLE * count + (index % count)) * ITEM_HEIGHT
    }
  }

  function settleWithoutScrollEnd(wheel: HTMLDivElement) {
    if ('onscrollend' in wheel) return
    window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(() => recenterAtEdge(wheel), 200)
  }

  return (
    <div
      className="time-wheel"
      ref={wheelRef}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={value}
      onPointerDown={onInteraction}
      onWheel={onInteraction}
      onTouchStart={() => {
        touching.current = true
      }}
      onTouchEnd={(event) => {
        touching.current = event.touches.length > 0
        settleWithoutScrollEnd(event.currentTarget)
      }}
      onTouchCancel={(event) => {
        touching.current = false
        settleWithoutScrollEnd(event.currentTarget)
      }}
      onScroll={(event) => {
        const wheel = event.currentTarget
        if (!wheel.clientHeight) return
        publish(centeredIndex(wheel, count) % count)
        settleWithoutScrollEnd(wheel)
      }}
      onScrollEnd={(event) => recenterAtEdge(event.currentTarget)}
      onClick={(event) => {
        const index = event.target instanceof HTMLElement ? event.target.dataset.index : undefined
        if (index === undefined) return
        event.currentTarget.scrollTo({
          top: Number(index) * ITEM_HEIGHT,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
        })
      }}
      onKeyDown={(event) => {
        let next = selected.current
        if (event.key === 'ArrowUp') next += 1
        else if (event.key === 'ArrowDown') next -= 1
        else if (event.key === 'PageUp') next += 5
        else if (event.key === 'PageDown') next -= 5
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = count - 1
        else return
        event.preventDefault()
        onInteraction?.()
        next = (next + count) % count
        event.currentTarget.scrollTop = (MIDDLE_CYCLE * count + next) * ITEM_HEIGHT
        publish(next)
      }}
    >
      <WheelRows count={count} />
    </div>
  )
}
