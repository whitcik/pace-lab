import { Check, Minus, Pencil, Plus, RotateCcw, X } from 'lucide-react'
import { IconButton } from '../../components/Button'
import { paceText, parseTime } from '../../domain/format'
import type { Plan } from '../../domain/model'
import type { Split } from '../../domain/pacing'

export interface PaceDraft {
  split: Split
  value?: string
  error?: string
}

interface Props {
  plan: Plan
  split: Split
  width: number
  draft?: PaceDraft
  onDraft: (draft?: PaceDraft) => void
  onOverrides: (overrides: Plan['overrides']) => string | undefined
}

export function PaceCell({ plan, split, width, draft, onDraft, onOverrides }: Props) {
  const { number, pace } = split
  const locked = number in plan.overrides
  const label = paceText(pace)
  const editId = 'edit-split-' + number

  function finish() {
    onDraft()
    requestAnimationFrame(() => document.getElementById(editId)?.focus())
  }

  function apply(seconds: number | undefined) {
    const error =
      !seconds || seconds < 30 || seconds > 14400
        ? 'Enter a pace between 0:30 and 240:00.'
        : onOverrides({ ...plan.overrides, [number]: seconds })
    if (error) onDraft({ split, value: draft?.value, error })
    else if (draft?.value !== undefined) finish()
    else onDraft()
  }

  function reset() {
    const overrides = { ...plan.overrides }
    delete overrides[number]
    onOverrides(overrides)
    finish()
  }

  return (
    <td className={locked ? 'locked' : ''}>
      {draft?.value !== undefined ? (
        <form
          className="pace-editor"
          onSubmit={(event) => {
            event.preventDefault()
            apply(parseTime(draft.value ?? '', false))
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') finish()
          }}
        >
          <input
            autoFocus
            aria-label={'Pace (min/' + plan.unit + ')'}
            inputMode="numeric"
            enterKeyHint="done"
            value={draft.value}
            aria-invalid={!!draft.error}
            onFocus={(event) => event.target.select()}
            onChange={(event) => onDraft({ split, value: event.target.value })}
          />
          <IconButton type="submit" variant="primary" aria-label="Apply pace">
            <Check />
          </IconButton>
          <IconButton variant="quiet" aria-label="Cancel" onClick={finish}>
            <X />
          </IconButton>
        </form>
      ) : (
        <div className="pace-cell">
          <div className="pace-stepper">
            <IconButton
              variant="quiet"
              aria-label={'Subtract one second from split ' + number + ' pace'}
              onClick={() => apply(Math.round(pace) - 1)}
            >
              <Minus />
            </IconButton>
            <button
              id={editId}
              aria-label={`Edit split ${number}, ${label} per ${plan.unit}`}
              onClick={() => onDraft({ split, value: label })}
            >
              <span aria-live={locked ? 'polite' : 'off'}>{label}</span>
              <Pencil />
            </button>
            <IconButton
              variant="quiet"
              aria-label={'Add one second to split ' + number + ' pace'}
              onClick={() => apply(Math.round(pace) + 1)}
            >
              <Plus />
            </IconButton>
          </div>
          {locked ? (
            <IconButton
              variant="quiet"
              title="Reset pace"
              aria-label={'Reset pace for split ' + number}
              onClick={reset}
            >
              <RotateCcw />
            </IconButton>
          ) : (
            <i style={{ width: width + '%' }} />
          )}
        </div>
      )}
      {draft?.error && (
        <p className="error" role="alert">
          {draft.error}
        </p>
      )}
    </td>
  )
}
