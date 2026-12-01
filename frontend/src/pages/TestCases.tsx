import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Plus,
  Play,
  Trash2,
  Edit2,
  X,
  Layers,
  Sparkles,
  Copy,
  Check,
  Maximize2,
  ExternalLink
} from 'lucide-react';
import { api } from '../services/api';
import { TestCase, Prompt } from '../types';

export const TestCases: React.FC = () => {
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [runningId, setRunningId] = useState<number | null>(null);
  const [runningAll, setRunningAll] = useState<boolean>(false);

  // Persistent Execution Inspector result across renders, reloads and navigation
  const [executionResult, setExecutionResult] = useState<any | null>(() => {
    try {
      const saved = localStorage.getItem('promptguard_execution_result');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (executionResult) {
      localStorage.setItem('promptguard_execution_result', JSON.stringify(executionResult));
    } else {
      localStorage.removeItem('promptguard_execution_result');
    }
  }, [executionResult]);

  // Modal state for Create & Edit
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingCase, setEditingCase] = useState<TestCase | null>(null);
  const [formPromptId, setFormPromptId] = useState<number>(0);
  const [formName, setFormName] = useState<string>('');
  const [formInput, setFormInput] = useState<string>('');
  const [formExpected, setFormExpected] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [viewingFullModal, setViewingFullModal] = useState<'both' | 'baseline' | 'current' | null>(null);
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [expandedHeight, setExpandedHeight] = useState<boolean>(false);

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const fetchCases = () => {
    setLoading(true);
    Promise.all([
      api.getPrompts(),
      api.getTestCases(selectedPromptId)
    ])
      .then(([pList, tcList]) => {
        setPrompts(pList);
        setTestCases(tcList);
        if (pList.length > 0 && !formPromptId) {
          setFormPromptId(pList[0].id);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCases();
  }, [selectedPromptId]);

  const handleOpenCreate = () => {
    setEditingCase(null);
    setFormPromptId(selectedPromptId || prompts[0]?.id || 1);
    setFormName('');
    setFormInput('');
    setFormExpected('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tc: TestCase, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingCase(tc);
    setFormPromptId(tc.prompt_id);
    setFormName(tc.name);
    setFormInput(tc.input_text);
    setFormExpected(tc.expected_behavior || '');
    setIsModalOpen(true);
  };

  const handleRunSingle = async (id: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRunningId(id);
    try {
      const res = await api.runTestCase(id);
      // Persistently set execution result - will stay until user runs another test case or dismisses
      setExecutionResult(res);
      fetchCases();
    } catch (err) {
      alert('Error running test case against prompt versions.');
    } finally {
      setRunningId(null);
    }
  };

  const handleRunAll = async () => {
    if (!selectedPromptId) return;
    setRunningAll(true);
    try {
      const res = await api.runAllTestCases(selectedPromptId);
      if (res.test_outputs && res.test_outputs.length > 0) {
        setExecutionResult(res.test_outputs[0]);
      }
      fetchCases();
    } catch (err) {
      alert('Error running test suite.');
    } finally {
      setRunningAll(false);
    }
  };

  const handleSaveCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formInput.trim()) return;

    setSubmitting(true);
    try {
      if (editingCase) {
        // Edit existing test case
        await api.updateTestCase(editingCase.id, {
          prompt_id: formPromptId,
          name: formName.trim(),
          input_text: formInput.trim(),
          expected_behavior: formExpected.trim()
        });

        // Update inspector view if currently inspecting this edited case
        if (executionResult && executionResult.test_case_id === editingCase.id) {
          setExecutionResult((prev: any) => ({
            ...prev,
            test_case_name: formName.trim(),
            input_text: formInput.trim()
          }));
        }
      } else {
        // Create new test case
        const targetPromptId = formPromptId || selectedPromptId || (prompts[0]?.id ?? 1);
        await api.createTestCase({
          prompt_id: targetPromptId,
          name: formName.trim(),
          input_text: formInput.trim(),
          expected_behavior: formExpected.trim()
        });
      }

      setIsModalOpen(false);
      setEditingCase(null);
      setFormName('');
      setFormInput('');
      setFormExpected('');
      fetchCases();
    } catch (err) {
      alert(editingCase ? 'Failed to update test case' : 'Failed to create test case');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCase = async (id: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm('Are you sure you want to delete this test case?')) return;
    try {
      await api.deleteTestCase(id);
      if (executionResult && executionResult.test_case_id === id) {
        setExecutionResult(null);
      }
      fetchCases();
    } catch (err) {
      alert('Failed to delete test case');
    }
  };

  const handleCardClick = (tc: TestCase) => {
    // If card has latest saved output and is not currently loaded, let user view it
    if (tc.latest_current_output && (!executionResult || executionResult.test_case_id !== tc.id)) {
      setExecutionResult({
        test_case_id: tc.id,
        test_case_name: tc.name,
        input_text: tc.input_text,
        baseline_output: tc.latest_baseline_output || 'Baseline output recorded in database.',
        current_output: tc.latest_current_output,
        behavioral_drift_score: tc.latest_score ?? 0,
        differences_summary: 'Persisted output from previous evaluation run.'
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            Behavioral Test Harness
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Execute canonical test cases against baseline and updated prompts to detect output regressions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {selectedPromptId && (
            <button
              onClick={handleRunAll}
              disabled={runningAll}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${runningAll ? 'animate-spin' : ''}`} />
              {runningAll ? 'Evaluating Suite...' : 'Run All For Prompt'}
            </button>
          )}
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition"
          >
            <Plus className="w-4 h-4" />
            New Test Case
          </button>
        </div>
      </div>

      {/* Filter by Prompt */}
      <div className="glass-panel p-4 rounded-2xl flex items-center justify-between border border-slate-800">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-slate-400">Filter by Prompt:</label>
          <select
            value={selectedPromptId || ''}
            onChange={(e) => setSelectedPromptId(e.target.value ? parseInt(e.target.value) : undefined)}
            className="px-3.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Prompts</option>
            {prompts.map(p => (
              <option key={p.id} value={p.id}>{p.name} ({p.category})</option>
            ))}
          </select>
        </div>
        <span className="text-xs font-mono text-slate-500">{testCases.length} test cases configured</span>
      </div>

      {/* Main Grid: Test Cases Table & Output Comparison Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Test Cases List */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Registered Test Cases</h2>
            <span className="text-[11px] text-slate-500">Click a card to inspect persisted results</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-500 text-xs font-mono">Loading test cases...</div>
          ) : testCases.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs font-mono">
              No test cases found. Create a test case to begin behavioral monitoring.
            </div>
          ) : (
            <div className="space-y-3">
              {testCases.map((tc) => {
                const promptName = prompts.find(p => p.id === tc.prompt_id)?.name || `Prompt #${tc.prompt_id}`;
                const isInspecting = executionResult && executionResult.test_case_id === tc.id;

                return (
                  <div
                    key={tc.id}
                    onClick={() => handleCardClick(tc)}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition cursor-pointer ${
                      isInspecting
                        ? 'bg-indigo-950/30 border-indigo-500/70 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500/30'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1.5 max-w-lg">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-white">{tc.name}</span>
                        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          {promptName}
                        </span>
                        {isInspecting && (
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            Active Inspector
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{tc.input_text}</p>
                      {tc.expected_behavior && (
                        <p className="text-[11px] text-slate-500 italic">Expected: {tc.expected_behavior}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {tc.latest_score != null ? (
                        <span className="text-xs font-mono font-semibold text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded-lg border border-cyan-800/40">
                          Drift: {Number(tc.latest_score).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-slate-500 bg-slate-900/80 px-2.5 py-1 rounded-lg border border-slate-800">
                          Not Run Yet
                        </span>
                      )}

                      {/* Run Button */}
                      <button
                        onClick={(e) => handleRunSingle(tc.id, e)}
                        disabled={runningId === tc.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition shadow-sm"
                        title="Run test case"
                      >
                        <Play className={`w-3 h-3 fill-current ${runningId === tc.id ? 'animate-spin' : ''}`} />
                        {runningId === tc.id ? 'Thinking (15-25s)...' : 'Run'}
                      </button>

                      {/* Edit Button */}
                      <button
                        onClick={(e) => handleOpenEdit(tc, e)}
                        className="p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-slate-800 rounded-lg transition"
                        title="Edit Test Case"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={(e) => handleDeleteCase(tc.id, e)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition"
                        title="Delete Test Case"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Persistent Test Output Comparison Inspector */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-semibold text-white">Execution Inspector</h2>
              {executionResult && (
                <button
                  onClick={() => setExecutionResult(null)}
                  className="text-[11px] font-mono text-slate-500 hover:text-rose-400 transition"
                  title="Dismiss current output from inspector"
                >
                  Dismiss Output
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Model outputs generated under baseline vs updated prompt versions.
            </p>

            {executionResult ? (
              <div className="space-y-4 text-xs font-mono">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-indigo-400 font-bold block">
                      {executionResult.test_case_name || 'Evaluated Test Case'}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      ID #{executionResult.test_case_id} • Output Persisted
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Behavioral Drift:</span>
                    <span className="text-cyan-400 font-bold text-sm">
                      {executionResult.behavioral_drift_score ?? executionResult.behavioral_score}%
                    </span>
                  </div>
                </div>

                {/* Action bar for Inspector */}
                <div className="flex items-center justify-between pb-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setViewingFullModal('both')}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-700/50 text-indigo-300 hover:text-white hover:bg-indigo-900 transition font-mono"
                  >
                    <Maximize2 className="w-3 h-3" />
                    Open Side-by-Side Full View
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedHeight(!expandedHeight)}
                    className="text-slate-400 hover:text-white transition font-mono text-[10px]"
                  >
                    {expandedHeight ? 'Collapse Height' : 'Expand Height (Full Text)'}
                  </button>
                </div>

                {/* Baseline Output Box */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-500"></span>
                      Baseline Model Output:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(executionResult.baseline_output, 'base')}
                      className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-white bg-slate-800/80 px-2 py-0.5 rounded transition"
                      title="Copy full baseline output"
                    >
                      {copiedType === 'base' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedType === 'base' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className={`p-3.5 rounded-xl bg-black/75 border border-slate-800 text-slate-200 leading-relaxed text-[12px] whitespace-pre-wrap select-text transition-all ${
                    expandedHeight ? 'max-h-none' : 'max-h-64 overflow-y-auto'
                  }`}>
                    {executionResult.baseline_output}
                  </div>
                </div>

                {/* Target Version Output Box */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-indigo-400 font-semibold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                      Target Version Model Output:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(executionResult.current_output, 'curr')}
                      className="flex items-center gap-1 text-[10px] text-indigo-300 hover:text-white bg-indigo-950/80 border border-indigo-800/60 px-2 py-0.5 rounded transition"
                      title="Copy full target version output"
                    >
                      {copiedType === 'curr' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedType === 'curr' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className={`p-3.5 rounded-xl bg-black/75 border border-indigo-900/60 text-slate-200 leading-relaxed text-[12px] whitespace-pre-wrap select-text transition-all ${
                    expandedHeight ? 'max-h-none' : 'max-h-64 overflow-y-auto'
                  }`}>
                    {executionResult.current_output}
                  </div>
                </div>

                {executionResult.differences_summary && (
                  <div className="p-2.5 rounded-lg bg-indigo-950/40 border border-indigo-800/40 text-indigo-300 text-[11px] leading-normal">
                    Analysis: {executionResult.differences_summary}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-24 text-center text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-xl p-4">
                Click "Run" on any test case to inspect real-time baseline and current model outputs side-by-side. Output will stay visible until you test another case.
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-mono">
            <span>Engine: Deterministic Mock / Offline LLM</span>
            {executionResult && <span className="text-emerald-400 font-semibold">● Output Loaded</span>}
          </div>
        </div>
      </div>

      {/* Create / Edit Test Case Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F172A] border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => {
                setIsModalOpen(false);
                setEditingCase(null);
              }}
              className="absolute right-5 top-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              {editingCase ? (
                <>
                  <Edit2 className="w-5 h-5 text-indigo-400" />
                  Edit Behavioral Test Case
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 text-emerald-400" />
                  Register New Behavioral Test Case
                </>
              )}
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              {editingCase
                ? 'Update test case payload and expected constraints.'
                : 'Define representative input payloads to continuously audit prompt behavior.'}
            </p>

            <form onSubmit={handleSaveCase} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Associated Prompt</label>
                <select
                  value={formPromptId}
                  onChange={(e) => setFormPromptId(parseInt(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  {prompts.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.category})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Test Case Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Broken Ceramic Package Claim"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Test Input Text</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter realistic customer, user, or system input..."
                  value={formInput}
                  onChange={(e) => setFormInput(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Expected Behavior (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Concise summary under 100 words with empathetic tone"
                  value={formExpected}
                  onChange={(e) => setFormExpected(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingCase(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition disabled:opacity-50"
                >
                  {submitting
                    ? (editingCase ? 'Saving Changes...' : 'Registering...')
                    : (editingCase ? 'Save Changes' : 'Register Test Case')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Side-by-Side Full Output Viewer Modal */}
      {viewingFullModal && executionResult && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 lg:p-8">
          <div className="bg-[#0B1120] border border-slate-700 rounded-2xl w-full max-w-6xl max-h-[90vh] flex flex-col shadow-2xl relative overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 text-indigo-400" />
                  Full Model Output Inspector: {executionResult.test_case_name || 'Evaluated Input'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  Behavioral Drift Score: <span className="text-cyan-400 font-bold">{executionResult.behavioral_drift_score ?? executionResult.behavioral_score}%</span>
                  {executionResult.differences_summary && ` • ${executionResult.differences_summary}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingFullModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Test Input Payload Preview */}
            {executionResult.input_text && (
              <div className="px-6 py-3 bg-slate-900/40 border-b border-slate-800/80 text-xs text-slate-400 flex items-center gap-2">
                <span className="font-semibold text-slate-300 shrink-0 font-mono">Input Payload:</span>
                <span className="truncate italic font-mono text-slate-300">"{executionResult.input_text}"</span>
              </div>
            )}

            {/* Side-by-Side Full Body */}
            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/60 font-mono">
              {/* Baseline Full View */}
              <div className="flex flex-col space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
                    Baseline Output (Version Benchmark)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(executionResult.baseline_output, 'modal_base')}
                    className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 px-2.5 py-1 rounded transition"
                  >
                    {copiedType === 'modal_base' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedType === 'modal_base' ? 'Copied' : 'Copy Baseline'}
                  </button>
                </div>
                <div className="flex-1 p-4 rounded-xl bg-black/80 border border-slate-800 text-slate-200 text-xs leading-relaxed overflow-y-auto whitespace-pre-wrap select-text">
                  {executionResult.baseline_output}
                </div>
              </div>

              {/* Target Version Full View */}
              <div className="flex flex-col space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-400 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse"></span>
                    Target Version Output (Updated Version)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(executionResult.current_output, 'modal_curr')}
                    className="flex items-center gap-1.5 text-xs text-indigo-300 hover:text-white bg-indigo-950 border border-indigo-800 px-2.5 py-1 rounded transition"
                  >
                    {copiedType === 'modal_curr' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedType === 'modal_curr' ? 'Copied' : 'Copy Target'}
                  </button>
                </div>
                <div className="flex-1 p-4 rounded-xl bg-black/80 border border-indigo-900/60 text-slate-200 text-xs leading-relaxed overflow-y-auto whitespace-pre-wrap select-text">
                  {executionResult.current_output}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingFullModal(null)}
                className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 transition"
              >
                Close Full Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
