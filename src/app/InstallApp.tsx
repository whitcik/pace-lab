import { useState } from 'react'
import { EllipsisVertical, Share } from 'lucide-react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'

export function InstallApp() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button
        className="install-app"
        variant="quiet"
        aria-label="Install app"
        title="Install app on your phone"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="5" y="1.5" width="14" height="21" rx="3" />
          <path d="M12 6v8m-3.5-3.5L12 14l3.5-3.5M11 19h2" />
        </svg>
        <span>Install app</span>
      </Button>
      {open && <InstallDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function InstallDialog({ onClose }: { onClose: () => void }) {
  const [phone, setPhone] = useState(() =>
    /android/i.test(navigator.userAgent) ? 'Android' : 'iPhone',
  )
  return (
    <Dialog title="Install PaceLab" onClose={onClose}>
      <p>
        Add a PaceLab shortcut to your Home Screen for quick access. One tap opens this site like an
        app.
      </p>
      <div className="view-options install-options" role="group" aria-label="Phone">
        {['iPhone', 'Android'].map((device) => (
          <button key={device} aria-pressed={phone === device} onClick={() => setPhone(device)}>
            {device}
          </button>
        ))}
      </div>
      <ol className="install-steps" aria-live="polite" aria-atomic="true">
        {phone === 'iPhone' ? (
          <>
            <li>
              Open PaceLab in <strong>Safari</strong> or <strong>Chrome</strong>.
            </li>
            <li>
              Tap <Share aria-hidden="true" /> <strong>Share</strong>. In Chrome, it’s on the right
              of the address bar. In Safari, open the page menu if you don’t see it.
            </li>
            <li>
              Scroll down and tap <strong>Add to Home Screen</strong>.
            </li>
            <li>
              Turn on <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.
            </li>
          </>
        ) : (
          <>
            <li>
              Open PaceLab in <strong>Chrome</strong> and tap{' '}
              <EllipsisVertical aria-hidden="true" /> <strong>More</strong> next to the address bar.
            </li>
            <li>
              Choose <strong>Install and create shortcut</strong>. In some versions, this is called{' '}
              <strong>Add to Home screen</strong>.
            </li>
            <li>
              Tap <strong>Install</strong> and follow the prompts.
            </li>
          </>
        )}
      </ol>
    </Dialog>
  )
}
