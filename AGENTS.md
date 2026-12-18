# Working on PaceLab

test

Keep the planner client-side, in English, and deployable from a static subdirectory.
GPX parsing, pacing, persistence and export run in the browser. Keep street tiles
opt-in for imported routes. Never send route data to a service or commit a personal GPX.

## Start here

- Read `README.md` for the user flow, units, model assumptions and deployment.
- Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Keep `package-lock.json` in sync.
- `src/App.tsx` coordinates the planner. Keep geometry, parsing, formatting and pacing
  in `src/domain/` without React or Leaflet dependencies.
- Keep feature code in `src/features/{course,planner,plans,splits}/`. Reuse controls
  from `src/components/` and tokens from `src/styles/base.css`.
- Design mobile-first. Start with the narrow phone layout and touch interactions,
  then adapt the UI for wider screens.
- For user-facing changes, check narrow and wide layouts, focus order and keyboard
  operation. Preserve map attribution and update third-party notices when needed.

## Invariants

- Store cumulative distance in kilometers, elevation in meters and times in seconds.
  Convert at display boundaries. Override keys are one-based split numbers, and
  values are seconds per selected distance unit.
- Preserve the exact target including partial splits. Round cumulative boundaries
  before deriving split durations. Keep the table, CSV and pace band consistent.
- Respect GPX segment breaks. Never count the gap as distance or elevation change.
- Saved plans and the working draft are separate. Handle schema changes explicitly
  in `src/features/plans/usePlans.ts` so existing plans remain readable.

## Verify

1. Add domain regression tests next to the affected module or a browser scenario
   in `tests/planner.spec.ts`. Use synthetic tracks.
2. Run `npx prettier --check .` and `npm run check`.
3. After UI, persistence or deployment changes, run `npx playwright install chromium`
   once, then `npm run test:e2e` against the fresh build. Inspect print output when
   changing the pace band.
4. Summarize changes, checks and any remaining limitations. Keep documentation in
   sync with the implemented behavior.
