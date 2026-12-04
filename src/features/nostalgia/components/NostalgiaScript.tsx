import { NOSTALGIA_SCRIPT } from '../script'

export function NostalgiaScript() {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `${NOSTALGIA_SCRIPT}` }}
    />
  )
}
