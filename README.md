# PaceLab

Plan a race by distance. Set a finish goal, compare pacing strategies, tune individual splits and print a wristband for race day.

GPX support is temporarily disabled. Existing GPX plans and drafts stay in browser storage. If the current draft uses GPX, distance planning uses a separate draft until GPX returns. Set `gpxEnabled` to `true` in [src/features.ts](src/features.ts) and rebuild to restore import, maps, terrain pacing and the original draft. The GPX notes below apply when enabled.

![PaceLab showing a 10K plan with a negative split, half times and individual kilometer paces](docs/planner.png)

## Plan a race

1. A new plan starts with 10 km in 50 minutes at an even pace. Choose **5 km**, **10 km**, **Half marathon** (21.0975 km), **Marathon** (42.195 km) or **Custom**. Enter a custom distance from 100 m to 500 km in your selected unit. Both decimal points and commas work. Changing distance adjusts the target to keep the current average pace within the time limits.
2. Set **Target time** in hours, minutes and seconds. Both `03:30:00` and `033000` work. Alternatively, enter **Avg. pace** as `4:30` or `430` and press Enter or leave the field. PaceLab rounds the resulting finish time to the nearest second. In **Race splits**, tap **−** or **+** to change pace by one second per km or mile. Tap the pace to type a value in either format, then press Enter or tap the checkmark. The curved arrow beside a custom pace restores automatic pacing for that split. The arrow in the table header resets all custom paces. At least one split must stay automatic to balance the finish time. On phones, use **Splits** and **Plan** to jump between the table and race settings. **Settings** switches between kilometers and miles. Hover, touch or focus the chart and use the arrow keys to explore the course.
3. Choose a strategy and split length. In kilometers, the 10K offers 1, 2 and 5 km splits. The half marathon and marathon also offer 10 km splits. For **Negative split** and **Positive split**, set **Pace variation**. Use **Compare** to try two strategies side by side. The two colored lines show the pace of each split. The dashed **Even pace** line always shows the target time divided by the full distance, even with locked splits. It is a reference only. If your plan uses even pace, the comparison opens with **Negative split** and **Positive split**. Otherwise A starts with your current strategy. Each variant has its own strategy and, for progressive splits, its own variation. Try **Negative split** at 4% and 8%. Move across the chart, tap or use the arrow keys to see elapsed time, the cumulative lead and time left. **Halfway** returns to the midpoint. Both variants keep the same target. **Pace locked** marks a split with a custom pace in both variants. Check **Compare without locked paces** to preview automatic pacing across the entire course. Applying either variant with this option checked resets all custom paces. **Use A** or **Use B** applies that variant. **Back to chart** or Escape discards comparison edits.
4. **Save plan** keeps a named snapshot. Open it from **My plans** to revise it, save a copy or delete it. The working draft also survives a reload.
5. **Export CSV** downloads the split table. **Pace band** opens the print preview. Print at actual size, disable browser headers and footers, then trim and tape the band. Long plans use multiple strips of up to 44 splits each.

## Check treadmill speed

Open **Treadmill** to start at 5:00 min/km (12.00 km/h). Scroll, tap a row or use **Faster** and **Slower** to center a pace from 2:00 to 20:00 min/km. The arrow keys work when the list has focus. **Step** changes the interval from one second to 5, 10, 15, 30 or 60 seconds while keeping the selected pace centered. The double arrows move 30 seconds faster or slower, regardless of the step.

Use the swap button between **Pace** and **Speed** to put speed first. Speed mode rounds to the nearest 0.1 km/h based on the exact pace. For example, 3:55 min/km shows 15.32 km/h in pace mode and selects 15.3 km/h in speed mode. **Faster** and **Slower** then change speed by the selected **Step** (0.1, 0.2, 0.5, 1, 2 or 5 km/h). The double arrows change speed by 1 km/h. Switching columns resets the step to 0.1 km/h or one second.

Tap the star to pin or unpin the selected conversion. Each favorite shows pace above speed. Tap the numbers to select it or the **×** above them to remove it without changing your pace. Favorites stay in this browser’s local storage, separate from race plans. The converter always uses kilometers, even when the planner uses miles.

## Run locally

Use Node.js 24 and npm. No credentials or environment variables are required.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To validate a clean build and exercise the browser workflows, run the following from the repository root.

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

