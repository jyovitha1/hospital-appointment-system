import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDoctors } from '../../services/doctors'
import { fetchSpecialties } from '../../services/specialties'
import { fetchHospitals } from '../../services/hospitals'
import PageLoader from '../../components/PageLoader'
import Alert from '../../components/Alert'

export default function FindDoctors() {
  const [doctors, setDoctors] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('')
  const [hospitalFilter, setHospitalFilter] = useState('')

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [docs, specs, hosp] = await Promise.all([
          fetchDoctors(),
          fetchSpecialties(),
          fetchHospitals(),
        ])
        if (!active) return
        setDoctors(docs)
        setSpecialties(specs)
        setHospitals(hosp)
      } catch (e) {
        if (active) setError('Failed to load doctors.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const specialtyName = useMemo(() => {
    const map = {}
    specialties.forEach((s) => (map[s.id] = s.name))
    return map
  }, [specialties])

  const hospitalName = useMemo(() => {
    const map = {}
    hospitals.forEach((h) => (map[h.id] = h.name))
    return map
  }, [hospitals])

  const hospitalCity = useMemo(() => {
    const map = {}
    hospitals.forEach((h) => (map[h.id] = h.city || ''))
    return map
  }, [hospitals])

  const cities = useMemo(() => {
    const set = new Set(hospitals.map((h) => h.city).filter(Boolean))
    return Array.from(set).sort()
  }, [hospitals])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return doctors
      .filter((d) => d.isActive !== false)
      .filter((d) => (cityFilter ? hospitalCity[d.hospitalId] === cityFilter : true))
      .filter((d) => (specialtyFilter ? d.specialtyId === specialtyFilter : true))
      .filter((d) => (hospitalFilter ? d.hospitalId === hospitalFilter : true))
      .filter((d) => {
        if (!q) return true
        const spec = (specialtyName[d.specialtyId] || '').toLowerCase()
        const hosp = (hospitalName[d.hospitalId] || '').toLowerCase()
        const city = (hospitalCity[d.hospitalId] || '').toLowerCase()
        return (
          d.name.toLowerCase().includes(q) ||
          d.qualification.toLowerCase().includes(q) ||
          spec.includes(q) ||
          hosp.includes(q) ||
          city.includes(q)
        )
      })
  }, [doctors, search, cityFilter, specialtyFilter, hospitalFilter, specialtyName, hospitalName, hospitalCity])

  if (loading) return <PageLoader label="Finding doctors…" />

  return (
    <div className="container">
      <div className="page-head">
        <h1>Find a doctor</h1>
        <p className="text-muted">Choose your hospital and specialty, then pick a doctor.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="search-bar search-bar-4">
        <div className="search-input-wrap">
          <span className="search-icon">🔎</span>
          <input
            className="input"
            type="search"
            placeholder="Search doctors, specialties, or hospitals…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input"
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value)
            setHospitalFilter('')
          }}
          aria-label="Filter by city"
        >
          <option value="">All cities</option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={hospitalFilter}
          onChange={(e) => setHospitalFilter(e.target.value)}
          aria-label="Filter by hospital"
        >
          <option value="">All hospitals</option>
          {hospitals
            .filter((h) => (cityFilter ? h.city === cityFilter : true))
            .map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
        </select>
        <select
          className="input"
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          aria-label="Filter by specialty"
        >
          <option value="">All specialties</option>
          {specialties.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">👨‍⚕️</span>
          <p>No doctors match your search.</p>
        </div>
      ) : (
        <div className="doctor-grid">
          {filtered.map((d) => (
            <div key={d.id} className="doctor-card">
              <div className="doctor-card-top">
                <span className="avatar avatar-lg">
                  {d.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </span>
                <div className="doctor-card-heading">
                  <h3>{d.name}</h3>
                  <span className="text-muted">{specialtyName[d.specialtyId] || 'General'}</span>
                </div>
              </div>
              <div className="doctor-meta">
                {hospitalName[d.hospitalId] && (
                  <span className="doctor-hospital">
                    🏥 {hospitalName[d.hospitalId]}
                    {hospitalCity[d.hospitalId] && ` · ${hospitalCity[d.hospitalId]}`}
                  </span>
                )}
                {d.qualification && (
                  <span title={d.qualification}>🎓 {d.qualification}</span>
                )}
                {d.experience > 0 && <span>💼 {d.experience} yrs exp</span>}
              </div>
              {d.bio && <p className="doctor-bio">{d.bio}</p>}
              <Link to={`/book/${d.id}`} className="btn btn-primary btn-block">
                Book appointment
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
