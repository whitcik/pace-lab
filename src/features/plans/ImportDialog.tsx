import { useState } from 'react'
import { FileUp, Upload } from 'lucide-react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { maxFileSize, newGpxPlan } from '../../domain/gpx'
import type { Plan, Unit } from '../../domain/model'

interface ImportProps {
  onClose: () => void
  unit: Unit
  online: boolean
  onImport: (plan: Plan, online: boolean) => void
}

export function ImportDialog({ unit, online, onImport, onClose }: ImportProps) {
  const [map, setMap] = useState(online)
  const [selection, setSelection] = useState<{ file?: File; busy: boolean; error?: string }>({
    busy: false,
  })
  const { file, busy, error } = selection
  function select(file?: File) {
    setSelection({ file, busy: false })
  }

  async function read() {
    if (!file) return
    if (file.size > maxFileSize) {
      setSelection({ file, busy: false, error: 'Choose a GPX file up to 10 MB.' })
      return
    }
    setSelection({ file, busy: true })
    try {
      onImport(newGpxPlan(await file.text(), file.name, unit), map)
    } catch (e) {
      setSelection({
        file,
        busy: false,
        error: e instanceof Error ? e.message : 'Could not read the file. Try another GPX.',
      })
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
