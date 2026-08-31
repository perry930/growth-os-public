/**
 * PracticeForm — 实践新增/编辑表单
 * V2.5 P4.2: 根据 practiceType 动态渲染不同模板
 * Props:
 *   initialData: null（新增）或 Practice 对象（编辑）
 *   onSave: (data) => void
 *   onCancel: () => void
 *   onDelete: () => void（仅编辑模式）
 *   companies: 岗位列表
 *   goals: 目标列表（string[]）
 *   skillOptions: 能力标签选项（string[]）
 */

import { useState } from 'react';
import CompanySelector from '../common/CompanySelector';
import TagSelector from '../common/TagSelector';
import { PRACTICE_TEMPLATES } from '../../utils/constants';

export default function PracticeForm({ initialData, onSave, onCancel, onDelete, companies = [], goals = [], skillOptions = [] }) {
  const isEdit = !!initialData;
  const [name, setName] = useState(initialData?.name || initialData?.productName || '');
  const [practiceType, setPracticeType] = useState(initialData?.practiceType || 'analysis');
  const [content, setContent] = useState(initialData?.content || {});
  const [linkedCompanyId, setLinkedCompanyId] = useState(initialData?.linkedCompanyId || null);
  const [practiceGoals, setPracticeGoals] = useState(initialData?.goals || []);
  const [practiceSkills, setPracticeSkills] = useState(initialData?.skills || []);
  const [summary, setSummary] = useState(initialData?.summary || '');
  const [switchTypeModal, setSwitchTypeModal] = useState(null);

  const template = PRACTICE_TEMPLATES.find(t => t.id === practiceType) || PRACTICE_TEMPLATES[PRACTICE_TEMPLATES.length - 1];

  // 检查当前模板是否有内容
  const hasContent = () => template.fields.some(f => content[f.key]?.trim());

  // 切换模板
  const handleTypeSwitch = (newType) => {
    if (newType === practiceType) return;
    if (hasContent()) {
      setSwitchTypeModal(newType);
    } else {
      setPracticeType(newType);
      setContent({});
    }
  };

  const confirmSwitch = () => {
    setPracticeType(switchTypeModal);
    setContent({});
    setSwitchTypeModal(null);
  };
  const goalLabels = goals.map(g => g.label);

  const handleCompanyChange = (company) => {
    setLinkedCompanyId(company ? company.id : null);
  };

  const updateContentField = (key, value) => {
    setContent(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const company = companies.find(c => c.id === linkedCompanyId);
    onSave({
      name: name.trim(),
      practiceType,
      content,
      linkedCompanyId: linkedCompanyId || null,
      linkedCompanyName: company ? company.name : null,
      linkedPositionName: company ? company.position : null,
      goals: practiceGoals,
      skills: practiceSkills,
      summary: summary.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
      {/* 名称 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">名称 *</label>
        <input type="text" value={name} onChange={e => setName(e.target.value)} autoFocus
          placeholder="例如：ChatGPT 产品分析、腾讯一面总结"
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
      </div>

      {/* 实践类型 — Segmented Control */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">实践类型</label>
        <div className="mt-1 flex rounded-lg border border-stone-200 p-0.5 bg-stone-50 gap-0.5">
          {PRACTICE_TEMPLATES.map(t => (
            <button key={t.id} type="button" onClick={() => handleTypeSwitch(t.id)}
              className={`flex-1 px-2 py-1.5 rounded-md text-[11px] font-medium transition-all flex items-center justify-center gap-1 ${
                practiceType === t.id
                  ? 'bg-white text-indigo-700 shadow-sm border border-stone-200'
                  : 'text-stone-500 hover:text-stone-700'
              }`}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 动态模板字段 */}
      {template.fields.length > 0 && (
        <div className="space-y-3">
          <div className="text-[11px] text-stone-400 flex items-center gap-1.5">
            <span>{template.icon}</span>
            <span>{template.label}模板</span>
          </div>
          {template.fields.map(field => (
            <div key={field.key}>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">{field.label}</label>
              <textarea
                value={content[field.key] || ''}
                onChange={e => updateContentField(field.key, e.target.value)}
                placeholder={field.placeholder}
                rows={2}
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none transition-all placeholder:text-stone-300" />
            </div>
          ))}
        </div>
      )}

      {/* 一句话收获 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">💡 一句话收获（可选）</label>
        <input type="text" value={summary} onChange={e => setSummary(e.target.value)}
          placeholder="一句话总结最大的收获..."
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 transition-all placeholder:text-stone-300" />
      </div>

      {/* 关联岗位 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">关联岗位（可选）</label>
        <div className="mt-1">
          <CompanySelector value={linkedCompanyId} onChange={handleCompanyChange} companies={companies} />
        </div>
      </div>

      {/* 🎯 适用岗位目标 */}
      {goalLabels.length > 0 && (
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🎯 适用于哪些岗位（可选）</label>
          <div className="mt-1">
            <TagSelector options={goalLabels} value={practiceGoals} onChange={setPracticeGoals} allowCustom={false} />
          </div>
        </div>
      )}

      {/* 🏷 能力提升 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🏷 能力提升（可选）</label>
        <div className="mt-1">
          <TagSelector options={skillOptions} value={practiceSkills} onChange={setPracticeSkills} placeholder="例如：Prompt Engineering" />
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex items-center justify-between pt-2">
        <div>
          {isEdit && onDelete && (
            <button type="button" onClick={onDelete}
              className="px-3 py-1.5 rounded-lg text-[12px] text-rose-600 hover:bg-rose-50 transition-colors">
              删除
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel}
            className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
          <button type="submit" disabled={!name.trim()}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
            {isEdit ? '保存修改' : '新增'}
          </button>
        </div>
      </div>
      {/* 切换模板确认 */}
      {switchTypeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setSwitchTypeModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 space-y-4">
            <div className="text-[14px] font-semibold text-stone-800">切换模板？</div>
            <div className="text-[12px] text-stone-600">切换模板将清空当前模板内容，是否继续？</div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setSwitchTypeModal(null)} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
              <button onClick={confirmSwitch} className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm">继续</button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
