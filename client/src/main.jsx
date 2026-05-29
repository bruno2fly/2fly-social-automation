import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Factory,
  LayoutTemplate,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Users
} from 'lucide-react';
import { api, setToken } from './api/client.js';
import './styles/app.css';

const nav = [
  ['overview', BarChart3, 'Overview'],
  ['clients', Factory, 'Clients'],
  ['calendar', CalendarDays, 'Calendar'],
  ['templates', LayoutTemplate, 'Templates'],
  ['approvals', CheckCircle2, 'Approvals'],
  ['prospects', Users, 'Prospects'],
  ['outreach', MessageSquare, 'Outreach']
];

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@2fly.com');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api('/api/auth/login', { method: 'POST', body: { email, password }, auth: false });
      setToken(data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <div>
          <span className="eyebrow">2FLY Digital Marketing</span>
          <h1>Dual social automation command center</h1>
          <p>Instagram scheduling and compliant LinkedIn B2B outreach in one tenant-safe dashboard.</p>
        </div>
        <form onSubmit={submit} className="form-stack">
          <label>Email<input value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="error">{error}</p>}
          <button className="primary" type="submit"><ShieldCheck size={18} /> Sign in</button>
        </form>
      </section>
    </main>
  );
}

function Metric({ label, value, icon: Icon }) {
  return (
    <article className="metric">
      <Icon size={20} />
      <span>{label}</span>
      <strong>{value ?? 0}</strong>
    </article>
  );
}

function Overview({ data }) {
  const summary = data.analytics?.summary || {};
  return (
    <section className="page">
      <div className="page-head">
        <h2>Operations Overview</h2>
        <p>Live workload across client content, approvals, and sales-facing outreach.</p>
      </div>
      <div className="metrics-grid">
        <Metric label="Active clients" value={summary.active_clients} icon={Factory} />
        <Metric label="Queued posts" value={summary.queued_posts} icon={Clock} />
        <Metric label="Active prospects" value={summary.active_prospects} icon={Users} />
        <Metric label="Pending approvals" value={summary.pending_approvals} icon={CheckCircle2} />
      </div>
      <div className="split">
        <section className="panel">
          <h3>Prospect Pipeline</h3>
          <div className="bar-list">
            {(data.analytics?.prospectPipeline || []).map((item) => <div key={item.status}><span>{item.status}</span><strong>{item.count}</strong></div>)}
          </div>
        </section>
        <section className="panel">
          <h3>Channel Events</h3>
          <div className="bar-list">
            {(data.analytics?.channelMetrics || []).map((item) => <div key={`${item.channel}-${item.event_type}`}><span>{item.channel} / {item.event_type}</span><strong>{item.value}</strong></div>)}
          </div>
        </section>
      </div>
    </section>
  );
}

function Clients({ data, refresh }) {
  const [form, setForm] = useState({ name: '', industry: 'contractors', brand_voice: 'professional' });

  async function create(event) {
    event.preventDefault();
    await api('/api/clients', { method: 'POST', body: { ...form, brand_colors: ['#164e63', '#f97316'] } });
    setForm({ name: '', industry: 'contractors', brand_voice: 'professional' });
    refresh();
  }

  return (
    <section className="page">
      <div className="page-head"><h2>Client Onboarding</h2><p>Manage Instagram Business accounts and LinkedIn organization profiles per client.</p></div>
      <form className="inline-form" onSubmit={create}>
        <input placeholder="Client name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
          <option>contractors</option><option>restaurants</option><option>healthcare</option><option>enterprise</option>
        </select>
        <input placeholder="Brand voice" value={form.brand_voice} onChange={(e) => setForm({ ...form, brand_voice: e.target.value })} />
        <button className="primary"><Plus size={16} /> Add client</button>
      </form>
      <div className="table">
        <div className="row head"><span>Client</span><span>Industry</span><span>Posts</span><span>Prospects</span><span>Status</span></div>
        {data.clients.map((client) => <div className="row" key={client.id}><span>{client.name}</span><span>{client.industry}</span><span>{client.post_count}</span><span>{client.prospect_count}</span><span>{client.status}</span></div>)}
      </div>
    </section>
  );
}

function Calendar({ data, refresh }) {
  const [form, setForm] = useState({ client_id: '', template_id: '', caption: '', media_url: '', scheduled_at: new Date(Date.now() + 3600000).toISOString().slice(0, 16) });
  const instagramTemplates = data.templates.filter((template) => template.channel === 'instagram');

  async function create(event) {
    event.preventDefault();
    await api('/api/posts', { method: 'POST', body: { ...form, scheduled_at: new Date(form.scheduled_at).toISOString(), template_id: form.template_id || null, channel: 'instagram', status: 'pending_approval' } });
    refresh();
  }

  return (
    <section className="page">
      <div className="page-head"><h2>Content Calendar</h2><p>Schedule image and caption posts with approval controls before publishing.</p></div>
      <form className="editor-grid" onSubmit={create}>
        <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} required>
          <option value="">Select client</option>{data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={form.template_id} onChange={(e) => setForm({ ...form, template_id: e.target.value })}>
          <option value="">No template</option>{instagramTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
        <input placeholder="Image URL" value={form.media_url} onChange={(e) => setForm({ ...form, media_url: e.target.value })} />
        <textarea placeholder="Caption or leave blank to render template" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} />
        <button className="primary"><CalendarDays size={16} /> Queue post</button>
      </form>
      <div className="cards">
        {data.posts.map((post) => <article key={post.id} className="card"><strong>{post.client_name}</strong><p>{post.caption}</p><small>{new Date(post.scheduled_at).toLocaleString()} / {post.status}</small></article>)}
      </div>
    </section>
  );
}

