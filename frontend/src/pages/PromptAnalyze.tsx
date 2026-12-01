import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Activity,
  ShieldAlert,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  FileText,
  UserCheck,
  RefreshCw,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Cpu
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import { api } from '../services/api';
import { Prompt, DriftResult, SystemSettings } from '../types';
import { DriftBadge } from '../components/DriftBadge';

export const PromptAnalyze: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const promptId = parseInt(id || '0');

  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [result, setResult] = useState<DriftResult | null>(null);
  const [sysSettings, setSysSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [humanDecision, setHumanDecision] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchAnalysis = async (runNew = false) => {
    if (!promptId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const p = await api.getPrompt(promptId);
      setPrompt(p);

      if (runNew) {
        setAnalyzing(true);
        const res = await api.analyzeDrift({ prompt_id: promptId });
        setResult(res);
      } else {
        const history = await api.getPromptDriftHistory(promptId);
        if (history.length > 0) {
          setResult(history[0]);
        } else {
          setAnalyzing(true);
          const res = await api.analyzeDrift({ prompt_id: promptId });
          setResult(res);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.response?.data?.detail || 'Failed to calculate drift analysis. Please ensure versions are configured.');
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    api.getSettings().then(setSysSettings).catch(console.error);
    fetchAnalysis();
  }, [promptId]);

  if (loading || !prompt) {
    return (
      <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
        <span>Evaluating multi-signal drift vectors...</span>
      </div>
    );
  }

  const radarData = result ? [
    { subject: 'Semantic', A: result.semantic_score, fullMark: 100 },
    { subject: 'Lexical', A: result.lexical_score, fullMark: 100 },
    { subject: 'Structural', A: result.structural_score, fullMark: 100 },
    { subject: 'Behavioral', A: result.behavioral_score, fullMark: 100 },
  ] : [];

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to={`/prompts/${prompt.id}`} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mb-1 font-mono">
            <ChevronLeft className="w-3.5 h-3.5" /> Back to Prompt Overview
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-indigo-500" />
            Comprehensive Drift Diagnosis: {prompt.name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Explainable root-cause attribution synthesizing semantic, lexical, structural, and behavioral vectors.
          </p>
        </div>

        <button
          onClick={() => fetchAnalysis(true)}
          disabled={analyzing}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
          {analyzing ? 'Evaluating...' : 'Re-Run Drift Engine'}
        </button>
      </div>

      {errorMsg && (
        <div className="glass-panel p-6 rounded-2xl border border-rose-800/60 bg-rose-950/20 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-300 font-mono">{errorMsg}</p>
          <button
            onClick={() => fetchAnalysis(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition shadow-md"
          >
            Retry Drift Engine
          </button>
        </div>
      )}

      {result && (
        <>
          {/* Hero Diagnosis Score Banner */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="relative flex items-center justify-center">
                <div className="w-28 h-28 rounded-full border-4 border-slate-800 flex flex-col items-center justify-center bg-slate-950/80">
                  <span className="text-3xl font-extrabold text-white font-mono">{result.overall_score.toFixed(1)}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-mono">/ 100</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-lg font-bold text-white">Overall Prompt Drift Score</h2>
                  <DriftBadge status={result.status} size="lg" />
                </div>
                <p className="text-xs text-slate-400 max-w-lg leading-relaxed">
                  Evaluated against Baseline V{prompt.versions?.find(v => v.id === prompt.baseline_version_id)?.version_number ?? prompt.baseline_version_id} vs Target V{prompt.versions?.find(v => v.id === prompt.current_version_id)?.version_number ?? prompt.current_version_id}.
                  Alert threshold configured at {prompt.threshold}%.
                </p>
              </div>
            </div>

            {/* Threshold check */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-mono space-y-1.5">
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Calculated Score:</span>
                <span className="text-white font-bold">{result.overall_score.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Severity Classification:</span>
                <span className="text-indigo-400 font-bold">{result.status}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Prompt Alert Threshold:</span>
                <span className="text-amber-400 font-bold">{prompt.threshold}%</span>
              </div>
              <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
                <span className="text-slate-400">Drift Assessment:</span>
                <span className={result.overall_score >= prompt.threshold ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                  {result.overall_score >= prompt.threshold ? 'ALERT THRESHOLD EXCEEDED' : 'WITHIN TOLERANCE'}
                </span>
              </div>
            </div>
          </div>

          {/* Component Scores & Radar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Component Meters */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-800 space-y-5">
              <h3 className="text-base font-semibold text-white">Multi-Vector Signal Breakdown</h3>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-indigo-400 font-semibold">Semantic Meaning Shift (Weight: {sysSettings ? Math.round(sysSettings.semantic_weight * 100) : 40}%)</span>
                    <span className="text-white">{result.semantic_score.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-indigo-500 h-full rounded-full transition-all duration-500" style={{ width: `${result.semantic_score}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-cyan-400 font-semibold">Lexical Vocabulary Shift (Weight: {sysSettings ? Math.round(sysSettings.lexical_weight * 100) : 25}%)</span>
                    <span className="text-white">{result.lexical_score.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-cyan-500 h-full rounded-full transition-all duration-500" style={{ width: `${result.lexical_score}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-amber-400 font-semibold">Structural Directive Shift (Weight: {sysSettings ? Math.round(sysSettings.structural_weight * 100) : 15}%)</span>
                    <span className="text-white">{result.structural_score.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: `${result.structural_score}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span className="text-pink-400 font-semibold">Behavioral Model Output Shift (Weight: {sysSettings ? Math.round(sysSettings.behavioral_weight * 100) : 20}%)</span>
                    <span className="text-white">{result.behavioral_score.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-pink-500 h-full rounded-full transition-all duration-500" style={{ width: `${result.behavioral_score}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Radar View */}
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center">
              <h3 className="text-sm font-semibold text-white mb-2">Signal Distribution Radar</h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" stroke="#94A3B8" fontSize={11} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#64748B" fontSize={9} />
                    <Radar name="Drift" dataKey="A" stroke="#818CF8" fill="#6366F1" fillOpacity={0.5} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Explainability Engine: Why Was Drift Detected? */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-semibold text-white">Why Was Drift Detected? (Interpretable Diagnosis)</h3>
            </div>

            <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 font-mono text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
              {result.explanation}
            </div>
          </div>

          {/* Human Review & Governance Section */}
          <div className="glass-panel p-6 rounded-2xl border border-indigo-900/40 bg-gradient-to-r from-indigo-950/20 via-slate-900/60 to-purple-950/20 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-white font-semibold mb-1">
                <UserCheck className="w-5 h-5 text-indigo-400" />
                Human-in-the-Loop Governance
              </div>
              <p className="text-xs text-slate-400 max-w-xl">
                PromptGuard adheres to strict safety guidelines: the system quantifies drift and issues alerts,
                but <span className="text-white font-medium">never automatically alters, deploys, or overrides prompts</span>. Final promotion decisions remain with human reviewers.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {humanDecision ? (
                <div className="px-4 py-2 rounded-xl bg-indigo-950 text-indigo-300 border border-indigo-700 text-xs font-mono">
                  Recorded Decision: {humanDecision}
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setHumanDecision('Rejected (Rollback Required)')}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/60 hover:bg-rose-900/60 border border-rose-800/40 transition"
                  >
                    Reject Version
                  </button>
                  <button
                    onClick={() => setHumanDecision('Flagged for Refinement')}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-amber-300 bg-amber-950/60 hover:bg-amber-900/60 border border-amber-800/40 transition"
                  >
                    Request Refinement
                  </button>
                  <button
                    onClick={() => setHumanDecision('Approved for Production')}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-600/25 transition"
                  >
                    Approve Version
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
