# PaceLab planner guide

[Back to the project](../README.md)

## Set a goal

PaceLab opens on **Treadmill**. Select **Planner** to plan a race. Planner is in beta and its features may change.

A new plan starts at 10 km in 50 minutes. Choose **5 km**, **10 km**, **Half marathon** (21.0975 km), **Marathon** (42.195 km) or **Custom**. Use **Settings** for kilometers or miles. Custom distances accept a decimal point or comma and must be between 100 m and 500 km.

- **Target time** accepts hours, minutes and seconds, with or without separators. Both `03:30:00` and `033000` work.
- **Avg. pace** accepts `4:30` or `430`. Press Enter or leave the field to set the finish time to the nearest second.
- Changing distance keeps the average pace within the time limits. Targets must be under 100 hours and average between 1 and 120 min/km.

## Adjust splits

Choose a strategy and split length. A 10K offers 1, 2 and 5 km splits. The half marathon and marathon also offer 10 km splits. If the race fits into a single split, choose a shorter interval to see a progression.

In **Race splits**, use **−** or **+** for one-second adjustments per kilometer or mile. To type a pace, tap the pace and confirm with Enter or the checkmark. The curved arrow restores automatic pacing for that split. The header arrow resets all locks.

Leave at least one split automatic so the planner can balance the finish time. Changing distance, units or split length changes split boundaries. PaceLab asks before clearing locked paces.

On phones, **Splits** and **Plan** jump between the table and race settings. Explore the chart by touch or mouse, or focus it and use the arrow keys.

## Compare strategies

Open **Compare** to try two variants against the same target. From even pace, A starts with a negative split and B with a positive split. Otherwise A starts with the current strategy. Try two negative splits at 4% and 8%.

The colored lines show each variant’s pace by split. The dashed **Even pace** reference always divides the target time by the full distance, including locked splits. Select a checkpoint to see elapsed time, the cumulative lead and time left. **Halfway** returns to the midpoint.

**Pace locked** means both variants use the custom pace. **Compare without locked paces** previews a fully automatic race. Applying a variant with that box checked clears all locks. Choose **Use A** or **Use B** to apply a variant. **Back to chart** or Escape discards the preview.

## Save, export and print

- **Save plan** keeps a named snapshot. Open it from **My plans** beside the plan name in **Planner** to revise it, save a copy or delete it. Switching to **Treadmill** keeps your edits. Reloading or closing the page loses unsaved changes. Reopen saved plans from **My plans**.
- **Export CSV** downloads the split table.
- **Pace band** opens a print preview. Print at actual size with browser headers and footers disabled, then trim and tape the band. Long plans use strips of up to 44 splits each.

## How pacing works

| Strategy       | Time allocation                                                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Even pace      | Allocate time in proportion to distance.                                                                                                                                                                   |
| Negative split | Reduce time per unit linearly from slower than average at the start to faster than average at the finish.                                                                                                  |
| Positive split | Reverse the negative split progression.                                                                                                                                                                    |
| Even effort    | With GPX elevation, weight short sections by grade and combine them into splits. A 1% climb adds 4.5% to a section’s weight, and a 1% descent reduces it by 3%. The multiplier stays between 0.8 and 1.65. |

**Pace variation** sets the deviation from average time per unit at each end of the race. Both progressive strategies share a setting from 0% to 20% in 0.5 percentage point steps, initially 4%. Each split uses the average over its length. For a 50-minute 10K with 1 km splits and a 4% negative split, the first kilometer takes about 5:11 and the last about 4:49.

Manual paces reserve time first. PaceLab distributes the remaining seconds in proportion to the unlocked weights. Rounding cumulative boundaries keeps the finish exact. A displayed pace can differ by one second from the rounded duration of a whole kilometer.

### Optional GPX routes

[GPX support is disabled by default](../README.md#gpx-and-local-data). When enabled, import a track or route up to 10 MiB and between 100 m and 500 km. Tracks take precedence over route points. Each segment needs two distinct points. PaceLab measures great-circle distances within each segment and joins segments in file order without counting gaps.

If any segment has fewer than two usable elevations, only distance-based strategies are available. Otherwise, PaceLab interpolates missing heights and filters three samples spanning up to 30 m on each side. The grade chart averages over 200 m. The table and CSV include net elevation change and average grade.

The terrain model cannot account for technical footing, weather, fatigue or aid stops. GPS noise can affect distance and climbing estimates.

## Check treadmill speed

Open **Treadmill** to start at 5:00 min/km (12.00 km/h). Scroll, tap a row or use **Faster** and **Slower** to center a pace from 2:00 to 20:00 min/km. The arrow keys work when the list has focus. **Step** changes the interval from one second to 5, 10, 15, 30 or 60 seconds while keeping the selected pace centered. The double arrows move 30 seconds faster or slower, regardless of the step.

Use the swap button between **Pace** and **Speed** to put speed first. Speed mode rounds to the nearest 0.1 km/h based on the exact pace. For example, 3:55 min/km shows 15.32 km/h in pace mode and selects 15.3 km/h in speed mode. **Faster** and **Slower** then change speed by the selected **Step** (0.1, 0.2, 0.5, 1, 2 or 5 km/h). The double arrows change speed by 1 km/h. Switching columns resets the step to 0.1 km/h or one second.

Tap the star to pin or unpin the selected conversion. Each favorite shows pace above speed. Tap the numbers to select it or the **×** above them to remove it without changing your pace. Favorites stay in this browser’s local storage, separate from race plans. The converter always uses kilometers, even when the planner uses miles.
