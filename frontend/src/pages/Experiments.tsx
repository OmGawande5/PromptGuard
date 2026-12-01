import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Play,
  Download,
  RefreshCw,
  CheckCircle2,
  Table,
  Layers,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from 'recharts';
import { api } from '../services/api';
import { DatasetInfo, ExperimentResult } from '../types';

export const Experiments: React.FC = () => {
  const [datasetInfo, setDatasetInfo] = useState<DatasetInfo | null>(null);
  const [experiment, setExperiment] = useState<ExperimentResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);

  const fetchDataset = () => {
    setLoading(true);
    api.getDatasetInfo()
      .then(info => {
        setDatasetInfo(info);
        // Automatically run or fetch initial experiment run
        return api.runExperiment({ run_name: 'Academic Benchmark Run', sample_size: 100 });
      })
      .then(res => setExperiment(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDataset();
  }, []);

  const handleRunExperiment = async (fresh = false) => {
    setRunning(true);
    try {
      const res = await api.runExperiment({
        run_name: fresh ? 'Fresh Dataset Evaluation' : 'Canonical Benchmark Evaluation',
        use_fresh_dataset: fresh
      });
      setExperiment(res);
      const info = await api.getDatasetInfo();
      setDatasetInfo(info);
    } catch (err) {
      alert('Experiment execution failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleGenerateFresh = async () => {
    setGenerating(true);
    try {
      await api.generateDataset(100);
      handleRunExperiment(false);
    } catch (err) {
      alert('Dataset generation failed');
    } finally {
      setGenerating(false);
    }
  };

  if (loading && !experiment) {
    return (
      <div className="py-20 text-center text-slate-500 font-mono text-sm flex flex-col items-center justify-center gap-2">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
        <span>Loading academic benchmark dataset & confusion matrix...</span>
      </div>
    );
  }

  const labels = experiment?.confusion_matrix.labels || ["Healthy", "Low", "Moderate", "High", "Critical"];
  const matrix = experiment?.confusion_matrix.matrix || [];

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <FlaskConical className="w-6 h-6 text-indigo-400" />
            Experimental Evaluation & Benchmark Suite
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Empirical validation on reproducible synthetic prompt evolution dataset with 100+ multi-category records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={api.getDatasetExportUrl('csv')}
            download
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          <a
            href={api.getDatasetExportUrl('json')}
            download
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </a>
          <button
            onClick={() => handleRunExperiment(false)}
            disabled={running}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 fill-current ${running ? 'animate-spin' : ''}`} />
            {running ? 'Evaluating...' : 'Run Benchmark'}
          </button>
        </div>
      </div>

      {/* Dataset Academic Notice */}
      <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-800/40 text-xs text-indigo-300 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Academic Methodology Notice:</strong> The evaluation benchmark dataset is synthetic and is intended for system development, demonstration, benchmarking, and testing rather than representing a real-world labeled corpus. Results report actual calculated metrics.
        </p>
      </div>

      {/* Top Metrics Cards */}
      {experiment && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass-panel p-5 rounded-2xl">
            <span className="text-[11px] font-mono text-slate-400 uppercase">Benchmark Records</span>
            <div className="text-3xl font-extrabold text-white mt-1">{experiment.total_records}</div>
            <div className="text-[10px] text-slate-500 mt-1">10 domain categories</div>
          </div>

          <div className="glass-panel p-5 rounded-2xl">
            <span className="text-[11px] font-mono text-slate-400 uppercase">Accuracy</span>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {(experiment.metrics.accuracy * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-1">Classification match</div>
          </div>

          <div className="glass-panel p-5 rounded-2xl">
            <span className="text-[11px] font-mono text-slate-400 uppercase">Macro Precision</span>
            <div className="text-3xl font-extrabold text-cyan-400 mt-1">
              {(experiment.metrics.precision_macro * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-1">Unweighted across tiers</div>
          </div>

          <div className="glass-panel p-5 rounded-2xl">
            <span className="text-[11px] font-mono text-slate-400 uppercase">Macro Recall</span>
            <div className="text-3xl font-extrabold text-amber-400 mt-1">
              {(experiment.metrics.recall_macro * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-1">Sensitivity rate</div>
          </div>

          <div className="glass-panel p-5 rounded-2xl">
            <span className="text-[11px] font-mono text-slate-400 uppercase">Macro F1-Score</span>
            <div className="text-3xl font-extrabold text-purple-400 mt-1">
              {(experiment.metrics.f1_macro * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-1">Harmonic mean</div>
          </div>
        </div>
      )}

      {/* Confusion Matrix Heatmap & Component Drift Distribution */}
      {experiment && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Confusion Matrix Interactive Heatmap */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">Confusion Matrix Heatmap</h2>
                <p className="text-xs text-slate-400">Predicted status vs Synthetic ground-truth label</p>
              </div>
              <Table className="w-4 h-4 text-slate-500" />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs font-mono">
                <thead>
                  <tr>
                    <th className="p-2 text-slate-500 text-[10px] uppercase">True \ Pred</th>
                    {labels.map(l => (
                      <th key={l} className="p-2 text-indigo-400 text-[11px] font-semibold">{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.map((row, i) => (
                    <tr key={i}>
                      <td className="p-2 text-slate-400 text-[11px] font-semibold text-left">{labels[i]}</td>
                      {row.map((val, j) => {
                        const isDiagonal = i === j;
                        const cellColor = isDiagonal
                          ? val > 0 ? 'bg-indigo-600/40 text-white font-bold border border-indigo-500/50' : 'bg-slate-900/60 text-slate-400'
                          : val > 0 ? 'bg-rose-950/40 text-rose-300 border border-rose-900/40' : 'bg-slate-900/20 text-slate-600';
                        return (
                          <td key={j} className="p-1">
                            <div className={`p-2.5 rounded-lg ${cellColor} transition`}>
                              {val}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex justify-between">
              <span>Diagonal = Correctly Classified</span>
              <span>Weighted F1: {(experiment.metrics.f1_weighted * 100).toFixed(1)}%</span>
            </div>
          </div>

          {/* Component Drift Averages in Dataset */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">Benchmark Mean Signal Drift</h2>
                <p className="text-xs text-slate-400">Average drift quantified per component across 100 records</p>
              </div>
              <Layers className="w-4 h-4 text-slate-500" />
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: 'Semantic', score: experiment.metrics.average_semantic_drift, fill: '#6366F1' },
                  { name: 'Lexical', score: experiment.metrics.average_lexical_drift, fill: '#06B6D4' },
                  { name: 'Structural', score: experiment.metrics.average_structural_drift, fill: '#F59E0B' },
                  { name: 'Behavioral', score: experiment.metrics.average_behavioral_drift, fill: '#EC4899' },
                  { name: 'Overall', score: experiment.metrics.average_overall_drift, fill: '#8B5CF6' }
                ]}>
                  <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" domain={[0, 100]} fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                    {[
                      { fill: '#6366F1' },
                      { fill: '#06B6D4' },
                      { fill: '#F59E0B' },
                      { fill: '#EC4899' },
                      { fill: '#8B5CF6' }
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Sample Records Table */}
      {experiment && experiment.sample_results.length > 0 && (
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Dataset Sample Preview</h2>
              <p className="text-xs text-slate-400">First 10 records from the canonical synthetic benchmark</p>
            </div>
            <FileSpreadsheet className="w-4 h-4 text-slate-500" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="pb-2">ID</th>
                  <th className="pb-2">Category</th>
                  <th className="pb-2">Change Type</th>
                  <th className="pb-2">Ground Truth</th>
                  <th className="pb-2">Detected</th>
                  <th className="pb-2">Overall Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {experiment.sample_results.map((rec) => (
                  <tr key={rec.record_id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 text-slate-500">#{rec.record_id}</td>
                    <td className="py-2.5 text-indigo-400">{rec.category}</td>
                    <td className="py-2.5 text-slate-400 truncate max-w-[180px]">{rec.change_type}</td>
                    <td className="py-2.5 font-bold">{rec.drift_label}</td>
                    <td className="py-2.5 font-bold text-white">{rec.detected_status}</td>
                    <td className="py-2.5 text-amber-400 font-semibold">{rec.overall_drift.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
