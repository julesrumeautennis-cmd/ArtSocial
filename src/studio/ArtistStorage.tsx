import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { Exhibition } from '../core/types'
import StorageCollection from './StorageCollection'
import './studio.css'

type Props = {
  exhibitions: Exhibition[]
  onSave: (item: Exhibition) => void
  onExit: () => void
  onCreate: () => void
  canEdit: boolean
}

export default function ArtistStorage({ exhibitions, onSave, onExit, onCreate, canEdit }: Props) {
  const [busy, setBusy] = useState(false)
  return <main className="as-studio">
    <header className="as-top">
      <div className="as-brand"><span className="as-brand-mark" aria-hidden="true"><i /><i /><i /></span><span>ArtSocial</span></div>
      <span className="as-top-rule" /><span className="as-studio-name">Artist storage</span>
      <div className="as-top-right"><button className="as-exit" disabled={busy} onClick={onExit}><ArrowLeft size={15} /> Back to profile</button></div>
    </header>
    <StorageCollection exhibitions={exhibitions} onSave={onSave} onBusy={setBusy} onCreate={onCreate} canEdit={canEdit} />
  </main>
}
