import { useEffect, useState } from 'react';
import { Download, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, downloadCsv } from '../api';

export default function ContactsView({ user }) {
  const [contacts, setContacts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    job_title: '',
    status: 'lead',
    source: 'Website',
    company_id: '',
  });

  const canWrite = user.role !== 'viewer';

  async function loadData() {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (statusFilter) params.set('status', statusFilter);
    const [cList, compList] = await Promise.all([
      apiRequest(`/contacts?${params.toString()}`),
      apiRequest('/companies'),
    ]);
    setContacts(cList);
    setCompanies(compList);
  }

  useEffect(() => {
    loadData().catch((e) => setError(e.message));
  }, [search, statusFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/contacts', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          company_id: form.company_id ? Number(form.company_id) : null,
        }),
      });
      setShowAdd(false);
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        job_title: '',
        status: 'lead',
        source: 'Website',
        company_id: '',
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await apiRequest(`/contacts/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCsvUpload(e) {
    e.preventDefault();
    const file = e.target.csvFile.files[0];
    if (!file) return;
    setError('');
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiRequest('/contacts/import', { method: 'POST', body: fd });
      setImportResult(res);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search contacts..."
              className="pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
          >
            <option value="">All Statuses</option>
            <option value="lead">Lead</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadCsv('/contacts/export', 'contacts_export.csv')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {canWrite && (
            <>
              <button
                onClick={() => {
                  setImportResult(null);
                  setShowImport(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                Import CSV
              </button>
              <button
                onClick={() => setShowAdd(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Contact
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400 border-b border-slate-800">
              <th className="p-3.5 font-medium">Name</th>
              <th className="p-3.5 font-medium">Email</th>
              <th className="p-3.5 font-medium">Company</th>
              <th className="p-3.5 font-medium">Job Title</th>
              <th className="p-3.5 font-medium">Status</th>
              <th className="p-3.5 font-medium">Source</th>
              {canWrite && <th className="p-3.5 font-medium text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {contacts.map((c) => (
              <tr key={c.id} className="hover:bg-slate-800/30">
                <td className="p-3.5 font-medium text-white">
                  {c.first_name} {c.last_name}
                </td>
                <td className="p-3.5 text-slate-300">{c.email}</td>
                <td className="p-3.5 text-slate-300">{c.company_name || '—'}</td>
                <td className="p-3.5 text-slate-400">{c.job_title || '—'}</td>
                <td className="p-3.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      c.status === 'active'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : c.status === 'lead'
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="p-3.5 text-slate-400">{c.source || '—'}</td>
                {canWrite && (
                  <td className="p-3.5 text-right">
                    {(user.role !== 'sales_rep' || c.owner_id === user.id) && (
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="p-1.5 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300"
                        title="Delete contact"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-white">New Contact</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="First Name"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                required
                placeholder="Last Name"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <input
              type="email"
              required
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                placeholder="Job Title"
                value={form.job_title}
                onChange={(e) => setForm({ ...form, job_title: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="lead">Lead</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                value={form.company_id}
                onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="">No Company</option>
                {companies.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              Save Contact
            </button>
          </form>
        </div>
      )}

      {showImport && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Import Contacts via CSV</h3>
              <button type="button" onClick={() => setShowImport(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Required columns: <code className="text-indigo-300">first_name, last_name, email</code>.
              Optional: <code className="text-indigo-300">phone, job_title, status, source, company</code>.
            </p>
            <form onSubmit={handleCsvUpload} className="space-y-3">
              <input
                type="file"
                name="csvFile"
                accept=".csv,text/csv"
                required
                className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                Upload &amp; Import
              </button>
            </form>
            {importResult && (
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
                <div className="text-emerald-400 font-semibold">
                  Created: {importResult.created} · Skipped: {importResult.skipped}
                </div>
                {importResult.errors.map((err, i) => (
                  <div key={i} className="text-amber-300">
                    {err}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
