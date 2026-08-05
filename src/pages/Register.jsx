import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Alert from '../components/Alert'
import Spinner from '../components/Spinner'
import { DOCTOR_INVITE_CODE } from '../config'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [role, setRole] = useState('patient')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    inviteCode: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Full name is required'
    else if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters'
    if (!form.email.trim()) next.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email'
    if (!form.password) next.password = 'Password is required'
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters'
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password'
    else if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match'
    if (role === 'doctor' && form.inviteCode.trim() !== DOCTOR_INVITE_CODE) {
      next.inviteCode = 'Invalid doctor invite code.'
    }
    return next
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    setFormError('')
    try {
      await register(form.name, form.email, form.password, role)
      navigate(role === 'doctor' ? '/doctor' : '/doctors')
    } catch (error) {
      setFormError(mapAuthError(error.code))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-shell">
      <div className="card card-center">
        <div className="auth-header">
          <span className="brand-icon brand-icon-lg">🏥</span>
          <h1>Create your account</h1>
          <p className="text-muted">Join MediCare and get started</p>
        </div>

        {formError && <Alert type="error">{formError}</Alert>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="role-picker" role="radiogroup" aria-label="Account type">
            <button
              type="button"
              className={`role-option ${role === 'patient' ? 'role-option-active' : ''}`}
              onClick={() => {
                setRole('patient')
                setErrors({})
              }}
            >
              <span className="role-option-icon">🧑‍⚕️</span>
              <strong>I'm a patient</strong>
              <small>Book and manage appointments</small>
            </button>
            <button
              type="button"
              className={`role-option ${role === 'doctor' ? 'role-option-active' : ''}`}
              onClick={() => {
                setRole('doctor')
                setErrors({})
              }}
            >
              <span className="role-option-icon">👩‍⚕️</span>
              <strong>I'm a doctor</strong>
              <small>Manage my schedule</small>
            </button>
          </div>

          <div className="field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              className={errors.name ? 'input input-error' : 'input'}
              placeholder="Jane Doe"
              value={form.name}
              onChange={handleChange}
              disabled={loading}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={errors.email ? 'input input-error' : 'input'}
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              disabled={loading}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              className={errors.password ? 'input input-error' : 'input'}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange}
              disabled={loading}
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <div className="field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              className={errors.confirmPassword ? 'input input-error' : 'input'}
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
              disabled={loading}
            />
            {errors.confirmPassword && (
              <span className="field-error">{errors.confirmPassword}</span>
            )}
          </div>

          {role === 'doctor' && (
            <div className="field">
              <label htmlFor="inviteCode">Doctor invite code</label>
              <input
                id="inviteCode"
                name="inviteCode"
                type="text"
                className={errors.inviteCode ? 'input input-error' : 'input'}
                placeholder="Provided by hospital admin"
                value={form.inviteCode}
                onChange={handleChange}
                disabled={loading}
              />
              {errors.inviteCode && <span className="field-error">{errors.inviteCode}</span>}
              <p className="field-hint">
                Doctors are added to the directory by hospital admin. Ask your administrator for the
                invite code.
              </p>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? <Spinner size={18} /> : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </section>
  )
}

function mapAuthError(code) {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in.'
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    default:
      return 'Failed to create your account. Please try again.'
  }
}
