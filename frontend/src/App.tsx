import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Prompts } from './pages/Prompts';
import { PromptDetail } from './pages/PromptDetail';
import { PromptCompare } from './pages/PromptCompare';
import { PromptAnalyze } from './pages/PromptAnalyze';
import { TestCases } from './pages/TestCases';
import { Analytics } from './pages/Analytics';
import { Experiments } from './pages/Experiments';
import { Settings } from './pages/Settings';
import { ErrorBoundary } from './components/ErrorBoundary';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="prompts" element={<Prompts />} />
            <Route path="prompts/:id" element={<PromptDetail />} />
            <Route path="prompts/:id/compare" element={<PromptCompare />} />
            <Route path="prompts/:id/analyze" element={<PromptAnalyze />} />
            <Route path="test-cases" element={<TestCases />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="experiments" element={<Experiments />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
