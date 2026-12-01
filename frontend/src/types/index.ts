export type DriftSeverity = 'Healthy' | 'Low Drift' | 'Moderate Drift' | 'High Drift' | 'Critical Drift';

export interface PromptVersion {
  id: number;
  prompt_id: number;
  version_number: number;
  prompt_text: string;
  author: string;
  change_description?: string;
  created_at: string;
}

export interface Prompt {
  id: number;
  name: string;
  description: string;
  category: string;
  tags: string;
  threshold: number;
  baseline_version_id?: number;
  current_version_id?: number;
  created_at: string;
  updated_at: string;
  versions: PromptVersion[];
  latest_drift_score: number;
  latest_drift_status: DriftSeverity;
}

export interface DriftResult {
  id: number;
  prompt_id: number;
  baseline_version_id: number;
  current_version_id: number;
  semantic_score: number;
  lexical_score: number;
  structural_score: number;
  behavioral_score: number;
  overall_score: number;
  status: DriftSeverity;
  explanation: string;
  created_at: string;
  details?: {
    lexical?: any;
    structural?: any;
    semantic?: any;
    behavioral?: any;
  };
}

export interface TestCase {
  id: number;
  prompt_id: number;
  name: string;
  input_text: string;
  expected_behavior: string;
  created_at: string;
  latest_baseline_output?: string;
  latest_current_output?: string;
  latest_score?: number;
}

export interface Alert {
  id: number;
  prompt_id: number;
  prompt_name?: string;
  drift_result_id?: number;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  message: string;
  status: 'New' | 'Investigating' | 'Resolved';
  created_at: string;
  resolved_at?: string;
}

export interface DashboardSummary {
  total_prompts: number;
  total_versions: number;
  average_drift: number;
  active_alerts: number;
  critical_alerts: number;
  drift_over_time: Array<{
    timestamp: string;
    prompt_name: string;
    overall_score: number;
    semantic_score: number;
    lexical_score: number;
    structural_score: number;
    behavioral_score: number;
  }>;
  health_distribution: Record<string, number>;
  component_averages: {
    semantic: number;
    lexical: number;
    structural: number;
    behavioral: number;
  };
  frequently_changed_prompts: Array<{
    name: string;
    version_count: number;
  }>;
  recent_drift_events: Array<{
    id: number;
    prompt_id: number;
    prompt_name: string;
    category: string;
    overall_score: number;
    status: DriftSeverity;
    created_at: string;
  }>;
  recent_alerts: Alert[];
}

export interface ComparisonData {
  prompt_id: number;
  baseline_version: PromptVersion;
  current_version: PromptVersion;
  lexical_diff: {
    added: string[];
    removed: string[];
    unchanged: string[];
    jaccard_similarity: number;
    normalized_edit_distance: number;
  };
  structural_diff: {
    added_instructions: string[];
    removed_instructions: string[];
    changed_constraints: string[];
    role_change?: string;
    tone_change?: string;
    task_change?: string;
    output_format_change?: string;
    length_constraint_change?: string;
    structural_drift_score: number;
  };
  semantic_similarity: number;
  semantic_drift: number;
  lexical_similarity: number;
  lexical_drift: number;
  structural_drift: number;
  behavioral_drift: number;
  overall_drift: number;
  status: DriftSeverity;
  explanation: string;
}

export interface DatasetInfo {
  exists: boolean;
  total_records: number;
  categories: string[];
  file_path_csv: string;
  file_path_json: string;
  sample_records: any[];
}

export interface ExperimentResult {
  id: number;
  name: string;
  dataset_name: string;
  total_records: number;
  created_at: string;
  metrics: {
    accuracy: number;
    precision_macro: number;
    recall_macro: number;
    f1_macro: number;
    f1_weighted: number;
    average_semantic_drift: number;
    average_lexical_drift: number;
    average_structural_drift: number;
    average_behavioral_drift: number;
    average_overall_drift: number;
  };
  confusion_matrix: {
    labels: string[];
    matrix: number[][];
  };
  classification_report: Record<string, any>;
  score_distribution: Record<string, number>;
  sample_results: any[];
}

export interface SystemSettings {
  semantic_weight: number;
  lexical_weight: number;
  structural_weight: number;
  behavioral_weight: number;
  healthy_threshold: number;
  low_threshold: number;
  moderate_threshold: number;
  high_threshold: number;
  mock_mode: boolean;
  model_provider: string;
  updated_at?: string;
}
