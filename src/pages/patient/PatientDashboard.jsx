import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { fetchAppointmentsByPatient } from '../../services/appointments'
import { fetchDoctors } from '../../services/doctors'
import { fetchSpecialties } from '../../services/specialties'
import PageLoader from '../../components/PageLoader'
import StatusBadge from '../../components/StatusBadge'
import Alert from '../../components/Alert'
import { formatDate, formatTime, todayStr } from '../../utils/format'

export default function PatientDashboard() {
  const { user, profile } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [apps, docs, specs] = await Promise.all([
          fetchAppointmentsByPatient(user.uid),
          fetchDoctors(),
          fetchSpecialties(),
        ])
        if (!active) return
        setAppointments(apps)
        setDoctors(docs)
        setSpecialties(specs)
      } catch (e) {
        if (active) setError('Failed to load your dashboard.')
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

  if (loading) return <PageLoader label="Loading your dashboard…" />

  const upcoming = appointments
    .filter((a) => a.status === 'booked' || a.status === 'confirmed')
    .filter((a) => a.date >= todayStr())
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))

  const past = appointments.filter((a) => a.status === 'completed' || a.status === 'cancelled' || a.status === 'noshow')

  const stats = {
    total: appointments.length,
    upcoming: upcoming.length,
    completed: past.filter((a) => a.status === 'completed').length,
  }

  return (
    <div className="container">
      <section className="dash-header">
        <div>
          <h1>Hello, {profile?.name?.split(' ')[0] || 'there'} 👋</h1>
          <p className="text-muted">Here's what's happening with your appointments.</p>
        </div>
        <Link to="/doctors" className="btn btn-primary">
          Book new appointment
        </Link>
      </section>

      {error && <Alert type="error">{error}</Alert>}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total appointments</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.upcoming}</span>
          <span className="stat-label">Upcoming</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.completed}</span>
          <span className="stat-label">Completed</span>
        </div>
      </div>

      <div className="section-block">
        <div className="section-head">
          <h2>Upcoming appointments</h2>
          <Link to="/my-appointments" className="link">
            View all →
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🗓️</span>
            <p>No upcoming appointments.</p>
            <Link to="/doctors" className="btn btn-primary btn-sm">
              Find a doctor
            </Link>
          </div>
        ) : (
          <div className="appointment-list">
            {upcoming.slice(0, 3).map((a) => (
              <div key={a.id} className="appointment-row">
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
                    {specialtyName[a.specialtyId] || 'General'} · {formatTime(a.startTime)} –{' '}
                    {formatTime(a.endTime)}
                  </span>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
