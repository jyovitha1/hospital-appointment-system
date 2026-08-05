import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  {
    icon: '🔎',
    title: 'Find Your Doctor',
    desc: 'Browse qualified doctors by specialty, qualification, and experience.',
  },
  {
    icon: '📅',
    title: 'Book in Seconds',
    desc: 'Pick a convenient slot from live availability and confirm instantly.',
  },
  {
    icon: '🔁',
    title: 'Manage Flexible',
    desc: 'Reschedule or cancel appointments any time before your visit.',
  },
  {
    icon: '🛡️',
    title: 'Secure & Private',
    desc: 'Your health data is protected with Firebase Authentication & Firestore security.',
  },
]

export default function Home() {
  const { user, profile } = useAuth()

  const ctaTo = () => {
    if (!user) return '/register'
    if (profile?.role === 'doctor') return '/doctor'
    if (profile?.role === 'admin') return '/admin'
    return '/doctors'
  }

  const ctaLabel = () => {
    if (!user) return 'Create an account'
    if (profile?.role === 'doctor') return 'Go to dashboard'
    if (profile?.role === 'admin') return 'Go to dashboard'
    return 'Book an appointment'
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-content">
            <span className="hero-badge">Trusted by 10,000+ patients</span>
            <h1>Hospital appointments, made simple.</h1>
            <p className="hero-sub">
              Book, reschedule, or cancel doctor appointments from anywhere — no phone queues, no
              waiting rooms.
            </p>
            <div className="hero-actions">
              <Link to={ctaTo()} className="btn btn-primary btn-lg">
                {ctaLabel()}
              </Link>
              {!user && (
                <Link to="/login" className="btn btn-outline btn-lg">
                  I already have an account
                </Link>
              )}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-card">
              <div className="hero-card-top">
                <span className="avatar avatar-lg">DR</span>
                <div>
                  <strong>Dr. Sarah Mitchell</strong>
                  <span className="text-muted">Cardiologist · 12 yrs exp</span>
                </div>
              </div>
              <div className="hero-card-slot">
                <span className="hero-slot-day">Tue · 10:30 AM</span>
                <span className="badge badge-green">Confirmed</span>
              </div>
              <div className="hero-card-footer">
                <span>Next available:</span>
                <span className="text-accent">Today 2:00 PM</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <h2 className="section-title">Everything you need</h2>
          <p className="section-sub">A complete booking experience for patients and providers.</p>
          <div className="features-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="feature-card">
                <span className="feature-icon">{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container">
          <h2>Ready to skip the line?</h2>
          <p>Join MediCare and manage all your appointments in one place.</p>
          <Link to={ctaTo()} className="btn btn-light btn-lg">
            {ctaLabel()}
          </Link>
        </div>
      </section>
    </>
  )
}
