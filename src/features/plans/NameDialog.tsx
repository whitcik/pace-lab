import { useState } from 'react'
import { Bookmark, Check } from 'lucide-react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'

interface SaveProps {
  onClose: () => void
  name: string
  mode: 'save' | 'rename' | 'update'
  onSave: (name: string, copy: boolean) => Promise<void>
}

export function NameDialog({ name, mode, onClose, onSave }: SaveProps) {
  const [value, setValue] = useState(name)
  const [submission, setSubmission] = useState<{ busy: boolean; error?: string }>({ busy: false })
  const { busy, error } = submission
  const label = mode === 'rename' ? 'Rename plan' : mode === 'save' ? 'Save plan' : 'Save changes'
  async function submit(copy: boolean) {
    if (!value.trim()) {
      setSubmission({ busy: false, error: 'Enter a plan name.' })
      return
    }
    setSubmission({ busy: true })
    try {
      await onSave(value.trim(), copy)
    } catch {
      setSubmission({
        busy: false,
        error: 'Could not save this plan. Check your browser storage and try again.',
      })
    }
  }
  return (
    <Dialog title={label} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit(false)
        }}
      >
        <label className="field">
          Plan name
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
            onFocus={(e) => e.target.select()}
            maxLength={80}
          />
        </label>
        {mode !== 'rename' && (
          <p className="note">Plans are saved in this browser on this device.</p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          {mode === 'update' ? (
            <Button disabled={busy} onClick={() => void submit(true)}>
              Save as new
            </Button>
          ) : (
            <Button onClick={onClose}>Cancel</Button>
          )}
          <Button type="submit" variant="primary" disabled={busy}>
            {mode === 'rename' ? <Check /> : <Bookmark />}
            {label}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
