import axios from 'axios';
import {
  Prompt,
  PromptVersion,
  DriftResult,
  TestCase,
  Alert,
  DashboardSummary,
  ComparisonData,
  DatasetInfo,
  ExperimentResult,
  SystemSettings
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Dashboard
  getDashboardSummary: () => client.get<DashboardSummary>('/dashboard/summary').then(r => r.data),

  // Prompts
  getPrompts: (category?: string, search?: string) =>
    client.get<Prompt[]>('/prompts', { params: { category, search } }).then(r => r.data),

  getPrompt: (id: number) => client.get<Prompt>(`/prompts/${id}`).then(r => r.data),

  createPrompt: (payload: {
    name: string;
    description?: string;
    category: string;
    tags?: string;
    threshold: number;
    initial_prompt: string;
    author?: string;
  }) => client.post<Prompt>('/prompts', payload).then(r => r.data),

  updatePrompt: (id: number, payload: Partial<Prompt>) =>
    client.put<Prompt>(`/prompts/${id}`, payload).then(r => r.data),

  deletePrompt: (id: number) => client.delete(`/prompts/${id}`),

  // Versions
  getPromptVersions: (promptId: number) =>
    client.get<PromptVersion[]>(`/prompts/${promptId}/versions`).then(r => r.data),

  createPromptVersion: (promptId: number, payload: {
    prompt_text: string;
    author?: string;
    change_description?: string;
    set_as_current?: boolean;
  }) => client.post<PromptVersion>(`/prompts/${promptId}/versions`, payload).then(r => r.data),

  // Drift
  analyzeDrift: (payload: {
    prompt_id: number;
    baseline_version_id?: number;
    current_version_id?: number;
    semantic_weight?: number;
    lexical_weight?: number;
    structural_weight?: number;
    behavioral_weight?: number;
  }) => client.post<DriftResult>('/drift/analyze', payload).then(r => r.data),

  getPromptDriftHistory: (promptId: number) =>
    client.get<DriftResult[]>(`/drift/prompts/${promptId}/drift`).then(r => r.data),

  getRecentDrift: (limit = 10) =>
    client.get<any[]>('/drift/recent', { params: { limit } }).then(r => r.data),

  compareVersions: (promptId: number, baseId?: number, currId?: number) =>
    client.get<ComparisonData>(`/drift/prompts/${promptId}/compare`, {
      params: { base_id: baseId, curr_id: currId }
    }).then(r => r.data),

  // Test Cases
  getTestCases: (promptId?: number) =>
    client.get<TestCase[]>('/test-cases', { params: { prompt_id: promptId } }).then(r => r.data),

  createTestCase: (payload: {
    prompt_id: number;
    name: string;
    input_text: string;
    expected_behavior?: string;
  }) => client.post<TestCase>('/test-cases', payload).then(r => r.data),

  updateTestCase: (id: number, payload: Partial<TestCase>) =>
    client.put<TestCase>(`/test-cases/${id}`, payload).then(r => r.data),

  deleteTestCase: (id: number) => client.delete(`/test-cases/${id}`),

  runTestCase: (id: number) => client.post<any>(`/test-cases/${id}/run`).then(r => r.data),

  runAllTestCases: (promptId: number) =>
    client.post<any>('/test-cases/run-all', null, { params: { prompt_id: promptId } }).then(r => r.data),

  // Alerts
  getAlerts: (status?: string, severity?: string, promptId?: number) =>
    client.get<Alert[]>('/alerts', { params: { status, severity, prompt_id: promptId } }).then(r => r.data),

  updateAlertStatus: (id: number, status: 'New' | 'Investigating' | 'Resolved') =>
    client.put<Alert>(`/alerts/${id}`, { status }).then(r => r.data),

  // Dataset
  getDatasetInfo: () => client.get<DatasetInfo>('/dataset/info').then(r => r.data),

  generateDataset: (recordsCount = 100) =>
    client.post<DatasetInfo>('/dataset/generate', null, { params: { records_count: recordsCount } }).then(r => r.data),

  getDatasetExportUrl: (format: 'csv' | 'json' = 'csv') => `${API_BASE_URL}/dataset/export?format=${format}`,

  // Experiments
  runExperiment: (payload: {
    run_name?: string;
    sample_size?: number;
    use_fresh_dataset?: boolean;
  }) => client.post<ExperimentResult>('/experiments/run', payload).then(r => r.data),

  getExperiments: () => client.get<any[]>('/experiments').then(r => r.data),

  getExperiment: (id: number) => client.get<ExperimentResult>(`/experiments/${id}`).then(r => r.data),

  // Settings
  getSettings: () => client.get<SystemSettings>('/settings').then(r => r.data),

  updateSettings: (payload: SystemSettings) =>
    client.put<SystemSettings>('/settings', payload).then(r => r.data),
};
