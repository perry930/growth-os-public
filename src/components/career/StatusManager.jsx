import { useState } from 'react';
import Modal from '../Modal';
import { Trash2 } from 'lucide-react';

const COLORS = ['stone','blue','indigo','amber','purple','cyan','teal','rose','emerald','orange'];

export default function StatusManager({ open, onClose, statuses, dispatch }) {
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState('indigo');
  const [editId, setEditId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [deleteStatusModal, setDeleteStatusModal] = useState(false);
  const [deleteStatusTarget, setDeleteStatusTarget] = useState(null);

  const update = (next) => dispatch({ type: 'UPDATE_STATUSES', payload: next });

  const addStatus = () => {
    if (!newLabel.trim()) return;
    const id = newLabel.trim().toLowerCase().replace(/\s+/g, '_') + '_' + Math.random().toString(36).slice(2, 5);
    const next = [...statuses, { id, label: newLabel.trim(), color: newColor }];
    update(next);
    setNewLabel('');
    setAdding(false);
  };

  const renameStatus = (id, label) => {
    update(statuses.map(s => s.id === id ? { ...s, label } : s));
    setEditId(null);
  };

  const recolorStatus = (id, color) => {
    update(statuses.map(s => s.id === id ? { ...s, color } : s));
  };

  const removeStatus = (id) => {
    if (statuses.length <= 2) return alert('至少需要保留 2 个状态');
    setDeleteStatusTarget(id);
    setDeleteStatusModal(true);
  };

  const confirmDeleteStatus = () => {
    if (deleteStatusTarget) update(statuses.filter(s => s.id !== deleteStatusTarget));
    setDeleteStatusModal(false);
    setDeleteStatusTarget(null);
  };

  return (
    <Modal open={open} onClose={onClose} title="🎛️ 管理求职状态">
      <div className="space-y-3">
        <div className="text-[11px] text-stone-400">增删改状态后，看板列与下拉筛选会自动更新。已存在的岗位状态不受删除影响。</div>

        {statuses.map(s => (
          <div key={s.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-stone-50 group">
            <div className={`w-3 h-3 rounded-full bg-${s.color}-400 flex-shrink-0`} />
            {editId === s.id ? (
              <input autoFocus value={editLabel} onChange={e => setEditLabel(e.target.value)}
                onBlur={() => { renameStatus(s.id, editLabel); setEditId(null); }}
                onKeyDown={e => { if (e.key === 'Enter') { renameStatus(s.id, editLabel); setEditId(null); } if (e.key === 'Escape') setEditId(null); }}
                className="flex-1 text-[12px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400" />
            ) : (
              <span className="flex-1 text-[12px] text-stone-700">{s.label}</span>
            )}
            <select value={s.color} onChange={e => recolorStatus(s.id, e.target.value)}
              className="text-[11px] border border-stone-200 rounded px-1 py-0.5 bg-white">
              {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={() => { setEditId(s.id); setEditLabel(s.label); }} className="opacity-0 group-hover:opacity-100 text-[10px] text-indigo-500 hover:underline">编辑</button>
            <button onClick={(e) => { e.stopPropagation(); removeStatus(s.id); }} className="opacity-0 group-hover:opacity-100 text-[10px] text-rose-500 hover:underline">删除</button>
          </div>
        ))}

        {adding ? (
          <div className="flex items-center gap-2 p-2 border border-dashed border-stone-200 rounded-lg">
            <input autoFocus value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="新状态名称"
              onKeyDown={e => { if (e.key === 'Enter') addStatus(); }}
              className="flex-1 text-[12px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400" />
            <select value={newColor} onChange={e => setNewColor(e.target.value)} className="text-[11px] border border-stone-200 rounded px-1 py-0.5 bg-white">
              {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button onClick={addStatus} className="text-[11px] px-2 py-1 rounded bg-indigo-600 text-white">添加</button>
            <button onClick={() => setAdding(false)} className="text-[11px] text-stone-500">取消</button>
          </div>
        ) : (
          <button onClick={() => setAdding(true)} className="w-full py-2 text-[12px] text-indigo-600 border border-dashed border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors">
            + 添加自定义状态
          </button>
        )}
      </div>

      {/* Delete Status Confirm Modal */}
      <Modal open={deleteStatusModal} onClose={() => setDeleteStatusModal(false)} title="⚠️ 确认删除状态">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
            <Trash2 className="w-5 h-5 text-rose-500 flex-shrink-0" />
            <div>
              <div className="text-[13px] font-medium text-stone-800">确定删除该状态？</div>
              <div className="text-[11px] text-stone-500 mt-0.5">已有岗位的状态不受影响</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteStatusModal(false)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
            <button onClick={confirmDeleteStatus} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">确认删除</button>
          </div>
        </div>
      </Modal>
    </Modal>
  );
}
