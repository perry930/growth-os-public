import { useState, useEffect } from 'react';
import Modal from '../Modal';
import CompanySelector from '../common/CompanySelector';

export default function AnalysisBasisModal({
  open,
  onClose,
  mode,
  position,
  resume,
  resumes,
  resumeVersions,
  companies,
  onConfirm,
}) {
  const [step, setStep] = useState('select-resume');
  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [selectedVersionId, setSelectedVersionId] = useState(null);
  const [jdRaw, setJdRaw] = useState('');
  const [saveJdToCareer, setSaveJdToCareer] = useState(false);
  const [error, setError] = useState('');

  // Reset on open
  useEffect(() => {
    if (open) {
      setStep(mode === 'resume-to-position' ? 'select-position' : 'select-resume');
      setSelectedResumeId(mode === 'resume-to-position' ? resume?.id : null);
      setSelectedVersionId(mode === 'resume-to-position' ? resume?.currentVersionId : null);
      setJdRaw(mode === 'position-to-resume' ? (position?.jdRaw || '') : '');
      setSaveJdToCareer(false);
      setError('');
    }
  }, [open, mode, position, resume]);

  // Get selectable resumes (only 基础简历 / type === 'master')
  const baseResumes = resumes.filter(r => r.type === 'master');

  // Get versions for selected resume
  const selectedResume = resumes.find(r => r.id === selectedResumeId);
  const versions = resumeVersions
    .filter(v => v.resumeId === selectedResumeId)
    .sort((a, b) => b.versionNumber - a.versionNumber);

  // Validation
  const canProceedFromResume = selectedResumeId && selectedVersionId;
  const hasJd = jdRaw.trim().length > 0;
  const analysisMode = hasJd ? 'jd-specific' : 'generic-role';

  const handleConfirm = () => {
    if (mode === 'position-to-resume') {
      if (!canProceedFromResume) { setError('请选择基础简历和版本'); return; }
    } else {
      if (!selectedResumeId) { setError('请选择基础简历'); return; }
      if (!selectedVersionId) { setError('请选择版本'); return; }
      // F2A Dual-Mode: JD is NOT required; generic-role fallback supported
    }

    onConfirm({
      positionId: mode === 'position-to-resume' ? position.id : null,
      resumeVersionId: selectedVersionId,
      jdRaw: jdRaw.trim(),
      analysisMode,
      saveJdToCareer: saveJdToCareer && mode === 'resume-to-position',
    });
  };

  // Step: select resume (Position → Resume mode)
  if (step === 'select-resume') {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="选择基础简历"
        footer={
          <>
            <button onClick={onClose} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button
              onClick={() => { if (canProceedFromResume) setStep('confirm-jd'); }}
              disabled={!canProceedFromResume}
              className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40"
            >下一步</button>
          </>
        }
      >
        <div className="space-y-4">
          {error && <div className="text-[12px] text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{error}</div>}
          {baseResumes.length === 0 && (
            <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              请先创建基础简历
            </div>
          )}
          <div className="space-y-2">
            {baseResumes.map(r => {
              const v = resumeVersions.find(vv => vv.id === r.currentVersionId);
              return (
                <div
                  key={r.id}
                  onClick={() => { setSelectedResumeId(r.id); setSelectedVersionId(r.currentVersionId); setError(''); }}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedResumeId === r.id
                      ? 'border-indigo-400 bg-indigo-50'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="text-[13px] font-medium text-stone-800">{r.name}</div>
                  {v && <div className="text-[11px] text-stone-400 mt-0.5">当前使用：v{v.versionNumber}</div>}
                </div>
              );
            })}
          </div>

          {selectedResume && (
            <div>
              <div className="text-[12px] font-medium text-stone-700 mb-1.5">使用版本</div>
              <div className="space-y-1">
                {versions.map(v => (
                  <label key={v.id} className="flex items-center gap-2 text-[12px] text-stone-700 cursor-pointer">
                    <input
                      type="radio"
                      name="version"
                      checked={selectedVersionId === v.id}
                      onChange={() => setSelectedVersionId(v.id)}
                      className="accent-indigo-600"
                    />
                    <span>v{v.versionNumber} · {v.label}</span>
                    {v.id === selectedResume.currentVersionId && (
                      <span className="text-[10px] text-indigo-500 font-medium">当前使用</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    );
  }

  // Step: select position (Resume → Position mode)
  if (step === 'select-position') {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="选择分析岗位"
        footer={
          <>
            <button onClick={onClose} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button
              onClick={() => {
                const pos = companies.find(c => c.id === selectedResumeId); // reuse state var for position
                setJdRaw(pos?.jdRaw || '');
                setStep('confirm-jd');
              }}
              disabled={!selectedResumeId}
              className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40"
            >下一步</button>
          </>
        }
      >
        <div className="space-y-4">
          {error && <div className="text-[12px] text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{error}</div>}
          <CompanySelector
            value={selectedResumeId}
            onChange={(company) => setSelectedResumeId(company ? company.id : null)}
            companies={companies}
            placeholder="选择岗位"
          />
        </div>
      </Modal>
    );
  }

  // Step: confirm JD
  if (step === 'confirm-jd') {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="确认岗位 JD"
        footer={
          <>
            <button onClick={() => setStep(mode === 'position-to-resume' ? 'select-resume' : 'select-position')} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">上一步</button>
            <button
              onClick={handleConfirm}
              className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
            >确认分析</button>
          </>
        }
      >
        <div className="space-y-4">
          {!jdRaw.trim() && (
            <div>
              <div className="text-[12px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-2">
                ⚠️ 当前岗位未填写具体 JD。本次分析将结合岗位名称及已有岗位信息，基于该岗位类别的通用能力要求进行分析。结果不代表该公司的具体招聘要求。
              </div>
              <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">粘贴 JD（可选）</label>
              <textarea
                value={jdRaw}
                onChange={e => { setJdRaw(e.target.value); setError(''); }}
                placeholder="粘贴岗位 JD 文本以获得更精确的具体岗位分析..."
                rows={6}
                className="w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all resize-none"
              />
              {mode === 'resume-to-position' && jdRaw.trim() && (
                <label className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveJdToCareer}
                    onChange={e => setSaveJdToCareer(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  同时保存到岗位记录
                </label>
              )}
            </div>
          )}

          {jdRaw.trim() && (
            <div>
              <div className="text-[12.5px] font-medium text-stone-700 mb-1">岗位 JD</div>
              <div className="bg-stone-50 rounded-lg p-3 text-[13px] text-stone-700 leading-relaxed max-h-[200px] overflow-y-auto whitespace-pre-wrap border border-stone-100">
                {jdRaw}
              </div>
              <div className="text-[11px] text-stone-400 mt-1">来源：Career 岗位记录</div>
              {mode === 'resume-to-position' && (
                <label className="flex items-center gap-1.5 text-[11px] text-stone-500 mt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveJdToCareer}
                    onChange={e => setSaveJdToCareer(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  同时保存到岗位记录
                </label>
              )}
            </div>
          )}
        </div>
      </Modal>
    );
  }

  return null;
}
