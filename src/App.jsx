import { Component } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import CareerHome from './pages/CareerHome';
import CompanyDetail from './pages/CompanyDetail';
import Todo from './pages/Todo';
import Knowledge from './pages/Knowledge';
import Growth from './pages/Growth';
import Settings from './pages/Settings';
import Resume from './pages/Resume';
import AnalysisWorkspace from './pages/AnalysisWorkspace';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, errorInfo: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('React Error:', error, errorInfo);
  }
  render() {
    if (this.state.error) {
      const msg = this.state.error && this.state.error.message ? this.state.error.message : String(this.state.error);
      return (
        <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'Inter, sans-serif', background: '#F0EEEB', minHeight: '100vh' }}>
          <p style={{ fontSize: 14, color: '#e11d48', background: '#fef2f2', padding: 20, borderRadius: 8, maxWidth: 600, margin: '40px auto', textAlign: 'left', wordBreak: 'break-word' }}>
            ERROR: {msg}
          </p>
          <button onClick={() => { localStorage.clear(); window.location.reload(); }}
            style={{ padding: '10px 20px', background: '#4f46e5', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer' }}>
            清除缓存并刷新
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-[1320px] fade-in">
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/career" element={<CareerHome />} />
              <Route path="/career/:companyId" element={<CompanyDetail />} />
              <Route path="/todo" element={<Todo />} />
              <Route path="/knowledge" element={<Knowledge />} />
              <Route path="/growth" element={<Growth />} />
              <Route path="/resume" element={<Resume />} />
              <Route path="/analysis/resume-job" element={<AnalysisWorkspace />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}
