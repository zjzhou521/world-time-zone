import { useLayoutEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import type { City } from './cities'
import { dayPeriod, hourInZone } from './time'

type ThemePreference = 'auto' | 'light' | 'dark'
const storageKey = 'worldline-theme'

function storedTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem(storageKey)
    return saved === 'light' || saved === 'dark' ? saved : 'auto'
  } catch {
    return 'auto'
  }
}

export function ThemeSwitch({ now, baseCity }: { now: Date; baseCity: City }) {
  const [preference, setPreference] = useState(storedTheme)
  const dark =
    preference === 'auto'
      ? dayPeriod(hourInZone(now, baseCity.timeZone)).isNight
      : preference === 'dark'

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#101721' : '#f2f1ed')
  }, [dark])

  function choose(next: ThemePreference) {
    setPreference(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // The selection still applies for this session when storage is unavailable.
    }
  }

  return (
    <div className="theme-switch" role="group" aria-label="Color theme">
      {(['auto', 'light', 'dark'] as const).map((mode) => {
        const label =
          mode === 'auto'
            ? 'Auto — follow local time in ' + baseCity.name
            : mode === 'light'
              ? 'Light theme'
              : 'Dark theme'
        return (
          <button
            key={mode}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={mode === preference}
            onClick={() => choose(mode)}
          >
            {mode === 'auto' ? 'Auto' : mode === 'light' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        )
      })}
    </div>
  )
}
