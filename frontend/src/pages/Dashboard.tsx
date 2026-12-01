import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCode2,
  GitBranch,
  Activity,
  ArrowUpRight,
  TrendingUp,
  RefreshCw,
  Clock,
  Layers,
  ChevronRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { api } from '../services/api';
import { DashboardSummary } from '../types';
import { DriftBadge } from '../components/DriftBadge';

const HEALTH_COLORS: Record<string, string> = {
  'Healthy': '#10B981',
  'Low Drift': '#06B6D4',
  'Moderate Drift': '#F59E0B',
  'High Drift': '#F97316',
  'Critical Drift': '#EF4444'
};

export const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = () => {
    setLoading(true);
    api.getDashboardSummary()
      .then(res => {
        setData(res);
        setError(null);
      })
      .catch(err => {
        setError('Failed to load dashboard metrics from backend. Ensure API is running.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-slate-400 text-sm font-mono">Fetching telemetry metrics from PromptGuard backend...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-xl bg-rose-950/30 border border-rose-800/50 text-rose-300">
        <h3 className="font-semibold text-base mb-1">Backend Connection Error</h3>
        <p className="text-sm text-rose-400 mb-4">{error}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-sm font-medium transition"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const pieData = Object.entries(data.health_distribution).map(([name, value]) => ({
    name,
    value
  }));

  const componentChartData = [
    { name: 'Semantic', score: data.component_averages.semantic, fill: '#6366F1' },
    { name: 'Lexical', score: data.component_averages.lexical, fill: '#06B6D4' },
    { name: 'Structural', score: data.component_averages.structural, fill: '#F59E0B' },
    { name: 'Behavioral', score: data.component_averages.behavioral, fill: '#EC4899' },
  ];

  return (
    <div className="space-y-8">
      {/* Page Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            Prompt Health & Drift Telemetry
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
              Live Observability
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time multi-signal monitoring across Lexical, Semantic, Structural, and Behavioral prompt evolution.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboard}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Telemetry
          </button>
          <Link
            to="/prompts"
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/20 transition"
          >
            Manage Prompts
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel glass-panel-hover p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Total Prompts</span>
            <FileCode2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">{data.total_prompts}</div>
          <div className="text-[11px] text-slate-500 mt-1">Monitored prompt pipelines</div>
        </div>

        <div className="glass-panel glass-panel-hover p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Versions</span>
            <GitBranch className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">{data.total_versions}</div>
          <div className="text-[11px] text-slate-500 mt-1">Immutable snapshots</div>
        </div>

        <div className="glass-panel glass-panel-hover p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">Average Drift</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">{data.average_drift}%</div>
          <div className="text-[11px] text-slate-500 mt-1">System-wide mean score</div>
        </div>

        <div className="glass-panel glass-panel-hover p-5 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium uppercase tracking-wider">System Health</span>
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-400">
            {data.average_drift <= 25 ? 'Optimal' : data.average_drift <= 60 ? 'Moderate' : 'Drifting'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Overall pipeline posture</div>
        </div>
      </div>

      {/* Primary Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Drift Over Time Chart */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-white">Prompt Drift Over Time</h2>
              <p className="text-xs text-slate-400">Sequential evaluation runs of prompt version shifts</p>
            </div>
            <span className="text-xs text-indigo-400 font-mono flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              Dynamic Timeline
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.drift_over_time}>
                <defs>
                  <linearGradient id="driftGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="timestamp" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                  labelStyle={{ color: '#94A3B8' }}
                />
                <Area type="monotone" dataKey="overall_score" name="Overall Drift" stroke="#818CF8" strokeWidth={2.5} fillOpacity={1} fill="url(#driftGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Health Distribution Donut */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Prompt Health Status</h2>
            <p className="text-xs text-slate-400 mb-4">Current severity breakdown across all prompts</p>
          </div>

          <div className="h-48 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={HEALTH_COLORS[entry.name] || '#94A3B8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-white">{data.total_prompts}</span>
              <span className="text-[10px] text-slate-400 uppercase">Prompts</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
            {pieData.map((p) => (
              <div key={p.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: HEALTH_COLORS[p.name] || '#94A3B8' }} />
                <span className="text-slate-300 text-[11px]">{p.name} ({p.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Component Breakdown & Modification Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Component Drift Averages */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Drift Component Signals</h2>
              <p className="text-xs text-slate-400">Mean contribution across the 4 core dimensions</p>
            </div>
            <Layers className="w-4 h-4 text-slate-500" />
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={componentChartData} layout="vertical">
                <XAxis type="number" domain={[0, 100]} stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={11} tickLine={false} width={80} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Most Changed Prompts */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Prompt Evolution Velocity</h2>
              <p className="text-xs text-slate-400">Prompts with the highest version iteration frequency</p>
            </div>
            <Clock className="w-4 h-4 text-slate-500" />
          </div>

          <div className="space-y-3">
            {data.frequently_changed_prompts.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800/50 flex items-center justify-center text-xs font-mono font-bold">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium text-slate-200">{p.name}</span>
                </div>
                <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                  {p.version_count} versions
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Drift Events & Alerts Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Drift Events */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Recent Drift Events</h2>
            <Link to="/prompts" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium">
              View All Prompts <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="pb-3 font-medium">Prompt</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Drift Score</th>
                  <th className="pb-3 font-medium">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {data.recent_drift_events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-800/30 transition">
                    <td className="py-3 font-medium text-white max-w-[160px] truncate">
                      <Link to={`/prompts/${evt.prompt_id}`} className="hover:text-indigo-400 transition">
                        {evt.prompt_name}
                      </Link>
                    </td>
                    <td className="py-3 text-slate-400">{evt.category}</td>
                    <td className="py-3 font-mono font-semibold">{evt.overall_score.toFixed(1)}%</td>
                    <td className="py-3">
                      <DriftBadge status={evt.status} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Frequently Evaluated Prompts */}
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Frequently Evaluated Prompts</h2>
            <Link to="/prompts" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium">
              Prompt Catalog <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {data.frequently_changed_prompts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No prompt evaluations registered yet.</p>
            ) : (
              data.frequently_changed_prompts.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800/50 flex items-center justify-center text-xs font-mono font-bold">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-medium text-slate-200">{p.name}</span>
                  </div>
                  <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                    {p.version_count} versions
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
