import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Sliders,
  ShieldCheck,
  Cpu,
  Save,
  RefreshCw,
  AlertCircle,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { SystemSettings } from '../types';

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.getSettings()
      .then(res => setSettings(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !settings) {
    return (
      <div className="py-20 text-center text-slate-500 font-mono text-sm flex items-center justify-center gap-2">
        <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" />
        <span>Loading system configuration parameters...</span>
      </div>
    );
  }

  const handleWeightChange = (key: keyof SystemSettings, val: number) => {
    setSettings(prev => prev ? { ...prev, [key]: val } : null);
    setSaveSuccess(false);
    setValidationError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    // Validate weights sum to ~1.0
    const sum = settings.semantic_weight + settings.lexical_weight + settings.structural_weight + settings.behavioral_weight;
    if (Math.abs(sum - 1.0) > 0.01) {
      setValidationError(`Weights must sum to 100% (1.00). Current sum: ${(sum * 100).toFixed(1)}%`);
      return;
    }

    // Validate thresholds monotonic order
    if (!(settings.healthy_threshold < settings.low_threshold && 
          settings.low_threshold < settings.moderate_threshold && 
          settings.moderate_threshold < settings.high_threshold)) {
      setValidationError('Classification thresholds must strictly follow: Healthy < Low Drift < Moderate Drift < High Drift.');
      return;
    }

    setValidationError(null);
    setSaving(true);

    try {
      const updated = await api.updateSettings(settings);
      setSettings(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const totalWeightPercent = (
    (settings.semantic_weight + settings.lexical_weight + settings.structural_weight + settings.behavioral_weight) * 100
  ).toFixed(1);

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
          <SettingsIcon className="w-6 h-6 text-indigo-400" />
          System Settings & Drift Calibration
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Tune the multi-signal drift weights, classification thresholds, and runtime model provider.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Weight Allocation Card */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                Multi-Signal Component Weights
              </h2>
              <p className="text-xs text-slate-400">
                Formula: Overall Drift = w_s · Semantic + w_l · Lexical + w_st · Structural + w_b · Behavioral
              </p>
            </div>
            <span className={`text-xs font-mono px-2.5 py-1 rounded-lg font-bold ${
              totalWeightPercent === '100.0' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40' : 'bg-rose-950 text-rose-400 border border-rose-800/40'
            }`}>
              Total Weight: {totalWeightPercent}%
            </span>
          </div>

          {validationError && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-indigo-300">Semantic Weight (Meaning)</span>
                <span className="font-mono text-white">{(settings.semantic_weight * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.semantic_weight}
                onChange={(e) => handleWeightChange('semantic_weight', parseFloat(e.target.value))}
                className="w-full accent-indigo-500 bg-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-cyan-300">Lexical Weight (Vocabulary)</span>
                <span className="font-mono text-white">{(settings.lexical_weight * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.lexical_weight}
                onChange={(e) => handleWeightChange('lexical_weight', parseFloat(e.target.value))}
                className="w-full accent-cyan-500 bg-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-amber-300">Structural Weight (Directives)</span>
                <span className="font-mono text-white">{(settings.structural_weight * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.structural_weight}
                onChange={(e) => handleWeightChange('structural_weight', parseFloat(e.target.value))}
                className="w-full accent-amber-500 bg-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-pink-300">Behavioral Weight (Test Outputs)</span>
                <span className="font-mono text-white">{(settings.behavioral_weight * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.behavioral_weight}
                onChange={(e) => handleWeightChange('behavioral_weight', parseFloat(e.target.value))}
                className="w-full accent-pink-500 bg-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Severity Thresholds Card */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="pb-3 border-b border-slate-800">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Drift Severity Classification Thresholds (%)
            </h2>
            <p className="text-xs text-slate-400">
              Categorizes overall drift into standard tiers. Overall score &gt; High threshold triggers Critical alerts.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-emerald-400 mb-1">Healthy Bound (&le; %)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={settings.healthy_threshold}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  handleWeightChange('healthy_threshold', isNaN(val) ? 0 : val);
                }}
                className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-cyan-400 mb-1">Low Drift Bound (&le; %)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={settings.low_threshold}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  handleWeightChange('low_threshold', isNaN(val) ? 0 : val);
                }}
                className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-amber-400 mb-1">Moderate Bound (&le; %)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={settings.moderate_threshold}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  handleWeightChange('moderate_threshold', isNaN(val) ? 0 : val);
                }}
                className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-orange-400 mb-1">High Drift Bound (&le; %)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={settings.high_threshold}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  handleWeightChange('high_threshold', isNaN(val) ? 0 : val);
                }}
                className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Active Range Preview */}
          <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 border-t border-slate-800/80">
            <span className="text-slate-400">Active Severity Bands:</span>
            <span className="px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/40">
              Healthy: 0% – {settings.healthy_threshold}%
            </span>
            <span>&rarr;</span>
            <span className="px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-800/40">
              Low: &le; {settings.low_threshold}%
            </span>
            <span>&rarr;</span>
            <span className="px-2 py-0.5 rounded bg-amber-950/80 text-amber-400 border border-amber-800/40">
              Moderate: &le; {settings.moderate_threshold}%
            </span>
            <span>&rarr;</span>
            <span className="px-2 py-0.5 rounded bg-orange-950/80 text-orange-400 border border-orange-800/40">
              High: &le; {settings.high_threshold}%
            </span>
            <span>&rarr;</span>
            <span className="px-2 py-0.5 rounded bg-rose-950/80 text-rose-400 border border-rose-800/40">
              Critical: &gt; {settings.high_threshold}%
            </span>
          </div>
        </div>

        {/* Runtime Model Provider */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="pb-3 border-b border-slate-800">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Runtime Model Engine
            </h2>
            <p className="text-xs text-slate-400">
              Provider used for generating model completions during behavioral testing.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <input
                type="checkbox"
                id="mockMode"
                checked={settings.mock_mode}
                onChange={(e) => handleWeightChange('mock_mode', e.target.checked as any)}
                className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-0"
              />
              <div>
                <label htmlFor="mockMode" className="text-xs font-bold text-white block">
                  Deterministic Mock Mode
                </label>
                <span className="text-[11px] text-slate-400">
                  Enables 100% offline reproducible evaluations without external API keys.
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Provider Adapter</label>
              <select
                value={settings.model_provider}
                onChange={(e) => handleWeightChange('model_provider', e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="gemini">Google Gemini (Fast & Free Cloud - gemini-1.5-flash)</option>
                <option value="ollama">Ollama (Local LLM - llama3.2:3b)</option>
                <option value="mock">MockModelProvider (Local Deterministic)</option>
                <option value="openai">OpenAIModelProvider (Requires OPENAI_API_KEY in .env)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between pt-2">
          {saveSuccess ? (
            <span className="text-xs text-emerald-400 font-mono flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Calibration preferences saved! All drift scores & severity classifications updated.
            </span>
          ) : <span />}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Persisting...' : 'Save Configuration'}
          </button>
        </div>
      </form>
    </div>
  );
};
