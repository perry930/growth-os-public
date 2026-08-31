import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { ArrowLeft, Eye, Save } from 'lucide-react';
import { generateId } from '../utils/storage';
import { executeW1, executeW2, executeW3, executeW4, executeW5, createTodoFromRecommendation } from '../services/ai/analysisWorkflow';
import { generatePreview } from '../utils/resumeApply';
import { buildGenericRoleContext } from '../utils/resumeContext';

export default function AnalysisWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const { state, dispatch } = useData();
  const { companies, resumes, resumeVersions } = state;

  const params = new URLSearchParams(location.search);
  const positionId = params.get('positionId');
  const resumeVersionId = params.get('resumeVersionId');
  const urlMode = params.get('analysisMode');

  // Resolve references
  const position = companies.find(c => c.id === positionId);
  const resumeVersion = resumeVersions.find(v => v.id === resumeVersionId);
  const resume = resumeVersion
    ? resumes.find(r => r.id === resumeVersion.resumeId)
    : null;

  // F2A Dual-Mode: resolve analysisMode with backward compatibility
  const jdRaw = position?.jdRaw || '';
  let analysisMode;
  if (urlMode === 'jd-specific' || urlMode === 'generic-role') {
    analysisMode = urlMode;
  } else if (jdRaw.trim()) {
    analysisMode = 'jd-specific';
  } else {
    analysisMode = 'generic-role';
  }

  // Validate with specific error messages
  const hasError = !positionId || !resumeVersionId || !position || !resumeVersion || !resume;

  if (hasError) {
    let errorTitle = '分析参数不完整';
    let errorMessage = '请重新从岗位详情或简历中心进入';

    if (!positionId || !position) {
      errorTitle = '目标岗位不存在或已被删除';
      errorMessage = '请从岗位详情重新进入';
    } else if (!resumeVersionId || !resumeVersion) {
      errorTitle = '所选简历版本不存在或已被删除';
      errorMessage = '请从简历中心重新选择版本';
    } else if (!resume) {
      errorTitle = '对应简历不存在或已被删除';
      errorMessage = '请从简历中心重新进入';
    }

    return (
      <div className="max-w-[680px]">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-stone-100 transition-colors">
            <ArrowLeft className="w-4 h-4 text-stone-500" />
          </button>
          <h1 className="text-[20px] font-semibold text-stone-800 tracking-tight">AI 简历分析</h1>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-[13px] text-amber-700">
          <div className="font-medium mb-1">{errorTitle}</div>
          <div className="text-[12px] text-amber-600 mb-3">{errorMessage}</div>
          <div className="flex gap-2">
            <button onClick={() => navigate('/career')} className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white border border-amber-200 text-amber-700 hover:bg-amber-50">
              岗位详情
            </button>
            <button onClick={() => navigate('/resume')} className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white border border-amber-200 text-amber-700 hover:bg-amber-50">
              简历中心
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Build genericRoleContext for generic mode
  const genericRoleContext = analysisMode === 'generic-role' ? buildGenericRoleContext(position) : null;

  return (
    <div className="max-w-[800px]">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-stone-100 transition-colors">
          <ArrowLeft className="w-4 h-4 text-stone-500" />
        </button>
        <h1 className="text-[20px] font-semibold text-stone-800 tracking-tight">AI 简历分析</h1>
      </div>

      {/* Analysis basis */}
      <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 mb-5">
        <div>
          <div className="text-[11px] font-medium text-stone-400 uppercase tracking-wider mb-1">岗位</div>
          <div className="text-[15px] font-semibold text-stone-800">
            {position.name} · {position.position}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-400 uppercase tracking-wider mb-1">使用简历</div>
          <div className="text-[14px] text-stone-700">
            {resume.name} · v{resumeVersion.versionNumber}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-medium text-stone-400 uppercase tracking-wider mb-1">岗位 JD</div>
          {jdRaw ? (
            <div className="bg-stone-50 rounded-lg p-3 text-[13px] text-stone-700 leading-relaxed max-h-[200px] overflow-y-auto whitespace-pre-wrap border border-stone-100">
              {jdRaw}
            </div>
          ) : (
            <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              岗位 JD 尚未填写
            </div>
          )}
          <div className="text-[11px] text-stone-400 mt-1">来源：Career 岗位记录</div>
        </div>
      </div>

      {/* Analysis action */}
      <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100/50 rounded-xl p-5 text-center mb-5">
        <div className="text-[14px] font-medium text-stone-700 mb-2">分析准备就绪</div>
        <div className="text-[12px] text-stone-500 mb-4">AI 简历分析将依次执行：岗位分析 → 匹配诊断 → 简历优化 → 行动建议</div>
        <button
          onClick={async () => {
            const runId = generateId();
            const basis = { positionId, resumeVersionId, jdRaw, analysisMode, genericRoleContext };

            // Start analysis run
            dispatch({
              type: 'START_ANALYSIS',
              payload: { positionId, resumeVersionId, jdRaw, analysisMode, genericRoleContext }
            });

            // Execute W1 → W2 → W3 → W4
            const w1Result = await executeW1(dispatch, runId, state, basis);
            if (!w1Result.success) return;

            const w2Result = await executeW2(dispatch, runId, state, basis);
            if (!w2Result.success) return;

            const w3Result = await executeW3(dispatch, runId, state, basis);
            if (!w3Result.success) return;

            const w4Result = await executeW4(dispatch, runId, state, basis);
            if (!w4Result.success) return;

            // W5: Final validation & snapshot
            executeW5(dispatch, runId, state, basis);
          }}
          className="px-6 py-2.5 rounded-lg text-[13px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
        >
          开始分析
        </button>
      </div>

      {/* Recommendations section */}
      {(() => {
        const run = state.analysisRuns.find(r => r.positionId === positionId && r.resumeVersionId === resumeVersionId && r.status === 'success');
        const snapshot = state.analysisSnapshots.find(s => s.analysisRunId === run?.id);
        const recommendationResult = run?.intermediateResults?.recommendation;
        const recommendations = recommendationResult?.recommendations || [];

        if (!run || !recommendationResult) return null;

        return (
          <div className="bg-white border border-stone-200 rounded-xl p-5">
            <div className="text-[15px] font-semibold text-stone-800 mb-4">行动建议</div>
            {recommendations.length === 0 ? (
              <div className="text-[13px] text-stone-400 py-4 text-center">暂无行动建议</div>
            ) : (
              <div className="space-y-3">
                {recommendations.map(rec => {
                  const duplicateTask = (state.tasks || []).find(t =>
                    t.sourceRecommendationId === rec.id &&
                    t.sourceAnalysisRunId === run.id &&
                    t.status !== 'completed'
                  );

                  return (
                    <div key={rec.id} className="border border-stone-100 rounded-lg p-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-[13px] font-medium text-stone-800">{rec.title}</div>
                          <div className="text-[12px] text-stone-500 mt-1">{rec.rationale}</div>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                          rec.priority === 'critical' ? 'bg-rose-100 text-rose-700' :
                          rec.priority === 'high' ? 'bg-amber-100 text-amber-700' :
                          rec.priority === 'medium' ? 'bg-blue-100 text-blue-700' :
                          'bg-stone-100 text-stone-600'
                        }`}>{rec.priority}</span>
                      </div>

                      {rec.action?.description && (
                        <div className="text-[12px] text-stone-600 bg-stone-50 rounded p-2 mb-2">{rec.action.description}</div>
                      )}

                      {/* Status-specific UI */}
                      {rec.status === 'blocked' ? (
                        <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded px-2 py-1">
                          ⛔ 该建议已被阻止：{rec.blockedReason || '无法安全执行'}
                        </div>
                      ) : rec.status === 'needs-clarification' && rec.type !== 'clarify' ? (
                        <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded px-2 py-1">
                          ❓ 该建议需要先澄清，无法直接加入待办
                        </div>
                      ) : duplicateTask ? (
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-stone-500">已有关联待办</span>
                          <button
                            onClick={() => navigate(`/todo?taskId=${duplicateTask.id}`)}
                            className="text-[12px] text-indigo-600 hover:underline font-medium"
                          >
                            查看待办
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            const result = createTodoFromRecommendation(rec, { positionId, resumeVersionId, jdRaw }, snapshot, dispatch);
                            if (!result.success) {
                              alert(result.error || '创建待办失败');
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                          加入待办
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* F2A-U15A: Resume Optimization Review section */}
      {(() => {
        const run = state.analysisRuns.find(r => r.positionId === positionId && r.resumeVersionId === resumeVersionId && r.status === 'success');
        const snapshot = state.analysisSnapshots.find(s => s.analysisRunId === run?.id);
        const resumeOptimization = run?.intermediateResults?.resumeOptimization;
        const modifications = resumeOptimization?.modifications || [];

        if (!run || !resumeOptimization || modifications.length === 0) return null;

        return (
          <ResumeOptimizationReview
            modifications={modifications}
            resumeVersion={resumeVersion}
            run={run}
            snapshot={snapshot}
            dispatch={dispatch}
            navigate={navigate}
          />
        );
      })()}
    </div>
  );
}

// ─── F2A-U15A: Resume Optimization Review Component ─────────────────────────

function ResumeOptimizationReview({ modifications, resumeVersion, run, snapshot, dispatch, navigate }) {
  const [acceptedIds, setAcceptedIds] = useState(new Set());
  const [rejectedIds, setRejectedIds] = useState(new Set());
  const [showPreview, setShowPreview] = useState(false);

  // Eligible for mechanical apply
  const isEligible = (mod) => {
    if (mod.status !== 'proposed') return false;
    return ['rewrite', 'keyword-alignment', 'remove', 'emphasize', 'deemphasize'].includes(mod.modificationType);
  };

  // Review-only types
  const isReviewOnly = (mod) => {
    return ['reorder', 'structure', 'other'].includes(mod.modificationType);
  };

  const toggleAccept = (modId) => {
    setAcceptedIds(prev => {
      const next = new Set(prev);
      if (next.has(modId)) {
        next.delete(modId);
      } else {
        next.add(modId);
        setRejectedIds(r => { const n = new Set(r); n.delete(modId); return n; });
      }
      return next;
    });
  };

  const toggleReject = (modId) => {
    setRejectedIds(prev => {
      const next = new Set(prev);
      if (next.has(modId)) {
        next.delete(modId);
      } else {
        next.add(modId);
        setAcceptedIds(a => { const n = new Set(a); n.delete(modId); return n; });
      }
      return next;
    });
  };

  // Compute preview
  const acceptedMods = modifications.filter(m => acceptedIds.has(m.id) && isEligible(m));
  const previewResult = useMemo(() => {
    if (acceptedMods.length === 0) {
      return { success: true, content: resumeVersion.content, stale: [], collisions: [], errors: [] };
    }
    return generatePreview(resumeVersion.content, acceptedMods);
  }, [acceptedMods, resumeVersion.content]);

  const hasErrors = previewResult.stale?.length > 0 || previewResult.collisions?.length > 0 || previewResult.errors?.length > 0;
  const canSave = acceptedMods.length > 0 && !hasErrors && previewResult.success;

  const handleSave = () => {
    if (!canSave) return;
    if (!snapshot) {
      alert('无法创建新版本：未找到分析快照');
      return;
    }

    dispatch({
      type: 'ADD_RESUME_VERSION',
      payload: {
        resumeId: resumeVersion.resumeId,
        content: previewResult.content,
        label: `v${(resumeVersion.versionNumber || 0) + 1}`,
        sourceVersionId: resumeVersion.id,
        sourceAnalysisRunId: run.id,
        sourceSnapshotId: snapshot.id,
        appliedModificationIds: previewResult.appliedIds || [],
      },
    });

    alert('已保存为新版本');
    navigate('/resume');
  };

  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5 mt-5">
      <div className="text-[15px] font-semibold text-stone-800 mb-4">简历优化建议</div>

      <div className="space-y-3">
        {modifications.map(mod => {
          const eligible = isEligible(mod);
          const reviewOnly = isReviewOnly(mod);
          const isAccepted = acceptedIds.has(mod.id);
          const isRejected = rejectedIds.has(mod.id);

          return (
            <div key={mod.id} className="border border-stone-100 rounded-lg p-4">
              {/* Header */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                  mod.status === 'proposed' ? 'bg-emerald-100 text-emerald-700' :
                  mod.status === 'blocked' ? 'bg-rose-100 text-rose-700' :
                  mod.status === 'pending-evaluation' ? 'bg-amber-100 text-amber-700' :
                  'bg-stone-100 text-stone-600'
                }`}>{mod.status}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-medium">{mod.modificationType}</span>
                {mod.riskLevel === 'high' && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-medium">⚠️ 高风险</span>
                )}
                {mod.requiresR4 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-medium">R4 已评估</span>
                )}
              </div>

              {/* Original vs Proposed */}
              <div className="mb-2">
                <div className="text-[11px] text-stone-500 mb-1">原文：</div>
                <div className="text-[12px] text-stone-700 bg-stone-50 rounded p-2 line-through">
                  {mod.resumeAnchor?.sourceText || '(无原文)'}
                </div>
              </div>
              <div className="mb-2">
                <div className="text-[11px] text-stone-500 mb-1">建议修改为：</div>
                <div className="text-[12px] text-stone-700 bg-indigo-50/50 rounded p-2">
                  {mod.modificationType === 'remove' ? '(删除)' : mod.proposedText || '(无建议内容)'}
                </div>
              </div>

              {/* Rationale */}
              {mod.rationale && (
                <div className="text-[11px] text-stone-500 mb-2">
                  <span className="font-medium">理由：</span>{mod.rationale}
                </div>
              )}

              {/* Actions */}
              {eligible ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleAccept(mod.id)}
                    className={`px-3 py-1 rounded text-[11px] font-medium ${
                      isAccepted ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {isAccepted ? '✓ 已接受' : '接受'}
                  </button>
                  <button
                    onClick={() => toggleReject(mod.id)}
                    className={`px-3 py-1 rounded text-[11px] font-medium ${
                      isRejected ? 'bg-rose-600 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {isRejected ? '✓ 已拒绝' : '拒绝'}
                  </button>
                </div>
              ) : reviewOnly ? (
                <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded px-2 py-1">
                  📝 需手动调整
                </div>
              ) : (
                <div className="text-[12px] text-stone-500 bg-stone-50 border border-stone-100 rounded px-2 py-1">
                  {mod.status === 'blocked' ? '⛔ 该建议已被阻止' :
                   mod.status === 'pending-evaluation' ? '⏳ 待评估' :
                   mod.status === 'needs-clarification' ? '❓ 需先澄清' : mod.status}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary + Preview + Save */}
      <div className="mt-4 pt-4 border-t border-stone-100">
        <div className="text-[12px] text-stone-500 mb-3">
          已接受 {acceptedMods.length} 条可自动应用的修改
        </div>

        {/* Validation errors */}
        {hasErrors && (
          <div className="mb-3 space-y-1">
            {previewResult.stale?.length > 0 && (
              <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded px-2 py-1">
                ⚠️ 部分优化建议已失效，因为原简历内容发生变化。请重新分析后再应用。（失效修改: {previewResult.stale.join(', ')}）
              </div>
            )}
            {previewResult.collisions?.length > 0 && (
              <div className="text-[12px] text-amber-600 bg-amber-50 border border-amber-100 rounded px-2 py-1">
                ⚠️ 所选修改存在冲突，请取消其中一项。（冲突: {previewResult.collisions.map(c => c.join(' vs ')).join('; ')}）
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-stone-100 text-stone-600 hover:bg-stone-200 flex items-center gap-1"
          >
            <Eye className="w-3 h-3" />预览优化后简历
          </button>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
          >
            <Save className="w-3 h-3" />保存为新版本
          </button>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="mt-3">
            <div className="text-[11px] font-medium text-stone-500 mb-1">预览：</div>
            <div className="bg-stone-50 rounded-lg p-3 text-[12px] text-stone-700 leading-relaxed max-h-[300px] overflow-y-auto whitespace-pre-wrap border border-stone-100">
              {previewResult.content || resumeVersion.content}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
