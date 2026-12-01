import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  GitCompare,
  ArrowRight,
  ShieldAlert,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sparkles,
  RefreshCw,
  Plus,
  Minus
} from 'lucide-react';
import { api } from '../services/api';
import { ComparisonData, Prompt, PromptVersion } from '../types';
import { DriftBadge } from '../components/DriftBadge';

export const PromptCompare: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const promptId = parseInt(id || '0');

  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [baseVersionId, setBaseVersionId] = useState<number | undefined>(undefined);
  const [currVersionId, setCurrVersionId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!promptId) return;
    api.getPrompt(promptId).then(p => {
      setPrompt(p);
      setBaseVersionId(p.baseline_version_id || p.versions[0]?.id);
      setCurrVersionId(p.current_version_id || p.versions[p.versions.length - 1]?.id);
    });
  }, [promptId]);

  const loadComparison = () => {
    if (!promptId) return;
    setLoading(true);
    api.compareVersions(promptId, baseVersionId, currVersionId)
      .then(res => setComparison(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (baseVersionId && currVersionId) {
      loadComparison();
    }
  }, [baseVersionId, currVersionId]);

  if (!prompt) {
    return <div className="py-20 text-center text-slate-500 font-mono text-sm">Loading prompt versions...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to={`/prompts/${prompt.id}`} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mb-1 font-mono">
            <ChevronLeft className="w-3.5 h-3.5" /> Back to Prompt Overview
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <GitCompare className="w-6 h-6 text-indigo-500" />
            Prompt Version Comparator: {prompt.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Side-by-side linguistic, semantic, and structural diffing between immutable versions.
          </p>
        </div>

        {comparison && (
          <div className="flex items-center gap-3">
            <DriftBadge status={comparison.status} score={comparison.overall_drift} size="lg" />
            <Link
              to={`/prompts/${prompt.id}/analyze`}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition"
            >
              Full Drift Analysis
            </Link>
          </div>
        )}
      </div>

      {/* Version Selector Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-slate-800">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <label className="text-xs font-medium text-slate-400">Baseline:</label>
          <select
            value={baseVersionId}
            onChange={(e) => setBaseVersionId(parseInt(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            {prompt.versions.map(v => (
              <option key={v.id} value={v.id}>V{v.version_number} ({v.author})</option>
            ))}
          </select>
        </div>

        <div className="text-slate-500 font-mono text-xs flex items-center gap-2">
          <span>Comparing</span>
          <ArrowRight className="w-4 h-4 text-indigo-500" />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <label className="text-xs font-medium text-slate-400">Target Version:</label>
          <select
            value={currVersionId}
            onChange={(e) => setCurrVersionId(parseInt(e.target.value))}
            className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            {prompt.versions.map(v => (
              <option key={v.id} value={v.id}>V{v.version_number} ({v.author})</option>
            ))}
          </select>
        </div>
      </div>

      {loading || !comparison ? (
        <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center justify-center gap-2">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
          <span>Computing multi-signal delta...</span>
        </div>
      ) : (
        <>
          {/* Signal Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-xl">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Semantic Drift</span>
              <div className="text-2xl font-bold text-indigo-400 mt-1">{comparison.semantic_drift.toFixed(1)}%</div>
              <div className="text-[10px] text-slate-500 mt-1">Similarity: {comparison.semantic_similarity.toFixed(1)}%</div>
            </div>

            <div className="glass-panel p-4 rounded-xl">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Lexical Drift</span>
              <div className="text-2xl font-bold text-cyan-400 mt-1">{comparison.lexical_drift.toFixed(1)}%</div>
              <div className="text-[10px] text-slate-500 mt-1">Jaccard Sim: {(comparison.lexical_diff.jaccard_similarity * 100).toFixed(1)}%</div>
            </div>

            <div className="glass-panel p-4 rounded-xl">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Structural Drift</span>
              <div className="text-2xl font-bold text-amber-400 mt-1">{comparison.structural_drift.toFixed(1)}%</div>
              <div className="text-[10px] text-slate-500 mt-1">Rule Score: {comparison.structural_diff.structural_drift_score.toFixed(0)} pts</div>
            </div>

            <div className="glass-panel p-4 rounded-xl">
              <span className="text-[11px] font-mono text-slate-400 uppercase">Behavioral Drift</span>
              <div className="text-2xl font-bold text-pink-400 mt-1">{comparison.behavioral_drift.toFixed(1)}%</div>
              <div className="text-[10px] text-slate-500 mt-1">Output Delta across tests</div>
            </div>
          </div>

          {/* Side-by-Side Prompt Diff Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Baseline */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-300 font-mono">
                  Baseline (V{comparison.baseline_version.version_number})
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  Author: {comparison.baseline_version.author}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-black/60 border border-slate-800 text-xs font-mono text-slate-200 leading-relaxed min-h-[160px] whitespace-pre-wrap">
                {comparison.baseline_version.prompt_text}
              </div>
            </div>

            {/* Right: Current */}
            <div className="glass-panel p-5 rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-indigo-400 font-mono">
                  Target (V{comparison.current_version.version_number})
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  Author: {comparison.current_version.author}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-black/60 border border-slate-800 text-xs font-mono text-slate-200 leading-relaxed min-h-[160px] whitespace-pre-wrap">
                {comparison.current_version.prompt_text}
              </div>
            </div>
          </div>

          {/* Vocabulary Differences: Added and Removed Tokens */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              Word-Level Vocabulary Shift
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-rose-950/60">
                <span className="text-rose-400 font-semibold flex items-center gap-1.5 mb-2">
                  <Minus className="w-3.5 h-3.5" />
                  Removed Words ({comparison.lexical_diff.removed.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {comparison.lexical_diff.removed.length === 0 ? (
                    <span className="text-slate-500 text-[11px]">No words removed</span>
                  ) : (
                    comparison.lexical_diff.removed.map((tok, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-800/40">
                        {tok}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-emerald-950/60">
                <span className="text-emerald-400 font-semibold flex items-center gap-1.5 mb-2">
                  <Plus className="w-3.5 h-3.5" />
                  Added Words ({comparison.lexical_diff.added.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {comparison.lexical_diff.added.length === 0 ? (
                    <span className="text-slate-500 text-[11px]">No new words added</span>
                  ) : (
                    comparison.lexical_diff.added.map((tok, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-800/40">
                        {tok}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Structural Shifts */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Detected Instruction & Constraint Shifts
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {comparison.structural_diff.role_change && (
                <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-800/50 text-indigo-300">
                  <span className="font-semibold block mb-1">Role Persona Shift</span>
                  {comparison.structural_diff.role_change}
                </div>
              )}
              {comparison.structural_diff.task_change && (
                <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/50 text-amber-300">
                  <span className="font-semibold block mb-1">Task Redefinition</span>
                  {comparison.structural_diff.task_change}
                </div>
              )}
              {comparison.structural_diff.length_constraint_change && (
                <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/50 text-cyan-300">
                  <span className="font-semibold block mb-1">Length Constraint</span>
                  {comparison.structural_diff.length_constraint_change}
                </div>
              )}
              {comparison.structural_diff.output_format_change && (
                <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-800/50 text-purple-300">
                  <span className="font-semibold block mb-1">Output Format</span>
                  {comparison.structural_diff.output_format_change}
                </div>
              )}
              {comparison.structural_diff.tone_change && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
                  <span className="font-semibold block mb-1">Tone Adjustment</span>
                  {comparison.structural_diff.tone_change}
                </div>
              )}
              {comparison.structural_diff.changed_constraints.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
                  <span className="font-semibold block mb-1">Constraint Rules</span>
                  {comparison.structural_diff.changed_constraints.join(', ')}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
