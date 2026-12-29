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
 useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(""), 4000); return () => clearTimeout(t) }, [message])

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

  return (
    <main>
      <h1>Campus Helpdesk</h1>
      {message && <p className="message">{message}</p>}

      <form onSubmit={create} noValidate>
        <h2>Report an issue</h2>
        <input placeholder="Title" {...field('title')} />
        <textarea placeholder="Description" {...field('description')} />
        <select {...field('category')}>{options(CATEGORIES)}</select>
        <input placeholder="Your email" {...field('requester_email')} />
        <button>Create ticket</button>
      </form>

      <section>
        <h2>Tickets</h2>
        <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
          <option value="">All statuses</option>{options(STATUSES)}
        </select>
        <select value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })}>
          <option value="">All categories</option>{options(CATEGORIES)}
        </select>
        {tickets.map((t) => (
          <button key={t.id} className="row" onClick={() => { setMessage(''); setNote(''); open(t.id).catch(show) }}>
            {t.id} · {t.title} · {t.status}
          </button>
        ))}
        {!tickets.length && <p>No tickets found.</p>}
      </section>

      {ticket && (
        <section>
          <h2>{ticket.id}: {ticket.title}</h2>
          <p>{ticket.description}</p>
          <p>{ticket.category} · {ticket.requester_email} · <b>{ticket.status}</b></p>
          <textarea placeholder="Resolution note" value={note} onChange={(e) => setNote(e.target.value)} />
          <button onClick={() => move('In Progress')}>Start progress</button>
          <button onClick={() => move('Resolved')}>Resolve</button>
          <h3>History</h3>
          <ul>
            {history.map((h) => (
              <li key={h.creation}>
                {h.creation.slice(0, 19)}: {h.from_status} → {h.to_status}
                {h.note && ` (${h.note})`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}