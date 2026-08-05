export default function Spinner({ size = 40 }) {
  return (
    <div className="spinner-wrap" role="status" aria-label="Loading">
      <div className="spinner" style={{ width: size, height: size }} />
    </div>
  )
}
