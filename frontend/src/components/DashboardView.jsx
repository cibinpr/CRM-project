import { useEffect, useState } from 'react';
import { DollarSign, TrendingUp, Users, Award, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../api';

const STAGE_LABELS = {
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
};

const STAGE_COLORS = {
  qualified: 'bg-sky-500',
  proposal: 'bg-indigo-500',
  negotiation: 'bg-amber-500',
  closed_won: 'bg-emerald-500',
  closed_lost: 'bg-rose-500',
};

export default function DashboardView() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/analytics/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) {
    return <div className="p-4 rounded-lg bg-rose-500/15 text-rose-300 text-sm">{error}</div>;
  }
  if (!data) {
    return <div className="text-slate-400 text-sm">Loading dashboard analytics...</div>;
  }

  const { kpis, stage_breakdown, leaderboard, contact_sources, recent_activities } = data;
  const maxStageVal = Math.max(...stage_breakdown.map((s) => s.total_value), 1);

  const cards = [
    {
      label: 'Open Pipeline Value',
      value: `$${kpis.pipeline_value.toLocaleString()}`,
      sub: `Weighted: $${kpis.weighted_pipeline.toLocaleString()}`,
      icon: TrendingUp,
      accent: 'text-indigo-400 bg-indigo-500/10',
    },
    {
      label: 'Closed-Won Revenue',
      value: `$${kpis.won_revenue.toLocaleString()}`,
      sub: `${kpis.total_deals} total deals`,
      icon: DollarSign,
      accent: 'text-emerald-400 bg-emerald-500/10',
    },
    {
      label: 'Win Rate',
      value: `${kpis.win_rate}%`,
      sub: 'Closed won vs. lost',
      icon: Award,
      accent: 'text-amber-400 bg-amber-500/10',
    },
    {
      label: 'Contacts & Accounts',
      value: kpis.total_contacts,
      sub: `${kpis.active_contacts} active · ${kpis.total_companies} companies`,
      icon: Users,
      accent: 'text-sky-400 bg-sky-500/10',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="p-5 rounded-xl bg-slate-900 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{c.label}</span>
                <div className={`p-2 rounded-lg ${c.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-white">{c.value}</div>
              <div className="mt-1 text-xs text-slate-400">{c.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-xl bg-slate-900 border border-slate-800">
          <h3 className="text-sm font-semibold text-white mb-4">Pipeline Stage Breakdown</h3>
          <div className="space-y-3.5">
            {stage_breakdown.map((s) => {
              const pct = Math.max((s.total_value / maxStageVal) * 100, 4);
              return (
                <div key={s.stage}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-200">
                      {STAGE_LABELS[s.stage] || s.stage} ({s.count})
                    </span>
                    <span className="text-slate-400">${s.total_value.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${STAGE_COLORS[s.stage] || 'bg-indigo-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <h3 className="text-sm font-semibold text-white mb-4">Lead Sources</h3>
          <div className="space-y-2.5">
            {contact_sources.map((src) => (
              <div
                key={src.source}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80"
              >
                <span className="text-xs font-medium text-slate-300">{src.source}</span>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 text-xs font-semibold">
                  {src.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <h3 className="text-sm font-semibold text-white mb-4">Sales Rep Leaderboard</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-800">
                  <th className="pb-2 font-medium">Rep</th>
                  <th className="pb-2 font-medium">Deals</th>
                  <th className="pb-2 font-medium">Won Revenue</th>
                  <th className="pb-2 font-medium">Open Pipeline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {leaderboard.map((row) => (
                  <tr key={row.owner_name}>
                    <td className="py-2.5 font-medium text-white">{row.owner_name}</td>
                    <td className="py-2.5 text-slate-300">{row.deals_count}</td>
                    <td className="py-2.5 text-emerald-400 font-semibold">
                      ${row.won_value.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-slate-300">
                      ${row.pipeline_value.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
          <h3 className="text-sm font-semibold text-white mb-4">Recent Activities</h3>
          <div className="space-y-2.5">
            {recent_activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80"
              >
                <div className="flex items-start gap-2.5">
                  {act.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <div className="text-xs font-medium text-white">{act.subject}</div>
                    <div className="text-[11px] text-slate-400">
                      {act.type.toUpperCase()} · {act.owner_name || 'Team'}
                    </div>
                  </div>
                </div>
                {act.due_date && (
                  <span className="text-[11px] text-slate-400 shrink-0">{act.due_date}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
