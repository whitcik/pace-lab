import { useState } from 'react'
import { Gauge, Timer } from 'lucide-react'
import { clock, paceText, parseTime } from '../../domain/format'
import { displayDistance, type EditPacing, type Plan } from '../../domain/model'

type Field = 'time' | 'pace'
interface Draft {
  field: Field
  value: string
  error?: string
}

interface Props {
  plan: Plan
  onEdit: EditPacing
}

export function GoalFields({ plan, onEdit }: Props) {
  const [draft, setDraft] = useState<Draft>()
  const distance = displayDistance(plan)

  function commit(field: Field, seconds?: number) {
    if (!seconds)
      return field === 'time'
        ? 'Enter a time like 00:45:00 or 004500.'
        : 'Enter a pace like 4:30 or 430.'
    const target = field === 'time' ? seconds : Math.round(seconds * distance)
    if (target !== plan.target) return onEdit({ target })
  }

  function goalInput(field: Field, formatted: string) {
    const active = draft?.field === field
    const time = field === 'time'
    return (
      <input
        id={'goal-' + field}
        aria-describedby={active && draft.error ? 'goal-error' : 'goal-hint'}
        aria-invalid={active && !!draft.error}
        inputMode="numeric"
        enterKeyHint="done"
        maxLength={time ? 8 : 6}
        spellCheck={false}
        value={active ? draft.value : formatted}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => {
          if (!active) return
          const error = commit(field, parseTime(draft.value, time))
          setDraft(error ? { ...draft, error } : undefined)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setDraft(undefined)
        }}
        onChange={(e) => {
          const value = e.currentTarget.value
          const complete = value.includes(':') || (time && value.length === 6)
          const seconds = complete ? parseTime(value, time) : undefined
          const error = seconds ? commit(field, seconds) : undefined
          setDraft({ field, value, error })
        }}
      />
    )
  }
  return (
    <>
      <div className="goal">
        <div>
          <label htmlFor="goal-time">
            <Timer />
            Target time
          </label>
          {goalInput('time', clock(plan.target))}
        </div>
        <div>
          <label htmlFor="goal-pace">
            <Gauge />
            Avg. pace /{plan.unit}
          </label>
          {goalInput('pace', paceText(plan.target / distance))}
        </div>
      </div>
      <p className="goal-hint" id="goal-hint">
        Enter 004500 for 45 min or 430 for 4:30/{plan.unit}.
      </p>
      {draft?.error && (
        <p role="alert" id="goal-error" className="error">
          {draft.error} Using {clock(plan.target)}.
        </p>
      )}
    </>
  )
}
