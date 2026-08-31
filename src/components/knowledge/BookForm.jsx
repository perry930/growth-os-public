/**
 * BookForm — 阅读记录新增/编辑表单
 * V2.5 P4.2: 移除岗位关联，新增 goals/skills/summary
 * Props:
 *   initialData: null（新增）或 Book 对象（编辑）
 *   onSave: (data) => void
 *   onCancel: () => void
 *   onDelete: () => void（仅编辑模式）
 *   goals: 目标列表（{label, system}[]）
 *   skillOptions: 能力标签选项（string[]）
 */

import { useState } from 'react';
import TagSelector from '../common/TagSelector';

const STATUS_OPTIONS = [
  { value: 'unread', label: '未读' },
  { value: 'reading', label: '在读' },
  { value: 'completed', label: '已读' },
];

const MINUTE_PRESETS = [15, 30, 45, 60, 90];

export default function BookForm({ initialData, onSave, onCancel, onDelete, goals = [], skillOptions = [] }) {
  const isEdit = !!initialData;
  const [title, setTitle] = useState(initialData?.title || '');
  const [author, setAuthor] = useState(initialData?.author || '');
  const [status, setStatus] = useState(initialData?.status || 'reading');
  const [startDate, setStartDate] = useState(initialData?.startDate || '');
  const [endDate, setEndDate] = useState(initialData?.endDate || '');
  const [coreView, setCoreView] = useState(initialData?.coreView || '');
  const [myThought, setMyThought] = useState(initialData?.myThought || '');
  const [application, setApplication] = useState(initialData?.application || '');
  const [minutes, setMinutes] = useState(initialData?.sessionMinutes || 30);
  const [minutesChanged, setMinutesChanged] = useState(false);
  const [bookGoals, setBookGoals] = useState(initialData?.goals || []);
  const [bookSkills, setBookSkills] = useState(initialData?.skills || []);
  const [summary, setSummary] = useState(initialData?.summary || '');

  const handleMinutesChange = (val) => {
    setMinutes(val);
    setMinutesChanged(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      author: author.trim(),
      status,
      startDate: startDate || null,
      endDate: endDate || null,
      coreView: coreView.trim(),
      myThought: myThought.trim(),
      application: application.trim(),
      sessionMinutes: minutes || 0,
      totalMinutes: isEdit
        ? (initialData.totalMinutes || 0) + (minutesChanged ? minutes : 0)
        : (minutes || 0),
      lastReadAt: new Date().toISOString(),
      goals: bookGoals,
      skills: bookSkills,
      summary: summary.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">书名 *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus
            placeholder="例如：俞军产品方法论"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">作者</label>
          <input type="text" value={author} onChange={e => setAuthor(e.target.value)}
            placeholder="作者姓名"
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">状态</label>
          <select value={status} onChange={e => setStatus(e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">开始日期</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">完成日期</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
            className="mt-1 w-full border border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
        </div>
      </div>

      {/* 阅读时长 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">阅读时长（分钟）</label>
        <div className="mt-1 flex items-center gap-3">
          <input type="number" value={minutes} onChange={e => handleMinutesChange(parseInt(e.target.value) || 0)}
            min={0} max={600}
            className="w-24 border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
          <div className="flex gap-1.5">
            {MINUTE_PRESETS.map(m => (
              <button key={m} type="button" onClick={() => handleMinutesChange(m)}
                className={`px-2 py-1 rounded-md text-[11px] transition-all ${minutes === m ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}>
                {m}min
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 🎯 适用于哪些岗位（有条件显示） */}
      {goals.length > 0 && (
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🎯 适用于哪些岗位（可选）</label>
          <p className="text-[10px] text-stone-400 mb-1">仅职业相关阅读需要填写</p>
          <TagSelector options={goals} value={bookGoals} onChange={setBookGoals} allowCustom={false} />
        </div>
      )}

      {/* 🏷 能力提升 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🏷 能力提升（可选）</label>
        <div className="mt-1">
          <TagSelector options={skillOptions} value={bookSkills} onChange={setBookSkills} placeholder="例如：Prompt Engineering" />
        </div>
      </div>

      {/* 一句话收获 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">💡 一句话收获（可选）</label>
        <input type="text" value={summary} onChange={e => setSummary(e.target.value)}
          placeholder="一句话总结今天最大的收获..."
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 transition-all placeholder:text-stone-300" />
      </div>

      {/* 核心观点 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">核心观点</label>
        <textarea value={coreView} onChange={e => setCoreView(e.target.value)} rows={2}
          placeholder="这本书最核心的观点是什么？"
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
      </div>

      {/* 我的思考 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">我的思考</label>
        <textarea value={myThought} onChange={e => setMyThought(e.target.value)} rows={2}
          placeholder="你的感悟和思考..."
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
      </div>

      {/* 应用场景 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">应用场景</label>
        <input type="text" value={application} onChange={e => setApplication(e.target.value)}
          placeholder="例如：面试中的产品分析回答"
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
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
          <button type="submit" disabled={!title.trim()}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
            {isEdit ? '保存修改' : '新增'}
          </button>
        </div>
      </div>
    </form>
  );
}
