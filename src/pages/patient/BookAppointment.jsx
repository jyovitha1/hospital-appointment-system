import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getDoctor } from '../../services/doctors'
import { getSpecialty } from '../../services/specialties'
import { getHospital } from '../../services/hospitals'
import { fetchAvailableSlots } from '../../services/slots'
import { createAppointment } from '../../services/appointments'
import { markSlotBooked } from '../../services/slots'
import PageLoader from '../../components/PageLoader'
import Alert from '../../components/Alert'
import Spinner from '../../components/Spinner'
import { formatDate, formatTime, todayStr } from '../../utils/format'

export default function BookAppointment() {
  const { doctorId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [doctor, setDoctor] = useState(null)
  const [specialty, setSpecialty] = useState(null)
  const [hospital, setHospital] = useState(null)
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const doc = await getDoctor(doctorId)
        if (!active) return
        if (!doc) {
          setError('Doctor not found.')
          setLoading(false)
          return
        }
        setDoctor(doc)
        const [spec, available, hosp] = await Promise.all([
          doc.specialtyId ? getSpecialty(doc.specialtyId) : Promise.resolve(null),
          fetchAvailableSlots(doctorId),
          doc.hospitalId ? getHospital(doc.hospitalId) : Promise.resolve(null),
        ])
        if (!active) return
        setSpecialty(spec)
        setHospital(hosp)
        setSlots(available)
      } catch (e) {
        if (active) setError('Failed to load doctor details.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [doctorId])

  const upcomingSlots = useMemo(
    () => slots.filter((s) => s.date >= todayStr()).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)),
    [slots]
  )

  const groups = useMemo(() => {
    const map = {}
    upcomingSlots.forEach((s) => {
      if (!map[s.date]) map[s.date] = []
      map[s.date].push(s)
    })
    return Object.entries(map).map(([date, list]) => ({ date, list }))
  }, [upcomingSlots])

  const handleBook = async (e) => {
    e.preventDefault()
    if (!selectedSlot) {
      setError('Please select a time slot.')
      return
    }
    if (reason.trim() && reason.trim().length < 5) {
      setReasonError('Reason must be at least 5 characters.')
      return
    }
    setError('')
    setReasonError('')
    setSubmitting(true)
    try {
      const appt = await createAppointment({
        patientId: user.uid,
        doctorId,
        doctorEmail: doctor.email,
        slotId: selectedSlot.id,
        specialtyId: doctor.specialtyId,
        date: selectedSlot.date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        reason: reason.trim(),
      })
      await markSlotBooked(selectedSlot.id, appt.id)
      navigate('/my-appointments', { state: { success: 'Appointment booked successfully!' } })
    } catch (e) {
      setError('Failed to book the appointment. Please try again.')
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoader label="Loading doctor availability…" />

  return (
    <div className="container">
      <nav className="breadcrumbs">
        <Link to="/doctors" className="link">
          ← Back to doctors
        </Link>
      </nav>

      <div className="page-head">
        <h1>Book appointment</h1>
        <p className="text-muted">
          {doctor.name} · {specialty?.name || 'General'}
          {hospital?.name && <> · 🏥 {hospital.name}</>}
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="book-layout">
        <div className="book-panel">
          <h2>Choose a slot</h2>
          {upcomingSlots.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">⏰</span>
              <p>No available slots right now. Check back later.</p>
            </div>
          ) : (
            groups.map((g) => (
              <div key={g.date} className="slot-group">
                <h3 className="slot-date-label">{formatDate(g.date)}</h3>
                <div className="slot-grid">
                  {g.list.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`slot-chip ${selectedSlot?.id === s.id ? 'slot-chip-selected' : ''}`}
                      onClick={() => setSelectedSlot(s)}
                    >
                      {formatTime(s.startTime)}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="book-panel book-summary">
          <h2>Appointment details</h2>
          {selectedSlot ? (
            <>
              <ul className="summary-list">
                <li>
                  <span>Doctor</span>
                  <strong>{doctor.name}</strong>
                </li>
                <li>
                  <span>Specialty</span>
                  <strong>{specialty?.name || 'General'}</strong>
                </li>
                <li>
                  <span>Date</span>
                  <strong>{formatDate(selectedSlot.date)}</strong>
                </li>
                <li>
                  <span>Time</span>
                  <strong>
                    {formatTime(selectedSlot.startTime)} – {formatTime(selectedSlot.endTime)}
                  </strong>
                </li>
              </ul>
              <form onSubmit={handleBook} noValidate>
                <div className="field">
                  <label htmlFor="reason">Reason for visit (optional)</label>
                  <textarea
                    id="reason"
                    className={reasonError ? 'input input-error' : 'input'}
                    rows="3"
                    placeholder="Briefly describe your symptoms or reason…"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value)
                      setReasonError('')
                    }}
                    maxLength={300}
                    disabled={submitting}
                  />
                  {reasonError && <span className="field-error">{reasonError}</span>}
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={submitting}
                >
                  {submitting ? <Spinner size={18} /> : 'Confirm booking'}
                </button>
              </form>
            </>
          ) : (
            <p className="text-muted">Select an available time slot to see the summary.</p>
          )}
        </div>
      </div>
    </div>
  )
}
