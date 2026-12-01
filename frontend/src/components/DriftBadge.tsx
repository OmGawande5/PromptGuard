import React from 'react';
import { DriftSeverity } from '../types';

interface DriftBadgeProps {
  status: DriftSeverity | string;
  score?: number;
  size?: 'sm' | 'md' | 'lg';
}

export const DriftBadge: React.FC<DriftBadgeProps> = ({ status, score, size = 'md' }) => {
  const getStyle = () => {
    switch (status) {
      case 'Healthy':
        return 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40 shadow-emerald-950/30';
      case 'Low':
      case 'Low Drift':
        return 'bg-cyan-950/60 text-cyan-400 border-cyan-500/40 shadow-cyan-950/30';
      case 'Moderate':
      case 'Moderate Drift':
        return 'bg-amber-950/60 text-amber-400 border-amber-500/40 shadow-amber-950/30';
      case 'High':
      case 'High Drift':
        return 'bg-orange-950/60 text-orange-400 border-orange-500/40 shadow-orange-950/30';
      case 'Critical':
      case 'Critical Drift':
        return 'bg-rose-950/60 text-rose-400 border-rose-500/40 shadow-rose-950/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-600';
    }
  };

  const getDotColor = () => {
    switch (status) {
      case 'Healthy': return 'bg-emerald-400 animate-pulse';
      case 'Low': case 'Low Drift': return 'bg-cyan-400';
      case 'Moderate': case 'Moderate Drift': return 'bg-amber-400';
      case 'High': case 'High Drift': return 'bg-orange-400';
      case 'Critical': case 'Critical Drift': return 'bg-rose-500 animate-ping';
      default: return 'bg-slate-400';
    }
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3.5 py-1.5 font-medium'
  }[size];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border shadow-sm ${getStyle()} ${sizeClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
      <span>{status}</span>
      {score != null && !isNaN(Number(score)) && (
        <span className="opacity-80 font-mono font-semibold">({Number(score).toFixed(1)})</span>
      )}
    </span>
  );
};
