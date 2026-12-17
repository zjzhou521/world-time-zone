import { TimeWheel } from './TimeWheel'

type TimeDialProps = {
  hour: number
  minute: number
  onHourChange: (hour: number) => void
  onMinuteChange: (minute: number) => void
  onInteraction?: () => void
}

export function TimeDial({
  hour,
  minute,
  onHourChange,
  onMinuteChange,
  onInteraction,
}: TimeDialProps) {
  return (
    <div className="mobile-time-picker" role="group" aria-label="Local time, 24-hour">
      <div className="mobile-time-heading">
        Time <span>24-hour</span>
      </div>
      <div className="wheel-caption" aria-hidden="true">
        <span>Hour</span>
        <span>Minute</span>
      </div>
      <div className="time-wheel-frame">
        <div className="wheel-selection" aria-hidden="true" />
        <TimeWheel
          label="Hour"
          value={hour}
          count={24}
          onChange={onHourChange}
          onInteraction={onInteraction}
        />
        <span className="wheel-colon" aria-hidden="true">
          :
        </span>
        <TimeWheel
          label="Minute"
          value={minute}
          count={60}
          onChange={onMinuteChange}
          onInteraction={onInteraction}
        />
      </div>
      <p className="wheel-hint">Scroll or tap to set the time</p>
    </div>
  )
}
