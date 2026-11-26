import { useEffect, useMemo, useState } from 'react'
import {
  FLAG_META,
  PERSONAS,
  useFlags,
  type FlagName,
  type Persona,
} from './flags'

type Status = 'todo' | 'doing' | 'done'
type Priority = 'low' | 'medium' | 'high'

interface Task {
  id: string
  title: string
  status: Status
  priority: Priority
  tag: string
  createdAt: number
}

const TASKS_KEY = 'focusflow.tasks.v1'

const SEED_TASKS: Task[] = [
  { id: 't1', title: 'Design the new onboarding flow', status: 'doing', priority: 'high', tag: 'Design', createdAt: Date.now() - 86400000 * 3 },
  { id: 't2', title: 'Ship kanban board to 10% of users', status: 'todo', priority: 'high', tag: 'Product', createdAt: Date.now() - 86400000 * 2 },
  { id: 't3', title: 'Write launch announcement', status: 'todo', priority: 'medium', tag: 'Marketing', createdAt: Date.now() - 86400000 },
  { id: 't4', title: 'Fix signup funnel drop-off', status: 'doing', priority: 'medium', tag: 'Growth', createdAt: Date.now() - 3600000 * 5 },
  { id: 't5', title: 'Review beta analytics feedback', status: 'done', priority: 'low', tag: 'Product', createdAt: Date.now() - 86400000 * 4 },
  { id: 't6', title: 'Prepare demo video script', status: 'done', priority: 'medium', tag: 'Marketing', createdAt: Date.now() - 86400000 * 2 },
]

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY)
    if (!raw) return SEED_TASKS
    const parsed = JSON.parse(raw) as Task[]
    return Array.isArray(parsed) ? parsed : SEED_TASKS
  } catch {
    return SEED_TASKS
  }
}

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="ffg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c5cff" />
          <stop offset="100%" stopColor="#2ea8ff" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#ffg)" />
      <path d="M14 12v24" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M14 13h16l-4.5 6L30 25H14" fill="#fff" opacity="0.95" />
      <circle cx="33" cy="33" r="3.2" fill="#fff" />
    </svg>
  )
}

function Onboarding({ variant, onAddFirst }: { variant: string; onAddFirst: () => void }) {
  if (variant === 'b') {
    return (
      <section className="hero hero-b">
        <div className="hero-badge">Variant B · bold</div>
        <h1>Ship your day. Zero chaos.</h1>
        <p>FocusFlow turns a messy task list into a calm, flag-controlled workspace.</p>
        <div className="hero-actions">
          <button className="btn btn-primary" onClick={onAddFirst}>Start free — no card needed</button>
          <span className="hero-stat">✓ 2-minute setup</span>
          <span className="hero-stat">✓ Live feature flags</span>
          <span className="hero-stat">✓ Kill switch built in</span>
        </div>
      </section>
    )
  }
  return (
    <section className="hero hero-a">
      <div className="hero-badge">Variant A · classic</div>
      <h1>Welcome to FocusFlow</h1>
      <p>Plan your day in minutes. Add tasks, move them across the board, and watch progress build up.</p>
      <div className="hero-actions">
        <button className="btn btn-primary" onClick={onAddFirst}>Add your first task</button>
      </div>
    </section>
  )
}

