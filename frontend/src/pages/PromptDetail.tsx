import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  GitBranch,
  Calendar,
  User,
  Plus,
  ArrowRight,
  GitCompare,
  Activity,
  History,
  CheckCircle2,
  AlertTriangle,
  Play,
  Layers,
  ChevronRight,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { Prompt, PromptVersion, DriftResult, TestCase } from '../types';
import { DriftBadge } from '../components/DriftBadge';

export const PromptDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const promptId = parseInt(id || '0');

  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [driftHistory, setDriftHistory] = useState<DriftResult[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<PromptVersion | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // New version modal
  const [isVersionModalOpen, setIsVersionModalOpen] = useState<boolean>(false);
  const [newVersionText, setNewVersionText] = useState<string>('');
  const [newVersionAuthor, setNewVersionAuthor] = useState<string>('Engineering Lead');
  const [newVersionDesc, setNewVersionDesc] = useState<string>('');
  const [setAsCurrent, setSetAsCurrent] = useState<boolean>(true);
  const [submittingVersion, setSubmittingVersion] = useState<boolean>(false);

  const fetchPromptData = () => {
    setLoading(true);
    Promise.all([
      api.getPrompt(promptId),
      api.getPromptDriftHistory(promptId),
      api.getTestCases(promptId)
    ])
      .then(([p, dh, tc]) => {
        setPrompt(p);
        setDriftHistory(dh);
        setTestCases(tc);
        if (p.versions.length > 0) {
          const current = p.versions.find(v => v.id === p.current_version_id) || p.versions[p.versions.length - 1];
          setSelectedVersion(current);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (promptId) fetchPromptData();
  }, [promptId]);

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersionText) return;

    setSubmittingVersion(true);
    try {
      await api.createPromptVersion(promptId, {
        prompt_text: newVersionText,
        author: newVersionAuthor,
        change_description: newVersionDesc,
        set_as_current: setAsCurrent
      });
      setIsVersionModalOpen(false);
      setNewVersionText('');
      setNewVersionDesc('');
      fetchPromptData();
    } catch (err) {
      alert('Error creating version.');
    } finally {
      setSubmittingVersion(false);
    }
  };

  const handleRunAnalysis = () => {
    if (!prompt) return;
    navigate(`/prompts/${prompt.id}/analyze`);
  };

  const handleSetCurrentVersion = async (versionId: number) => {
    if (!prompt) return;
    try {
      await api.updatePrompt(prompt.id, { current_version_id: versionId });
      fetchPromptData();
    } catch (err) {
      alert('Failed to update current version');
    }
  };

  const handleSetBaselineVersion = async (versionId: number) => {
    if (!prompt) return;
    try {
      await api.updatePrompt(prompt.id, { baseline_version_id: versionId });
      fetchPromptData();
    } catch (err) {
      alert('Failed to update baseline version');
    }
  };

  if (loading || !prompt) {
    return (
      <div className="py-20 text-center text-slate-500 text-sm font-mono">
        Loading prompt telemetry...
      </div>
    );
  }

  const baselineVersion = prompt.versions.find(v => v.id === prompt.baseline_version_id) || prompt.versions[0];
  const currentVersion = prompt.versions.find(v => v.id === prompt.current_version_id) || prompt.versions[prompt.versions.length - 1];

  return (
    <div className="space-y-8">
      {/* Header Info */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-mono font-medium text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                {prompt.category}
              </span>
              <DriftBadge status={prompt.latest_drift_status} score={prompt.latest_drift_score} size="md" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">{prompt.name}</h1>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-3xl">
              {prompt.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsVersionModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Version
            </button>
            <Link
              to={`/prompts/${prompt.id}/compare`}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-500/30 transition"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Compare Versions
            </Link>
            <button
              onClick={handleRunAnalysis}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition"
            >
              <Activity className="w-3.5 h-3.5" />
              Analyze Drift
            </button>
          </div>
        </div>

        {/* Metadata Badges & Version Selectors */}
        <div className="flex flex-wrap items-center gap-5 pt-4 border-t border-slate-800 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <span>Baseline:</span>
            <select
              value={prompt.baseline_version_id || baselineVersion?.id}
              onChange={(e) => handleSetBaselineVersion(parseInt(e.target.value))}
              className="bg-slate-900 border border-slate-700/80 rounded-lg text-xs text-slate-200 font-semibold px-2 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {prompt.versions.map(v => (
                <option key={v.id} value={v.id}>V{v.version_number} ({v.author})</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span>Target / Current:</span>
            <select
              value={prompt.current_version_id || currentVersion?.id}
              onChange={(e) => handleSetCurrentVersion(parseInt(e.target.value))}
              className="bg-slate-900 border border-indigo-500/80 rounded-lg text-xs text-indigo-400 font-bold px-2 py-1 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              {prompt.versions.map(v => (
                <option key={v.id} value={v.id}>V{v.version_number} ({v.author})</option>
              ))}
            </select>
          </div>

          <div>Threshold: <span className="text-amber-400">{prompt.threshold}%</span></div>
          <div>Total Versions: <span className="text-slate-200">{prompt.versions.length}</span></div>
          <div>Registered: <span className="text-slate-400">{new Date(prompt.created_at).toLocaleDateString()}</span></div>
        </div>
      </div>

      {/* Visual Interactive Version Evolution Timeline */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800/80">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">Version Evolution Timeline</h2>
            <p className="text-xs text-slate-400">Select any historical version node to inspect its prompt payload</p>
          </div>
          <span className="text-xs font-mono text-slate-500">Immutable Ledger</span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto py-4 px-2">
          {prompt.versions.map((ver, idx) => {
            const isSelected = selectedVersion?.id === ver.id;
            const isBaseline = ver.id === prompt.baseline_version_id;
            const isCurrent = ver.id === prompt.current_version_id;

            return (
              <React.Fragment key={ver.id}>
                <button
                  onClick={() => setSelectedVersion(ver)}
                  className={`flex flex-col items-center p-3 rounded-2xl min-w-[120px] transition-all border ${
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-950/50 scale-105'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-sm font-bold text-white font-mono">V{ver.version_number}</span>
                    {isCurrent && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Active Version" />
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 truncate max-w-[100px]">{ver.author}</span>
                  <div className="flex items-center gap-1 mt-2">
                    {isBaseline && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        Base
                      </span>
                    )}
                    {isCurrent && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 font-mono border border-emerald-800/40">
                        Current
                      </span>
                    )}
                  </div>
                </button>

                {idx < prompt.versions.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-slate-600 flex-shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Selected Version Inspector */}
        {selectedVersion && (
          <div className="mt-6 p-4 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-indigo-400 font-mono">
                  Payload for Version {selectedVersion.version_number}
                </span>
                <span className="text-[11px] text-slate-400 font-mono">• Author: {selectedVersion.author}</span>
                <span className="text-[11px] text-slate-500 font-mono">
                  • {new Date(selectedVersion.created_at).toLocaleString()}
                </span>
              </div>

              {/* Quick Actions to Set Current or Baseline */}
              <div className="flex items-center gap-2">
                {selectedVersion.id === prompt.current_version_id ? (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-1.5 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Active Target Version
                  </span>
                ) : (
                  <button
                    onClick={() => handleSetCurrentVersion(selectedVersion.id)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold text-indigo-300 bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-500/40 transition flex items-center gap-1.5 font-mono shadow-sm"
                    title="Set this version as the current active target version evaluated by test cases"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                    Set as Current Version
                  </button>
                )}

                {selectedVersion.id === prompt.baseline_version_id ? (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 border border-slate-700 flex items-center gap-1 font-mono">
                    Benchmark Baseline
                  </span>
                ) : (
                  <button
                    onClick={() => handleSetBaselineVersion(selectedVersion.id)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition font-mono"
                    title="Set this version as the baseline benchmark"
                  >
                    Set as Baseline
                  </button>
                )}
              </div>
            </div>
            {selectedVersion.change_description && (
              <p className="text-xs text-amber-300/80 mb-2 italic">
                Change Notes: "{selectedVersion.change_description}"
              </p>
            )}
            <pre className="p-3 rounded-lg bg-black/60 border border-slate-800/80 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
              {selectedVersion.prompt_text}
            </pre>
          </div>
        )}
      </div>

      {/* Historical Drift Logs & Linked Test Cases */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Drift History */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800/80">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-400" />
              Historical Drift Calculations
            </h2>
            <span className="text-xs text-slate-500 font-mono">{driftHistory.length} events</span>
          </div>

          <div className="space-y-3">
            {driftHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No drift events calculated yet.</p>
            ) : (
              driftHistory.map((dh) => (
                <div key={dh.id} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-slate-300">
                        V{prompt.versions.find(v => v.id === dh.baseline_version_id)?.version_number || 1} → V{prompt.versions.find(v => v.id === dh.current_version_id)?.version_number || 1}
                      </span>
                      <DriftBadge status={dh.status} score={dh.overall_score} size="sm" />
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 flex gap-3">
                      <span>Sem: {dh.semantic_score.toFixed(0)}%</span>
                      <span>Lex: {dh.lexical_score.toFixed(0)}%</span>
                      <span>Struct: {dh.structural_score.toFixed(0)}%</span>
                      <span>Behav: {dh.behavioral_score.toFixed(0)}%</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(dh.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Linked Test Cases */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800/80">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Linked Behavioral Test Cases
            </h2>
            <Link to="/test-cases" className="text-xs text-indigo-400 hover:text-indigo-300 font-medium">
              Manage Tests
            </Link>
          </div>

          <div className="space-y-3">
            {testCases.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No test cases configured for this prompt.</p>
            ) : (
              testCases.map((tc) => (
                <div key={tc.id} className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-white">{tc.name}</span>
                    {tc.latest_score != null && (
                      <span className="text-[11px] font-mono text-cyan-400">Drift: {Number(tc.latest_score).toFixed(1)}%</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-1">{tc.input_text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add New Version Modal */}
      {isVersionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F172A] border border-slate-700/80 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setIsVersionModalOpen(false)}
              className="absolute right-5 top-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-indigo-500" />
              Commit New Prompt Version (V{prompt.versions.length + 1})
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Create an immutable snapshot. Changing instructions or roles will be captured during drift evaluation.
            </p>

            <form onSubmit={handleCreateVersion} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Author</label>
                <input
                  type="text"
                  required
                  value={newVersionAuthor}
                  onChange={(e) => setNewVersionAuthor(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Change Rationale / Description</label>
                <input
                  type="text"
                  placeholder="e.g. Switched role to Manager and added constraint..."
                  value={newVersionDesc}
                  onChange={(e) => setNewVersionDesc(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">New Prompt Text</label>
                <textarea
                  rows={5}
                  required
                  value={newVersionText}
                  onChange={(e) => setNewVersionText(e.target.value)}
                  placeholder="Enter updated prompt instructions..."
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="setCurrent"
                  checked={setAsCurrent}
                  onChange={(e) => setSetAsCurrent(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-0"
                />
                <label htmlFor="setCurrent" className="text-xs text-slate-300">
                  Set this new version as Current Active Version for drift analysis
                </label>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsVersionModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVersion}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition disabled:opacity-50"
                >
                  {submittingVersion ? 'Saving...' : 'Commit Version'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
