// Label + control + hint. The control is passed as children so selects, textareas and inputs
// share one wrapper without this component knowing their props.
export default function Field({ id, label, help, children }) {
  return (
    <div className="fld">
      <label htmlFor={id}>{label}</label>
      {children}
      {help && <span className="help">{help}</span>}
    </div>
  )
}
