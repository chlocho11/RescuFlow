import type { ReactNode } from 'react'

export default function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="demo-notice">
      <strong>Frontend demo</strong>
      <p>{children ?? 'Sample information only. No live services or backend are connected.'}</p>
    </div>
  )
}
