# PaceLab

Plan a race around a finish time. Compare pacing strategies, adjust individual splits and print a wristband for race day. PaceLab runs in the browser without an account.

[Planner guide](docs/planner.md) · [Mobile screenshot](docs/planner-mobile.png) · [Development guidelines](AGENTS.md)

![PaceLab showing a 10K plan with a negative split, half times and individual kilometer paces](docs/planner.png)

## Try a 10K

Open **Planner** (beta) and start with the default 50-minute goal. Choose **Negative split** at 4% to run the first half in 25:30 and the second in 24:30. Open **Compare** to try another variation against the same target. Edit a pace in **Race splits** and the remaining automatic splits rebalance.

Use **Save plan** to keep a named copy, **Export CSV** to download the table or **Pace band** to print it. **Treadmill** converts between min/km and km/h independently of the race plan.

## Install on your phone

Open the HTTPS site and select **Install app** (the phone with a down arrow) in the **Treadmill** header. Follow the steps for Safari or Chrome on iPhone or Chrome on Android. You can switch phones in the dialog. The PaceLab icon opens **Treadmill** in a standalone window. Loading the app still requires a connection.

## Run locally

Use Node.js 24 and npm. No credentials or environment variables are required.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The default build plans by distance. GPX import and maps are temporarily disabled. See [GPX and local data](#gpx-and-local-data) before changing the flag.

## How the code fits together

Start at [App.tsx](src/App.tsx). It composes the planner and treadmill screens. React 19 renders the UI, strict TypeScript checks the app and tests, and Vite builds the static site.

| Location                                                | Responsibility                                                                                              |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [app](src/app/)                                         | Hash navigation, header, plan changes and dialogs that span features                                        |
| [domain](src/domain/)                                   | Plan types, distance and unit rules, pacing, GPX geometry and parsing, formatting and treadmill conversions |
| [features/planner](src/features/planner/)               | Race distance, goal fields, strategy controls and settings                                                  |
| [features/course](src/features/course/)                 | SVG profile, strategy comparison, shared chart axes and Leaflet map                                         |
| [features/splits](src/features/splits/)                 | Editable table, CSV download and printable pace band                                                        |
| [features/plans](src/features/plans/)                   | Working draft, saved plans, IndexedDB compatibility and library, naming and import dialogs                  |
| [features/treadmill](src/features/treadmill/)           | Scroll wheel, keyboard controls and favorites                                                               |
| [components](src/components/) and [styles](src/styles/) | Shared buttons, native dialogs, design tokens, responsive layout and print rules                            |
| [tests](tests/)                                         | Playwright scenarios by feature, including keyboard, touch and accessibility checks                         |

### Follow a plan edit

1. [usePlans](src/features/plans/usePlans.ts) keeps the working draft in memory. **My plans** loads named snapshots on demand. Editing the draft leaves snapshots intact until the runner saves.
2. [usePlanner](src/app/usePlanner.ts) validates pacing edits and asks before replacing a changed draft or clearing custom paces. Incomplete text stays in the field being edited.
3. [calculateSplits](src/domain/pacing.ts) reserves time for locked paces, distributes the rest by strategy and rounds cumulative times before deriving split durations. The final boundary is the exact target, including a partial last split.
4. The table, profile, CSV and pace band share the calculated splits. Comparison previews use separate calculations. Applying a variant updates the draft.

See the [planner guide](docs/planner.md#how-pacing-works) for strategy formulas, units and model limits.

## GPX and local data

- Manual saves write plans to IndexedDB. Unsaved edits and the map preference stay in memory until reload. Treadmill favorites use local storage. Clearing site data removes both. CSV contains splits only. Planning, printing and export work without storage.
- [storage.ts](src/features/plans/storage.ts) reads older plans with a default 4% variation. Imported tracks retain their geometry. Saved plans using a retired built-in route reopen by distance, with even pace replacing terrain adjustments.
- With GPX disabled, saved routes stay hidden. Open **My plans** to recover unsaved drafts from older versions. Recovery leaves the originals untouched and keeps GPX drafts hidden while GPX is disabled. Set `gpxEnabled` to `true` in [src/features.ts](src/features.ts) and rebuild to restore the route draft, import, maps and terrain pacing.
- GPX files stay in the browser. The route outline works offline. Opting into street tiles reveals the visible map area to [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/).

## Verify and publish

```sh
npx prettier --check .
npm run check
npx playwright install chromium
npm run test:e2e
```

`npm run check` runs ESLint, Vitest, TypeScript and the production build. Playwright serves the existing `dist/` under `/pace-lab/` in desktop and mobile Chromium. Run `PACE_LAB_CLOUDFLARE=1 npm run test:e2e` to test the same build at `/` through the local Cloudflare Worker, as CI does. Rebuild after source or flag changes. Use `npm run preview` to inspect the build manually.

Upload the contents of `dist/` to a static HTTPS host. Vite uses relative asset paths, so the app also works in a subdirectory.

### Deploy to Cloudflare Workers

1. In Cloudflare, open **Workers & Pages**, set up your `workers.dev` subdomain if needed and copy the **Account ID**. Create a dedicated Worker called `pace-lab` using the **Hello World** template. GitHub Actions will deploy the project to this Worker.
2. In Cloudflare, create an account API token using the **Edit Cloudflare Workers** template and scope it to the account that hosts PaceLab. [Cloudflare token setup](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
3. In the GitHub repository, open **Settings → Secrets and variables → Actions**. Add the Account ID as the repository **variable** `CLOUDFLARE_ACCOUNT_ID` and the API token as the repository **secret** `CLOUDFLARE_API_TOKEN`.
4. Push to `main`. The [workflow](.github/workflows/checks.yml) tests the app and deploys the tested `dist/` to Cloudflare. You can also open **Actions → Check and publish → Run workflow** and select `main`. Pull requests run checks only.
5. Open the Worker URL in Cloudflare's **Domains** tab.

The legacy GitHub Pages URL can stay available so returning users can still open their saved plans and favorites there. Browser storage is tied to the site's origin.

## License and credits

PaceLab is available under the [MIT License](LICENSE). Vite generates `dist/THIRD_PARTY_NOTICES.txt` for bundled libraries and fonts. The build includes the [Apache 2.0 license](public/APACHE-2.0.txt) for `idb-keyval`. The repository-local frontend-design skill retains its [own license](.agents/skills/frontend-design/LICENSE.txt).

Optional street maps use data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
