/**
 * Knowledge — 能力中心（阅读记录 / 实践 / 行业洞察）
 * V2.5 P4.2: 产品定位升级 — Skill 中心
 */

import { useState } from 'react';
import { useData } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import TypePicker from '../components/knowledge/TypePicker';
import BookForm from '../components/knowledge/BookForm';
import PracticeForm from '../components/knowledge/PracticeForm';
import InsightForm from '../components/knowledge/InsightForm';
import { PRACTICE_TEMPLATES } from '../utils/constants';

const TABS = [
  { id: 'books', label: '阅读记录', icon: '📚' },
  { id: 'practices', label: '实践', icon: '🧩' },
  { id: 'insights', label: '行业洞察', icon: '💡' },
];

// ─── Book Card ─────────────────────────────────────────────
function BookCard({ book, onEdit, onDelete, onAddMinutes }) {
  const statusMap = {
    reading: { label: '在读', color: 'bg-amber-100 text-amber-700' },
    completed: { label: '已读', color: 'bg-emerald-100 text-emerald-700' },
    unread: { label: '未读', color: 'bg-stone-100 text-stone-500' },
  };
  const st = statusMap[book.status] || statusMap.unread;
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-4 card-hover transition-all group relative">
      {/* Hover 操作按钮 */}
      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onEdit(book)} className="w-6 h-6 rounded-md bg-stone-100 hover:bg-indigo-100 flex items-center justify-center transition-colors" title="编辑">
          <Pencil className="w-3 h-3 text-stone-500 hover:text-indigo-600" />
        </button>
        {onDelete && (
          <button onClick={() => onDelete('book', book)} className="w-6 h-6 rounded-md bg-stone-100 hover:bg-rose-100 flex items-center justify-center transition-colors" title="删除">
            <Trash2 className="w-3 h-3 text-stone-500 hover:text-rose-600" />
          </button>
        )}
      </div>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center text-[13px]">📖</div>
          <div>
            <div className="text-[13px] font-semibold text-stone-800">{book.title}</div>
            <div className="text-[10px] text-stone-400">{book.author || '未知作者'}</div>
          </div>
        </div>
        <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${st.color}`}>{st.label}</span>
      </div>
      {/* V2.5 P4.2: 一句话收获 */}
      {book.summary && (
        <p className="text-[11.5px] text-indigo-700 font-medium mt-1.5 line-clamp-2">💡 {book.summary}</p>
      )}
      {/* V2.5 P4.2: Goal + Skill */}
      {(book.goals?.length > 0 || book.skills?.length > 0) && (
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          {book.goals?.map(g => (
            <span key={g} className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 font-medium">🎯 {g}</span>
          ))}
          {book.skills?.map(s => (
            <span key={s} className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 font-medium">🏷 {s}</span>
          ))}
        </div>
      )}
      {book.coreView && <p className="text-[11.5px] text-stone-600 mt-2 line-clamp-2">{book.coreView}</p>}
      {book.myThought && <p className="text-[11px] text-stone-500 mt-2 italic">💭 {book.myThought}</p>}
      <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-stone-100 text-[10px] text-stone-400 flex-wrap">
        {book.startDate && <span>开始 {book.startDate}</span>}
        {book.endDate && <span>· 完成 {book.endDate}</span>}
      </div>
      {/* V2.1: 阅读时长累计 */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100">
        <span className="text-[10px] text-stone-500 font-medium">📖 已阅读 {book.totalMinutes || 0} min</span>
        {onAddMinutes && (
          <div className="flex gap-1">
            {[10, 20, 30, 60].map(m => (
              <button key={m} onClick={() => onAddMinutes(book.id, m)}
                className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors">
                +{m}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Practice Card ─────────────────────────────────────────
function PracticeCard({ practice, onEdit, onDelete }) {
  // 从 PRACTICE_TEMPLATES 获取 icon 和 label
  const template = PRACTICE_TEMPLATES.find(t => t.id === practice.practiceType) || PRACTICE_TEMPLATES[PRACTICE_TEMPLATES.length - 1];
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5 card-hover transition-all group relative">
      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onEdit(practice)} className="w-6 h-6 rounded-md bg-stone-100 hover:bg-indigo-100 flex items-center justify-center transition-colors" title="编辑">
          <Pencil className="w-3 h-3 text-stone-500 hover:text-indigo-600" />
        </button>
        {onDelete && (
          <button onClick={() => onDelete('practice', practice)} className="w-6 h-6 rounded-md bg-stone-100 hover:bg-rose-100 flex items-center justify-center transition-colors" title="删除">
            <Trash2 className="w-3 h-3 text-stone-500 hover:text-rose-600" />
          </button>
        )}
      </div>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center text-[14px]">{template.icon}</div>
          <div>
            <div className="text-[13px] font-semibold text-stone-800">{practice.name || practice.productName}</div>
            <div className="text-[10px] text-stone-400">{practice.industry || '未分类'}</div>
          </div>
        </div>
        <span className="text-[9px] px-1.5 py-0.5 rounded font-medium bg-indigo-50 text-indigo-600">{template.icon} {template.label}</span>
      </div>
      {/* V2.5 P4.2: 一句话收获 */}
      {practice.summary && (
        <p className="text-[11.5px] text-indigo-700 font-medium mt-1.5 line-clamp-2">💡 {practice.summary}</p>
      )}
      {/* V2.5 P4.2: Goal + Skill */}
      {(practice.goals?.length > 0 || practice.skills?.length > 0) && (
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          {practice.goals?.map(g => (
            <span key={g} className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 font-medium">🎯 {g}</span>
          ))}
          {practice.skills?.map(s => (
            <span key={s} className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 font-medium">🏷 {s}</span>
          ))}
        </div>
      )}
      {/* 动态内容 — 仅显示非空字段 */}
      <div className="space-y-2 text-[11.5px] mt-2">
        {template.fields.map(field => {
          const val = practice.content?.[field.key];
          if (!val?.trim()) return null;
          return (
            <div key={field.key}>
              <span className="text-[9px] font-semibold text-stone-400 uppercase tracking-wider">{field.label}</span>
              <p className="text-stone-600 mt-0.5 line-clamp-2">{val}</p>
            </div>
          );
        })}
      </div>
      {/* 关联岗位 */}
      {practice.linkedCompanyId && (
        <div className="mt-2 pt-2 border-t border-stone-100">
          <a href={`#/career/${practice.linkedCompanyId}`} className="inline-flex items-center gap-1 text-[10px] text-indigo-600 hover:text-indigo-800 hover:underline">
            🏢 {practice.linkedCompanyName || '未知公司'} · {practice.linkedPositionName || '未知岗位'}
          </a>
        </div>
      )}
    </div>
  );
}

