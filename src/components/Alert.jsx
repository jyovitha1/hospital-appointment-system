export default function Alert({ type = 'info', children, onClose }) {
  const className = `alert alert-${type}`
  return (
    <div className={className} role={type === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Dismiss">
          ×
        </button>
      )}
    </div>
  )
}
