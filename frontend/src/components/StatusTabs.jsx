// Status filter as a row of tabs. options: [[value, label], ...]; '' means "all".
// Plain buttons with aria-pressed: the tabs filter one list rather than switching panels.
export default function StatusTabs({ options, value, onChange, label }) {
  return (
    <div className="otabs" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v || 'all'} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}
