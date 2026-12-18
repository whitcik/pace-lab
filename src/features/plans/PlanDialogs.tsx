import { gpxEnabled } from '../../features'
import { useState } from 'react'
import { Bookmark, Check, FileUp, FolderOpen, Trash2, Upload } from 'lucide-react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { clock } from '../../domain/format'
import { maxFileSize, parseGpx } from '../../domain/gpx'
import {
  defaultInterval,
  defaultSplitPercent,
  isProgressive,
  strategies,
  unitLength,
  type Plan,
  type SavedPlan,
} from '../../domain/model'

interface Base {
  onClose: () => void
}
interface SaveProps extends Base {
  name: string
  mode: 'save' | 'rename' | 'update'
  onSave: (name: string, copy: boolean) => Promise<void>
}

export function NameDialog({ name, mode, onClose, onSave }: SaveProps) {
  const [value, setValue] = useState(name)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const label = mode === 'rename' ? 'Rename plan' : mode === 'save' ? 'Save plan' : 'Save changes'
  async function submit(copy: boolean) {
    if (!value.trim()) {
      setError('Enter a plan name.')
      return
    }
    setBusy(true)
    try {
      await onSave(value.trim(), copy)
    } catch {
      setError('Could not save this plan. Check your browser storage and try again.')
    } finally {
      setBusy(false)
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

interface LibraryProps extends Base {
  plans: SavedPlan[]
  onNew: () => void
  onOpen: (plan: Plan, id?: string) => void
  onDelete: (id: string) => Promise<void>
}

export function Library({ plans, onClose, onOpen, onNew, onDelete }: LibraryProps) {
  const [toDelete, setToDelete] = useState<SavedPlan>()
  const [error, setError] = useState('')
  if (toDelete)
    return (
      <Dialog title="Delete plan?" onClose={() => setToDelete(undefined)}>
        <p>Remove “{toDelete.name}” from this browser? This cannot be undone.</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <Button onClick={() => setToDelete(undefined)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() =>
              onDelete(toDelete.id)
                .then(() => setToDelete(undefined))
                .catch(() => setError('Could not delete the plan. Try again.'))
            }
          >
            Delete plan
          </Button>
        </div>
      </Dialog>
    )
  return (
    <Dialog title="My plans" onClose={onClose}>
      {plans.length > 0 ? (
        <p>Saved in this browser. Open a plan to edit it or save a copy.</p>
      ) : (
        <div className="empty">
          <FolderOpen />
          <h3>No saved plans yet</h3>
          <p>Use Save plan in the planner to keep a race here.</p>
        </div>
      )}
      <ul className="plan-list">
        {plans.map((plan) => (
          <li key={plan.id}>
            <button onClick={() => onOpen(plan, plan.id)}>
              <strong>{plan.name}</strong>
              <span>
                {(plan.course.distance / unitLength(plan.unit)).toFixed(2)} {plan.unit} ·{' '}
                {clock(plan.target)} · {strategies[plan.strategy].name}
                {isProgressive(plan.strategy) && ' ±' + plan.splitPercent + '%'}
              </span>
            </button>
            <Button
              variant="quiet"
              iconOnly
              aria-label={'Delete ' + plan.name}
              onClick={() => setToDelete(plan)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <div className="actions">
        <Button variant="link" className="push-left" onClick={onNew}>
          {gpxEnabled ? 'New plan without GPX' : 'New plan'}
        </Button>
        <Button onClick={onClose}>Close</Button>
      </div>
    </Dialog>
  )
}

interface ImportProps extends Base {
  unit: Plan['unit']
  online: boolean
  onImport: (plan: Plan, online: boolean) => void
}

export function ImportDialog({ unit, online, onImport, onClose }: ImportProps) {
  const [map, setMap] = useState(online)
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function select(file?: File) {
    setError('')
    setFile(file)
  }
  async function read() {
    if (!file) return
    if (file.size > maxFileSize) {
      setError('Choose a GPX file up to 10 MB.')
      return
    }
    setBusy(true)
    try {
      const data = parseGpx(await file.text(), file.name)
      onImport(
        {
          ...data,
          unit,
          interval: defaultInterval(data.course, unit),
          overrides: {},
          target: Math.round(data.course.distance * 330),
          strategy: data.course.hasElevation ? 'terrain' : 'even',
          splitPercent: defaultSplitPercent,
        },
        map,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read the file. Try another GPX.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog title="Import GPX" onClose={onClose}>
      <p>
        Choose a track or route with elevation for terrain-adjusted pacing. Your file stays on this
        device.
      </p>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          select(e.dataTransfer.files[0])
        }}
      >
        <FileUp />
        <strong>{file?.name ?? 'Choose a GPX file or drop it here'}</strong>
        <span>{file ? 'Choose another file' : 'GPX up to 10 MB'}</span>
        <input
          type="file"
          accept=".gpx,application/gpx+xml"
          aria-label="GPX file"
          onChange={(e) => select(e.target.files?.[0])}
        />
      </label>
      <label className="checkbox">
        <input type="checkbox" checked={map} onChange={(e) => setMap(e.target.checked)} />
        Show online street map
      </label>
      <p className="note">
        Optional. OpenStreetMap receives requests for the visible map area. The route line also
        works offline.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!file || busy} onClick={read}>
          <Upload />
          Import route
        </Button>
      </div>
    </Dialog>
  )
}
