import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import type { Unit } from '../../domain/model'
import { gpxEnabled } from '../../features'

interface Props {
  unit: Unit
  online: boolean
  onUnit: (unit: Unit) => void
  onOnline: (online: boolean) => void
  onClose: () => void
}

export function SettingsDialog({ unit, online, onUnit, onOnline, onClose }: Props) {
  return (
    <Dialog title="Settings" onClose={onClose}>
      <h3>Distance and pace</h3>
      <div className="view-options unit-settings">
        {(['km', 'mi'] as const).map((u) => (
          <button key={u} aria-pressed={unit === u} onClick={() => onUnit(u)}>
            {u === 'km' ? 'Kilometers' : 'Miles'}
          </button>
        ))}
      </div>
      <p className="note">
        {gpxEnabled && 'Elevation is shown in meters. '}Changing units resets custom split paces.
      </p>
      {gpxEnabled && (
        <>
          <label className="checkbox">
            <input type="checkbox" checked={online} onChange={(e) => onOnline(e.target.checked)} />
            Online street map for imported routes
          </label>
          <p className="note">OpenStreetMap receives requests for the visible map area.</p>
        </>
      )}
      <div className="actions">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  )
}
