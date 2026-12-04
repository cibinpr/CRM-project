import { useEffect, useState } from 'react';
import {
  BarChart3,
  Building2,
  CheckSquare,
  FileSpreadsheet,
  Kanban,
  LayoutDashboard,
  LogOut,
  Shield,
  Users,
} from 'lucide-react';
import { apiRequest, getToken, setToken } from './api';
import AuthPage from './components/AuthPage';
import DashboardView from './components/DashboardView';
import ContactsView from './components/ContactsView';
import PipelineView from './components/PipelineView';
import ReportsView from './components/ReportsView';
import AdminUsersView from './components/AdminUsersView';

function CompaniesSimple({ user }) {
  const [companies, setCompanies] = useState([]);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const canWrite = user.role !== 'viewer';

  const load = () => apiRequest('/companies').then(setCompanies);
  useEffect(() => {
    load();
  }, []);

  async function addCompany(e) {
    e.preventDefault();
    await apiRequest('/companies', {
      method: 'POST',
      body: JSON.stringify({ name, industry }),
    });
    setName('');
    setIndustry('');
    load();
  }

  return (
    <div className="space-y-4">
      {canWrite && (
        <form onSubmit={addCompany} className="flex flex-wrap gap-2">
          <input
            required
            placeholder="Company name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
          />
          <input
            placeholder="Industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            Add Company
          </button>
        </form>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {companies.map((c) => (
          <div key={c.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
            <div className="text-sm font-semibold text-white">{c.name}</div>
            <div className="text-xs text-indigo-300">{c.industry || 'General'}</div>
            <div className="text-xs text-slate-400">{c.address || 'Remote'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivitiesSimple({ user }) {
  const [items, setItems] = useState([]);
  const [subject, setSubject] = useState('');
  const canWrite = user.role !== 'viewer';

  const load = () => apiRequest('/activities').then(setItems);
  useEffect(() => {
    load();
  }, []);

  async function addTask(e) {
    e.preventDefault();
    await apiRequest('/activities', {
      method: 'POST',
      body: JSON.stringify({ type: 'task', subject }),
    });
    setSubject('');
    load();
  }

  async function toggle(item) {
    if (!canWrite) return;
    await apiRequest(`/activities/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: !item.completed }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      {canWrite && (
        <form onSubmit={addTask} className="flex gap-2">
          <input
            required
            placeholder="Add follow-up task or call..."
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="flex-1 max-w-md px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            Add Task
          </button>
        </form>
      )}
      <div className="space-y-2">
        {items.map((a) => (
          <div
            key={a.id}
            onClick={() => toggle(a)}
            className={`p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between ${
              canWrite ? 'cursor-pointer hover:border-slate-700' : ''
            }`}
          >
            <div>
              <div className={`text-xs font-medium ${a.completed ? 'line-through text-slate-500' : 'text-white'}`}>
                {a.subject}
              </div>
              <div className="text-[11px] text-slate-400">
                {a.type.toUpperCase()} · {a.owner_name || 'Team'}
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] ${
                a.completed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {a.completed ? 'Done' : 'Open'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('dashboard');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    apiRequest('/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        Loading PulseCRM...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuth={setUser} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Analytics', icon: LayoutDashboard },
    { id: 'contacts', label: 'Contacts & CSV', icon: Users },
    { id: 'pipeline', label: 'Sales Pipeline', icon: Kanban },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'activities', label: 'Activities', icon: CheckSquare },
    { id: 'reports', label: 'Reports & Export', icon: FileSpreadsheet },
  ];

  if (user.role === 'admin' || user.role === 'sales_manager') {
    navItems.push({ id: 'users', label: 'Team & RBAC', icon: Shield });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <aside className="w-60 bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2 px-2 py-2 mb-6">
            <BarChart3 className="w-6 h-6 text-indigo-400" />
            <span className="text-base font-bold text-white tracking-tight">PulseCRM</span>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
            <div className="text-[11px] text-indigo-300 uppercase tracking-wider mt-0.5">
              {user.role.replace('_', ' ')}
            </div>
          </div>
          <button
            onClick={() => {
              setToken(null);
              setUser(null);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-slate-800 hover:text-rose-300 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 overflow-y-auto">
        <header className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">
            {navItems.find((n) => n.id === tab)?.label}
          </h1>
          <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] text-slate-300">
            Role: <strong className="text-indigo-300">{user.role}</strong>
          </span>
        </header>

        {tab === 'dashboard' && <DashboardView />}
        {tab === 'contacts' && <ContactsView user={user} />}
        {tab === 'pipeline' && <PipelineView user={user} />}
        {tab === 'companies' && <CompaniesSimple user={user} />}
        {tab === 'activities' && <ActivitiesSimple user={user} />}
        {tab === 'reports' && <ReportsView />}
        {tab === 'users' && <AdminUsersView currentUser={user} />}
      </main>
    </div>
  );
}
