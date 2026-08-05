import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getDoctorByEmail } from '../../services/doctors'
import { getSpecialty, fetchSpecialties } from '../../services/specialties'
import {
  fetchAppointmentsByDoctor,
  updateAppointmentStatus,
} from '../../services/appointments'
import {
  fetchSlotsByDoctor,
  createSlot,
  deleteSlot,
} from '../../services/slots'
import { fetchPatients } from '../../services/patients'
import PageLoader from '../../components/PageLoader'
import Alert from '../../components/Alert'
import StatusBadge from '../../components/StatusBadge'
import { formatDate, formatTime, todayStr } from '../../utils/format'

const TAB_APPOINTMENTS = 'appointments'
const TAB_SLOTS = 'slots'

export default function DoctorDashboard() {
  const { user, profile } = useAuth()
  const [doctor, setDoctor] = useState(null)
  const [specialty, setSpecialty] = useState(null)
  const [specialties, setSpecialties] = useState([])
  const [appointments, setAppointments] = useState([])
  const [patients, setPatients] = useState([])
  const [slots, setSlots] = useState([])
  const [tab, setTab] = useState(TAB_APPOINTMENTS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null)

  // slot form state
  const [slotForm, setSlotForm] = useState({ date: todayStr(), startTime: '09:00', endTime: '09:30' })
  const [slotErrors, setSlotErrors] = useState({})
  const [slotSaving, setSlotSaving] = useState(false)

  const loadAll = async () => {
    const doc = await getDoctorByEmail(profile.email)
    if (!doc) {
      setDoctor(null)
      setLoading(false)
      return
    }
    setDoctor(doc)
    const [spec, appts, pats, sl] = await Promise.all([
      doc.specialtyId ? getSpecialty(doc.specialtyId) : Promise.resolve(null),
      fetchAppointmentsByDoctor(doc.id),
      fetchPatients(),
      fetchSlotsByDoctor(doc.id),
    ])
    setSpecialty(spec)
    setAppointments(appts)
    setPatients(pats)
    setSlots(sl)
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const specs = await fetchSpecialties()
        if (active) setSpecialties(specs)
        await loadAll()
      } catch (e) {
        if (active) setError('Failed to load your dashboard.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const patientName = useMemo(() => {
    const map = {}
    patients.forEach((p) => (map[p.id] = p.name))
    return map
  }, [patients])

  if (loading) return <PageLoader label="Loading doctor dashboard…" />

  if (!doctor) {
    return (
      <div className="container">
        <div className="empty-state">
          <span className="empty-icon">🩺</span>
          <h2>Doctor profile not found</h2>
          <p>
            Your account is registered, but there's no doctor directory entry linked to{' '}
            <strong>{profile.email}</strong> yet. Please contact the hospital admin to add you.
          </p>
        </div>
      </div>
    )
  }

  const upcoming = appointments
    .filter((a) => (a.status === 'booked' || a.status === 'confirmed') && a.date >= todayStr())
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
  const past = appointments
    .filter((a) => a.status !== 'booked' && a.status !== 'confirmed')
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))

  const setStatus = async (id, status) => {
    setBusyId(id)
    setError('')
    try {
      await updateAppointmentStatus(id, status)
      await loadAll()
      setNotice(`Appointment marked as ${status}.`)
    } catch (e) {
      setError('Failed to update appointment status.')
    } finally {
      setBusyId(null)
    }
  }

  const handleAddSlot = async (e) => {
    e.preventDefault()
    const next = {}
    if (!slotForm.date) next.date = 'Date is required'
    else if (slotForm.date < todayStr()) next.date = 'Date cannot be in the past'
    if (!slotForm.startTime) next.startTime = 'Start time is required'
    if (!slotForm.endTime) next.endTime = 'End time is required'
    if (slotForm.startTime && slotForm.endTime && slotForm.endTime <= slotForm.startTime) {
      next.endTime = 'End time must be after start time'
    }
    setSlotErrors(next)
    if (Object.keys(next).length) return

    setSlotSaving(true)
    setError('')
    try {
      await createSlot({
        doctorId: doctor.id,
        date: slotForm.date,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
      })
      await loadAll()
      setNotice('Time slot created.')
      setSlotForm({ date: todayStr(), startTime: '09:00', endTime: '09:30' })
    } catch (err) {
      setError('Failed to create slot.')
    } finally {
      setSlotSaving(false)
    }
  }

  const handleDeleteSlot = async (slotId) => {
    if (!window.confirm('Delete this time slot?')) return
    setBusyId(slotId)
    setError('')
    try {
      await deleteSlot(slotId)
      await loadAll()
      setNotice('Time slot deleted.')
    } catch (err) {
      setError('Failed to delete slot.')
    } finally {
      setBusyId(null)
    }
  }

  const upcomingSlots = slots
    .filter((s) => s.date >= todayStr())
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))

  return (
    <div className="container">
      <section className="dash-header">
        <div>
          <h1>Dr. {doctor.name}</h1>
          <p className="text-muted">
            {specialty?.name || 'General'} · {formatTime('09:00')} – {formatTime('17:00')} working
            hours
          </p>
        </div>
      </section>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{appointments.length}</span>
          <span className="stat-label">Total appointments</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{upcoming.length}</span>
          <span className="stat-label">Upcoming</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{upcomingSlots.length}</span>
          <span className="stat-label">Open slots</span>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab ${tab === TAB_APPOINTMENTS ? 'tab-active' : ''}`}
          onClick={() => setTab(TAB_APPOINTMENTS)}
        >
          Appointments
        </button>
        <button
          type="button"
          className={`tab ${tab === TAB_SLOTS ? 'tab-active' : ''}`}
          onClick={() => setTab(TAB_SLOTS)}
        >
          Manage time slots
        </button>
      </div>

      {tab === TAB_APPOINTMENTS && (
        <>
          <div className="section-block">
            <h2>Upcoming ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">📅</span>
                <p>No upcoming appointments.</p>
              </div>
            ) : (
              <div className="appointment-list">
                {upcoming.map((a) => (
                  <div key={a.id} className="appointment-card">
                    <div className="appointment-card-main">
                      <div className="appointment-info">
                        <strong>{patientName[a.patientId] || 'Patient'}</strong>
                        <span>
                          {formatDate(a.date)} · {formatTime(a.startTime)} –{' '}
                          {formatTime(a.endTime)}
                        </span>
                        {a.reason && <span className="text-muted appointment-reason">“{a.reason}”</span>}
                      </div>
                    </div>
                    <div className="appointment-card-actions">
                      <StatusBadge status={a.status} />
                      {a.status === 'booked' && (
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => setStatus(a.id, 'confirmed')}
                          disabled={busyId === a.id}
                        >
                          Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setStatus(a.id, 'completed')}
                        disabled={busyId === a.id}
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setStatus(a.id, 'cancelled')}
                        disabled={busyId === a.id}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="section-block">
            <h2>Past / other ({past.length})</h2>
            {past.length === 0 ? (
              <p className="text-muted">No past appointments.</p>
            ) : (
              <div className="appointment-list">
                {past.map((a) => (
                  <div key={a.id} className="appointment-card">
                    <div className="appointment-card-main">
                      <div className="appointment-info">
                        <strong>{patientName[a.patientId] || 'Patient'}</strong>
                        <span>
                          {formatDate(a.date)} · {formatTime(a.startTime)} – {formatTime(a.endTime)}
                        </span>
                      </div>
                    </div>
                    <div className="appointment-card-actions">
                      <StatusBadge status={a.status} />
                      {a.status === 'booked' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setStatus(a.id, 'noshow')}
                          disabled={busyId === a.id}
                        >
                          Mark no-show
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {tab === TAB_SLOTS && (
        <div className="slots-layout">
          <div className="book-panel">
            <h2>Add a time slot</h2>
            <form onSubmit={handleAddSlot} noValidate>
              <div className="field">
                <label htmlFor="slot-date">Date</label>
                <input
                  id="slot-date"
                  type="date"
                  className={slotErrors.date ? 'input input-error' : 'input'}
                  min={todayStr()}
                  value={slotForm.date}
                  onChange={(e) => {
                    setSlotForm({ ...slotForm, date: e.target.value })
                    setSlotErrors({ ...slotErrors, date: '' })
                  }}
                />
                {slotErrors.date && <span className="field-error">{slotErrors.date}</span>}
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="slot-start">Start time</label>
                  <input
                    id="slot-start"
                    type="time"
                    className={slotErrors.startTime ? 'input input-error' : 'input'}
                    value={slotForm.startTime}
                    onChange={(e) => {
                      setSlotForm({ ...slotForm, startTime: e.target.value })
                      setSlotErrors({ ...slotErrors, startTime: '' })
                    }}
                  />
                  {slotErrors.startTime && <span className="field-error">{slotErrors.startTime}</span>}
                </div>
                <div className="field">
                  <label htmlFor="slot-end">End time</label>
                  <input
                    id="slot-end"
                    type="time"
                    className={slotErrors.endTime ? 'input input-error' : 'input'}
                    value={slotForm.endTime}
                    onChange={(e) => {
                      setSlotForm({ ...slotForm, endTime: e.target.value })
                      setSlotErrors({ ...slotErrors, endTime: '' })
                    }}
                  />
                  {slotErrors.endTime && <span className="field-error">{slotErrors.endTime}</span>}
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={slotSaving}>
                {slotSaving ? 'Saving…' : 'Add slot'}
              </button>
            </form>
          </div>

          <div className="book-panel">
            <h2>Upcoming slots ({upcomingSlots.length})</h2>
            {upcomingSlots.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">⏰</span>
                <p>No upcoming slots. Add one on the left.</p>
              </div>
            ) : (
              <div className="slot-list">
                {upcomingSlots.map((s) => (
                  <div key={s.id} className={`slot-row ${s.isBooked ? 'slot-row-booked' : ''}`}>
                    <div>
                      <strong>{formatDate(s.date)}</strong>
                      <span>
                        {formatTime(s.startTime)} – {formatTime(s.endTime)}
                      </span>
                    </div>
                    <div className="slot-row-actions">
                      {s.isBooked ? (
                        <span className="badge badge-red">Booked</span>
                      ) : (
                        <span className="badge badge-green">Open</span>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDeleteSlot(s.id)}
                        disabled={busyId === s.id}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
