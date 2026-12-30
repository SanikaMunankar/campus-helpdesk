import { useEffect, useState } from 'react'

const CATEGORIES = ['Login and Access', 'Email', 'Campus Wi-Fi', 'Software Installation']
const STATUSES = ['Open', 'In Progress', 'Resolved']
const EMPTY = { title: '', description: '', category: CATEGORIES[0], requester_email: '' }

async function api(path, body) {
  const res = await fetch('/api' + path, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const d = data.detail
    throw new Error(Array.isArray(d)
      ? d.map((e) => `${e.loc.at(-1)}: ${e.msg}`).join('; ')
      : d || 'Request failed')
  }
  return data
}

const options = (list) => list.map((x) => <option key={x}>{x}</option>)
const tone = (status) => status.toLowerCase().replace(' ', '-')
const Badge = ({ status }) => <span className={`badge ${tone(status)}`}>{status}</span>

export default function App() {
  const [form, setForm] = useState(EMPTY)
  const [filter, setFilter] = useState({ status: '', category: '' })
  const [tickets, setTickets] = useState([])
  const [ticket, setTicket] = useState(null)
  const [history, setHistory] = useState([])
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')

  async function loadList() {
    const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v))
    setTickets(await api('/tickets?' + query))
  }

  async function open(id) {
    const [t, h] = await Promise.all([api('/tickets/' + id), api(`/tickets/${id}/history`)])
    setTicket(t)
    setHistory(h)
  }

  const show = (error) => setMessage(error.message)

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(timer)
  }, [message])

  useEffect(() => { loadList().catch(show) }, [filter])

  async function create(e) {
    e.preventDefault()
    try {
      const t = await api('/tickets', form)
      setForm(EMPTY)
      setMessage(`Ticket ${t.id} created`)
      await loadList()
      await open(t.id)
    } catch (error) { show(error) }
  }

  async function move(status) {
    let result
    try {
      await api(`/tickets/${ticket.id}/status`, { status, note })
      setNote('')
      result = 'Status updated'
    } catch (error) { result = error.message }
    setMessage(result)
    // Always reload, so the screen shows what Frappe actually saved
    await Promise.all([open(ticket.id), loadList()]).catch(show)
  }

  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  })
  const pick = (name) => (e) => setFilter({ ...filter, [name]: e.target.value })

  return (
    <>
      <header>
        <h1>Helpdesk Dashboard</h1>
      </header>

      <main>
        <form className="panel" onSubmit={create} noValidate>
          <h2>Report an issue</h2>
          <label>Title<input {...field('title')} /></label>
          <label>Description<textarea {...field('description')} /></label>
          <label>Category<select {...field('category')}>{options(CATEGORIES)}</select></label>
          <label>Your email<input type="email" {...field('requester_email')} /></label>
          <button className="primary">Create ticket</button>
        </form>

        <section className="panel">
          <h2>Tickets</h2>
          <div className="filters">
            <select aria-label="Status" value={filter.status} onChange={pick('status')}>
              <option value="">All statuses</option>{options(STATUSES)}
            </select>
            <select aria-label="Category" value={filter.category} onChange={pick('category')}>
              <option value="">All categories</option>{options(CATEGORIES)}
            </select>
          </div>
          <div className="list">
            {tickets.map((t) => (
              <button
                key={t.id}
                className={`row ${tone(t.status)} ${ticket?.id === t.id ? 'selected' : ''}`}
                onClick={() => { setMessage(''); setNote(''); open(t.id).catch(show) }}
              >
                <span><b>{t.title}</b><small>#{t.id}, {t.category}</small></span>
                <Badge status={t.status} />
              </button>
            ))}
            {!tickets.length && <p>No tickets match. Change the filters or create one.</p>}
          </div>
        </section>

        <section className="panel detail">
          {!ticket ? (
            <>
              <h2>Ticket details</h2>
              <p className="muted">Select a ticket to see its details and history.</p>
            </>
          ) : (
            <>
              <Badge status={ticket.status} />
              <h2>#{ticket.id} {ticket.title}</h2>
              <p>{ticket.description}</p>
              <p className="muted">{ticket.category}, reported by {ticket.requester_email}</p>
              <label>Resolution note<textarea value={note} onChange={(e) => setNote(e.target.value)} /></label>
              <div className="actions">
                <button onClick={() => move('In Progress')}>Start progress</button>
                <button className="primary" onClick={() => move('Resolved')}>Resolve</button>
              </div>
              <h3>History</h3>
              {!history.length && <p className="muted">No status changes yet.</p>}
              <ol>
                {history.map((h) => (
                  <li key={h.creation}>
                    <b>{h.from_status} to {h.to_status}</b>
                    <small>{h.creation.slice(0, 10).split("-").reverse().join("-")} {h.creation.slice(11, 19)}</small>
                    {h.note && <p>{h.note}</p>}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </main>

      {message && <p className="toast" role="status">{message}</p>}
    </>
  )
}
