import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { generateId } from '../utils/storage';
import { Save, ArrowLeft, AlertTriangle, Plus, X, ChevronUp, ChevronDown, Download, Upload, FlaskConical, Trash2 } from 'lucide-react';
import Modal from '../components/Modal';

export default function Settings() {
  const navigate = useNavigate();
  const { state, dispatch } = useData();
  const [form, setForm] = useState(state.settings || {});
  const [saved, setSaved] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const fileInputRef = useRef(null);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const setProfile = (k, v) => setForm(prev => ({ ...prev, userProfile: { ...(prev.userProfile || {}), [k]: v } }));

  // ── 数据处理 ──
  const handleExport = () => {
    const data = { version: '1.0.0', exportedAt: new Date().toISOString(), data: {} };
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('cgos_')) {
        try { data.data[key] = JSON.parse(localStorage.getItem(key)); } catch {}
      }
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `career-growth-os-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportModalOpen(true);
    // 存储文件引用供 confirm 使用
    fileInputRef.current._pendingFile = file;
  };

  const handleImportConfirm = () => {
    const file = fileInputRef.current?._pendingFile;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.data) {
          // 完整快照恢复：写回前先校验备份格式，通过后再清空命名空间、按原 key 完整写回
          const isPlainObject = typeof parsed.data === 'object' && parsed.data !== null && !Array.isArray(parsed.data);
          const keysAllPrefixed = isPlainObject && Object.keys(parsed.data).every(k => k.startsWith('cgos_'));
          if (!isPlainObject || !keysAllPrefixed) {
            alert('导入失败：备份格式不正确');
            return;
          }
          Object.keys(localStorage)
            .filter(k => k.startsWith('cgos_'))
            .forEach(k => localStorage.removeItem(k));
          Object.entries(parsed.data).forEach(([key, value]) => {
            localStorage.setItem(key, JSON.stringify(value));
          });
          window.location.reload();
        }
      } catch {
        alert('导入失败：文件格式错误');
      }
    };
    reader.readAsText(file);
    setImportModalOpen(false);
  };

  const handleClearAll = () => {
    dispatch({ type: 'CLEAR_ALL_DATA' });
    setResetModalOpen(false);
  };

  const handleLoadDemo = () => {
    // 动态导入 sampleData
    import('../utils/sampleData').then(({ getSampleData }) => {
      const sample = getSampleData();
      const migrated = {
        settings: { ...state.settings, ...sample.settings },
        companies: (sample.companies || []).map(c => ({
          ...c, id: c.id || generateId(),
          statusHistory: [{ status: c.status || 'watching', date: c.createdAt || new Date().toISOString(), note: '初始状态' }],
        })),
        interviews: (sample.interviews || []).map(i => ({ ...i, id: i.id || generateId() })),
        tasks: (sample.tasks || []).map(t => ({ ...t, id: t.id || generateId(), status: t.status || 'pending' })),
        books: (sample.books || []).map(b => ({ ...b, id: b.id || generateId() })),
        practices: (sample.practices || []).map(p => ({ ...p, id: p.id || generateId(), content: p.content || {} })),
        insights: (sample.insights || []).map(i => ({ ...i, id: i.id || generateId() })),
        reviews: (sample.reviews || []).map(r => ({ ...r, id: r.id || generateId() })),
        activities: (sample.activities || []).map(a => ({ ...a, id: a.id || generateId() })),
        goals: [{ label: '产品经理', system: true }, { label: '项目经理', system: true }],
        skillLibrary: ['分析思考', '沟通协作', '数据能力', '项目管理', '业务理解', '专业技能', '其它'],
        tags: state.tags,
        knowledgeTags: state.knowledgeTags,
      };
      dispatch({ type: 'IMPORT_DATA', payload: migrated });
      setDemoModalOpen(false);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch({ type: 'UPDATE_SETTINGS', payload: form });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const fields = [
    { key: 'careerStartDate', label: '秋招开始日期', type: 'date', desc: '秋招周期的第一天' },
    { key: 'careerEndDate', label: '秋招截止日期', type: 'date', desc: '倒计时目标日期' },
    { key: 'targetPositions', label: '目标岗位', type: 'text', desc: '如：产品经理、策略产品经理' },
    { key: 'dailyApplyTarget', label: '每日投递目标', type: 'number', desc: '每天计划投递的公司数量' },
    { key: 'totalApplyTarget', label: '总投递目标', type: 'number', desc: '秋招期间计划投递的总公司数' },
    { key: 'interviewTarget', label: '面试目标', type: 'number', desc: '计划参加的面试场次' },
    { key: 'dailyStudyTarget', label: '每日学习目标（分钟）', type: 'number', desc: '每天计划学习的分钟数' },
  ];

  return (
    <div className="max-w-[680px]">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-stone-100 transition-colors">
          <ArrowLeft className="w-4 h-4 text-stone-500" />
        </button>
        <div>
          <h1 className="text-[18px] font-semibold text-stone-800 tracking-tight">偏好设置</h1>
          <p className="text-[12px] text-stone-400 mt-0.5">配置秋招目标与个人成长参数</p>
        </div>
      </div>

      {/* 个人信息模块 */}
      <form onSubmit={handleSubmit} className="bg-white border border-stone-200 rounded-xl p-6 space-y-4 mb-5">
        <div>
          <div className="text-[13px] font-semibold text-stone-800 mb-1">个人信息</div>
          <div className="text-[11px] text-stone-400">设置后全局同步到 Dashboard、侧边栏等</div>
        </div>
        <div>
          <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">用户名</label>
          <p className="text-[11px] text-stone-400 mb-2">显示在 Dashboard 与其他页面</p>
          <input
            type="text"
            value={(form.userProfile || {}).username || ''}
            onChange={e => setProfile('username', e.target.value)}
            placeholder="如：Alex、张三"
            className="w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all"
          />
        </div>
      </form>

      {/* 秋招设置 */}
      <form onSubmit={handleSubmit} className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
        <div className="text-[13px] font-semibold text-stone-800 mb-1">秋招目标</div>
        {fields.map(field => (
          <div key={field.key}>
            <label className="text-[12.5px] font-medium text-stone-700 mb-1 block">{field.label}</label>
            <p className="text-[11px] text-stone-400 mb-2">{field.desc}</p>
            <input
              type={field.type}
              value={form[field.key] || ''}
              onChange={e => set(field.key, field.type === 'number' ? parseInt(e.target.value) || 0 : e.target.value)}
              className="w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all"
            />
          </div>
        ))}

        <div className="flex items-center justify-between pt-4 border-t border-stone-100">
          {saved && <span className="text-[12px] text-emerald-600 font-medium">✓ 已保存</span>}
          <button type="submit" className="ml-auto flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-600 text-white text-[13px] font-medium hover:bg-indigo-700 transition-colors shadow-sm">
            <Save className="w-3.5 h-3.5" />保存设置
          </button>
        </div>
      </form>

      {/* 求职目标管理 */}
      <div className="mt-5 bg-white border border-stone-200 rounded-xl p-6">
        <div className="text-[13px] font-semibold text-stone-800 mb-1">求职目标</div>
        <p className="text-[11px] text-stone-400 mb-3">管理你的求职目标岗位，阅读和实践时可关联</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {state.goals.map((g, idx) => (
            <span key={g.label} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[12px] font-medium">
              {g.label}
              <div className="flex items-center gap-0.5 ml-1">
                {idx > 0 && (
                  <button onClick={() => {
                    const newGoals = [...state.goals];
                    [newGoals[idx - 1], newGoals[idx]] = [newGoals[idx], newGoals[idx - 1]];
                    dispatch({ type: 'REORDER_GOALS', payload: newGoals });
                  }} className="w-4 h-4 rounded hover:bg-indigo-100 flex items-center justify-center" title="上移">
                    <ChevronUp className="w-3 h-3" />
                  </button>
                )}
                {idx < state.goals.length - 1 && (
                  <button onClick={() => {
                    const newGoals = [...state.goals];
                    [newGoals[idx], newGoals[idx + 1]] = [newGoals[idx + 1], newGoals[idx]];
                    dispatch({ type: 'REORDER_GOALS', payload: newGoals });
                  }} className="w-4 h-4 rounded hover:bg-indigo-100 flex items-center justify-center" title="下移">
                    <ChevronDown className="w-3 h-3" />
                  </button>
                )}
              </div>
              {!g.system && (
                <button onClick={() => dispatch({ type: 'DELETE_GOAL', payload: g.label })} className="w-4 h-4 rounded hover:bg-indigo-100 flex items-center justify-center" title="删除">
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
        <GoalAddForm onAdd={(label) => dispatch({ type: 'ADD_GOAL', payload: label })} existing={state.goals.map(g => g.label)} />
      </div>

      {/* 能力标签库 */}
      <div className="mt-5 bg-white border border-stone-200 rounded-xl p-6">
        <div className="text-[13px] font-semibold text-stone-800 mb-1">能力标签库</div>
        <p className="text-[11px] text-stone-400 mb-3">管理能力提升标签，阅读和实践时可关联</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {state.skillLibrary.map(s => (
            <span key={s} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium ${
              ['分析思考', '沟通协作', '数据能力', '项目管理', '业务理解', '专业技能', '其它'].includes(s)
                ? 'bg-stone-100 text-stone-600'
                : 'bg-emerald-50 text-emerald-700'
            }`}>
              {s}
              {!['分析思考', '沟通协作', '数据能力', '项目管理', '业务理解', '专业技能', '其它'].includes(s) && (
                <button onClick={() => dispatch({ type: 'DELETE_SKILL', payload: s })} className="w-4 h-4 rounded hover:bg-emerald-100 flex items-center justify-center">
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
        <SkillAddForm onAdd={(label) => dispatch({ type: 'ADD_SKILL', payload: label })} existing={state.skillLibrary} />
      </div>

      {/* 数据管理 */}
      <div className="mt-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
        <div className="text-[13px] font-semibold text-stone-800">数据管理</div>

        {/* 导出 / 导入 */}
        <div className="flex items-center gap-3">
          <button onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 text-stone-700 text-[12px] font-medium hover:bg-stone-50 transition-colors">
            <Download className="w-3.5 h-3.5" />导出数据
          </button>
          <button onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 text-stone-700 text-[12px] font-medium hover:bg-stone-50 transition-colors">
            <Upload className="w-3.5 h-3.5" />导入数据
          </button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>

        <div className="h-px bg-stone-100"></div>

        {/* 加载演示 / 清空 */}
        <div className="flex items-center gap-3">
          <button onClick={() => setDemoModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 text-stone-700 text-[12px] font-medium hover:bg-stone-50 transition-colors">
            <FlaskConical className="w-3.5 h-3.5" />加载演示工作区
          </button>
          <button onClick={() => setResetModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 text-rose-600 text-[12px] font-medium hover:bg-rose-50 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />清空所有数据
          </button>
        </div>
      </div>

      {/* 清空确认 Modal */}
      <Modal open={resetModalOpen} onClose={() => setResetModalOpen(false)} title="⚠️ 确认清空所有数据">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
            <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">确定要清空所有数据？</div>
              <div className="text-[11px] text-stone-500 mt-0.5">此操作不可恢复，请先导出备份</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setResetModalOpen(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={handleClearAll} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">确认清空</button>
          </div>
        </div>
      </Modal>

      {/* 加载演示确认 Modal */}
      <Modal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} title="🧪 加载演示工作区">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
            <FlaskConical className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">加载演示数据将覆盖当前所有数据</div>
              <div className="text-[11px] text-stone-500 mt-0.5">建议先导出当前数据作为备份</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDemoModalOpen(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={handleLoadDemo} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-amber-600 text-white hover:bg-amber-700 shadow-sm">加载演示工作区</button>
          </div>
        </div>
      </Modal>

      {/* 导入确认 Modal */}
      <Modal open={importModalOpen} onClose={() => setImportModalOpen(false)} title="📥 导入数据">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">导入将覆盖当前所有数据</div>
              <div className="text-[11px] text-stone-500 mt-0.5">请确认已备份当前数据</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setImportModalOpen(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={handleImportConfirm} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">确认导入</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}


/* ─── 新增目标表单 ─── */
function GoalAddForm({ onAdd, existing }) {
  const [val, setVal] = useState('');
  const add = () => {
    const trimmed = val.trim();
    if (!trimmed || existing.includes(trimmed)) return;
    onAdd(trimmed);
    setVal('');
  };
  return (
    <div className="flex items-center gap-2">
      <input value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') add(); }}
        placeholder="例如：AI产品经理"
        className="flex-1 text-[12px] border border-stone-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-400" />
      <button onClick={add} disabled={!val.trim() || existing.includes(val.trim())}
        className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-[12px] font-medium disabled:opacity-40 flex items-center gap-1">
        <Plus className="w-3 h-3" />新增
      </button>
    </div>
  );
}

/* ─── 新增能力标签表单 ─── */
function SkillAddForm({ onAdd, existing }) {
  const [val, setVal] = useState('');
  const add = () => {
    const trimmed = val.trim();
    if (!trimmed || existing.includes(trimmed)) return;
    onAdd(trimmed);
    setVal('');
  };
  return (
    <div className="flex items-center gap-2">
      <input value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') add(); }}
        placeholder="例如：Prompt Engineering"
        className="flex-1 text-[12px] border border-stone-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-400" />
      <button onClick={add} disabled={!val.trim() || existing.includes(val.trim())}
        className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-[12px] font-medium disabled:opacity-40 flex items-center gap-1">
        <Plus className="w-3 h-3" />新增
      </button>
    </div>
  );
}
