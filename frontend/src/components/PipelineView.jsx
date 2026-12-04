import { useEffect, useState } from 'react';
import { ArrowRight, Download, Plus, Trash2, X } from 'lucide-react';
import { apiRequest, downloadCsv } from '../api';

const STAGES = [
  { key: 'qualified', label: 'Qualified', prob: 25 },
  { key: 'proposal', label: 'Proposal', prob: 50 },
  { key: 'negotiation', label: 'Negotiation', prob: 75 },
  { key: 'closed_won', label: 'Closed Won', prob: 100 },
  { key: 'closed_lost', label: 'Closed Lost', prob: 0 },
];

export default function PipelineView({ user }) {
  const [deals, setDeals] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    value: '',
    stage: 'qualified',
    probability: 25,
    expected_close_date: '',
    company_id: '',
  });

  const canWrite = user.role !== 'viewer';

  async function loadDeals() {
    const [dList, cList] = await Promise.all([apiRequest('/deals'), apiRequest('/companies')]);
    setDeals(dList);
    setCompanies(cList);
  }

  useEffect(() => {
    loadDeals().catch((e) => setError(e.message));
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/deals', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          value: Number(form.value) || 0,
          probability: Number(form.probability) || 0,
          company_id: form.company_id ? Number(form.company_id) : null,
        }),
      });
      setShowAdd(false);
      setForm({
        title: '',
        value: '',
        stage: 'qualified',
        probability: 25,
        expected_close_date: '',
        company_id: '',
      });
      await loadDeals();
    } catch (err) {
      setError(err.message);
    }
  }

  async function moveStage(deal, nextStage) {
    setError('');
    const stageMeta = STAGES.find((s) => s.key === nextStage);
    try {
      await apiRequest(`/deals/${deal.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          stage: nextStage,
          probability: stageMeta ? stageMeta.prob : deal.probability,
        }),
      });
      await loadDeals();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError('');
    try {
      await apiRequest(`/deals/${id}`, { method: 'DELETE' });
      await loadDeals();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          Track opportunities across stages and advance deals through your sales funnel.
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadCsv('/deals/export', 'deals_export.csv')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {canWrite && (
            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              New Deal
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {STAGES.map((st, idx) => {
          const stageDeals = deals.filter((d) => d.stage === st.key);
          const total = stageDeals.reduce((sum, d) => sum + d.value, 0);
          const nextStage = STAGES[idx + 1]?.key;
          return (
            <div key={st.key} className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex flex-col">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-800">
                <div>
                  <div className="text-xs font-semibold text-white">{st.label}</div>
                  <div className="text-[11px] text-slate-400">
                    {stageDeals.length} deals · ${total.toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="space-y-2.5 flex-1">
                {stageDeals.map((d) => {
                  const canModify =
                    canWrite && (user.role !== 'sales_rep' || d.owner_id === user.id);
                  return (
                    <div
                      key={d.id}
                      className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-white">{d.title}</div>
                      <div className="text-xs font-bold text-emerald-400">
                        ${d.value.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {d.company_name || 'No company'} · {d.probability}%
                      </div>
                      <div className="text-[11px] text-slate-500">Owner: {d.owner_name}</div>
                      {canModify && (
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/70">
                          {nextStage && st.key !== 'closed_won' ? (
                            <button
                              onClick={() => moveStage(d, nextStage)}
                              className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300"
                            >
                              Advance <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <span />
                          )}
                          <button
                            onClick={() => handleDelete(d.id)}
                            className="text-slate-500 hover:text-rose-400"
                            title="Delete deal"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-white">New Deal</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Deal Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                required
                placeholder="Value ($)"
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={form.expected_close_date}
                onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <select
                value={form.company_id}
                onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="">No Company</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              Create Deal
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
