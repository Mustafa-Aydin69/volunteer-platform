import { usePending } from '../hooks/usePending.js'
import Alert from './Alert.jsx'
import Dialog from './Dialog.jsx'

// Asks before a destructive action. onConfirm returns a promise; the dialog closes only when
// it succeeds, so a backend refusal is shown right where the user clicked.
export default function ConfirmDialog({ open, title, text, confirmLabel, danger = true, onConfirm, onClose, onDone }) {
  const [run, pending, error, clearError] = usePending(onConfirm)

  const close = () => {
    clearError()
    onClose()
  }

  const confirm = async () => {
    const result = await run()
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
          <button type="button" className={`btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={confirm} disabled={pending}>
            {pending && <span className="spin" aria-hidden="true" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p>{text}</p>
      <Alert>{error?.message}</Alert>
    </Dialog>
  )
}
