/**
 * CompanySelector — 统一岗位选择组件
 * 所有模块（Todo / Knowledge / Growth / Interview）统一复用
 *
 * Props:
 *   value: string | null          — 当前关联的 companyId
 *   onChange: (company | null) => void  — 返回完整 company 对象或 null
 *   companies: array              — state.companies
 *   placeholder?: string          — 默认「不关联」
 *   allowClear?: boolean          — 是否可清除（默认 true）
 *   disabled?: boolean            — 禁用状态（预留）
 *   searchable?: boolean          — 搜索功能（预留，暂不实现）
 */

import { Building2, X } from 'lucide-react';
import { CAREER_STATUS_ORDER } from '../../utils/constants';

const STATUS_PRIORITY = CAREER_STATUS_ORDER.reduce((acc, status, idx) => {
  acc[status] = idx;
  return acc;
}, {});
STATUS_PRIORITY['closed'] = 99;

export default function CompanySelector({
  value,
  onChange,
  companies = [],
  placeholder = '不关联',
  allowClear = true,
  disabled = false,
}) {
  const selected = companies.find(c => c.id === value) || null;

  // 按状态排序：进行中 → 准备投递 → 已投递 → 笔试 → 面试 → Offer
  const sortedCompanies = [...companies].sort((a, b) => {
    const pa = STATUS_PRIORITY[a.status] ?? 50;
    const pb = STATUS_PRIORITY[b.status] ?? 50;
    if (pa !== pb) return pa - pb;
    // 同状态按更新时间倒序
    return (b.updatedAt || '').localeCompare(a.updatedAt || '');
  });

  const handleSelect = (e) => {
    const id = e.target.value;
    if (!id) {
      onChange(null);
      return;
    }
    const company = companies.find(c => c.id === id);
    onChange(company || null);
  };

  const handleClear = () => {
    onChange(null);
  };

  if (selected) {
    return (
      <div className="flex items-center gap-2 p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-lg">
        <span className="w-7 h-7 rounded bg-indigo-100 flex items-center justify-center text-[12px] font-bold text-indigo-600 flex-shrink-0">
          {selected.name?.[0] || '?'}
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-[12px] font-medium text-stone-800 truncate">{selected.name}</div>
          <div className="text-[10px] text-stone-400 truncate">{selected.position || '未设置岗位'}</div>
        </div>
        {allowClear && !disabled && (
          <button onClick={handleClear} className="w-5 h-5 rounded hover:bg-indigo-100 flex items-center justify-center flex-shrink-0 transition-colors" title="清除关联">
            <X className="w-3 h-3 text-stone-400" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <select value={value || ''} onChange={handleSelect} disabled={disabled}
        className="w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
        <option value="">{placeholder}</option>
        {sortedCompanies.filter(c => c.status !== 'closed').map(c => (
          <option key={c.id} value={c.id}>{c.name} · {c.position || '未设置岗位'}</option>
        ))}
      </select>
      <Building2 className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-300 pointer-events-none" />
    </div>
  );
}
