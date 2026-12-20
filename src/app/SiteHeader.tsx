import type { ReactNode } from 'react'
import { Gauge, Map } from 'lucide-react'
import { navigate, type Page } from './navigation'

interface Props {
  page: Page
  children?: ReactNode
}

export function SiteHeader({ page, children }: Props) {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a href="./" className="brand" aria-label="PaceLab home">
          <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
          <span>PaceLab</span>
        </a>
        <nav aria-label="Main navigation">
          <button
            aria-current={page === 'treadmill' ? 'page' : undefined}
            onClick={() => navigate('treadmill')}
          >
            <Gauge /> Treadmill
          </button>
          <button
            aria-current={page === 'planner' ? 'page' : undefined}
            onClick={() => navigate('planner')}
          >
            <Map /> Planner
          </button>
        </nav>
        {children}
      </div>
    </header>
  )
}
