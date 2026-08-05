import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  fetchAppointmentsByPatient,
  updateAppointmentStatus,
  updateAppointment,
} from '../../services/appointments'
import { fetchDoctors } from '../../services/doctors'
import { fetchSpecialties } from '../../services/specialties'
import { fetchAvailableSlots, releaseSlot, markSlotBooked, getSlot } from '../../services/slots'
import PageLoader from '../../components/PageLoader'
import Alert from '../../components/Alert'
import StatusBadge from '../../components/StatusBadge'
import { formatDate, formatTime, todayStr } from '../../utils/format'

const TAB_ALL = 'all'
const TAB_UPCOMING = 'upcoming'
const TAB_HISTORY = 'history'

export default function MyAppointments() {
  const { user } = useAuth()
  const location = useLocation()
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.success || '')
  const [tab, setTab] = useState(TAB_ALL)
  const [busyId, setBusyId] = useState(null)
  const [rescheduling, setRescheduling] = useState(null)
  const [slots, setSlots] = useState([])
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [rescheduleBusy, setRescheduleBusy] = useState(false)

  const loadData = async () => {
    const [apps, docs, specs] = await Promise.all([
      fetchAppointmentsByPatient(user.uid),
      fetchDoctors(),
      fetchSpecialties(),
    ])
    setAppointments(apps)
    setDoctors(docs)
    setSpecialties(specs)
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await loadData()
      } catch (e) {
        if (active) setError('Failed to load your appointments.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [user])

  const doctorName = useMemo(() => {
    const map = {}
    doctors.forEach((d) => (map[d.id] = d.name))
    return map
  }, [doctors])

  const specialtyName = useMemo(() => {
    const map = {}
    specialties.forEach((s) => (map[s.id] = s.name))
    return map
  }, [specialties])

  if (loading) return <PageLoader label="Loading appointments…" />

  const upcoming = appointments.filter(
    (a) => (a.status === 'booked' || a.status === 'confirmed') && a.date >= todayStr()
  )

  const filtered =
    tab === TAB_UPCOMING
      ? upcoming
      : tab === TAB_HISTORY
        ? appointments.filter((a) => !(a.status === 'booked' || a.status === 'confirmed') || a.date < todayStr())
        : appointments

  const canCancel = (a) => (a.status === 'booked' || a.status === 'confirmed') && a.date >= todayStr()

  const handleCancel = async (a) => {
    if (!window.confirm('Cancel this appointment?')) return
    setBusyId(a.id)
    setError('')
    try {
      await updateAppointmentStatus(a.id, 'cancelled')
      await releaseSlot(a.slotId)
      await loadData()
      setNotice('Appointment cancelled.')
    } catch (e) {
      setError('Failed to cancel the appointment.')
    } finally {
      setBusyId(null)
    }
  }

  const openReschedule = async (a) => {
    setRescheduling(a)
    setSelectedSlot(null)
    setSlots([])
    try {
      const available = await fetchAvailableSlots(a.doctorId)
      setSlots(available.filter((s) => s.date >= todayStr()))
    } catch (e) {
      setError('Failed to load available slots.')
    }
  }

  const handleReschedule = async (e) => {
    e.preventDefault()
    if (!selectedSlot) {
      setError('Please select a new slot.')
      return
    }
    setRescheduleBusy(true)
    setError('')
    try {
      const oldSlot = await getSlot(rescheduling.slotId)
      if (oldSlot && oldSlot.appointmentId === rescheduling.id) {
        await releaseSlot(rescheduling.slotId)
      }
      await updateAppointment(rescheduling.id, {
        slotId: selectedSlot.id,
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        status: 'booked',
      })
      await markSlotBooked(selectedSlot.id, rescheduling.id)
      setRescheduling(null)
      await loadData()
      setNotice('Appointment rescheduled.')
    } catch (e) {
      setError('Failed to reschedule. Please try again.')
    } finally {
      setRescheduleBusy(false)
    }
  }

  const groups = useMemo(() => {
    const map = {}
    slots.forEach((s) => {
      if (!map[s.date]) map[s.date] = []
      map[s.date].push(s)
    })
    return Object.entries(map).map(([date, list]) => ({ date, list }))
  }, [slots])

  return (
    <div className="container">
      <div className="page-head">
        <h1>My appointments</h1>
        <p className="text-muted">Manage, reschedule, or cancel your visits.</p>
      </div>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className="tabs">
        <button
          type="button"
          className={`tab ${tab === TAB_ALL ? 'tab-active' : ''}`}
          onClick={() => setTab(TAB_ALL)}
        >
          All
        </button>
        <button
          type="button"
          className={`tab ${tab === TAB_UPCOMING ? 'tab-active' : ''}`}
          onClick={() => setTab(TAB_UPCOMING)}
        >
          Upcoming
        </button>
        <button
          type="button"
          className={`tab ${tab === TAB_HISTORY ? 'tab-active' : ''}`}
          onClick={() => setTab(TAB_HISTORY)}
        >
          History
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📋</span>
          <p>No appointments here yet.</p>
          <Link to="/doctors" className="btn btn-primary btn-sm">
            Book your first visit
          </Link>
        </div>
      ) : (
        <div className="appointment-list">
          {filtered.map((a) => (
            <div key={a.id} className="appointment-card">
              <div className="appointment-card-main">
                <div className="appointment-date">
                  <span className="appointment-date-day">
                    {new Date(`${a.date}T00:00:00`).getDate()}
                  </span>
                  <span className="appointment-date-month">
                    {new Date(`${a.date}T00:00:00`).toLocaleString('en-US', { month: 'short' })}
                  </span>
                </div>
                <div className="appointment-info">
                  <strong>{doctorName[a.doctorId] || 'Doctor'}</strong>
                  <span>
                    {specialtyName[a.specialtyId] || 'General'} · {formatDate(a.date)} ·{' '}
                    {formatTime(a.startTime)} – {formatTime(a.endTime)}
                  </span>
                  {a.reason && <span className="text-muted appointment-reason">“{a.reason}”</span>}
                </div>
              </div>
              <div className="appointment-card-actions">
                <StatusBadge status={a.status} />
                {canCancel(a) && (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openReschedule(a)}
                      disabled={busyId === a.id}
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => handleCancel(a)}
                      disabled={busyId === a.id}
                    >
                      {busyId === a.id ? 'Working…' : 'Cancel'}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rescheduling && (
        <div className="modal-backdrop" onClick={() => !rescheduleBusy && setRescheduling(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Reschedule appointment</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setRescheduling(null)}
                disabled={rescheduleBusy}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            {slots.length === 0 ? (
              <p className="text-muted">No available slots for this doctor right now.</p>
            ) : (
              <form onSubmit={handleReschedule}>
                <p className="text-muted">
                  Current: {formatDate(rescheduling.date)} · {formatTime(rescheduling.startTime)}
                </p>
                <div className="slot-group">
                  {groups.map((g) => (
                    <div key={g.date}>
                      <h4 className="slot-date-label">{formatDate(g.date)}</h4>
                      <div className="slot-grid">
                        {g.list.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            className={`slot-chip ${selectedSlot?.id === s.id ? 'slot-chip-selected' : ''}`}
                            onClick={() => setSelectedSlot(s)}
                            disabled={rescheduleBusy}
                          >
                            {formatTime(s.startTime)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <button type="submit" className="btn btn-primary btn-block" disabled={rescheduleBusy}>
                  {rescheduleBusy ? 'Working…' : 'Confirm new slot'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
