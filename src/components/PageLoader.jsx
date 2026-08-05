import Spinner from './Spinner'

export default function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <Spinner size={48} />
      <p>{label}</p>
    </div>
  )
}
