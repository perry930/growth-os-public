import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { TASK_STATUS, TODO_CATEGORIES, TODO_PRIORITIES } from '../../utils/constants';
import CompanySelector from '../common/CompanySelector';
import TagSelector from '../common/TagSelector';

export default function TaskDrawer({ task, open, onClose, onDelete, companies = [], goals = [], dailyTemplates = [] }) {
  const { dispatch } = useData();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [saveState, setSaveState] = useState({});
  const [deleteModal, setDeleteModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const timerRef = useRef({});

  // P4.2.7: 找到关联的模板
  const template = task?.templateId
    ? dailyTemplates.find(t => t.id === task.templateId)
    : null;

  useEffect(() => {
    if (task) setForm({ ...task });
  }, [task]);

  const triggerSave = useCallback((key) => {
    setSaveState(prev => ({ ...prev, [key]: 'saving' }));
    if (timerRef.current[key]) clearTimeout(timerRef.current[key]);
    timerRef.current[key] = setTimeout(() => {
      setSaveState(prev => ({ ...prev, [key]: 'saved' }));
      timerRef.current[key] = setTimeout(() => setSaveState(prev => ({ ...prev, [key]: null })), 1500);
    }, 300);
  }, []);

  // sync status <-> completedAt
  const syncStatus = useCallback((newStatus) => {
    if (!form) return;
    const now = new Date().toISOString();
    setForm(prev => ({
      ...prev,
      status: newStatus,
      updatedAt: now,
      completedAt: newStatus === 'completed' ? (prev.completedAt || now) : null,
    }));
  }, [form]);

  const saveField = useCallback((key, value) => {
    if (!form) return;
    const updated = { ...form, [key]: value, updatedAt: new Date().toISOString() };
    setForm(updated);
    dispatch({ type: 'UPDATE_TASK', payload: updated });
    triggerSave(key);
  }, [form, dispatch, triggerSave]);

  const toggleChecklistItem = useCallback((itemId) => {
    if (!form) return;
    const updated = {
      ...form,
      checklist: form.checklist.map(c => c.id === itemId ? { ...c, done: !c.done } : c),
      updatedAt: new Date().toISOString(),
    };
    setForm(updated);
    dispatch({ type: 'UPDATE_TASK', payload: updated });
    triggerSave('checklist');
  }, [form, dispatch, triggerSave]);

  const addChecklistItem = useCallback((text) => {
    if (!form || !text.trim()) return;
    const id = 'cl-' + Math.random().toString(36).slice(2, 7);
    const updated = {
      ...form,
      checklist: [...form.checklist, { id, text: text.trim(), done: false }],
      updatedAt: new Date().toISOString(),
    };
    setForm(updated);
    dispatch({ type: 'UPDATE_TASK', payload: updated });
    triggerSave('checklist');
  }, [form, dispatch, triggerSave]);

  const removeChecklistItem = useCallback((itemId) => {
    if (!form) return;
    const updated = {
      ...form,
      checklist: form.checklist.filter(c => c.id !== itemId),
      updatedAt: new Date().toISOString(),
    };
    setForm(updated);
    dispatch({ type: 'UPDATE_TASK', payload: updated });
  }, [form, dispatch]);

  const SaveChip = ({ fieldKey }) => {
    const st = saveState[fieldKey];
    if (!st) return null;
    return (
      <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${st === 'saving' ? 'text-indigo-500' : 'text-emerald-600'}`}>
        {st === 'saving' ? (<span className="inline-flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />保存中…</span>) : '✓ 已保存'}
      </span>
    );
  };

  if (!open || !form) return null;

  const checklistDone = form.checklist.filter(c => c.done).length;
  const checklistTotal = form.checklist.length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-md flex flex-col border-l border-stone-200 modal-enter h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
          <h3 className="text-[14px] font-semibold text-stone-800">任务详情</h3>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <button onClick={() => setIsEditing(false)} className="px-3 py-1 rounded-md text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors">保存</button>
            ) : (
              <button onClick={() => setIsEditing(true)} className="px-3 py-1 rounded-md text-[12px] font-medium bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors">编辑</button>
            )}
            <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-stone-100">✕</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* 标题 */}
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider flex items-center justify-between">
              <span>标题</span>{isEditing && <SaveChip fieldKey="title" />}
            </label>
            {isEditing ? (
              <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                onBlur={() => form.title && saveField('title', form.title)}
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[15px] text-stone-800 font-medium outline-none focus:border-indigo-400 transition-all" />
            ) : (
              <p className="mt-1 text-[15px] text-stone-800 font-medium">{form.title || '—'}</p>
            )}
          </div>

          {/* P4.2.7: 每日任务设置 */}
          {template && (
            <div className="bg-cyan-50/50 border border-cyan-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-[13px]">🔄</span>
                <span className="text-[12px] font-semibold text-cyan-700">每日任务设置</span>
              </div>
              <div>
                <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">开始日期</label>
                {isEditing ? (
                  <input type="date" value={template.startDate || ''}
                    onChange={e => {
                      dispatch({ type: 'UPDATE_DAILY_TEMPLATE', payload: { id: template.id, startDate: e.target.value } });
                    }}
                    className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
                ) : (
                  <p className="mt-1 text-[13px] text-stone-700">{template.startDate || '—'}</p>
                )}
              </div>
              <div>
                <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">结束日期</label>
                {isEditing ? (
                  <input type="date" value={template.endDate || ''}
                    onChange={e => {
                      dispatch({ type: 'UPDATE_DAILY_TEMPLATE', payload: { id: template.id, endDate: e.target.value || null } });
                    }}
                    className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
                ) : (
                  <p className="mt-1 text-[13px] text-stone-700">{template.endDate || '持续执行'}</p>
                )}
              </div>
              <div className="text-[10px] text-stone-400 pt-2 border-t border-cyan-100">
                当前实例日期：{form.dueDate || '—'}
              </div>
            </div>
          )}

          {/* 描述 */}
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider flex items-center justify-between">
              <span>描述</span>{isEditing && <SaveChip fieldKey="description" />}
            </label>
            {isEditing ? (
              <textarea value={form.description || ''} rows={3} placeholder="补充说明..."
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                onBlur={() => saveField('description', form.description)}
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-indigo-400 resize-none transition-all placeholder:text-stone-300" />
            ) : (
              <p className="mt-1 text-[14px] text-stone-600">{form.description || '—'}</p>
            )}
          </div>

          {/* V2.5 P4.1: 关联岗位 */}
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">关联岗位</label>
            {isEditing ? (
              <>
                <div className="mt-1">
                  <CompanySelector
                    value={form.linkedCompanyId}
                    onChange={(company) => {
                      const updated = {
                        ...form,
                        linkedCompanyId: company ? company.id : null,
                        linkedCompanyName: company ? company.name : null,
                        linkedPositionName: company ? company.position : null,
                        updatedAt: new Date().toISOString(),
                      };
                      setForm(updated);
                      dispatch({ type: 'UPDATE_TASK', payload: updated });
                      triggerSave('linkedCompanyId');
                    }}
                    companies={companies}
                  />
                </div>
                {form.linkedCompanyId && (
                  <div className="mt-1.5">
                    <button onClick={() => navigate(`/career/${form.linkedCompanyId}`)} className="text-[11px] text-indigo-600 hover:underline">
                      查看岗位详情 →
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-1 text-[14px] text-stone-600">
                {form.linkedCompanyName ? `${form.linkedCompanyName} · ${form.linkedPositionName || '未知岗位'}` : '—'}
              </p>
            )}
          </div>

          {/* 🎯 适用目标 */}
          {goals.length > 0 && (
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🎯 适用目标</label>
              {isEditing ? (
                <div className="mt-1">
                  <TagSelector
                    options={goals}
                    value={form.goals || []}
                    onChange={(newGoals) => {
                      const updated = { ...form, goals: newGoals, updatedAt: new Date().toISOString() };
                      setForm(updated);
                      dispatch({ type: 'UPDATE_TASK', payload: updated });
                      triggerSave('goals');
                    }}
                    allowCustom={false}
                  />
                </div>
              ) : (
                <div className="mt-1 flex flex-wrap gap-1">
                  {(form.goals || []).length > 0
                    ? (form.goals || []).map(g => <span key={g} className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600">🎯 {g}</span>)
                    : <span className="text-[14px] text-stone-400">—</span>
                  }
                </div>
              )}
            </div>
          )}

          {/* 分类 / 优先级 / 截止 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">分类</label>
              {isEditing ? (
                <select value={form.category} onChange={e => saveField('category', e.target.value)}
                  className="mt-1 w-full border border-stone-200 rounded-lg px-2 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
                  {Object.entries(TODO_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              ) : (
                <p className="mt-1 text-[13px] text-stone-700">{TODO_CATEGORIES[form.category]?.label || '—'}</p>
              )}
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">优先级</label>
              {isEditing ? (
                <select value={form.priority} onChange={e => saveField('priority', e.target.value)}
                  className="mt-1 w-full border border-stone-200 rounded-lg px-2 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
                  {Object.entries(TODO_PRIORITIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              ) : (
                <p className="mt-1 text-[13px] text-stone-700">{TODO_PRIORITIES[form.priority]?.label || '—'}</p>
              )}
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider flex items-center justify-between">
              <span>截止</span>{isEditing && <SaveChip fieldKey="dueDate" />}
            </label>
            {isEditing ? (
              <input type="date" value={form.dueDate || ''} onChange={e => saveField('dueDate', e.target.value || null)}
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 transition-all" />
            ) : (
              <p className="mt-1 text-[13px] text-stone-700">{form.dueDate || '—'}</p>
            )}
          </div>

          {/* 状态 */}
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">状态</label>
            {isEditing ? (
              <div className="mt-1 flex gap-1.5 flex-wrap">
                {Object.entries(TASK_STATUS).map(([k, v]) => (
                  <button key={k} type="button" onClick={() => { syncStatus(k); triggerSave('status'); }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                      form.status === k ? v.color + ' ring-1 ring-current' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'
                    }`}>{v.label}</button>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-[13px] text-stone-700">{TASK_STATUS[form.status]?.label || '—'}</p>
            )}
          </div>

          {/* Checklist */}
          <div>
            <div className="text-[11px] font-medium text-stone-500 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>子任务</span>
              <span className="text-[10px] font-mono text-stone-400">{checklistDone}/{checklistTotal}</span>
            </div>
            <div className="space-y-1">
              {form.checklist.map(item => (
                <div key={item.id} className="flex items-center gap-2 p-1.5 rounded hover:bg-stone-50 group">
                  <input type="checkbox" checked={item.done} onChange={() => toggleChecklistItem(item.id)}
                    className="w-3.5 h-3.5 rounded border-stone-300 text-indigo-600" />
                  <span className={`flex-1 text-[13px] ${item.done ? 'text-stone-400 line-through' : 'text-stone-700'}`}>{item.text}</span>
                  <button onClick={() => removeChecklistItem(item.id)} className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded hover:bg-rose-50 text-stone-400 hover:text-rose-500">✕</button>
                </div>
              ))}
              <AddChecklistItem onAdd={addChecklistItem} />
            </div>
          </div>

          {/* 记录 */}
          <div className="pt-3 border-t border-stone-100 space-y-1 text-[11px] text-stone-400">
            <div>创建: {(form.createdAt || '').slice(0, 16).replace('T', ' ')}</div>
            {form.completedAt && <div className="text-emerald-600">✓ 完成: {(form.completedAt || '').slice(0, 16).replace('T', ' ')}</div>}
            <div>更新: {(form.updatedAt || '').slice(0, 16).replace('T', ' ')}</div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-stone-100 bg-stone-50/50 flex items-center justify-between">
          <button onClick={() => setDeleteModal(true)} className="text-[12px] text-rose-500 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors">🗑 删除任务</button>
          <button onClick={onClose} className="text-[12px] text-stone-600 hover:bg-stone-100 px-3 py-1.5 rounded-lg transition-colors">关闭</button>
        </div>

        {/* Delete Confirm */}
        {deleteModal && (
          <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-white rounded-xl shadow-xl border border-stone-200 p-5 w-64 space-y-3 modal-enter">
              <div className="text-[14px] font-semibold text-stone-800">⚠️ 确认删除</div>
              <div className="text-[12px] text-stone-600">确认删除该任务？删除后不可恢复。</div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button onClick={() => setDeleteModal(false)} className="text-[12px] text-stone-600 hover:bg-stone-100 px-3 py-1.5 rounded-lg">取消</button>
                <button onClick={() => { onDelete(form.id); setDeleteModal(false); onClose(); }}
                  className="text-[12px] font-medium text-white bg-rose-500 hover:bg-rose-600 px-3 py-1.5 rounded-lg">确认删除</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AddChecklistItem({ onAdd }) {
  const [val, setVal] = useState('');
  const add = () => { if (val.trim()) { onAdd(val); setVal(''); } };
  return (
    <div className="flex items-center gap-1.5">
      <input value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') add(); }}
        placeholder="添加子项..." className="flex-1 text-[12px] border border-stone-200 rounded px-2 py-1.5 outline-none focus:border-indigo-400" />
      <button onClick={add} className="text-[11px] px-2 py-1 rounded bg-stone-100 text-stone-500 hover:bg-stone-200">+ 添加</button>
    </div>
  );
}
