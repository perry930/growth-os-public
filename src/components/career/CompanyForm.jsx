import { useState } from 'react';
import { JOB_SOURCES, hashColor } from '../../utils/constants';

const PRIORITY_OPTIONS = [
  { key: 'high',   label: '高' },
  { key: 'medium', label: '中' },
  { key: 'low',    label: '低' },
];

const CUSTOM = '__custom__';

// 通用：带"自定义"的下拉选择器
function SelectWithCustom({ value, options, onChange, customCategory, placeholder, dispatch, allItems, allItemsForUpdate, kind }) {
  const [showCustom, setShowCustom] = useState(false);
  const [customVal, setCustomVal] = useState('');
  const [lastCreated, setLastCreated] = useState(null); // { id, label, color }

  // 合并 options + 最近新建（避免 re-render 前出现空白选中项）
  let merged = [...options];
  if (lastCreated && !merged.some(o => o.id === lastCreated.id)) merged.push(lastCreated);
  // 让当前 value 也合成（若 options 中找不到）
  if (value && !merged.some(o => o.id === value)) merged = [{ id: value, label: value, color: '#9ca3af' }, ...merged];
  const list = [...merged, { id: CUSTOM, label: '+ 自定义' }];

  const handleSelect = (v) => {
    if (v === CUSTOM) { setShowCustom(true); setCustomVal(''); return; }
    onChange(v);
  };

  const submitCustom = () => {
    const label = customVal.trim();
    if (!label) { setShowCustom(false); return; }
    const color = hashColor(label);
    if (kind === 'status') {
      const id = label.toLowerCase().replace(/\s+/g, '_') + '_' + Math.random().toString(36).slice(2, 5);
      const base = allItemsForUpdate && allItemsForUpdate.length ? allItemsForUpdate : allItems;
      const newStatuses = [...base, { id, label, color: 'indigo' }];
      dispatch({ type: 'UPDATE_STATUSES', payload: newStatuses });
      setLastCreated({ id, label, color: '#6366f1' });
      onChange(id);
    } else {
      const slug = label.toLowerCase().replace(/[^a-z0-9一-龥]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
      const id = `tag-${customCategory}-${slug || Math.random().toString(36).slice(2, 6)}`;
      const exists = (allItems || []).find(t => t.id === id);
      if (!exists) dispatch({ type: 'ADD_TAG', payload: { id, label, category: customCategory, color, isSystem: false } });
      setLastCreated({ id, label, color });
      onChange(id);
    }
    setShowCustom(false);
    setCustomVal('');
  };

  return (
    <div>
      <select value={value || ''} onChange={e => handleSelect(e.target.value)}
        className="w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
        <option value="">未设置</option>
        {list.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      {showCustom && (
        <div className="mt-1.5 flex items-center gap-1.5 p-1.5 bg-indigo-50 rounded-md border border-indigo-100">
          <input autoFocus value={customVal} onChange={e => setCustomVal(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submitCustom(); } if (e.key === 'Escape') setShowCustom(false); }}
            placeholder={`输入新${placeholder}...`} className="flex-1 text-[12px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400 bg-white" />
          <button type="button" onClick={submitCustom} className="text-[11px] px-2 py-1 rounded bg-indigo-600 text-white flex-shrink-0">确认</button>
          <button type="button" onClick={() => setShowCustom(false)} className="text-[11px] text-stone-500 flex-shrink-0">✕</button>
        </div>
      )}
    </div>
  );
}

export default function CompanyForm({ initial, statusOptions, industryTags, positionTypeTags, directionTags, dispatch, allTagsForForm = [], allStatusesForForm = null, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({
    name: initial?.name || '',
    position: initial?.position || '',
    department: initial?.department || '',
    city: initial?.city || '',
    industry: initial?.industry || '',
    positionType: initial?.positionType || '',
    businessDirection: initial?.businessDirection || '',
    recruitmentBatch: initial?.recruitmentBatch || '',
    salaryRange: initial?.salaryRange || '',
    priority: initial?.priority || 'medium',
    source: initial?.source || '',
    isFavorite: initial?.isFavorite || false,
    status: initial?.status || 'watching',
    statusNote: '',
    deadline: initial?.deadline || '',
    appliedDate: initial?.appliedDate || '',
    link: initial?.link || '',
    note: initial?.note || '',
  }));
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const { statusNote, ...rest } = form;
    onSave({ ...rest, name: form.name.trim(), position: form.position.trim(), statusNote });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">公司名称 *</label>
          <input type="text" value={form.name} onChange={e => set('name', e.target.value)} placeholder="如：腾讯"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" autoFocus />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">岗位名称</label>
          <input type="text" value={form.position} onChange={e => set('position', e.target.value)} placeholder="如：产品经理"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">公司行业</label>
          <SelectWithCustom
            value={form.industry}
            options={(industryTags || []).map(t => ({ id: t.id, label: t.label }))}
            onChange={v => set('industry', v)}
            customCategory="industry"
            placeholder="行业"
            dispatch={dispatch}
            allItems={allTagsForForm}
            kind="tag"
          />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">岗位类型</label>
          <SelectWithCustom
            value={form.positionType}
            options={(positionTypeTags || []).map(t => ({ id: t.id, label: t.label }))}
            onChange={v => set('positionType', v)}
            customCategory="positionType"
            placeholder="岗位类型"
            dispatch={dispatch}
            allItems={allTagsForForm}
            kind="tag"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">业务方向</label>
          <SelectWithCustom
            value={form.businessDirection}
            options={(directionTags || []).map(t => ({ id: t.id, label: t.label }))}
            onChange={v => set('businessDirection', v)}
            customCategory="businessDirection"
            placeholder="业务方向"
            dispatch={dispatch}
            allItems={allTagsForForm}
            kind="tag"
          />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">城市</label>
          <input type="text" value={form.city} onChange={e => set('city', e.target.value)} placeholder="如：北京"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">招聘批次</label>
          <input type="text" value={form.recruitmentBatch} onChange={e => set('recruitmentBatch', e.target.value)} placeholder="如：2026 提早批"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">状态</label>
          <SelectWithCustom
            value={form.status}
            options={(statusOptions || []).map(s => ({ id: s.id, label: s.label }))}
            onChange={v => set('status', v)}
            customCategory="status"
            placeholder="状态"
            dispatch={dispatch}
            allItems={statusOptions}
            allItemsForUpdate={allStatusesForForm || statusOptions}
            kind="status"
          />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">优先级</label>
          <select value={form.priority} onChange={e => set('priority', e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
            {PRIORITY_OPTIONS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">岗位来源</label>
          <select value={form.source} onChange={e => set('source', e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
            <option value="">未设置</option>
            {JOB_SOURCES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {form.status !== (initial?.status || 'watching') && (
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">状态变更备注</label>
          <input type="text" value={form.statusNote} onChange={e => set('statusNote', e.target.value)} placeholder="可选：简述本次状态变更原因"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">截止日期</label>
          <input type="date" value={form.deadline} onChange={e => set('deadline', e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">投递日期</label>
          <input type="date" value={form.appliedDate} onChange={e => set('appliedDate', e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
      </div>

      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">岗位链接</label>
        <input type="url" value={form.link} onChange={e => set('link', e.target.value)} placeholder="https://..."
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
      </div>

      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">备注</label>
        <textarea value={form.note} onChange={e => set('note', e.target.value)} rows={2} placeholder="备注信息..."
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all resize-none" />
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={form.isFavorite} onChange={e => set('isFavorite', e.target.checked)}
          className="w-3.5 h-3.5 rounded border-stone-300 text-indigo-600 focus:ring-indigo-400" />
        <span className="text-[12px] text-stone-600">📌 重点关注</span>
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100 transition-colors">取消</button>
        <button type="submit" className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">
          {initial ? '保存修改' : '添加'}
        </button>
      </div>
    </form>
  );
}
