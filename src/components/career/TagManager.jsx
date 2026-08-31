import { useState } from 'react';
import Modal from '../Modal';
import { TAG_CATEGORIES, hashColor } from '../../utils/constants';
import { Trash2 } from 'lucide-react';

const CAT_LABEL = {
  industry: '公司行业',
  positionType: '岗位类型',
  businessDirection: '业务方向',
};

const COLOR_OPTIONS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f97316', '#eab308', '#84cc16',
  '#14b8a6', '#06b6d4', '#3b82f6', '#a855f7', '#dc2626', '#059669',
  '#d97706', '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b', '#9ca3af',
];

export default function TagManager({ open, onClose, tags, dispatch }) {
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newCat, setNewCat] = useState('custom');
  const [newColor, setNewColor] = useState('#6366f1');
  const [editId, setEditId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [editColor, setEditColor] = useState('');
  const [deleteTagModal, setDeleteTagModal] = useState(false);
  const [deleteTagTarget, setDeleteTagTarget] = useState(null);

  const update = (id, patch) => dispatch({ type: 'UPDATE_TAG', payload: { id, ...patch } });
  const add = (payload) => dispatch({ type: 'ADD_TAG', payload });
  const remove = (id) => dispatch({ type: 'DELETE_TAG', payload: id });

  const addTag = () => {
    if (!newLabel.trim()) return;
    const slug = newLabel.trim().toLowerCase().replace(/[^a-z0-9一-龥]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)
      || Math.random().toString(36).slice(2, 6);
    add({ id: `tag-${newCat}-${slug}`, label: newLabel.trim(), category: newCat, color: newColor, isSystem: false });
    setNewLabel(''); setAdding(false);
  };

  const renameTag = (id, label) => { update(id, { label }); setEditId(null); };
  const recolorTag = (id, color) => update(id, { color });
  const deleteTag = (id) => { setDeleteTagTarget(id); setDeleteTagModal(true); };
  const confirmDeleteTag = () => { if (deleteTagTarget) remove(deleteTagTarget); setDeleteTagModal(false); setDeleteTagTarget(null); };

  // 系统标签：所有预置分类的标签 (industry/positionType/businessDirection + source)
  const systemCategories = TAG_CATEGORIES.filter(c => c !== 'custom');
  const systemGroups = systemCategories.map(cat => ({
    cat, label: CAT_LABEL[cat] || cat,
    items: tags.filter(t => t.isSystem && t.category === cat),
  })).filter(g => g.items.length > 0);
  const systemCount = systemGroups.reduce((s, g) => s + g.items.length, 0);

  const customTags = tags.filter(t => !t.isSystem);

  const TagRow = ({ t, system }) => (
    <div key={t.id} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-stone-50 group">
      {editId === t.id ? (
        <>
          <input type="color" value={editColor || t.color} onChange={e => setEditColor(e.target.value)}
            className="w-5 h-5 rounded cursor-pointer border-0 p-0" title="改色" />
          <input autoFocus value={editLabel} onChange={e => setEditLabel(e.target.value)}
            onBlur={() => { renameTag(t.id, editLabel); recolorTag(t.id, editColor || t.color); }}
            onKeyDown={e => {
              if (e.key === 'Enter') { renameTag(t.id, editLabel); recolorTag(t.id, editColor || t.color); }
              if (e.key === 'Escape') setEditId(null);
            }}
            className="flex-1 text-[12px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400" />
          <span className="text-[10px] text-stone-400">↵确认 / Esc取消</span>
        </>
      ) : (
        <>
          <span className="w-3 h-3 rounded-full flex-shrink-0 ring-1 ring-stone-200" style={{ backgroundColor: t.color }} />
          <span className="flex-1 text-[12px] text-stone-700">{t.label}</span>
          <span className="text-[9px] text-stone-300 opacity-0 group-hover:opacity-100">
            {system ? (CAT_LABEL[t.category] || t.category) : '自定义'}
          </span>
          {system ? (
            <button onClick={() => { setEditId(t.id); setEditLabel(t.label); setEditColor(t.color); }}
              className="opacity-0 group-hover:opacity-100 text-[10px] text-indigo-500 hover:underline" title="改名/改色">编辑</button>
          ) : (
            <>
              <button onClick={() => { setEditId(t.id); setEditLabel(t.label); setEditColor(t.color); }}
                className="opacity-0 group-hover:opacity-100 text-[10px] text-indigo-500 hover:underline">编辑</button>
              <button onClick={() => deleteTag(t.id)} className="opacity-0 group-hover:opacity-100 text-[10px] text-rose-500 hover:underline">删除</button>
            </>
          )}
        </>
      )}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="🏷️ 管理标签">
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
        {/* 系统标签 */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[12px] font-semibold text-stone-700">系统标签</span>
            <span className="text-[10px] text-stone-400">({systemCount})</span>
            <span className="text-[9px] text-stone-300">不可删除，可改名 / 改色</span>
          </div>
          <div className="bg-stone-50/50 rounded-lg p-2 space-y-1.5">
            {systemGroups.map(g => (
              <div key={g.cat}>
                <div className="text-[10px] font-medium text-stone-500 mb-1 flex items-center gap-1">
                  <span>{g.label}</span>
                  <span className="text-stone-300">({g.items.length})</span>
                </div>
                <div className="space-y-0.5">
                  {g.items.map(t => <TagRow key={t.id} t={t} system />)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 自定义标签 */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[12px] font-semibold text-stone-700">自定义标签</span>
            <span className="text-[10px] text-stone-400">({customTags.length})</span>
            <span className="text-[9px] text-stone-300">可自由增删改</span>
          </div>
          <div className="bg-stone-50/50 rounded-lg p-2 space-y-0.5 min-h-[36px]">
            {customTags.length === 0 && !adding && (
              <div className="text-[11px] text-stone-400 py-3 text-center">暂无自定义标签</div>
            )}
            {customTags.map(t => <TagRow key={t.id} t={t} system={false} />)}
          </div>

          {adding ? (
            <div className="mt-2 flex items-center gap-2 p-2 border border-dashed border-indigo-200 rounded-lg bg-indigo-50/30">
              <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer border-0 p-0" />
              <input autoFocus value={newLabel} onChange={e => setNewLabel(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addTag(); if (e.key === 'Escape') setAdding(false); }}
                placeholder="新标签名称" className="flex-1 text-[12px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400 bg-white" />
              <select value={newCat} onChange={e => setNewCat(e.target.value)}
                className="text-[11px] border border-stone-200 rounded px-1 py-0.5 bg-white">
                {TAG_CATEGORIES.filter(c => c !== 'custom').map(c => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
                <option value="custom">自定义</option>
              </select>
              <button onClick={addTag} className="text-[11px] px-2 py-1 rounded bg-indigo-600 text-white">添加</button>
              <button onClick={() => setAdding(false)} className="text-[11px] text-stone-500">取消</button>
            </div>
          ) : (
            <button onClick={() => setAdding(true)} className="mt-2 w-full py-2 text-[12px] text-indigo-600 border border-dashed border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors">
              + 新建自定义标签
            </button>
          )}
        </div>
      </div>

      {/* Delete Tag Confirm Modal */}
      <Modal open={deleteTagModal} onClose={() => setDeleteTagModal(false)} title="⚠️ 确认删除标签">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
            <Trash2 className="w-5 h-5 text-rose-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">确定删除该标签？</div>
              <div className="text-[11px] text-stone-500 mt-0.5">删除后不可恢复</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteTagModal(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={confirmDeleteTag} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">确认删除</button>
          </div>
        </div>
      </Modal>
    </Modal>
  );
}
