import { useState, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { resolveTagLabel, resolveTagColor, JOB_SOURCES, INTERVIEW_DIMENSIONS_V2 } from '../utils/constants';
import InterviewForm from '../components/career/InterviewForm';
import EmptyState from '../components/EmptyState';
import AnalysisBasisModal from '../components/resume/AnalysisBasisModal';

// tab 列表
const TABS = [
  { id: 'overview',  label: '总览',     icon: '📋' },
  { id: 'jd',       label: 'JD 分析',   icon: '📄' },
  { id: 'match',    label: '匹配度',    icon: '🎯' },
  { id: 'strategy', label: '我的策略',  icon: '🧭' },
  { id: 'prepare',  label: '准备清单',  icon: '✅' },
  { id: 'timeline', label: '时间线',    icon: '📅' },
  { id: 'interviews', label: '面试',    icon: '🎤' },
];

// 来源快速选项 + 自定义
const SOURCE_OPTIONS = [
  { key: 'official', label: '官网' },
  { key: 'nowcoder', label: '牛客' },
  { key: 'boss', label: 'BOSS' },
  { key: 'referral', label: '内推' },
  { key: 'senior', label: '学长学姐' },
  { key: 'custom', label: '自定义' },
];

export default function CompanyDetail() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const { state, dispatch } = useData();
  const { companies, tags, interviews } = state;

  const company = companies.find(c => c.id === companyId);
  const [activeTab, setActiveTab] = useState('overview');
  const [form, setForm] = useState({}); // 本地编辑缓冲
  const [analysisModalOpen, setAnalysisModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [interviewModal, setInterviewModal] = useState(false);
  const [editingInterview, setEditingInterview] = useState(null);
  const [deleteInterviewModal, setDeleteInterviewModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const companyInterviews = useMemo(() =>
    (interviews || []).filter(iv => iv.companyId === companyId)
      .sort((a, b) => (b.interviewDate || '').localeCompare(a.interviewDate || '')),
    [interviews, companyId]
  );

  // 面试统计
  const interviewStats = useMemo(() => {
    if (companyInterviews.length === 0) return { count: 0, avgScore: null, lastDate: null };
    let total = 0, cnt = 0;
    companyInterviews.forEach(iv => {
      (iv.questions || []).forEach(q => {
        const vals = Object.values(q.scores || {}).filter(v => v > 0);
        if (vals.length) { total += vals.reduce((a, b) => a + b, 0) / vals.length; cnt++; }
      });
    });
    return {
      count: companyInterviews.length,
      avgScore: cnt > 0 ? (total / cnt).toFixed(1) : null,
      lastDate: companyInterviews[0]?.interviewDate || null,
    };
  }, [companyInterviews]);

  // ── 保存状态（跨字段共享） ──
  const [saveState, setSaveState] = useState({}); // { [fieldKey]: 'saving' | 'saved' | null }
  const saveTimers = useRef({});
  const triggerSave = useCallback((key) => {
    setSaveState(prev => ({ ...prev, [key]: 'saving' }));
    if (saveTimers.current[key]) clearTimeout(saveTimers.current[key]);
    saveTimers.current[key] = setTimeout(() => {
      setSaveState(prev => ({ ...prev, [key]: 'saved' }));
      saveTimers.current[key] = setTimeout(() => {
        setSaveState(prev => ({ ...prev, [key]: null }));
      }, 1500);
    }, 350);
  }, []);

  if (!company) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <div className="text-[48px] mb-4">🏢</div>
        <div className="text-[16px] font-medium text-stone-700 mb-2">该岗位已删除</div>
        <div className="text-[13px] text-stone-500 mb-4">仅保留历史关联记录</div>
        <button onClick={() => navigate('/career')} className="text-[13px] text-indigo-600 hover:underline">返回 Career</button>
      </div>
    );
  }

  const patch = (obj) => dispatch({ type: 'UPDATE_COMPANY', payload: { id: company.id, ...obj } });
  const updateField = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const addPrepItem = (text) => dispatch({ type: 'ADD_PREP_ITEM', payload: { companyId: company.id, text } });
  const togglePrep = (itemId) => dispatch({ type: 'TOGGLE_PREP_ITEM', payload: { companyId: company.id, itemId } });
  const removePrep = (itemId) => dispatch({ type: 'DELETE_PREP_ITEM', payload: { companyId: company.id, itemId } });
  const addTimeline = (item) => dispatch({ type: 'ADD_TIMELINE_ITEM', payload: { companyId: company.id, item: { ...item, date: item.date || new Date().toISOString().split('T')[0] } } });
  const removeTimeline = (itemId) => dispatch({ type: 'DELETE_TIMELINE_ITEM', payload: { companyId: company.id, itemId } });

  const openInterviewAdd = () => { setEditingInterview(null); setInterviewModal(true); };
  const openInterviewEdit = (iv) => { setEditingInterview(iv); setInterviewModal(true); };
  const handleInterviewSave = (data) => {
    if (editingInterview) dispatch({ type: 'UPDATE_INTERVIEW', payload: { ...editingInterview, ...data, companyId } });
    else dispatch({ type: 'ADD_INTERVIEW', payload: { ...data, companyId, companyName: company.name, position: company.position } });
    setInterviewModal(false); setEditingInterview(null);
  };
  const handleInterviewDelete = (id) => {
    setDeleteId(id);
    setDeleteInterviewModal(true);
  };
  const confirmInterviewDelete = () => {
    dispatch({ type: 'DELETE_INTERVIEW', payload: deleteId });
    setDeleteInterviewModal(false);
    setDeleteId(null);
  };
  const duplicateInterview = (iv) =>
    dispatch({ type: 'ADD_INTERVIEW', payload: { ...iv, id: undefined, companyId: company.id, companyName: company.name, position: company.position } });

  const handleDelete = () => {
    dispatch({ type: 'DELETE_COMPANY', payload: company.id });
    setDeleteModal(false);
    navigate('/career');
  };

  // 来源字段展示
  const sourceDisplay = (src) => {
    const found = SOURCE_OPTIONS.find(s => s.key === src);
    return found ? found.label : src;
  };

  const Field = ({ label, value, fieldKey, type = 'text', rows, placeholder }) => (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">{label}</label>
        <SaveChip fieldKey={fieldKey} />
      </div>
      {rows ? (
        <textarea value={(form[fieldKey] ?? value) || ''} rows={rows} placeholder={placeholder}
          onChange={e => updateField(fieldKey, e.target.value)}
          onBlur={() => { if (form[fieldKey] !== undefined) { patch({ [fieldKey]: form[fieldKey] }); triggerSave(fieldKey); setForm(p => { const n = { ...p }; delete n[fieldKey]; return n; }); } }}
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 resize-none transition-all" />
      ) : (
        <input type={type} value={(form[fieldKey] ?? value) || ''} placeholder={placeholder}
          onChange={e => updateField(fieldKey, e.target.value)}
          onBlur={() => { if (form[fieldKey] !== undefined) { patch({ [fieldKey]: form[fieldKey] }); triggerSave(fieldKey); setForm(p => { const n = { ...p }; delete n[fieldKey]; return n; }); } }}
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 transition-all" />
      )}
    </div>
  );

  const tagLabel = (id) => resolveTagLabel(tags, id);
  const tagColor = (id) => resolveTagColor(tags, id);
  const statusLabel = (s) => (state.settings.statuses.find(x => x.id === s) || {}).label || s;

  const SaveChip = ({ fieldKey }) => {
    const state = saveState[fieldKey];
    if (!state) return null;
    return (
      <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${state === 'saving' ? 'text-indigo-500' : 'text-emerald-600'}`}>
        {state === 'saving' ? (
          <span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />保存中…</span>
        ) : '✓ 已保存'}
      </span>
    );
  };

  const prepItems = company.preparation || [];
  const timeline = (company.timeline || []).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/career')} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-stone-100 text-stone-500">←</button>
          <div>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[13px] font-semibold text-white" style={{ backgroundColor: tagColor(company.industry) }}>{company.name?.[0] || '?'}</div>
              <div>
                <div className="text-[16px] font-semibold text-stone-800">{company.name}</div>
                <div className="text-[12px] text-stone-400">{company.position}</div>
              </div>
              {company.isFavorite && <span className="text-[13px]">📌</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={openInterviewAdd} className="text-[11px] text-white bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 rounded-md flex items-center gap-1">
            🎤 记录面试
          </button>
          <button onClick={() => setDeleteModal(true)} className="text-[11px] text-rose-500 hover:bg-rose-50 px-2.5 py-1 rounded-md">🗑️ 删除</button>
        </div>
      </div>

      {/* AI 简历分析 CTA */}
      <div className="mb-4">
        <button
          onClick={() => setAnalysisModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[13px] font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-sm"
        >
          AI 简历分析
        </button>
      </div>

      {/* Meta chips */}
      <div className="flex items-center gap-2 flex-wrap mb-4">
        <span className="text-[11px] px-2 py-1 rounded-md bg-stone-100 text-stone-600">{statusLabel(company.status)}</span>
        <span className="text-[11px] px-2 py-1 rounded-md text-white" style={{ backgroundColor: tagColor(company.industry) }}>{tagLabel(company.industry)}</span>
        {company.positionType && <span className="text-[11px] px-2 py-1 rounded-md bg-indigo-50 text-indigo-600">{tagLabel(company.positionType)}</span>}
        {company.businessDirection && <span className="text-[11px] px-2 py-1 rounded-md bg-amber-50 text-amber-600">{tagLabel(company.businessDirection)}</span>}
        {company.city && <span className="text-[11px] px-2 py-1 rounded-md bg-stone-100 text-stone-600">📍 {company.city}</span>}
        {company.recruitmentBatch && <span className="text-[11px] px-2 py-1 rounded-md bg-stone-100 text-stone-600">{company.recruitmentBatch}</span>}
        {company.priority && company.priority !== 'medium' && (
          <span className={`text-[11px] px-2 py-1 rounded-md ${company.priority === 'high' ? 'bg-rose-100 text-rose-600' : 'bg-stone-100 text-stone-500'}`}>优先级: {company.priority === 'high' ? '高' : '低'}</span>
        )}
        {company.source && <span className="text-[11px] px-2 py-1 rounded-md bg-purple-50 text-purple-600" title={company.source}>来源: {sourceDisplay(company.source)}</span>}
      </div>

      {/* 面试统计条 */}
      {companyInterviews.length > 0 && (
        <div className="bg-gradient-to-r from-indigo-50/60 to-purple-50/40 border border-indigo-100/50 rounded-xl px-4 py-3 mb-4 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5"><span className="text-[12px] text-stone-500">面试次数</span><span className="text-[15px] font-bold font-mono text-indigo-700">{interviewStats.count}</span></div>
          {interviewStats.avgScore && <div className="flex items-center gap-1.5"><span className="text-[12px] text-stone-500">平均评分</span><span className="text-[15px] font-bold font-mono text-amber-600">{interviewStats.avgScore}</span></div>}
          {interviewStats.lastDate && <div className="flex items-center gap-1.5"><span className="text-[12px] text-stone-500">最近一次</span><span className="text-[12px] text-stone-700 font-medium">{interviewStats.lastDate}</span></div>}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-0 border-b border-stone-200 mb-5 overflow-x-auto">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2.5 text-[12.5px] flex items-center gap-1.5 border-b-2 transition-all whitespace-nowrap ${
              activeTab === tab.id ? 'border-indigo-700 text-indigo-700 font-medium' : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}>
            <span>{tab.icon}</span><span>{tab.label}</span>
            {tab.id === 'interviews' && companyInterviews.length > 0 && <span className="text-[10px] text-stone-400">({companyInterviews.length})</span>}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="公司" value={company.name} fieldKey="name" />
            <Field label="岗位" value={company.position} fieldKey="position" />
            <Field label="部门" value={company.department} fieldKey="department" placeholder="部门" />
            <Field label="城市" value={company.city} fieldKey="city" placeholder="如：北京" />
            <Field label="招聘批次" value={company.recruitmentBatch} fieldKey="recruitmentBatch" />
            <Field label="薪资范围" value={company.salaryRange} fieldKey="salaryRange" />
            {/* 来源下拉 + 自定义 */}
            <SourceField value={company.source} onChange={(v) => patch({ source: v })} form={form} setForm={setForm} />
            <Field label="截止日期" value={company.deadline} fieldKey="deadline" type="date" />
            <Field label="投递日期" value={company.appliedDate} fieldKey="appliedDate" type="date" />
            <Field label="岗位链接" value={company.link} fieldKey="link" type="url" placeholder="https://..." />
            <Field label="备注" value={company.note} fieldKey="note" rows={2} placeholder="备注信息" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider mb-1.5">状态变更历史</div>
            <div className="space-y-1">
              {(company.statusHistory || []).slice().reverse().map((h, i) => (
                <div key={i} className="flex items-center gap-2 text-[11px] text-stone-600">
                  <span className="text-stone-400 w-20 flex-shrink-0">{(h.date || '').slice(0, 10)}</span>
                  <span className="font-medium">{statusLabel(h.status)}</span>
                  {h.note && <span className="text-stone-400 truncate">{h.note}</span>}
                </div>
              ))}
              {(!company.statusHistory || company.statusHistory.length === 0) && <div className="text-[11px] text-stone-400">暂无变更记录</div>}
            </div>
          </div>
        </div>
      )}

      {/* JD */}
      {activeTab === 'jd' && (
        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
          <Field label="JD 原文" value={company.jdRaw} fieldKey="jdRaw" rows={6} placeholder="粘贴完整 JD..." />
          <Field label="核心要求" value={company.jdRequirements} fieldKey="jdRequirements" rows={3} placeholder="提炼核心要求..." />
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">关键词</label>
            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
              {(company.jdKeywords || []).map((k, i) => <span key={i} className="text-[11px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-600">{k}</span>)}
              {(!company.jdKeywords || company.jdKeywords.length === 0) && <span className="text-[11px] text-stone-400">暂无关键词</span>}
            </div>
            <KeywordEditor keywords={company.jdKeywords || []} onSave={(ks) => patch({ jdKeywords: ks })} />
          </div>
        </div>
      )}

      {/* Match */}
      {activeTab === 'match' && (
        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
          <Field label="匹配优势" value={company.matchStrengths} fieldKey="matchStrengths" rows={3} placeholder="我的匹配点..." />
          <Field label="能力差距" value={company.matchGaps} fieldKey="matchGaps" rows={3} placeholder="需要弥补的短板..." />
          <Field label="需补充学习" value={company.learningNeeded} fieldKey="learningNeeded" rows={3} placeholder="计划补充的知识/技能..." />
        </div>
      )}

      {/* Strategy */}
      {activeTab === 'strategy' && (
        <div className="bg-white border border-stone-200 rounded-xl p-5">
          <Field label="我的策略" value={company.myStrategy} fieldKey="myStrategy" rows={8}
            placeholder={"Why: 这个岗位为什么吸引我...\n匹配: 我的 xx 经验直接可用...\n准备: 重点准备 yy 问题..."} />
        </div>
      )}

      {/* Prep checklist */}
      {activeTab === 'prepare' && (
        <div>
          <div className="bg-white border border-stone-200 rounded-xl p-4 mb-3 space-y-2">
            {prepItems.length === 0 && <div className="text-[12px] text-stone-400 py-6 text-center">还没有准备清单，添加第一个吧</div>}
            {prepItems.map(p => (
              <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-stone-50">
                <input type="checkbox" checked={!!p.done} onChange={() => togglePrep(p.id)} className="w-4 h-4 rounded border-stone-300 text-indigo-600" />
                <span className={`flex-1 text-[12.5px] ${p.done ? 'text-stone-400 line-through' : 'text-stone-700'}`}>{p.text}</span>
                <button onClick={() => removePrep(p.id)} className="text-[11px] text-rose-400 hover:underline">删除</button>
              </div>
            ))}
          </div>
          <AddPrepForm onAdd={addPrepItem} />
        </div>
      )}

      {/* Timeline */}
      {activeTab === 'timeline' && (
        <div className="space-y-3">
          <AddTimelineForm onAdd={addTimeline} statuses={state.settings.statuses} />
          <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2">
            {timeline.length === 0 && <div className="text-[12px] text-stone-400 py-6 text-center">还没有时间线节点</div>}
            {timeline.map((t, i) => (
              <div key={t.id || i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-stone-50">
                <span className="text-[11px] font-mono text-stone-400 w-24 flex-shrink-0">{(t.date || '').slice(0, 10)}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-stone-100 text-stone-600 font-medium">{statusLabel(t.eventType || 'other')}</span>
                {t.note && <span className="flex-1 text-[12px] text-stone-600 truncate">{t.note}</span>}
                <button onClick={() => removeTimeline(t.id)} className="text-[11px] text-rose-400 hover:underline">删除</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interviews */}
      {activeTab === 'interviews' && (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <button onClick={openInterviewAdd} className="text-[11px] text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-md flex items-center gap-1">
              + 新建面试复盘
            </button>
          </div>
          <InterviewList interviews={companyInterviews} onEdit={openInterviewEdit} onDelete={handleInterviewDelete} onDuplicate={duplicateInterview} />
        </div>
      )}

      {/* Delete confirm Modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setDeleteModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 modal-enter border border-stone-200 p-6 space-y-4">
            <div className="text-[16px] font-semibold text-stone-800">⚠️ 确认删除岗位</div>
            <div className="text-[13px] text-stone-600">
              确认删除 <span className="font-medium text-stone-800">{company.name}</span> 的岗位「{company.position}」？
            </div>
            <div className="text-[12px] text-stone-400">该岗位的所有准备清单、时间线、面试复盘也一并不能恢复。</div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setDeleteModal(false)} className="text-[12px] text-stone-600 hover:bg-stone-100 px-4 py-1.5 rounded-lg">取消</button>
              <button onClick={handleDelete} className="text-[12px] font-medium text-white bg-rose-500 hover:bg-rose-600 px-4 py-1.5 rounded-lg shadow-sm">确认删除</button>
            </div>
          </div>
        </div>
      )}

      {/* Interview Form Modal */}
      <InterviewForm
        open={interviewModal}
        onClose={() => { setInterviewModal(false); setEditingInterview(null); }}
        initial={editingInterview}
        companies={companies}
        dispatch={dispatch}
      />

      {/* Delete Interview Confirm Modal */}
      {deleteInterviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setDeleteInterviewModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 modal-enter border border-stone-200 p-6 space-y-4">
            <div className="text-[16px] font-semibold text-stone-800">⚠️ 确认删除面试复盘</div>
            <div className="text-[13px] text-stone-600">确认删除该面试复盘？删除后不可恢复。</div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setDeleteInterviewModal(false)} className="text-[12px] text-stone-600 hover:bg-stone-100 px-4 py-1.5 rounded-lg">取消</button>
              <button onClick={confirmInterviewDelete} className="text-[12px] font-medium text-white bg-rose-500 hover:bg-rose-600 px-4 py-1.5 rounded-lg shadow-sm">确认删除</button>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Basis Modal */}
      <AnalysisBasisModal
        open={analysisModalOpen}
        onClose={() => setAnalysisModalOpen(false)}
        mode="position-to-resume"
        position={company}
        resumes={state.resumes}
        resumeVersions={state.resumeVersions}
        companies={state.companies}
        onConfirm={(basis) => {
          setAnalysisModalOpen(false);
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

/* ─── Helpers ─── */
function KeywordEditor({ keywords, onSave }) {
  const [val, setVal] = useState('');
  const add = () => { if (val.trim()) { onSave([...keywords, val.trim()]); setVal(''); } };
  return (
    <div className="mt-2 flex items-center gap-2">
      <input value={val} onChange={e => setVal(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); }} placeholder="输入后回车添加"
        className="flex-1 text-[11px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400" />
      <button type="button" onClick={add} className="text-[11px] px-2 py-1 rounded bg-indigo-600 text-white">添加</button>
    </div>
  );
}

function AddPrepForm({ onAdd }) {
  const [text, setText] = useState('');
  const add = () => { if (text.trim()) { onAdd(text.trim()); setText(''); } };
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-4 flex items-center gap-2">
      <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); }} placeholder="添加准备项..."
        className="flex-1 text-[12px] border border-stone-200 rounded-lg px-3 py-1.5 outline-none focus:border-indigo-400" />
      <button onClick={add} className="text-[12px] px-3 py-1.5 rounded-lg bg-indigo-600 text-white">添加</button>
    </div>
  );
}

function AddTimelineForm({ onAdd, statuses }) {
  const [val, setVal] = useState({ eventType: 'applied', date: '', note: '' });
  const add = () => { if (!val.date) return; onAdd(val); setVal({ eventType: 'applied', date: '', note: '' }); };
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-4">
      <div className="text-[11px] font-semibold text-stone-600 mb-2">+ 新增时间节点</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <select value={val.eventType} onChange={e => setVal(p => ({ ...p, eventType: e.target.value }))} className="text-[11px] border border-stone-200 rounded px-2 py-1.5 bg-white">
          {statuses.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <input type="date" value={val.date} onChange={e => setVal(p => ({ ...p, date: e.target.value }))} className="text-[11px] border border-stone-200 rounded px-2 py-1.5" />
        <input value={val.note} onChange={e => setVal(p => ({ ...p, note: e.target.value }))} placeholder="备注（可选）" className="text-[11px] border border-stone-200 rounded px-2 py-1.5" />
      </div>
      <button onClick={add} className="mt-2 text-[11px] px-3 py-1.5 rounded bg-indigo-600 text-white">添加节点</button>
    </div>
  );
}

function InterviewList({ interviews, onEdit, onDelete, onDuplicate }) {
  if (!interviews || interviews.length === 0) {
    return <div className="bg-white border border-stone-200 rounded-xl p-8 text-center text-[12px] text-stone-400">该岗位暂无面试复盘<br /><span className="text-[10px]">点击右上角「新建面试复盘」开始记录</span></div>;
  }
  return (
    <div className="space-y-3">
      {interviews.map(iv => {
        const borderColor = iv.status === 'passed' ? 'border-l-emerald-400' : iv.status === 'rejected' ? 'border-l-rose-400' : 'border-l-blue-400';
        const hasQuestions = iv.questions && iv.questions.length > 0;
        const roundLabel = ({ first: '一面', second: '二面', hr: 'HR面', final: '终面' })[iv.round] || iv.round;
        const statusLabel = ({ preparing: '准备中', scheduled: '已安排', passed: '通过', rejected: '未通过', pending: '待反馈' })[iv.status] || iv.status;
        const statusColor = ({ preparing: 'bg-blue-50 text-blue-600', scheduled: 'bg-amber-50 text-amber-600', passed: 'bg-emerald-50 text-emerald-700', rejected: 'bg-rose-50 text-rose-600', pending: 'bg-stone-100 text-stone-600' })[iv.status] || 'bg-stone-100 text-stone-500';
        // avg score of this interview
        let avg = 0, cnt = 0;
        (iv.questions || []).forEach(q => { const vals = Object.values(q.scores || {}).filter(v => v > 0); if (vals.length) { avg += vals.reduce((a, b) => a + b, 0) / vals.length; cnt++; } });
        const ivAvg = cnt > 0 ? (avg / cnt).toFixed(1) : null;
        return (
          <div key={iv.id} className={`bg-white border border-stone-200 rounded-xl p-4 border-l-4 ${borderColor}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[12px] font-semibold text-stone-800">{iv.companyName}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600">{roundLabel}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${statusColor}`}>{statusLabel}</span>
                <span className="text-[10px] text-stone-400">{iv.interviewDate}</span>
                {ivAvg && <span className="text-[10px] font-mono text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">{ivAvg}</span>}
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => onEdit(iv)} className="text-[10px] text-indigo-500 hover:underline">编辑</button>
                <button onClick={() => onDuplicate(iv)} className="text-[10px] text-stone-500 hover:underline">复制</button>
                <button onClick={() => onDelete(iv.id)} className="text-[10px] text-rose-400 hover:underline">删除</button>
              </div>
            </div>
            {hasQuestions && (
              <details className="group">
                <summary className="text-[11px] text-indigo-600 cursor-pointer hover:underline list-none">查看 {iv.questions.length} 道题目</summary>
                <div className="mt-2 space-y-2">
                  {iv.questions.map((q, qi) => (
                    <div key={qi} className="p-2 bg-stone-50 rounded text-[11px] text-stone-700">
                      <div className="font-medium">Q{qi + 1}. {q.question}</div>
                      {q.optimizedAnswer && <div className="text-emerald-600 mt-1">✨ {q.optimizedAnswer}</div>}
                    </div>
                  ))}
                </div>
              </details>
            )}
            {iv.nextActions && <div className="mt-2 text-[11px] text-stone-500">📌 {iv.nextActions}</div>}
          </div>
        );
      })}
    </div>
  );
}

function SourceField({ value, onChange, form, setForm }) {
  const isPreset = SOURCE_OPTIONS.some(s => s.key === value);
  const [mode, setMode] = useState(isPreset ? 'preset' : value ? 'custom' : 'preset');
  const [presetVal, setPresetVal] = useState(isPreset ? value : '');
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef(null);
  const flashSave = () => {
    setSaving(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaving(false), 1500);
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-0.5">
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">来源</label>
        {saving && <span className="text-[11px] font-medium text-emerald-600">✓ 已保存</span>}
      </div>
      <div className="mt-1 space-y-1">
        <div className="flex items-center gap-1.5">
          {['preset', 'custom'].map(m => (
            <button key={m} type="button" onClick={() => setMode(m)}
              className={`px-2 py-1 text-[11px] rounded ${mode === m ? 'bg-indigo-600 text-white' : 'bg-white border border-stone-200 text-stone-500 hover:border-stone-300'}`}>
              {m === 'preset' ? '预设' : '自定义'}
            </button>
          ))}
        </div>
        {mode === 'preset' ? (
          <select value={presetVal} onChange={e => { setPresetVal(e.target.value); onChange(e.target.value); flashSave(); }}
            className="w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
            <option value="">未设置</option>
            {SOURCE_OPTIONS.filter(s => s.key !== 'custom').map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        ) : (
          <input type="text" value={form.source ?? value} onChange={e => setForm(p => ({ ...p, source: e.target.value }))}
            onBlur={() => { if (form.source) { onChange(form.source); setForm(p => { const n = { ...p }; delete n.source; return n; }); flashSave(); } }}
            placeholder="如：公众号、猎头、线下招聘会..." className="w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        )}
      </div>
    </div>
  );
}

