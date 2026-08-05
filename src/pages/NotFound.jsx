import { Link } from 'react-router-dom'
import PageLoader from '../components/PageLoader'

export default function NotFound() {
  return (
    <section className="auth-shell">
      <div className="card card-center">
        <h1 className="notfound-code">404</h1>
        <h2>Page not found</h2>
        <p className="text-muted">The page you are looking for doesn't exist or has moved.</p>
        <Link to="/" className="btn btn-primary">
          Back to home
        </Link>
      </div>
    </section>
  )
}
