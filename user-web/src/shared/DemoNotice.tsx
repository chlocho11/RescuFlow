import type { ReactNode } from 'react'

export default function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <aside className="demo-notice">
      <span className="demo-label">Demo</span>
      <p>{children ?? 'Sample information only. No live services are connected.'}</p>
    </aside>
  )
}