// ─── Insight Card ──────────────────────────────────────────
function InsightCard({ insight, onEdit, onDelete }) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-4 card-hover transition-all group relative">
      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => onEdit(insight)} className="w-6 h-6 rounded-md bg-stone-100 hover:bg-indigo-100 flex items-center justify-center transition-colors" title="编辑">
          <Pencil className="w-3 h-3 text-stone-500 hover:text-indigo-600" />
        </button>
        {onDelete && (
          <button onClick={() => onDelete('insight', insight)} className="w-6 h-6 rounded-md bg-stone-100 hover:bg-rose-100 flex items-center justify-center transition-colors" title="删除">
            <Trash2 className="w-3 h-3 text-stone-500 hover:text-rose-600" />
          </button>
        )}
      </div>
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-[13px] flex-shrink-0">💡</div>
        <div className="flex-1">
          <div className="text-[13px] font-semibold text-stone-800">{insight.title}</div>
          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-stone-400">
            {insight.industry && <span>{insight.industry}</span>}
            {insight.industry && insight.source && <span className="w-px h-2 bg-stone-200"></span>}
            {insight.source && <span>{insight.source}</span>}
          </div>
          {insight.coreView && <p className="text-[11.5px] text-stone-600 mt-2">{insight.coreView}</p>}
          {insight.myAnalysis && <p className="text-[11.5px] text-stone-500 mt-1.5 italic">📝 {insight.myAnalysis}</p>}
          {insight.opportunity && <p className="text-[11px] text-indigo-600 mt-1.5 font-medium">🚀 {insight.opportunity}</p>}
        </div>
      </div>
    </div>
  );
}

