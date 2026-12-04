import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, downloadCsv } from '../api';

export default function ReportsView() {
  const [stage, setStage] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (stage) params.set('stage', stage);
    apiRequest(`/analytics/reports?${params.toString()}`)
      .then(setReport)
      .catch((e) => setError(e.message));
  }, [stage]);

  const exportPath = stage
    ? `/analytics/reports/export?stage=${encodeURIComponent(stage)}`
    : '/analytics/reports/export';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
          >
            <option value="">All Pipeline Stages</option>
            <option value="qualified">Qualified</option>
            <option value="proposal">Proposal</option>
            <option value="negotiation">Negotiation</option>
            <option value="closed_won">Closed Won</option>
            <option value="closed_lost">Closed Lost</option>
          </select>
        </div>
        <button
          onClick={() => downloadCsv(exportPath, 'pipeline_report.csv')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
        >
          <Download className="w-3.5 h-3.5" />
          Download Report CSV
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/15 text-xs text-rose-300">{error}</div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Matching Deals</div>
              <div className="text-xl font-bold text-white mt-1">{report.summary.count}</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Total Value</div>
              <div className="text-xl font-bold text-white mt-1">
                ${report.summary.total_value.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Weighted Forecast</div>
              <div className="text-xl font-bold text-emerald-400 mt-1">
                ${report.summary.weighted_value.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-xs text-slate-400">Avg. Deal Size</div>
              <div className="text-xl font-bold text-white mt-1">
                ${report.summary.average_deal_size.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800">
                  <th className="p-3.5 font-medium">Deal</th>
                  <th className="p-3.5 font-medium">Stage</th>
                  <th className="p-3.5 font-medium">Value</th>
                  <th className="p-3.5 font-medium">Probability</th>
                  <th className="p-3.5 font-medium">Company</th>
                  <th className="p-3.5 font-medium">Owner</th>
                  <th className="p-3.5 font-medium">Expected Close</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {report.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3.5 font-medium text-white">{r.title}</td>
                    <td className="p-3.5 text-slate-300 capitalize">{r.stage.replace('_', ' ')}</td>
                    <td className="p-3.5 text-emerald-400 font-semibold">
                      ${r.value.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-slate-300">{r.probability}%</td>
                    <td className="p-3.5 text-slate-300">{r.company_name || '—'}</td>
                    <td className="p-3.5 text-slate-300">{r.owner_name || '—'}</td>
                    <td className="p-3.5 text-slate-400">{r.expected_close_date || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
