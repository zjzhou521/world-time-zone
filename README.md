# Worldline

A fast, private world clock for comparing cities and previewing one moment across multiple
timezones. Add major cities, choose a base timezone, and drag or enter a future date to see
every clock update together. Timezone and daylight-saving rules are handled locally with the
browser's `Intl` APIs.

## Features

- Live clocks with 7,000+ searchable cities from the `city-timezones` catalogue, plus IANA
  timezone locations
- Add, remove, and persist the cities in your lineup
- 12-hour or 24-hour time
- Future-time preview through a date-time input or draggable seven-day timeline
- Quick presets for a few hours, tomorrow, or next week
- Responsive desktop and mobile layouts
- No account, backend, or third-party time API

## Run locally

Requires Node.js 22 or later.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. `npm run build` checks TypeScript and creates the static site in
`dist/`.

### Windows PowerShell

If `npm` reports that `npm.ps1` cannot be loaded because scripts are disabled, use the native
Windows command shim instead:

```powershell
npm.cmd ci
npm.cmd run dev
```

Build the production site with:

```powershell
npm.cmd run build
```

Preview the production build with:

```powershell
npm.cmd run preview
```

Alternatively, run the commands through Command Prompt (`cmd.exe`) with the original `npm`
forms above.

## GitHub Pages

First, a repository administrator must open **Settings → Pages** and select **GitHub Actions**
under **Build and deployment → Source**. The workflow token cannot enable Pages itself.

The workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`, and
can also be started manually from the Actions tab.

The site URL is:

https://zjzhou521.github.io/world-time-zone/

The production build uses `/world-time-zone/` as its asset base path. If the repository is
renamed, update `vite.config.ts` and this URL.