function Templates({ data }) {
  return (
    <section className="page">
      <div className="page-head"><h2>Template Library</h2><p>Industry-specific creative patterns for contractors, restaurants, healthcare, and B2B outreach.</p></div>
      <div className="cards">
        {data.templates.map((template) => <article className="card" key={template.id}><strong>{template.name}</strong><small>{template.industry} / {template.channel} / {template.format}</small><p>{template.caption_template}</p></article>)}
      </div>
    </section>
  );
}

function Approvals({ data, refresh }) {
  async function review(id, status) {
    await api(`/api/approvals/${id}/review`, { method: 'POST', body: { status } });
    refresh();
  }

  return (
    <section className="page">
      <div className="page-head"><h2>Approval Workflow</h2><p>Review queued content and outreach actions before they become scheduled work.</p></div>
      <div className="cards">
        {data.approvals.map((approval) => <article className="card action-card" key={approval.id}><strong>{approval.entity_type}</strong><p>{approval.post?.caption || approval.status}</p><small>{approval.status}</small><div><button onClick={() => review(approval.id, 'approved')}>Approve</button><button onClick={() => review(approval.id, 'rejected')}>Reject</button></div></article>)}
      </div>
    </section>
  );
}

function Prospects({ data, refresh }) {
  const [form, setForm] = useState({ full_name: '', company: '', title: '', industry: 'contractors', role_category: 'owner', linkedin_url: '' });

  async function create(event) {
    event.preventDefault();
    await api('/api/prospects', { method: 'POST', body: form });
    setForm({ full_name: '', company: '', title: '', industry: 'contractors', role_category: 'owner', linkedin_url: '' });
    refresh();
  }

  return (
    <section className="page">
      <div className="page-head"><h2>LinkedIn Prospects</h2><p>Import opted-in prospects, score fit, and prepare compliant handoff into outreach sequences.</p></div>
      <form className="inline-form" onSubmit={create}>
        <input placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        <input placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
        <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <button className="primary"><Plus size={16} /> Add prospect</button>
      </form>
      <div className="table">
        <div className="row head"><span>Name</span><span>Company</span><span>Title</span><span>Score</span><span>Status</span></div>
        {data.prospects.map((p) => <div className="row" key={p.id}><span>{p.full_name}</span><span>{p.company}</span><span>{p.title}</span><span>{p.score}</span><span>{p.status}</span></div>)}
      </div>
    </section>
  );
}

function Outreach({ data, refresh }) {
  const [selected, setSelected] = useState({ prospect_id: '', sequence_id: '' });
  const activeSequence = data.sequences[0];

  async function start(event) {
    event.preventDefault();
    await api('/api/outreach/start', { method: 'POST', body: { prospect_id: selected.prospect_id, sequence_id: selected.sequence_id || activeSequence?.id } });
    refresh();
  }

  return (
    <section className="page">
      <div className="page-head"><h2>Conversation Management</h2><p>Queue personalized LinkedIn touch points for approved API or manual execution.</p></div>
      <form className="inline-form" onSubmit={start}>
        <select value={selected.prospect_id} onChange={(e) => setSelected({ ...selected, prospect_id: e.target.value })} required>
          <option value="">Select prospect</option>{data.prospects.map((p) => <option key={p.id} value={p.id}>{p.full_name} / {p.company}</option>)}
        </select>
        <select value={selected.sequence_id} onChange={(e) => setSelected({ ...selected, sequence_id: e.target.value })}>
          {data.sequences.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className="primary"><Send size={16} /> Start sequence</button>
      </form>
      <div className="cards">
        {data.conversations.map((conversation) => <article className="card" key={conversation.id}><strong>{conversation.prospect.full_name}</strong><small>{conversation.status} / step {conversation.current_step}</small>{conversation.messages.map((m) => <p key={m.id}>{m.body}</p>)}</article>)}
      </div>
    </section>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [active, setActive] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ clients: [], templates: [], posts: [], approvals: [], prospects: [], sequences: [], conversations: [], analytics: null });

  async function load() {
    setLoading(true);
    const [clients, templates, posts, approvals, prospects, outreach, conversations, analytics] = await Promise.all([
      api('/api/clients'), api('/api/templates'), api('/api/posts'), api('/api/approvals'), api('/api/prospects'), api('/api/outreach/sequences'), api('/api/outreach/conversations'), api('/api/analytics/dashboard')
    ]);
    setData({ clients: clients.clients, templates: templates.templates, posts: posts.posts, approvals: approvals.approvals, prospects: prospects.prospects, sequences: outreach.sequences, steps: outreach.steps, conversations: conversations.conversations, analytics });
    setLoading(false);
  }

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return setLoading(false);
    api('/api/auth/me').then((res) => { setUser(res.user); return load(); }).catch(() => setLoading(false));
  }, []);

  const page = useMemo(() => {
    const props = { data, refresh: load };
    return { overview: <Overview {...props} />, clients: <Clients {...props} />, calendar: <Calendar {...props} />, templates: <Templates {...props} />, approvals: <Approvals {...props} />, prospects: <Prospects {...props} />, outreach: <Outreach {...props} /> }[active];
  }, [active, data]);

  if (!user && !loading) return <Login onLogin={(nextUser) => { setUser(nextUser); load(); }} />;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><strong>2FLY</strong><span>Automation</span></div>
        <nav>{nav.map(([id, Icon, label]) => <button key={id} className={active === id ? 'active' : ''} onClick={() => setActive(id)}><Icon size={18} /> {label}</button>)}</nav>
      </aside>
      <main className="content">{loading ? <div className="loader">Loading workspace...</div> : page}</main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
