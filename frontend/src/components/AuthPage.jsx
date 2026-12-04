import { useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest, setToken } from '../api';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@pulsecrm.local', role: 'Full access + User Admin' },
  { label: 'Sales Manager', email: 'manager@pulsecrm.local', role: 'Team pipeline & CSV' },
  { label: 'Sales Rep', email: 'rep@pulsecrm.local', role: 'Own records & CSV' },
  { label: 'Viewer', email: 'viewer@pulsecrm.local', role: 'Read-only analytics' },
];

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('admin@pulsecrm.local');
  const [password, setPassword] = useState('DemoPass123!');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : { email, password, full_name: fullName };
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setToken(data.access_token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-8 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-300 text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              PulseCRM Platform
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Revenue Intelligence &amp; Customer Pipeline
            </h1>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Manage contacts, companies, Kanban deals, analytics, and CSV reports with strict Role-Based Access Control.
            </p>
          </div>

          <div className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              Quick-Fill Demo Roles
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setEmail(acc.email);
                    setPassword('DemoPass123!');
                  }}
                  className="text-left p-2.5 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 transition"
                >
                  <div className="text-xs font-semibold text-white">{acc.label}</div>
                  <div className="text-[11px] text-slate-400 truncate">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-8 flex flex-col justify-center">
          <div className="flex gap-4 mb-6 border-b border-slate-800 pb-3">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`text-sm font-semibold pb-1 ${
                mode === 'login' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`text-sm font-semibold pb-1 ${
                mode === 'register' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                  placeholder="Jane Doe"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold text-white transition"
            >
              {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to PulseCRM' : 'Register'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
