/**
 * TagSelector — 统一多选标签组件
 * 用于 Goal / Skill / PracticeType 等多选场景
 *
 * Props:
 *   options: string[]       — 系统预设选项
 *   value: string[]         — 已选值
 *   onChange: (value: string[]) => void
 *   allowCustom?: boolean   — 是否支持自定义新增（默认 true）
 *   placeholder?: string    — 新增自定义的 placeholder
 */

import { useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function TagSelector({
  options = [],
  value = [],
  onChange,
  allowCustom = true,
  placeholder = '新增自定义...',
}) {
  const [customMode, setCustomMode] = useState(false);
  const [customVal, setCustomVal] = useState('');

  const allOptions = [...options];
  // 将已选但不在预设中的选项也显示（用户自定义的历史选项）
  value.forEach(v => {
    if (!allOptions.includes(v)) allOptions.push(v);
  });

  const toggle = (item) => {
    if (value.includes(item)) {
      onChange(value.filter(v => v !== item));
    } else {
      onChange([...value, item]);
    }
  };

  const addCustom = () => {
    const trimmed = customVal.trim();
    if (!trimmed) return;
    if (!value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setCustomVal('');
    setCustomMode(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5 flex-wrap">
        {allOptions.map(item => (
          <button
            key={item}
            type="button"
            onClick={() => toggle(item)}
            className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-all ${
              value.includes(item)
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200'
            }`}>
            {item}
          </button>
        ))}
      </div>
      {allowCustom && (
        customMode ? (
          <div className="flex items-center gap-1.5">
            <input
              autoFocus
              value={customVal}
              onChange={e => setCustomVal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') addCustom(); if (e.key === 'Escape') setCustomMode(false); }}
              placeholder={placeholder}
              className="flex-1 text-[12px] border border-stone-200 rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-400"
            />
            <button onClick={addCustom} className="text-[11px] px-2 py-1 rounded bg-indigo-600 text-white">确认</button>
            <button onClick={() => setCustomMode(false)} className="text-[11px] text-stone-500"><X className="w-3 h-3" /></button>
          </div>
        ) : (
          <button onClick={() => setCustomMode(true)} className="flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 transition-colors">
            <Plus className="w-3 h-3" /> 新增自定义
          </button>
        )
      )}
    </div>
  );
}
