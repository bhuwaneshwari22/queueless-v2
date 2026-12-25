import { useEffect, useState } from 'react';
import { post, useLive, useDoctors } from './live.js';

export default function Patient() {
  const doctors = useDoctors();
  const [secret, setSecret] = useState(localStorage.getItem('token') || '');
  const [me, setMe] = useState(null), [board, setBoard] = useState({});
  const [form, setForm] = useState({ doctor: 0, when: 'now', name: '', reason: '', date: '', time: '' });
  const [error, setError] = useState(''), [reply, setReply] = useState('');
  const [question, setQuestion] = useState(''), [tick, setTick] = useState(0);
  const [questions, setQuestions] = useState([]), [more, setMore] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => { fetch('/api/questions').then(r => r.json()).then(setQuestions).catch(() => {}); }, []);
  const field = key => ({ value: form[key], 'aria-label': key,
    onChange: e => setForm({ ...form, [key]: e.target.value }) });

  useLive(async () => {
    const res = secret && await fetch('/api/me/' + secret);
    setMe(res?.ok ? await res.json() : null);
    setBoard(await (await fetch('/api/board?doctor=' + form.doctor)).json());
  }, [secret, form.doctor, tick]);

  const active = ['booked', 'waiting', 'called'].includes(me?.status);
  const alert = me?.status === 'called' ? "It's your turn"
    : me?.status === 'waiting' && me.ahead <= 1 ? 'Your turn is near. Head back now.' : '';
  useEffect(() => {
    if (alert && window.Notification?.permission === 'granted')
      try { new Notification('QueueLess', { body: alert }); } catch {}
  }, [alert]);

  async function join(e) {
    e.preventDefault();
    const res = await post(form.when === 'later' ? '/api/book' : '/api/join', form);
    const data = await res.json();
    setError(data.error || '');
    if (res.ok) { localStorage.setItem('token', data.secret); setSecret(data.secret); }
  }
  async function act(action) {
    await post(`/api/${action}/${secret}`);
    if (action === 'leave') { localStorage.removeItem('token'); setSecret(''); }
    else setTick(tick + 1);
  }
  async function send(body) {
    setReply('Thinking…');
    try {
      const res = await post('/api/chat', { ...body, secret, doctor: form.doctor });
      setReply((await res.json()).reply);
    } catch { setReply('Could not reach the server. Please try again in a minute.'); }
  }
  function ask(e) { e.preventDefault(); send({ message: question }); }

  const view = !active ? ['Now serving', board.serving ?? '–', `${board.waiting ?? 0} waiting`, `Estimated wait ${board.wait ?? 0} min`]
    : me.status === 'booked' ? ['Your appointment', '✓', `${me.day} at ${me.time}`, `${me.doctor}. Check in when you arrive.`]
    : me.status === 'called' ? ['Your token', me.number, "It's your turn", 'Please go to the counter now.']
    : ['Your token', me.number, me.ahead ? `${me.ahead} ahead of you` : "You're next", `About ${me.wait} min to go`];

  return <main className="grid">
    <section className="stack">
      <h1>Wait anywhere. Arrive on time.</h1>
      {!active && <form className="stack" onSubmit={join}>
        <select {...field('doctor')}>{doctors.map((n, i) => <option key={n} value={i}>{n}</option>)}</select>
        <select {...field('when')}><option value="now">I am at the clinic now</option><option value="later">Book an appointment</option></select>
        {form.when === 'later' && <><input type="date" required {...field('date')} />
          <input type="time" required step="900" min="09:00" max="16:45" {...field('time')} /></>}
        <input placeholder="Your name" required maxLength="40" {...field('name')} />
        <textarea placeholder="Reason for visit (optional, demo details only)" maxLength="300" {...field('reason')} />
        <p>The reason is shown to staff and may be processed by an AI service.</p>
        <button>Confirm</button>
      </form>}
      {me?.status === 'booked' && me.today && <button onClick={() => act('checkin')}>I have arrived</button>}
      {active && me.status !== 'called' && <button className="quiet" onClick={() => act('leave')}>Cancel my visit</button>}
      <button className="quiet" onClick={() => window.Notification?.requestPermission()}>Turn on alerts</button>
      <p className="error" role="alert">{error}</p>
      <img className="qr" src="/qr.svg" alt="QR code to open this page" />
    </section>
    <section className="stack">
      <div className={'ticket' + (me?.status === 'called' ? ' called' : '')} aria-live="polite">
        <div><p>{view[0]}</p><div className="num">{view[1]}</div></div>
        <div className="tear"><h2>{view[2]}</h2><p>{view[3]}</p></div>
      </div>

    </section>
    {open && <form id="chat" className="panel stack chat" onKeyDown={e => e.key === 'Escape' && setOpen(false)} onSubmit={ask}>
        <div className="chat-head"><h2>Ask the assistant</h2>
          <button type="button" className="quiet" onClick={() => setOpen(false)}>Close</button></div>
        <input autoFocus value={question} onChange={e => setQuestion(e.target.value)} required maxLength="300" placeholder="How long is my wait?" aria-label="Your question" />
        <button>Ask</button><p aria-live="polite">{reply}</p>
        <div className="chips">
          {(more ? questions : questions.slice(0, 5)).map(q => <button type="button" className="quiet" key={q.id}
            onClick={() => { setQuestion(q.label); send({ id: q.id }); }}>{q.label}</button>)}
          {questions.length > 5 && <button type="button" className="quiet" aria-expanded={more}
            onClick={() => setMore(!more)}>{more ? 'Show fewer' : 'More questions'}</button>}
        </div>
      </form>}
    <button type="button" className="chat-toggle" aria-expanded={open} aria-controls="chat"
      onClick={() => setOpen(!open)}>{open ? 'Close chat' : 'Ask the assistant'}</button>
  </main>;
}
