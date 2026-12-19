import { Printer } from 'lucide-react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { durationText, clock, distanceText, paceText } from '../../domain/format'
import { unitLength, type Plan } from '../../domain/model'
import type { Split } from '../../domain/pacing'

export function PaceBand({
  plan,
  splits,
  onClose,
}: {
  plan: Plan
  splits: Split[]
  onClose: () => void
}) {
  const sections = Math.ceil(splits.length / 44)
  return (
    <Dialog title="Pace band" onClose={onClose}>
      <p>
        Print at 100% scale, cut along the outline and tape the ends around your wrist. Use a longer
        split length for a shorter band.
      </p>
      <div className="band-preview">
        {Array.from({ length: sections }, (_, i) => (
          <section key={i} className="band">
            <h3>{plan.name}</h3>
            <p>
              PaceLab · {clock(plan.target)}
              {sections > 1 && ` · ${i + 1}/${sections}`}
            </p>
            <table>
              <thead>
                <tr>
                  <th>{plan.unit}</th>
                  <th>Pace</th>
                  <th>Split</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {splits.slice(i * 44, i * 44 + 44).map((s) => (
                  <tr key={s.number}>
                    <th>{distanceText(s.end / unitLength(plan.unit))}</th>
                    <td>{paceText(s.pace)}</td>
                    <td>{durationText(s.seconds)}</td>
                    <td>{clock(s.elapsed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
      <div className="actions">
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={() => window.print()}>
          <Printer />
          Print pace band
        </Button>
      </div>
    </Dialog>
  )
}
