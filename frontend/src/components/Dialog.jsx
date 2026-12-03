import { useEffect, useId, useRef } from 'react'

// Native <dialog>: the browser handles focus trapping and closes it on Esc.
export default function Dialog({ open, title, onClose, children, actions }) {
  const ref = useRef(null)
  // A page can hold several dialogs; a fixed id would label all of them with the first title.
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      <div className="dialog-body">{children}</div>
      <div className="dialog-actions">{actions}</div>
    </dialog>
  )
}
