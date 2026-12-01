import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  RefreshCw,
  Search
} from 'lucide-react';
import { api } from '../services/api';
import { Alert } from '../types';
import { DriftBadge } from '../components/DriftBadge';

export const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [severityFilter, setSeverityFilter] = useState<string>('All');

  const fetchAlerts = () => {
    setLoading(true);
    api.getAlerts(statusFilter === 'All' ? undefined : statusFilter, severityFilter === 'All' ? undefined : severityFilter)
      .then(res => setAlerts(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter, severityFilter]);

  const handleUpdateStatus = async (id: number, newStatus: 'New' | 'Investigating' | 'Resolved') => {
    try {
      await api.updateAlertStatus(id, newStatus);
      fetchAlerts();
    } catch (err) {
      alert('Failed to update alert status');
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-orange-400" />
            Prompt Drift Alert Queue
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Operational triage queue triggered when prompt drift scores exceed configured thresholds.
          </p>
        </div>

        <button
          onClick={fetchAlerts}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Alerts
        </button>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 border border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="Investigating">Investigating</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Severity:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <span className="text-xs font-mono text-slate-500">{alerts.length} alerts matching criteria</span>
      </div>

      {/* Alerts List */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800">
        {loading ? (
          <div className="py-16 text-center text-slate-500 font-mono text-xs">Loading operational alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="py-16 text-center text-slate-500 font-mono text-xs">
            No alerts found matching current filter parameters.
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-700 transition"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-3">
                    <DriftBadge status={alert.severity} size="sm" />
                    <span className="text-sm font-bold text-white">{alert.prompt_name}</span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {new Date(alert.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-mono">{alert.message}</p>
                  {alert.resolved_at && (
                    <p className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Resolved on {new Date(alert.resolved_at).toLocaleString()}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-end md:self-center">
                  <Link
                    to={`/prompts/${alert.prompt_id}/analyze`}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-500/30 transition"
                  >
                    View Analysis <ExternalLink className="w-3 h-3" />
                  </Link>

                  {alert.status === 'New' && (
                    <button
                      onClick={() => handleUpdateStatus(alert.id, 'Investigating')}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-amber-300 bg-amber-950/60 hover:bg-amber-900/60 border border-amber-500/30 transition"
                    >
                      Investigate
                    </button>
                  )}

                  {alert.status !== 'Resolved' && (
                    <button
                      onClick={() => handleUpdateStatus(alert.id, 'Resolved')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 transition"
                    >
                      Resolve
                    </button>
                  )}

                  {alert.status === 'Resolved' && (
                    <span className="text-xs font-mono text-slate-500 px-2 py-1">Closed</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
