const STATUS_META = {
  booked: { label: 'Booked', className: 'badge-blue' },
  confirmed: { label: 'Confirmed', className: 'badge-green' },
  completed: { label: 'Completed', className: 'badge-gray' },
  cancelled: { label: 'Cancelled', className: 'badge-red' },
  noshow: { label: 'No Show', className: 'badge-dark' },
}

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, className: 'badge-gray' }
  return <span className={`badge ${meta.className}`}>{meta.label}</span>
}

export { STATUS_META }
