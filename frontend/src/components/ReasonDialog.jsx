import { useState } from 'react'
import { usePending } from '../hooks/usePending.js'
import Alert from './Alert.jsx'
import Dialog from './Dialog.jsx'

const MAX = 255

// Rejection with an optional reason; the rejected side sees the reason in the app and email.
export default function ReasonDialog({ open, title, onConfirm, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [run, pending, error, clearError] = usePending(onConfirm)

  const close = () => {
    setReason('')
    clearError()
    onClose()
  }

  const confirm = async (event) => {
    event.preventDefault()
    const result = await run(reason.trim() || null)
    if (result.ok) {
      close()
      onDone?.(result.data)
    }
  }

  return (
    <Dialog
      open={open}
      title={title}
      onClose={close}
      actions={
        <>
          <button type="button" className="btn btn-ghost btn-sm" onClick={close}>Vazgeç</button>
          <button type="submit" form="reason-form" className="btn btn-danger btn-sm" disabled={pending}>
            {pending && <span className="spin" aria-hidden="true" />}
            Reddet
          </button>
        </>
      }
    >
      <form id="reason-form" className="form" onSubmit={confirm}>
        <div className="fld">
          <label htmlFor="reason">Neden <span className="muted">(isteğe bağlı)</span></label>
          <textarea id="reason" className="inp" maxLength={MAX} value={reason} onChange={(e) => setReason(e.target.value)} />
          <span className="help num">{reason.length}/{MAX}</span>
        </div>
        <Alert>{error?.message}</Alert>
      </form>
    </Dialog>
  )
}
