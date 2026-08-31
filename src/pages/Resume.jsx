import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Plus } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ResumeCard from '../components/resume/ResumeCard';
import CreateResumeModal from '../components/resume/CreateResumeModal';
import ViewResumeModal from '../components/resume/ViewResumeModal';
import AnalysisBasisModal from '../components/resume/AnalysisBasisModal';

export default function Resume() {
  const navigate = useNavigate();
  const { state, dispatch } = useData();
  const { resumes, resumeVersions, companies } = state;

  const [createOpen, setCreateOpen] = useState(false);
  const [viewResume, setViewResume] = useState(null);

  // Group resumes
  const masterResumes = resumes.filter(r => r.type === 'master');
  const targetedResumes = resumes.filter(r => r.type === 'targeted');

  // Helper: get current version for a resume
  const getVersion = (resume) => {
    if (!resume.currentVersionId) return null;
    return resumeVersions.find(v => v.id === resume.currentVersionId) || null;
  };

  const handleCreate = (payload) => {
    dispatch({ type: 'ADD_RESUME', payload });
    setCreateOpen(false);
  };

  const handleSaveVersion = (payload) => {
    dispatch({ type: 'ADD_RESUME_VERSION', payload });
  };

  const handleSwitchVersion = (resumeId, versionId) => {
    dispatch({ type: 'SET_CURRENT_RESUME_VERSION', payload: { resumeId, versionId } });
  };

  const handleDeleteVersion = (payload) => {
    dispatch({ type: 'DELETE_RESUME_VERSION', payload });
  };

  const handleOpenResume = (resume) => {
    setViewResume(resume);
  };

  const [analysisResume, setAnalysisResume] = useState(null);

  const handleAnalyze = (resume) => {
    setViewResume(null);
    setAnalysisResume(resume);
  };

  return (
    <div className="max-w-[680px]">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[20px] font-semibold text-stone-800 tracking-tight">简历中心</h1>
          <p className="text-[12px] text-stone-400 mt-0.5">管理你的基础简历与岗位定制版本</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-[13px] font-medium hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />新建简历
        </button>
      </div>

      {/* Empty state */}
      {resumes.length === 0 && (
        <EmptyState
          icon="📄"
          title="还没有简历"
          subtitle="创建你的第一份简历，后续可以针对具体岗位生成定制版本。"
          actionLabel="创建第一份简历"
          onAction={() => setCreateOpen(true)}
        />
      )}

      {/* Master Resume section */}
      {masterResumes.length > 0 && (
        <div className="mb-6">
          <div className="text-[16px] font-semibold text-stone-800 mb-3">基础简历</div>
          <div className="space-y-3">
            {masterResumes.map(resume => (
              <ResumeCard
                key={resume.id}
                resume={resume}
                version={getVersion(resume)}
                onOpen={handleOpenResume}
              />
            ))}
          </div>
        </div>
      )}

      {/* Targeted Resume section */}
      {targetedResumes.length > 0 && (
        <div className="mb-6">
          <div className="text-[16px] font-semibold text-stone-800 mb-3">岗位定制简历</div>
          <div className="space-y-3">
            {targetedResumes.map(resume => (
              <ResumeCard
                key={resume.id}
                resume={resume}
                version={getVersion(resume)}
                onOpen={handleOpenResume}
              />
            ))}
          </div>
        </div>
      )}

      {/* Create modal */}
      <CreateResumeModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreate}
        companies={companies}
      />

      {/* View modal */}
      <ViewResumeModal
        open={!!viewResume}
        onClose={() => setViewResume(null)}
        resume={viewResume}
        version={viewResume ? getVersion(viewResume) : null}
        onSaveVersion={handleSaveVersion}
        resumeVersions={resumeVersions}
        onSwitchVersion={handleSwitchVersion}
        onDeleteVersion={handleDeleteVersion}
        onAnalyze={handleAnalyze}
        companies={companies}
      />

      {/* Analysis Basis Modal (Resume → Position) */}
      <AnalysisBasisModal
        open={!!analysisResume}
        onClose={() => setAnalysisResume(null)}
        mode="resume-to-position"
        resume={analysisResume}
        resumes={resumes}
        resumeVersions={resumeVersions}
        companies={companies}
        onConfirm={(basis) => {
          setAnalysisResume(null);
          const params = new URLSearchParams({
            positionId: basis.positionId,
            resumeVersionId: basis.resumeVersionId,
          });
          navigate(`/analysis/resume-job?${params.toString()}`);
        }}
      />
    </div>
  );
}
