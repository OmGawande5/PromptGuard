import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCode2,
  Plus,
  Search,
  Filter,
  ArrowRight,
  GitCompare,
  Activity,
  Trash2,
  X,
  Sparkles,
  Layers,
  ChevronRight
} from 'lucide-react';
import { api } from '../services/api';
import { Prompt } from '../types';
import { DriftBadge } from '../components/DriftBadge';

const CATEGORIES = [
  'All',
  'Customer Support',
  'Education',
  'Resume Analysis',
  'Product Reviews',
  'Text Summarization',
  'Content Generation',
  'Classification',
  'Data Analysis',
  'Coding Assistance',
  'Information Extraction'
];

export const Prompts: React.FC = () => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>(CATEGORIES);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Form state
  const [formName, setFormName] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('Customer Support');
  const [customCategory, setCustomCategory] = useState<string>('');
  const [isCustomCategory, setIsCustomCategory] = useState<boolean>(false);
  const [formDescription, setFormDescription] = useState<string>('');
  const [formTags, setFormTags] = useState<string>('production,v1');
  const [formThreshold, setFormThreshold] = useState<number>(60.0);
  const [formInitialPrompt, setFormInitialPrompt] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const syncAllCategories = () => {
    api.getPrompts()
      .then(res => {
        const catSet = new Set<string>(CATEGORIES.filter(c => c !== 'All'));
        res.forEach(p => {
          if (p.category && p.category.trim()) catSet.add(p.category.trim());
        });
        setAllCategories(['All', ...Array.from(catSet)]);
      })
      .catch(err => console.error(err));
  };

  useEffect(() => {
    syncAllCategories();
  }, []);

  const fetchPrompts = () => {
    setLoading(true);
    api.getPrompts(selectedCategory === 'All' ? undefined : selectedCategory, searchQuery || undefined)
      .then(res => setPrompts(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPrompts();
  }, [selectedCategory, searchQuery]);

  const handleCreatePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formInitialPrompt) return;

    const resolvedCategory = isCustomCategory ? customCategory.trim() : formCategory;
    if (!resolvedCategory) {
      alert('Please specify a category.');
      return;
    }

    setSubmitting(true);
    try {
      await api.createPrompt({
        name: formName,
        category: resolvedCategory,
        description: formDescription,
        tags: formTags,
        threshold: formThreshold,
        initial_prompt: formInitialPrompt
      });
      setIsModalOpen(false);
      // Reset form
      setFormName('');
      setFormDescription('');
      setFormInitialPrompt('');
      setCustomCategory('');
      setIsCustomCategory(false);
      setFormCategory(resolvedCategory);
      syncAllCategories();
      fetchPrompts();
    } catch (err) {
      alert('Error creating prompt. Check backend logs.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePrompt = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete prompt "${name}" and all historical versions?`)) return;
    try {
      await api.deletePrompt(id);
      fetchPrompts();
    } catch (err) {
      alert('Failed to delete prompt');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            Prompt Catalog & Version Registry
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse, manage, and audit versioned system prompts with integrated drift surveillance.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition"
        >
          <Plus className="w-4 h-4" />
          Create Prompt
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search prompt name or intent..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-900/80 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 md:pb-0 scrollbar-none">
          {allCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition shrink-0 ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Prompts Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm font-mono">Loading prompt registry...</div>
      ) : prompts.length === 0 ? (
        <div className="glass-panel p-12 rounded-2xl text-center">
          <FileCode2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No Prompts Found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            No prompts match your current filter query. Create a new prompt to begin drift tracking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {prompts.map((prompt) => (
            <div
              key={prompt.id}
              className="glass-panel glass-panel-hover p-6 rounded-2xl flex flex-col justify-between border border-slate-800/80"
            >
              <div>
                {/* Category & Drift Badge */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-medium font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                    {prompt.category}
                  </span>
                  <DriftBadge status={prompt.latest_drift_status} score={prompt.latest_drift_score} size="sm" />
                </div>

                {/* Name & Description */}
                <h3 className="text-base font-bold text-white mb-1.5 hover:text-indigo-400 transition">
                  <Link to={`/prompts/${prompt.id}`}>{prompt.name}</Link>
                </h3>
                <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                  {prompt.description || 'No description provided.'}
                </p>

                {/* Metadata Pills */}
                <div className="flex flex-wrap gap-2 text-[11px] font-mono text-slate-400 mb-5">
                  <span className="bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800">
                    {prompt.versions.length} versions
                  </span>
                  <span className="bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800">
                    Threshold: {prompt.threshold}%
                  </span>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/prompts/${prompt.id}/compare`}
                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-slate-800 transition"
                    title="Compare Versions"
                  >
                    <GitCompare className="w-4 h-4" />
                  </Link>
                  <Link
                    to={`/prompts/${prompt.id}/analyze`}
                    className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800 transition"
                    title="Detailed Drift Analysis"
                  >
                    <Activity className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => handleDeletePrompt(prompt.id, prompt.name)}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                    title="Delete Prompt"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <Link
                  to={`/prompts/${prompt.id}`}
                  className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
                >
                  View Details <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Prompt Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0F172A] border border-slate-700/80 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute right-5 top-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-500" />
              Register New System Prompt
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Establish the baseline prompt definition for continuous version tracking.
            </p>

            <form onSubmit={handleCreatePrompt} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Prompt Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Legal Risk Contract Summarizer"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-300">Category</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (isCustomCategory) {
                          setIsCustomCategory(false);
                          setFormCategory('Customer Support');
                        } else {
                          setIsCustomCategory(true);
                          setFormCategory('__custom__');
                        }
                      }}
                      className="text-[11px] text-indigo-400 hover:text-indigo-300 transition underline underline-offset-2"
                    >
                      {isCustomCategory ? 'Existing List' : '+ New Category'}
                    </button>
                  </div>
                  {isCustomCategory ? (
                    <input
                      type="text"
                      required
                      placeholder="e.g. Healthcare, Legal, Finance..."
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-indigo-500 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                      autoFocus
                    />
                  ) : (
                    <select
                      value={formCategory}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setIsCustomCategory(true);
                          setFormCategory('__custom__');
                        } else {
                          setFormCategory(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                    >
                      {allCategories.filter(c => c !== 'All').map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      <option value="__custom__" className="text-indigo-400 font-semibold">+ Add New Category...</option>
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Alert Threshold (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formThreshold}
                    onChange={(e) => setFormThreshold(parseFloat(e.target.value))}
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Business context and downstream consumer requirements..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Initial Baseline Prompt (V1)</label>
                <textarea
                  rows={4}
                  required
                  placeholder="You are an expert assistant. Summarize incoming inquiries in 100 words..."
                  value={formInitialPrompt}
                  onChange={(e) => setFormInitialPrompt(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Register Baseline Prompt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
