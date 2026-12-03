const MIN_LENGTH = 8

// One dot per character up to the minimum length; the row turns green once it is reached.
export default function PasswordDots({ length }) {
  const ready = length >= MIN_LENGTH
  return (
    <div className="pwrow">
      <span id="pwHelp" className="help">{ready ? 'Şifre yeterli' : `En az ${MIN_LENGTH} karakter (${MIN_LENGTH - length} kaldı)`}</span>
      <span className={`pwdots ${ready ? 'ready' : ''}`} aria-hidden="true">
        {Array.from({ length: MIN_LENGTH }, (_, i) => <i key={i} className={i < length ? 'on pop' : ''} />)}
      </span>
    </div>
  )
}
