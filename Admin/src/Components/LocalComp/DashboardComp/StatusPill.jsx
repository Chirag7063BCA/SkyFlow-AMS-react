const GOOD = ['on time', 'boarding', 'confirmed', 'completed', 'resolved']
const WARN = ['scheduled', 'delayed', 'open', 'pending']
const BAD = ['cancelled']

export default function StatusPill({ status }) {
  const value = String(status || 'Unknown').toLowerCase()
  let tone = ''
  if (GOOD.includes(value)) tone = 'dash-pill--good'
  else if (WARN.includes(value)) tone = 'dash-pill--warn'
  else if (BAD.includes(value)) tone = 'dash-pill--bad'

  return <span className={`dash-pill ${tone}`}>{status || 'Unknown'}</span>
}
