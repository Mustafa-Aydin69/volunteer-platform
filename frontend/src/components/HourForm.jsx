import { useState } from 'react'
import { createHourLog, updateHourLog } from '../api/volunteer.js'
import { usePending } from '../hooks/usePending.js'
import { formatHours, parseHours, todayInIstanbul } from '../utils/format.js'
import Alert from './Alert.jsx'
import Field from './Field.jsx'

const NOTE_MAX = 255

// The backend checks all of this too; checking here first gives the message next to the form
// without a round trip, in the same words.
function validate({ application, workDate, hours, today }) {
  if (!application) return 'Önce bir proje seç.'
  if (!workDate) return 'Tarih seç.'
  if (workDate < application.projectStartDate || workDate > application.projectEndDate) {
    return 'Tarih proje tarihleri arasında olmalı.'
  }
  if (workDate > today) return 'İleri bir tarihe saat girilemez.'
  if (Number.isNaN(hours)) return 'Saati sayı olarak yaz, örneğin 2,5.'
  if (hours < 0.5 || hours > 12) return 'Saat 0,5 ile 12 arasında olmalı.'
  // A tolerance, because 1.1 * 10 is 11.000000000000002 in floating point.
  if (Math.abs(Math.round(hours * 10) - hours * 10) > 1e-9) return 'Saat en fazla bir ondalık basamak içerebilir.'
  return null
}

// Creates a new log, or edits `log` when given. `applications` are the volunteer's approved
// applications whose project has already started; editing keeps the log's own project.
export default function HourForm({ applications, log, onSaved, onCancel }) {
  const today = todayInIstanbul()
  const [applicationId, setApplicationId] = useState(String(log?.applicationId ?? applications[0]?.id ?? ''))
  const [workDate, setWorkDate] = useState(log?.workDate ?? '')
  const [hoursText, setHoursText] = useState(log ? formatHours(log.hours) : '')
  const [note, setNote] = useState(log?.note ?? '')
  const [problem, setProblem] = useState(null)
  const [run, pending, error] = usePending((data) => (log ? updateHourLog(log.id, data) : createHourLog(data)))

  const application = applications.find((a) => String(a.id) === applicationId)
  const maxDate = application && (application.projectEndDate < today ? application.projectEndDate : today)

  const submit = async (event) => {
    event.preventDefault()
    const hours = parseHours(hoursText)
    const message = validate({ application, workDate, hours, today })
    setProblem(message)
    if (message) return
    const result = await run({ applicationId: application.id, workDate, hours, note: note.trim() || null })
    if (result.ok) onSaved()
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="log-form">
        <Field id="hourProject" label="Proje">
          <select id="hourProject" className="inp" value={applicationId} disabled={Boolean(log)} onChange={(e) => setApplicationId(e.target.value)}>
            {applications.map((a) => <option key={a.id} value={a.id}>{a.projectTitle}</option>)}
          </select>
        </Field>
        <Field id="hourDate" label="Tarih">
          <input id="hourDate" className="inp" type="date" min={application?.projectStartDate} max={maxDate} value={workDate} onChange={(e) => setWorkDate(e.target.value)} />
        </Field>
        <Field id="hourValue" label="Saat" help="0,5 ile 12 arası">
          <input id="hourValue" className="inp num" inputMode="decimal" placeholder="2,5" value={hoursText} onChange={(e) => setHoursText(e.target.value)} />
        </Field>
      </div>
      <Field id="hourNote" label="Not" help={`İsteğe bağlı, ${note.length}/${NOTE_MAX}`}>
        <input id="hourNote" className="inp" maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Alert>{problem || error?.message}</Alert>
      <div className="acts">
        {onCancel && <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>Vazgeç</button>}
        <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
          {pending && <span className="spin" aria-hidden="true" />}
          {log ? 'Değişikliği kaydet' : 'Saati kaydet'}
        </button>
      </div>
    </form>
  )
}
