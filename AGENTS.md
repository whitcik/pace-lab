# Working on PaceLab

Read [README.md](README.md) for setup, architecture and deployment. The [planner guide](docs/planner.md) explains the user flow and pacing model. Use Node.js 24 and npm. Start with `npm ci` and `npm run dev`. Keep `package-lock.json` in sync.

## Where to make changes

- Compose screens in `src/App.tsx`. Keep navigation, cross-feature dialogs and plan transitions in `src/app/`.
- Keep calculations, parsing and formatting in `src/domain/`, independent of React and Leaflet. Derive splits from the working plan.
- Keep feature-specific components and helpers together in `src/features/<feature>/`. Reuse shared controls in `src/components/` and tokens in `src/styles/base.css`.
- Design mobile-first in English. Keep the app client-side and deployable from a static subdirectory.

## Invariants

- Store cumulative distance in kilometers, elevation in meters and time in seconds. Override keys are one-based split numbers. Values are seconds per selected distance unit.
- Round cumulative boundaries before deriving split durations. Preserve the exact target through partial splits. The table, CSV and pace band must agree.
- Keep saved snapshots separate from the working draft. Handle older schemas and draft keys in `src/features/plans/storage.ts`. Preserve paused GPX drafts when GPX is disabled.
- Never count distance or elevation change across GPX segment breaks. Never send route data to a service or commit a personal GPX. Keep street tiles opt-in and preserve map attribution.

## Verification

1. Add a regression test beside the affected domain module or in the relevant `tests/*.spec.ts` file. Use synthetic tracks.
2. Run `npx prettier --check .` and `npm run check`. The latter builds `dist/`.
3. After UI, storage or deployment changes, install Chromium once with `npx playwright install chromium`, then run `npm run test:e2e` against the fresh build. Check narrow and wide layouts, touch, tab order and keyboard operation. Inspect print output for pace band changes.
4. For GPX changes, test with `gpxEnabled` enabled in `src/features.ts`. Restore the original flag and rebuild before finishing.
5. Update documentation and third-party notices when relevant. Summarize the changes, checks and remaining limitations.
