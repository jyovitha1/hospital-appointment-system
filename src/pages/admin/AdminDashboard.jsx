import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { fetchSpecialties, createSpecialty, updateSpecialty, deleteSpecialty } from '../../services/specialties'
import { fetchHospitals, createHospital, updateHospital, deleteHospital } from '../../services/hospitals'
import { fetchDoctors, createDoctor, updateDoctor, deleteDoctor } from '../../services/doctors'
import { fetchUsers, updateUserRole } from '../../services/patients'
import { fetchAllAppointments, updateAppointmentStatus } from '../../services/appointments'
import PageLoader from '../../components/PageLoader'
import Alert from '../../components/Alert'
import StatusBadge from '../../components/StatusBadge'
import { formatDate, formatTime } from '../../utils/format'

const TABS = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'doctors', label: 'Doctors', icon: '👨‍⚕️' },
  { id: 'hospitals', label: 'Hospitals', icon: '🏥' },
  { id: 'specialties', label: 'Specialties', icon: '🏷️' },
  { id: 'appointments', label: 'Appointments', icon: '📋' },
  { id: 'users', label: 'Users', icon: '👥' },
]

export default function AdminDashboard() {
  const { user: currentAdmin } = useAuth()
  const [tab, setTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [specialties, setSpecialties] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [doctors, setDoctors] = useState([])
  const [users, setUsers] = useState([])
  const [appointments, setAppointments] = useState([])

  const reload = async () => {
    const [specs, hosp, docs, usrs, apps] = await Promise.all([
      fetchSpecialties(),
      fetchHospitals(),
      fetchDoctors(),
      fetchUsers(),
      fetchAllAppointments(),
    ])
    setSpecialties(specs)
    setHospitals(hosp)
    setDoctors(docs)
    setUsers(usrs)
    setAppointments(apps)
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await reload()
      } catch (e) {
        if (active) setError('Failed to load dashboard data.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const wrap = async (fn, successMsg) => {
    setError('')
    setNotice('')
    try {
      await fn()
      await reload()
      if (successMsg) setNotice(successMsg)
    } catch (e) {
      setError('Operation failed. Please try again.')
    }
  }

  if (loading) return <PageLoader label="Loading admin dashboard…" />

  return (
    <div className="container">
      <div className="page-head">
        <h1>Admin dashboard</h1>
        <p className="text-muted">Manage doctors, specialties, users, and appointments.</p>
      </div>

      {notice && <Alert type="success">{notice}</Alert>}
      {error && <Alert type="error">{error}</Alert>}

      <div className="tabs tabs-scroll">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab ${tab === t.id ? 'tab-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Overview
          counts={{ hospitals: hospitals.length, specialties: specialties.length, doctors: doctors.length, users: users.length, appointments: appointments.length }}
          appointments={appointments}
          doctors={doctors}
          specialties={specialties}
        />
      )}
      {tab === 'doctors' && (
        <DoctorsTab
          doctors={doctors}
          specialties={specialties}
          hospitals={hospitals}
          users={users}
          wrap={wrap}
        />
      )}
      {tab === 'hospitals' && (
        <HospitalsTab
          hospitals={hospitals}
          doctors={doctors}
          wrap={wrap}
        />
      )}
      {tab === 'specialties' && (
        <SpecialtiesTab
          specialties={specialties}
          doctors={doctors}
          wrap={wrap}
        />
      )}
      {tab === 'appointments' && (
        <AppointmentsTab appointments={appointments} doctors={doctors} specialties={specialties} wrap={wrap} />
      )}
      {tab === 'users' && (
        <UsersTab users={users} currentUser={currentAdmin} wrap={wrap} />
      )}
    </div>
  )
}

function Overview({ counts, appointments, doctors, specialties }) {
  const stats = [
    { label: 'Hospitals', value: counts.hospitals, icon: '🏥' },
    { label: 'Doctors', value: counts.doctors, icon: '👨‍⚕️' },
    { label: 'Specialties', value: counts.specialties, icon: '🏷️' },
    { label: 'Patients & staff', value: counts.users, icon: '👥' },
    { label: 'Appointments', value: counts.appointments, icon: '📋' },
  ]

  const booked = appointments.filter((a) => a.status === 'booked').length
  const completed = appointments.filter((a) => a.status === 'completed').length
  const cancelled = appointments.filter((a) => a.status === 'cancelled').length

  const docName = (id) => doctors.find((d) => d.id === id)?.name || 'Unknown doctor'
  const specName = (id) => specialties.find((s) => s.id === id)?.name || 'General'

  return (
    <>
      <div className="stats-grid">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <span className="stat-icon">{s.icon}</span>
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="stats-grid stats-grid-3">
        <div className="stat-card stat-card-mini">
          <span className="stat-value stat-value-green">{booked}</span>
          <span className="stat-label">Awaiting confirmation</span>
        </div>
        <div className="stat-card stat-card-mini">
          <span className="stat-value stat-value-blue">{completed}</span>
          <span className="stat-label">Completed</span>
        </div>
        <div className="stat-card stat-card-mini">
          <span className="stat-value stat-value-red">{cancelled}</span>
          <span className="stat-label">Cancelled</span>
        </div>
      </div>

      <div className="section-block">
        <h2>Recent appointments</h2>
        {appointments.length === 0 ? (
          <p className="text-muted">No appointments yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Specialty</th>
                  <th>When</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.slice(0, 8).map((a) => (
                  <tr key={a.id}>
                    <td>{a.patientId?.slice(0, 8)}…</td>
                    <td>{docName(a.doctorId)}</td>
                    <td>{specName(a.specialtyId)}</td>
                    <td>
                      {formatDate(a.date)} · {formatTime(a.startTime)}
                    </td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

function SpecialtiesTab({ specialties, doctors, wrap }) {
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', description: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const startEdit = (s) => {
    setEditing(s)
    setForm({ name: s.name, description: s.description || '' })
  }

  const reset = () => {
    setEditing(null)
    setForm({ name: '', description: '' })
    setErrors({})
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Name is required'
    if (form.description.trim() && form.description.trim().length < 3) {
      next.description = 'Description too short'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    const action = editing
      ? () => updateSpecialty(editing.id, { name: form.name.trim(), description: form.description.trim() })
      : () => createSpecialty({ name: form.name.trim(), description: form.description.trim() })
    await wrap(action, editing ? 'Specialty updated.' : 'Specialty created.')
    setSaving(false)
    reset()
  }

  const handleDelete = async (s) => {
    const inUse = doctors.some((d) => d.specialtyId === s.id)
    if (inUse) {
      alert('This specialty is assigned to doctors and cannot be deleted.')
      return
    }
    if (!window.confirm(`Delete specialty "${s.name}"?`)) return
    await wrap(() => deleteSpecialty(s.id), 'Specialty deleted.')
  }

  return (
    <div className="book-layout">
      <div className="book-panel">
        <h2>{editing ? 'Edit specialty' : 'Add specialty'}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="spec-name">Name</label>
            <input
              id="spec-name"
              className={errors.name ? 'input input-error' : 'input'}
              placeholder="e.g. Cardiology"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value })
                setErrors({ ...errors, name: '' })
              }}
              disabled={saving}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="spec-desc">Description</label>
            <textarea
              id="spec-desc"
              className={errors.description ? 'input input-error' : 'input'}
              rows="3"
              placeholder="Short description…"
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value })
                setErrors({ ...errors, description: '' })
              }}
              disabled={saving}
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>
          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add specialty'}
            </button>
            {editing && (
              <button type="button" className="btn btn-outline" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="book-panel">
        <h2>Specialties ({specialties.length})</h2>
        {specialties.length === 0 ? (
          <p className="text-muted">No specialties yet. Add your first one.</p>
        ) : (
          <div className="admin-list">
            {specialties.map((s) => (
              <div key={s.id} className="admin-list-row">
                <div>
                  <strong>{s.name}</strong>
                  <span className="text-muted">
                    {s.description || 'No description'} · {doctors.filter((d) => d.specialtyId === s.id).length} doctors
                  </span>
                </div>
                <div className="admin-list-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(s)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(s)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function DoctorsTab({ doctors, specialties, hospitals, users, wrap }) {
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    specialtyId: '',
    hospitalId: '',
    qualification: '',
    experience: '',
    bio: '',
    isActive: true,
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  const startEdit = (d) => {
    setEditing(d)
    setForm({
      name: d.name,
      email: d.email || '',
      phone: d.phone || '',
      specialtyId: d.specialtyId || '',
      hospitalId: d.hospitalId || '',
      qualification: d.qualification || '',
      experience: d.experience || '',
      bio: d.bio || '',
      isActive: d.isActive !== false,
    })
  }

  const reset = () => {
    setEditing(null)
    setForm({
      name: '',
      email: '',
      phone: '',
      specialtyId: '',
      hospitalId: '',
      qualification: '',
      experience: '',
      bio: '',
      isActive: true,
    })
    setErrors({})
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Name is required'
    if (!form.specialtyId) next.specialtyId = 'Select a specialty'
    if (!form.hospitalId) next.hospitalId = 'Select a hospital'
    if (!form.email.trim()) next.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email'
    if (form.experience && (Number(form.experience) < 0 || Number.isNaN(Number(form.experience)))) {
      next.experience = 'Experience must be a number'
    }
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    const payload = { ...form, name: form.name.trim(), email: form.email.trim(), experience: Number(form.experience) || 0 }
    const action = editing ? () => updateDoctor(editing.id, payload) : () => createDoctor(payload)
    await wrap(action, editing ? 'Doctor updated.' : 'Doctor added.')
    setSaving(false)
    reset()
  }

  const handleDelete = async (d) => {
    if (!window.confirm(`Delete doctor "${d.name}"? This cannot be undone.`)) return
    await wrap(() => deleteDoctor(d.id), 'Doctor deleted.')
  }

  const specName = (id) => specialties.find((s) => s.id === id)?.name || 'General'
  const hospitalName = (id) => hospitals.find((h) => h.id === id)?.name || '—'

  const filtered = doctors.filter((d) =>
    d.name.toLowerCase().includes(search.trim().toLowerCase())
  )

  return (
    <div className="book-layout">
      <div className="book-panel">
        <h2>{editing ? 'Edit doctor' : 'Add doctor'}</h2>
        <p className="text-muted">
          Doctors should register an account with the same email and the doctor invite code.
        </p>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="doc-name">Full name</label>
            <input
              id="doc-name"
              className={errors.name ? 'input input-error' : 'input'}
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value })
                setErrors({ ...errors, name: '' })
              }}
              disabled={saving}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="doc-email">Email</label>
            <input
              id="doc-email"
              type="email"
              className={errors.email ? 'input input-error' : 'input'}
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value })
                setErrors({ ...errors, email: '' })
              }}
              disabled={saving}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="doc-spec">Specialty</label>
              <select
                id="doc-spec"
                className={errors.specialtyId ? 'input input-error' : 'input'}
                value={form.specialtyId}
                onChange={(e) => {
                  setForm({ ...form, specialtyId: e.target.value })
                  setErrors({ ...errors, specialtyId: '' })
                }}
                disabled={saving}
              >
                <option value="">Select…</option>
                {specialties.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              {errors.specialtyId && <span className="field-error">{errors.specialtyId}</span>}
            </div>
            <div className="field">
              <label htmlFor="doc-hospital">Hospital</label>
              <select
                id="doc-hospital"
                className={errors.hospitalId ? 'input input-error' : 'input'}
                value={form.hospitalId}
                onChange={(e) => {
                  setForm({ ...form, hospitalId: e.target.value })
                  setErrors({ ...errors, hospitalId: '' })
                }}
                disabled={saving}
              >
                <option value="">Select…</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                    {h.city ? ` (${h.city})` : ''}
                  </option>
                ))}
              </select>
              {errors.hospitalId && <span className="field-error">{errors.hospitalId}</span>}
            </div>
            <div className="field">
              <label htmlFor="doc-experience">Years experience</label>
              <input
                id="doc-experience"
                type="number"
                min="0"
                className={errors.experience ? 'input input-error' : 'input'}
                value={form.experience}
                onChange={(e) => {
                  setForm({ ...form, experience: e.target.value })
                  setErrors({ ...errors, experience: '' })
                }}
                disabled={saving}
              />
              {errors.experience && <span className="field-error">{errors.experience}</span>}
            </div>
          </div>
          <div className="field">
            <label htmlFor="doc-qualification">Qualification</label>
            <input
              id="doc-qualification"
              className="input"
              placeholder="e.g. MD, MBBS, PhD"
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="doc-phone">Phone</label>
            <input
              id="doc-phone"
              className="input"
              placeholder="+1 555 000 1234"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="doc-bio">Bio</label>
            <textarea
              id="doc-bio"
              className="input"
              rows="3"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                disabled={saving}
              />
              Visible to patients
            </label>
          </div>
          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add doctor'}
            </button>
            {editing && (
              <button type="button" className="btn btn-outline" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="book-panel">
        <h2>Doctors ({filtered.length})</h2>
        <input
          className="input"
          type="search"
          placeholder="Search doctors…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {filtered.length === 0 ? (
          <p className="text-muted">No doctors found.</p>
        ) : (
          <div className="admin-list">
            {filtered.map((d) => (
              <div key={d.id} className="admin-list-row">
                <div>
                  <strong>{d.name}</strong>
                  <span className="text-muted">
                    {specName(d.specialtyId)} · {hospitalName(d.hospitalId)} · {d.experience || 0} yrs ·{' '}
                    {d.email}
                  </span>
                </div>
                <div className="admin-list-actions">
                  {d.isActive === false && <span className="badge badge-red">Inactive</span>}
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(d)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(d)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function HospitalsTab({ hospitals, doctors, wrap }) {
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', city: '', address: '', phone: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const startEdit = (h) => {
    setEditing(h)
    setForm({
      name: h.name,
      city: h.city || '',
      address: h.address || '',
      phone: h.phone || '',
    })
  }

  const reset = () => {
    setEditing(null)
    setForm({ name: '', city: '', address: '', phone: '' })
    setErrors({})
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = 'Name is required'
    if (!form.city.trim()) next.city = 'City is required'
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    const payload = {
      name: form.name.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
    }
    const action = editing
      ? () => updateHospital(editing.id, payload)
      : () => createHospital(payload)
    await wrap(action, editing ? 'Hospital updated.' : 'Hospital added.')
    setSaving(false)
    reset()
  }

  const handleDelete = async (h) => {
    const inUse = doctors.some((d) => d.hospitalId === h.id)
    if (inUse) {
      alert('This hospital has doctors assigned and cannot be deleted.')
      return
    }
    if (!window.confirm(`Delete hospital "${h.name}"?`)) return
    await wrap(() => deleteHospital(h.id), 'Hospital deleted.')
  }

  return (
    <div className="book-layout">
      <div className="book-panel">
        <h2>{editing ? 'Edit hospital' : 'Add hospital'}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="hosp-name">Name</label>
            <input
              id="hosp-name"
              className={errors.name ? 'input input-error' : 'input'}
              placeholder="e.g. City General Hospital"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value })
                setErrors({ ...errors, name: '' })
              }}
              disabled={saving}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="hosp-city">City</label>
            <input
              id="hosp-city"
              className={errors.city ? 'input input-error' : 'input'}
              placeholder="e.g. New York"
              value={form.city}
              onChange={(e) => {
                setForm({ ...form, city: e.target.value })
                setErrors({ ...errors, city: '' })
              }}
              disabled={saving}
            />
            {errors.city && <span className="field-error">{errors.city}</span>}
            <p className="field-hint">
              Patients can filter doctors by city, so this is required.
            </p>
          </div>
          <div className="field">
            <label htmlFor="hosp-address">Address</label>
            <input
              id="hosp-address"
              className="input"
              placeholder="Street, area, landmark…"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="field">
            <label htmlFor="hosp-phone">Phone</label>
            <input
              id="hosp-phone"
              className="input"
              placeholder="+1 555 000 1234"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="btn-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add hospital'}
            </button>
            {editing && (
              <button type="button" className="btn btn-outline" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="book-panel">
        <h2>Hospitals ({hospitals.length})</h2>
        {hospitals.length === 0 ? (
          <p className="text-muted">No hospitals yet. Add your first one.</p>
        ) : (
          <div className="admin-list">
            {hospitals.map((h) => (
              <div key={h.id} className="admin-list-row">
                <div>
                  <strong>{h.name}</strong>
                  <span className="text-muted">
                    📍 {h.city || 'No city'}
                    {h.address && ` · ${h.address}`}
                    {h.phone && ` · ${h.phone}`} · {doctors.filter((d) => d.hospitalId === h.id).length} doctors
                  </span>
                </div>
                <div className="admin-list-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(h)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(h)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function AppointmentsTab({ appointments, doctors, specialties, wrap }) {
  const [statusFilter, setStatusFilter] = useState('')
  const [busyId, setBusyId] = useState(null)

  const docName = (id) => doctors.find((d) => d.id === id)?.name || 'Unknown doctor'
  const specName = (id) => specialties.find((s) => s.id === id)?.name || 'General'

  const filtered = statusFilter
    ? appointments.filter((a) => a.status === statusFilter)
    : appointments

  const setStatus = async (id, status) => {
    setBusyId(id)
    await wrap(() => updateAppointmentStatus(id, status), 'Appointment updated.')
    setBusyId(null)
  }

  return (
    <div className="section-block">
      <div className="section-head">
        <h2>Appointments ({appointments.length})</h2>
        <select
          className="input input-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="booked">Booked</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="noshow">No show</option>
        </select>
      </div>
      {filtered.length === 0 ? (
        <p className="text-muted">No appointments match.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialty</th>
                <th>When</th>
                <th>Patient ID</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id}>
                  <td>{docName(a.doctorId)}</td>
                  <td>{specName(a.specialtyId)}</td>
                  <td>
                    {formatDate(a.date)} · {formatTime(a.startTime)}
                  </td>
                  <td className="text-muted">{a.patientId?.slice(0, 10)}…</td>
                  <td>
                    <StatusBadge status={a.status} />
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => setStatus(a.id, 'confirmed')}
                        disabled={busyId === a.id || a.status === 'completed' || a.status === 'cancelled' || a.status === 'noshow'}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => setStatus(a.id, 'completed')}
                        disabled={busyId === a.id || a.status === 'cancelled'}
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-xs"
                        onClick={() => setStatus(a.id, 'cancelled')}
                        disabled={busyId === a.id || a.status === 'cancelled' || a.status === 'completed'}
                      >
                        Cancel
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function UsersTab({ users, currentUser, wrap }) {
  const [busyId, setBusyId] = useState(null)
  const [search, setSearch] = useState('')

  const ROLE_BADGE = {
    patient: 'badge-blue',
    doctor: 'badge-green',
    admin: 'badge-dark',
  }

  const filtered = users.filter((u) =>
    (u.name || '').toLowerCase().includes(search.trim().toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.trim().toLowerCase())
  )

  const changeRole = async (userId, role) => {
    if (userId === currentUser.uid) {
      alert("You can't change your own role.")
      return
    }
    if (!window.confirm("Change this user's role?")) return
    setBusyId(userId)
    await wrap(() => updateUserRole(userId, role), 'User role updated.')
    setBusyId(null)
  }

  return (
    <div className="section-block">
      <div className="section-head">
        <h2>Users ({users.length})</h2>
        <input
          className="input input-sm"
          type="search"
          placeholder="Search users…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {filtered.length === 0 ? (
        <p className="text-muted">No users found.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.name} {u.id === currentUser.uid && <span className="badge badge-dark">You</span>}
                  </td>
                  <td className="text-muted">{u.email}</td>
                  <td>
                    <span className={`badge ${ROLE_BADGE[u.role] || 'badge-gray'}`}>{u.role}</span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => changeRole(u.id, 'patient')}
                        disabled={busyId === u.id || u.role === 'patient'}
                      >
                        Patient
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => changeRole(u.id, 'doctor')}
                        disabled={busyId === u.id || u.role === 'doctor'}
                      >
                        Doctor
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => changeRole(u.id, 'admin')}
                        disabled={busyId === u.id || u.role === 'admin'}
                      >
                        Admin
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