function AnalyticsPanel({ tasks }: { tasks: Task[] }) {
  const stats = useMemo(() => {
    const byStatus = { todo: 0, doing: 0, done: 0 }
    const byTag = new Map<string, number>()
    for (const t of tasks) {
      byStatus[t.status]++
      byTag.set(t.tag, (byTag.get(t.tag) ?? 0) + 1)
    }
    const total = tasks.length || 1
    return {
      byStatus,
      completion: Math.round((byStatus.done / total) * 100),
      tags: [...byTag.entries()].sort((a, b) => b[1] - a[1]),
      maxTag: Math.max(1, ...byTag.values()),
    }
  }, [tasks])

  return (
    <section className="card analytics">
      <div className="card-head">
        <h2>Beta analytics</h2>
        <span className="chip chip-beta">beta_analytics</span>
      </div>
      <div className="stat-grid">
        <div className="stat"><strong>{tasks.length}</strong><span>Total tasks</span></div>
        <div className="stat"><strong>{stats.completion}%</strong><span>Completion</span></div>
        <div className="stat"><strong>{stats.byStatus.doing}</strong><span>In progress</span></div>
        <div className="stat"><strong>{stats.byStatus.done}</strong><span>Done</span></div>
      </div>
      <div className="bars">
        {stats.tags.map(([tag, count]) => (
          <div className="bar-row" key={tag}>
            <span className="bar-label">{tag}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(count / stats.maxTag) * 100}%` }} />
            </div>
            <span className="bar-count">{count}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function FlagLab() {
  const { flags, live, persona, setPersona, setLocalFlag, resetLocalFlags } = useFlags()
  const names = Object.keys(FLAG_META) as FlagName[]

  return (
    <section className="card flaglab">
      <div className="card-head">
        <h2>Flag Lab</h2>
        <span className={`chip ${live ? 'chip-live' : 'chip-local'}`}>
          {live ? 'Flagsmith live' : 'Local fallback'}
        </span>
      </div>

      <label className="field-label" htmlFor="persona">Acting as (identity + traits)</label>
      <select
        id="persona"
        className="input"
        value={persona.id}
        onChange={(e) => {
          const p = PERSONAS.find((x) => x.id === e.target.value) as Persona
          setPersona(p)
        }}
      >
        {PERSONAS.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      <p className="hint">{persona.description}. In live mode this calls Flagsmith identify() with traits, so segment targeting applies.</p>

      <div className="flag-list">
        {names.map((name) => {
          const meta = FLAG_META[name]
          const value = flags[name]
          return (
            <div className="flag-row" key={name}>
              <div className="flag-info">
                <code>{name}</code>
                <span>{meta.hint}</span>
              </div>
              {meta.kind === 'boolean' ? (
                <button
                  className={`toggle ${value ? 'on' : ''}`}
                  disabled={live}
                  title={live ? 'Controlled from the Flagsmith dashboard' : 'Toggle local flag'}
                  onClick={() => setLocalFlag(name, !value)}
                  aria-pressed={Boolean(value)}
                >
                  <span className="toggle-dot" />
                </button>
              ) : name === 'onboarding_variant' ? (
                <div className="segmented">
                  {['a', 'b'].map((v) => (
                    <button
                      key={v}
                      className={value === v ? 'active' : ''}
                      disabled={live}
                      onClick={() => setLocalFlag(name, v)}
                    >
                      {v.toUpperCase()}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  className="input input-small"
                  value={String(value)}
                  disabled={live}
                  placeholder="(empty = hidden)"
                  onChange={(e) => setLocalFlag(name, e.target.value)}
                />
              )}
            </div>
          )
        })}
      </div>

      {live ? (
        <p className="hint">Flags are read from Flagsmith and polled every 5s. Flip a flag in the Flagsmith dashboard and watch this app change without a redeploy.</p>
      ) : (
        <>
          <p className="hint">No Flagsmith environment ID configured, so flags run from a local store. Set VITE_FLAGSMITH_ENVIRONMENT_ID to go live.</p>
          <button className="btn btn-ghost" onClick={resetLocalFlags}>Reset flags to defaults</button>
        </>
      )}
    </section>
  )
}

export default function App() {
  const { flags, ready } = useFlags()
  const [tasks, setTasks] = useState<Task[]>(loadTasks)
  const [draft, setDraft] = useState('')
  const [draftTag, setDraftTag] = useState('General')
  const [draftPriority, setDraftPriority] = useState<Priority>('medium')

  useEffect(() => {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    document.documentElement.dataset.theme = flags.dark_mode ? 'dark' : 'light'
  }, [flags.dark_mode])

  const maintenance = flags.maintenance_mode

  function addTask(title?: string) {
    const text = (title ?? draft).trim()
    if (!text || maintenance) return
    setTasks((prev) => [
      {
        id: `t${Date.now()}`,
        title: text,
        status: 'todo',
        priority: draftPriority,
        tag: draftTag || 'General',
        createdAt: Date.now(),
      },
      ...prev,
    ])
    setDraft('')
  }

  function cycleStatus(task: Task) {
    if (maintenance) return
    const next: Status = task.status === 'todo' ? 'doing' : task.status === 'doing' ? 'done' : 'todo'
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)))
  }

  function removeTask(id: string) {
    if (maintenance) return
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const columns: { key: Status; label: string }[] = [
    { key: 'todo', label: 'To do' },
    { key: 'doing', label: 'In progress' },
    { key: 'done', label: 'Done' },
  ]

  function TaskCard({ task }: { task: Task }) {
    return (
      <article className="task">
        <button className="task-main" onClick={() => cycleStatus(task)} title="Click to move to next status">
          <span className={`task-title ${task.status === 'done' ? 'done' : ''}`}>{task.title}</span>
          <span className="task-meta">
            <span className={`prio prio-${task.priority}`}>{task.priority}</span>
            <span className="tag">{task.tag}</span>
            <span className="status">{task.status}</span>
          </span>
        </button>
        <button className="task-x" onClick={() => removeTask(task.id)} aria-label="Delete task">×</button>
      </article>
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Logo />
          <div>
            <strong>FocusFlow</strong>
            <span>Toggle Wars build · Flagsmith inside</span>
          </div>
        </div>
        <span className="theme-indicator">{flags.dark_mode ? 'Dark theme' : 'Light theme'} · flag-driven</span>
      </header>

      {flags.announcement_banner.trim() && (
        <div className="banner banner-info" role="status">{flags.announcement_banner}</div>
      )}
      {maintenance && (
        <div className="banner banner-warn" role="alert">
          Maintenance mode is ON (kill switch). Writes are paused — flip <code>maintenance_mode</code> off to resume.
        </div>
      )}

      <main className="layout">
        <div className="main-col">
          <Onboarding variant={flags.onboarding_variant} onAddFirst={() => addTask('My first FocusFlow task')} />

          <section className="card">
            <div className="card-head">
              <h2>{flags.kanban_board ? 'Board' : 'Tasks'}</h2>
              <span className="chip">{flags.kanban_board ? 'kanban_board ON' : 'kanban_board OFF · list view'}</span>
            </div>

            <form
              className="add-form"
              onSubmit={(e) => {
                e.preventDefault()
                addTask()
              }}
            >
              <input
                className="input grow"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Add a task…"
                disabled={maintenance}
              />
              <input
                className="input input-tag"
                value={draftTag}
                onChange={(e) => setDraftTag(e.target.value)}
                placeholder="Tag"
                disabled={maintenance}
              />
              <select
                className="input"
                value={draftPriority}
                onChange={(e) => setDraftPriority(e.target.value as Priority)}
                disabled={maintenance}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <button className="btn btn-primary" type="submit" disabled={maintenance}>Add</button>
            </form>

            {!ready ? (
              <p className="hint">Loading flags…</p>
            ) : flags.kanban_board ? (
              <div className="kanban">
                {columns.map((col) => (
                  <div className="kanban-col" key={col.key}>
                    <h3>{col.label} <span>{tasks.filter((t) => t.status === col.key).length}</span></h3>
                    {tasks.filter((t) => t.status === col.key).map((t) => <TaskCard key={t.id} task={t} />)}
                    {tasks.every((t) => t.status !== col.key) && <p className="empty">Nothing here</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="task-list">
                {tasks.map((t) => <TaskCard key={t.id} task={t} />)}
                {tasks.length === 0 && <p className="empty">No tasks yet. Add one above.</p>}
              </div>
            )}
            <p className="hint">Click a task to move it forward: to do → in progress → done.</p>
          </section>

          {flags.beta_analytics && <AnalyticsPanel tasks={tasks} />}
        </div>

        <aside className="side-col">
          <FlagLab />
          <section className="card">
            <div className="card-head"><h2>How the flags map</h2></div>
            <ul className="map-list">
              <li><code>dark_mode</code> — instant theme rollout / rollback</li>
              <li><code>kanban_board</code> — percentage rollout of the new board</li>
              <li><code>beta_analytics</code> — segment-gated beta (beta_tester trait)</li>
              <li><code>maintenance_mode</code> — emergency kill switch</li>
              <li><code>onboarding_variant</code> — multivariate A/B test</li>
              <li><code>announcement_banner</code> — remote-config text, no deploy</li>
            </ul>
          </section>
        </aside>
      </main>

      <footer className="footer">
        FocusFlow · built for WeMakeDevs Toggle Wars · feature flags by Flagsmith
      </footer>
    </div>
  )
}