// ─── Delete Confirm Modal ──────────────────────────────────
function DeleteConfirm({ itemLabel, onConfirm, onCancel }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
        <span className="text-[20px]">⚠️</span>
        <div>
          <div className="text-[13px] font-medium text-stone-800">确定删除「{itemLabel}」？</div>
          <div className="text-[11px] text-stone-500 mt-0.5">此操作不可恢复</div>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
        <button onClick={onConfirm} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">确认删除</button>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────
export default function Knowledge() {
  const { state, dispatch } = useData();
  const { books, practices, insights, companies = [], goals = [], skillLibrary = [] } = state;
  const [activeTab, setActiveTab] = useState('books');

  // Modal 状态
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formType, setFormType] = useState(null);     // 'book' | 'practice' | 'insight'
  const [editingItem, setEditingItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, item }

  const counts = { books: books.length, practices: practices.length, insights: insights.length };
  const totalRecords = books.length + practices.length + insights.length;

  // V2.5 P4.2: Goals 选项（来自 state.goals）
  const goalLabels = goals.map(g => g.label);

  // ── 新增 ──
  const handleAdd = () => { setTypePickerOpen(true); };

  const handleTypeSelect = (type) => {
    setTypePickerOpen(false);
    setFormType(type);
    setEditingItem(null);
    setFormModalOpen(true);
  };

  // ── 编辑 ──
  const handleEdit = (type, item) => {
    setFormType(type);
    setEditingItem(item);
    setFormModalOpen(true);
  };

  // ── 保存（新增/编辑） ──
  const handleSave = (type, data) => {
    const actionType = editingItem ? `UPDATE_${type.toUpperCase()}` : `ADD_${type.toUpperCase()}`;
    const payload = editingItem ? { ...data, id: editingItem.id } : data;
    dispatch({ type: actionType, payload });
    setFormModalOpen(false);
    setEditingItem(null);
    setFormType(null);
  };

  // ── 删除 ──
  const handleDeleteClick = (type, item) => {
    setDeleteTarget({ type, item });
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const { type, item } = deleteTarget;
    dispatch({ type: `DELETE_${type.toUpperCase()}`, payload: item.id });
    setDeleteTarget(null);
  };

  // ── Modal 标题 ──
  const getModalTitle = (type, isEdit) => {
    const labels = { book: '阅读记录', practice: '实践', insight: '行业洞察' };
    return `${isEdit ? '编辑' : '新增'}${labels[type] || ''}`;
  };

  // ── V2.1: 阅读时长快捷累计 ──
  const handleAddMinutes = (bookId, minutes) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    dispatch({
      type: 'UPDATE_BOOK',
      payload: {
        id: bookId,
        totalMinutes: (book.totalMinutes || 0) + minutes,
        sessionMinutes: (book.sessionMinutes || 0) + minutes,
        lastReadAt: new Date().toISOString(),
      },
    });
  };

  // ── 当前 Tab 对应的删除确认文案 ──
  const getDeleteLabel = () => {
    if (!deleteTarget) return '';
    const { type, item } = deleteTarget;
    if (type === 'book') return item.title;
    if (type === 'practice') return item.name || item.productName;
    if (type === 'insight') return item.title;
    return '';
  };

  return (
    <div>
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[18px] font-semibold text-stone-800 tracking-tight">Knowledge 能力中心</h1>
          <p className="text-[11px] text-stone-400 mt-0.5">积累能力，沉淀成长 · {totalRecords} 条记录</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleAdd}
            className="bg-gradient-to-r from-indigo-700 to-indigo-500 text-white text-[11.5px] font-medium px-3 py-1.5 rounded-md flex items-center gap-1 shadow-sm hover:shadow-md transition-all">
            <Plus className="w-3 h-3" />新增
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-0 border-b border-stone-200 mb-5">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-[12.5px] flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === tab.id ? 'border-indigo-700 text-indigo-700 font-medium' : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}>
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
            <span className={`text-[10px] font-mono ${activeTab === tab.id ? 'text-indigo-500' : 'text-stone-400'}`}>({counts[tab.id]})</span>
          </button>
        ))}
      </div>

      {/* 内容区 */}
      {activeTab === 'books' && (
        books.length === 0
          ? <EmptyState icon="📚" title="还没有阅读记录" subtitle="读过的书、正在读的书，都可以在这里记录" />
          : <div className="grid grid-cols-2 gap-4">{books.map(b => (
              <BookCard key={b.id} book={b} onEdit={(item) => handleEdit('book', item)} onDelete={handleDeleteClick}
                onAddMinutes={handleAddMinutes} />
            ))}</div>
      )}
      {activeTab === 'practices' && (
        practices.length === 0
          ? <EmptyState icon="🧩" title="还没有实践记录" subtitle="产品分析、运营分析、项目复盘，记录你的实践成长" />
          : <div className="grid grid-cols-2 gap-4">{practices.map(p => (
              <PracticeCard key={p.id} practice={p} onEdit={(item) => handleEdit('practice', item)} onDelete={handleDeleteClick} />
            ))}</div>
      )}
      {activeTab === 'insights' && (
        insights.length === 0
          ? <EmptyState icon="💡" title="还没有行业洞察" subtitle="来源+观点+你的分析，形成知识积累" />
          : <div className="space-y-3">{insights.map(i => <InsightCard key={i.id} insight={i} onEdit={(item) => handleEdit('insight', item)} onDelete={handleDeleteClick} />)}</div>
      )}

      {/* 类型选择 Modal */}
      <Modal open={typePickerOpen} onClose={() => setTypePickerOpen(false)} title="新增知识">
        <TypePicker onSelect={handleTypeSelect} onCancel={() => setTypePickerOpen(false)} />
      </Modal>

      {/* 表单 Modal */}
      <Modal open={formModalOpen} onClose={() => { setFormModalOpen(false); setEditingItem(null); }}
        title={formType ? getModalTitle(formType, !!editingItem) : ''}>
        {formType === 'book' && (
          <BookForm
            initialData={editingItem}
            onSave={(data) => handleSave('book', data)}
            onCancel={() => { setFormModalOpen(false); setEditingItem(null); }}
            onDelete={editingItem ? () => { setFormModalOpen(false); handleDeleteClick('book', editingItem); } : null}
            goals={goalLabels}
            skillOptions={skillLibrary}
          />
        )}
        {formType === 'practice' && (
          <PracticeForm
            initialData={editingItem}
            onSave={(data) => handleSave('practice', data)}
            onCancel={() => { setFormModalOpen(false); setEditingItem(null); }}
            onDelete={editingItem ? () => { setFormModalOpen(false); handleDeleteClick('practice', editingItem); } : null}
            companies={companies}
            goals={goals}
            skillOptions={skillLibrary}
          />
        )}
        {formType === 'insight' && (
          <InsightForm
            initialData={editingItem}
            onSave={(data) => handleSave('insight', data)}
            onCancel={() => { setFormModalOpen(false); setEditingItem(null); }}
            onDelete={editingItem ? () => { setFormModalOpen(false); handleDeleteClick('insight', editingItem); } : null}
          />
        )}
      </Modal>

      {/* 删除确认 Modal */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="确认删除">
        <DeleteConfirm
          itemLabel={getDeleteLabel()}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      </Modal>

    </div>
  );
}
