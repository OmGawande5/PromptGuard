import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart as PieIcon,
  Layers,
  Sparkles,
  Calendar,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { api } from '../services/api';
import { DashboardSummary } from '../types';

const HEALTH_COLORS: Record<string, string> = {
  'Healthy': '#10B981',
  'Low Drift': '#06B6D4',
  'Moderate Drift': '#F59E0B',
  'High Drift': '#F97316',
  'Critical Drift': '#EF4444'
};

export const Analytics: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    api.getDashboardSummary()
      .then(res => setData(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="py-20 text-center text-slate-500 font-mono text-sm flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" />
        <span>Loading analytics aggregations...</span>
      </div>
    );
  }

  const pieData = Object.entries(data.health_distribution).map(([name, value]) => ({
    name,
    value
  }));

  // Score distribution bins
  const distributionData = [
    { range: '0-20% (Healthy)', count: data.health_distribution['Healthy'] || 0, fill: '#10B981' },
    { range: '21-40% (Low)', count: data.health_distribution['Low Drift'] || 0, fill: '#06B6D4' },
    { range: '41-60% (Moderate)', count: data.health_distribution['Moderate Drift'] || 0, fill: '#F59E0B' },
    { range: '61-80% (High)', count: data.health_distribution['High Drift'] || 0, fill: '#F97316' },
    { range: '81-100% (Critical)', count: data.health_distribution['Critical Drift'] || 0, fill: '#EF4444' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-indigo-400" />
          Prompt Analytics & System-Wide Telemetry
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Longitudinal trends, cross-component signal correlation, and prompt evolution velocity metrics.
        </p>
      </div>

      {/* Row 1: Drift Trend Line & Category Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Drift Trend Over Time */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Longitudinal Drift Trajectory</h2>
              <p className="text-xs text-slate-400">Chronological drift evaluations across versions</p>
            </div>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.drift_over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="timestamp" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} domain={[0, 100]} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="overall_score" name="Overall Drift" stroke="#818CF8" fill="#6366F1" fillOpacity={0.2} strokeWidth={2} />
                <Area type="monotone" dataKey="semantic_score" name="Semantic" stroke="#06B6D4" fill="none" strokeWidth={1.5} strokeDasharray="4 4" />
                <Area type="monotone" dataKey="behavioral_score" name="Behavioral" stroke="#F43F5E" fill="none" strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Drift Score Distribution Histogram */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Drift Score Distribution</h2>
              <p className="text-xs text-slate-400">Frequency distribution across the 5 severity tiers</p>
            </div>
            <Layers className="w-4 h-4 text-cyan-400" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distributionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                <XAxis dataKey="range" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Prompt Health Donut & Modification Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Health Donut */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-white mb-1">Prompt Health Classification</h2>
            <p className="text-xs text-slate-400 mb-4">Share of monitored prompts by current drift severity</p>
          </div>

          <div className="h-56 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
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
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-800 text-xs">
            {pieData.map((p) => (
              <div key={p.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: HEALTH_COLORS[p.name] || '#94A3B8' }} />
                <span className="text-slate-300 font-mono text-[11px]">{p.name}: {p.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Frequently Changed Prompts */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Prompt Change Velocity</h2>
              <p className="text-xs text-slate-400">Total committed versions per prompt</p>
            </div>
            <Calendar className="w-4 h-4 text-slate-500" />
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.frequently_changed_prompts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" horizontal={false} />
                <XAxis type="number" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={10} tickLine={false} width={120} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="version_count" name="Versions" fill="#818CF8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
