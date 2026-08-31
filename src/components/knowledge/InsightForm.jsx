/**
 * InsightForm — 行业洞察新增/编辑表单
 * Props:
 *   initialData: null（新增）或 Insight 对象（编辑）
 *   onSave: (data) => void
 *   onCancel: () => void
 *   onDelete: () => void（仅编辑模式）
 */

import { useState } from 'react';

const MINUTE_PRESETS = [10, 15, 20, 30, 45, 60];

export default function InsightForm({ initialData, onSave, onCancel, onDelete }) {
  const isEdit = !!initialData;
  const [title, setTitle] = useState(initialData?.title || '');
  const [industry, setIndustry] = useState(initialData?.industry || '');
  const [source, setSource] = useState(initialData?.source || '');
  const [coreView, setCoreView] = useState(initialData?.coreView || '');
  const [myAnalysis, setMyAnalysis] = useState(initialData?.myAnalysis || '');
  const [opportunity, setOpportunity] = useState(initialData?.opportunity || '');
  const [timeSpent, setTimeSpent] = useState(initialData?.timeSpent || 15);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !coreView.trim()) return;
    onSave({
      title: title.trim(),
      industry: industry.trim(),
      source: source.trim(),
      coreView: coreView.trim(),
      myAnalysis: myAnalysis.trim(),
      opportunity: opportunity.trim(),
      timeSpent: timeSpent || 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">标题 *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus
            placeholder="例如：2026年AI产品经理需求报告"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">行业</label>
          <input type="text" value={industry} onChange={e => setIndustry(e.target.value)}
            placeholder="例如：AI/互联网"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">来源</label>
          <input type="text" value={source} onChange={e => setSource(e.target.value)}
            placeholder="例如：晚点LatePost、36kr"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
      </div>

      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">核心观点 *</label>
        <textarea value={coreView} onChange={e => setCoreView(e.target.value)} rows={2}
          placeholder="这条信息最核心的观点是什么？（必填）"
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
      </div>

      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">我的分析</label>
        <textarea value={myAnalysis} onChange={e => setMyAnalysis(e.target.value)} rows={3}
          placeholder="你怎么看这个趋势？背后的原因是什么？"
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
      </div>

      <div className="bg-amber-50/50 rounded-lg p-3 border border-amber-100/50">
        <label className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">🚀 机会点</label>
        <textarea value={opportunity} onChange={e => setOpportunity(e.target.value)} rows={2}
          placeholder="这个趋势对你的求职或职业有什么机会？"
          className="mt-1 w-full border border-amber-200/50 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-amber-400 ring-0 resize-none bg-white" />
      </div>

      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">阅读/研究时长（分钟）</label>
        <div className="mt-1 flex items-center gap-3">
          <input type="number" value={timeSpent} onChange={e => setTimeSpent(parseInt(e.target.value) || 0)}
            min={0} max={600}
            className="w-24 border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
          <div className="flex gap-1.5">
            {MINUTE_PRESETS.map(m => (
              <button key={m} type="button" onClick={() => setTimeSpent(m)}
                className={`px-2 py-1 rounded-md text-[11px] transition-all ${timeSpent === m ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}>
                {m}min
              </button>
            ))}
          </div>
        </div>
      </div>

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
          <button type="submit" disabled={!title.trim() || !coreView.trim()}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
            {isEdit ? '保存修改' : '新增'}
          </button>
        </div>
      </div>
    </form>
  );
}
