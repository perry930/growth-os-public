/**
 * TypePicker — 能力资产类型选择器
 * 用于新增时选择：阅读记录 / 实践 / 行业洞察
 */

const TYPES = [
  { id: 'book', label: '阅读记录', icon: '📚', desc: '读书笔记、阅读心得' },
  { id: 'practice', label: '实践', icon: '🧩', desc: '产品分析、运营分析、项目复盘' },
  { id: 'insight', label: '行业洞察', icon: '💡', desc: '行业趋势、信息洞察' },
];

export default function TypePicker({ onSelect, onCancel }) {
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-stone-500">选择你要记录的能力类型：</p>
      <div className="space-y-2">
        {TYPES.map(t => (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-stone-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-all text-left group"
          >
            <span className="text-[20px]">{t.icon}</span>
            <div className="flex-1">
              <div className="text-[13px] font-medium text-stone-800 group-hover:text-indigo-700">{t.label}</div>
              <div className="text-[11px] text-stone-400">{t.desc}</div>
            </div>
            <span className="text-stone-300 group-hover:text-indigo-400 transition-colors">→</span>
          </button>
        ))}
      </div>
      <div className="flex justify-end pt-2">
        <button onClick={onCancel} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">
          取消
        </button>
      </div>
    </div>
  );
}