| Command            | Purpose                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`     | Check TypeScript and React patterns with ESLint                                                                                  |
| `npm test`         | Run Vitest domain tests, including GPX parsing in jsdom                                                                          |
| `npm run build`    | Type-check the app and tests, then build `dist/`                                                                                 |
| `npm run check`    | Run lint, unit tests and the production build                                                                                    |
| `npm run test:e2e` | Start a preview of the existing build under `/pace-lab/` and run Playwright in desktop and mobile Chromium, including axe checks |
| `npm run preview`  | Serve the production build locally                                                                                               |
| `npm run format`   | Format source and documentation with Prettier                                                                                    |

## How pacing works

Distance plans use the selected length directly. For GPX routes, PaceLab measures great-circle distances between consecutive coordinates within each track segment. It interpolates missing heights and uses a three-sample filter spanning up to 30 m on either side of each point. The grade chart averages over a 200 m window. The split table and CSV include net elevation change and average grade when elevation is available.

| Strategy       | Time allocation                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Even effort    | Weight short sections by grade, then combine them into splits. A 1% climb adds 4.5% to that section’s weight, and a 1% descent reduces it by 3%. The multiplier is bounded between 0.8 and 1.65. |
| Even pace      | Allocate time in proportion to distance.                                                                                                                                                         |
| Negative split | Reduce time per unit linearly from slower than average at the start to faster than average at the finish.                                                                                        |
| Positive split | Reverse the negative split progression.                                                                                                                                                          |

**Pace variation** ranges from 0% to 20% in steps of 0.5 percentage points. Both directions use the same setting, initially 4%. It sets the deviation from average time per unit at each end of the race. Each split uses the average pace over its length. For a 50-minute 10K with 1 km splits and a 4% negative split, the first kilometer takes about 5:11 and the last about 4:49. The halves take 25:30 and 24:30. Choose shorter splits if the whole race fits into one split.

Manual paces reserve time first. PaceLab distributes the remaining seconds in proportion to the unlocked weights. It rounds cumulative times and derives each split duration from consecutive totals. This keeps the final split on target, even with fractional distances. A displayed pace can differ by one second from the rounded split duration over a whole kilometer.

The terrain model is a planning heuristic. It cannot account for technical footing, weather, fatigue or aid stops. GPS noise can affect distance and climbing estimates. Changing distance, units or split length changes segment boundaries, so PaceLab asks before clearing custom paces.

### Import and privacy

- Import a GPX track or route up to 10 MiB, from 100 m to 500 km. Track segments take precedence over route points. Multiple segments are combined in file order with no connecting distance. Each segment needs two distinct points.
- With fewer than two usable elevations in any segment, the planner disables elevation-based features. The three distance-based strategies remain available.
- Plans, draft and preferences live in IndexedDB for this origin and browser profile. Clearing site data removes them. CSV is a split export and cannot restore a route. If storage is unavailable, you can still plan, print and export.
- Older plans open with 4% pace variation. Imported tracks keep their geometry. Plans based on a retired built-in route open as distance plans and use even pace in place of terrain adjustments.
- Imported courses default to an offline route outline. Enabling the street map requests visible tiles from [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/), which reveals the viewed area to the provider. The GPX file stays in the browser.
- The app has no backend, accounts, telemetry or runtime AI dependency.

## Architecture

React and strict TypeScript provide the UI. Vite builds relative asset links for static hosting. Leaflet handles map interaction, SVG renders the linked profile, and `idb-keyval` wraps IndexedDB.

| Path                             | Responsibility                                                                      |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `src/App.tsx`                    | Compose the planner, validate edits and coordinate dialogs                          |
| `src/domain/`                    | Shared types, distance presets, course geometry, GPX parsing, pacing and formatting |
| `src/features/course/`           | Map layers, markers and interactive chart                                           |
| `src/features/planner/`          | Race controls, strategy comparison, treadmill converter and navigation              |
| `src/features/plans/`            | Import, draft persistence and saved-plan library                                    |
| `src/features/splits/`           | Editable splits, CSV and printable band                                             |
| `src/components/`, `src/styles/` | Shared controls, native dialogs, tokens, responsive layout and print rules          |
| `tests/`                         | Browser workflows against the production bundle                                     |

The planner owns one working plan. Calculated splits are derived from it and shared by the table, chart, export and band. Map hover state stays local to the course panel. The design system uses CSS custom properties, Inter variable typography, Lucide icons, tabular figures and a common focus treatment. Use the existing button variants, segmented selectors and dialog component before adding a new primitive.

## Publishing

Upload the contents of `dist/` to any static HTTPS host. The Vite base is relative, so renaming the repository does not require changing asset paths.

For GitHub Pages, choose **GitHub Actions** as the Pages source, then manually run **Check and publish** from `main`. The [workflow](.github/workflows/checks.yml) runs checks on pull requests and pushes to `main`. Only a manual run from `main` deploys the tested artifact. See [GitHub’s Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Contributing and AI-assisted development

Start with [AGENTS.md](AGENTS.md) for the architecture boundaries, pacing invariants and verification commands. A useful change request describes a runner’s scenario, the expected result and a reproducible test case. Use synthetic coordinates for fixtures. Keep patches focused and review generated changes with the same checks as hand-written code. Include screenshots for visual changes and a regression test for calculations or storage behavior.

## License and credits

PaceLab code is available under the [MIT License](LICENSE). Vite generates `dist/THIRD_PARTY_NOTICES.txt` from the bundled libraries and fonts. The build also includes the [full Apache 2.0 license](public/APACHE-2.0.txt) for `idb-keyval`. The repository-local frontend-design skill retains its [own license](.agents/skills/frontend-design/LICENSE.txt).

Optional street maps use data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
