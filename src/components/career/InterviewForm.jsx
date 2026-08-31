import { useState } from 'react';
import Modal from '../Modal';
import { INTERVIEW_ROUNDS, INTERVIEW_STATUS, INTERVIEW_DIMENSIONS_V2 } from '../../utils/constants';

export default function InterviewForm({ open, onClose, initial, companies, dispatch }) {
  const [form, setForm] = useState(() => ({
    companyId: initial?.companyId || '',
    companyName: initial?.companyName || '',
    position: initial?.position || '',
    round: initial?.round || 'first',
    status: initial?.status || 'preparing',
    interviewDate: initial?.interviewDate || new Date().toISOString().split('T')[0],
    nextActions: initial?.nextActions || '',
    questions: initial?.questions?.length ? [...initial.questions] : [],
  }));
  const [showQ, setShowQ] = useState(null);
  const [newQ, setNewQ] = useState({ question: '', myAnswer: '', weakness: '', optimizedAnswer: '', scores: {} });

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const setQ = (i, k, v) => setForm(prev => {
    const qs = [...prev.questions];
    qs[i] = { ...qs[i], [k]: v };
    return { ...prev, questions: qs };
  });
  const setQScore = (i, dim, val) => setForm(prev => {
    const qs = [...prev.questions];
    qs[i] = { ...qs[i], scores: { ...(qs[i].scores || {}), [dim]: val } };
    return { ...prev, questions: qs };
  });

  const onCompanyChange = (idOrName) => {
    const c = companies.find(c => c.id === idOrName || c.name === idOrName);
    if (c) { set('companyId', c.id); set('companyName', c.name); set('position', c.position); }
    else { set('companyId', ''); set('companyName', idOrName); }
  };

  const addQuestion = () => {
    if (!newQ.question.trim()) return;
    set('questions', [...form.questions, { ...newQ, scores: { ...newQ.scores } }]);
    setNewQ({ question: '', myAnswer: '', weakness: '', optimizedAnswer: '', scores: {} });
  };
  const removeQuestion = (i) => set('questions', form.questions.filter((_, idx) => idx !== i));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.companyName.trim()) return;
    if (initial) dispatch({ type: 'UPDATE_INTERVIEW', payload: { ...initial, ...form } });
    else dispatch({ type: 'ADD_INTERVIEW', payload: form });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? '🎤 编辑面试复盘' : '🎤 新增面试复盘'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">公司 *</label>
            <select value={form.companyId || form.companyName} onChange={e => onCompanyChange(e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
              <option value="">— 手动输入 —</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name} · {c.position}</option>)}
            </select>
            {!form.companyId && (
              <input type="text" value={form.companyName} onChange={e => set('companyName', e.target.value)} placeholder="公司名"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
            )}
          </div>
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">岗位</label>
            <input type="text" value={form.position} onChange={e => set('position', e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">面试轮次</label>
            <select value={form.round} onChange={e => set('round', e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
              {INTERVIEW_ROUNDS.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">面试状态</label>
            <select value={form.status} onChange={e => set('status', e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 bg-white">
              {INTERVIEW_STATUS.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">面试日期</label>
            <input type="date" value={form.interviewDate} onChange={e => set('interviewDate', e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
          </div>
        </div>

        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">面试题目 ({form.questions.length})</label>
          <div className="mt-1 space-y-1.5">
            {form.questions.map((q, i) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-stone-50 rounded-md">
                <button type="button" onClick={() => setShowQ(showQ === i ? null : i)} className="flex-1 text-left text-[11px] text-stone-700 truncate">
                  Q{i + 1}. {q.question}
                </button>
                <button type="button" onClick={() => removeQuestion(i)} className="text-[10px] text-rose-400 hover:underline">删除</button>
              </div>
            ))}
          </div>

          {showQ !== null && form.questions[showQ] && (
            <div className="mt-2 p-3 bg-stone-50 rounded-lg space-y-2 border border-stone-100">
              <input type="text" value={form.questions[showQ].question} onChange={e => setQ(showQ, 'question', e.target.value)} placeholder="题目" className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none" />
              <textarea value={form.questions[showQ].myAnswer} onChange={e => setQ(showQ, 'myAnswer', e.target.value)} placeholder="我的回答" rows={2} className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none resize-none" />
              <textarea value={form.questions[showQ].weakness} onChange={e => setQ(showQ, 'weakness', e.target.value)} placeholder="不足" rows={1} className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none resize-none" />
              <textarea value={form.questions[showQ].optimizedAnswer} onChange={e => setQ(showQ, 'optimizedAnswer', e.target.value)} placeholder="优化答案" rows={2} className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none resize-none" />
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[9px] text-stone-400">分项评分:</span>
                {INTERVIEW_DIMENSIONS_V2.map(dim => (
                  <label key={dim.key} className="flex items-center gap-0.5 text-[9px] text-stone-500">
                    <span className="w-1.5 h-1.5 rounded-full" />
                    {dim.label}
                    <input type="number" min={1} max={5} value={form.questions[showQ].scores?.[dim.key] || ''} onChange={e => setQScore(showQ, dim.key, parseInt(e.target.value) || 0)}
                      className="w-8 text-[9px] border border-stone-200 rounded px-1 py-0.5 outline-none" />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border border-dashed border-stone-200 rounded-lg p-2.5 space-y-2">
          <div className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">+ 新增题目</div>
          <input type="text" value={newQ.question} onChange={e => setNewQ(p => ({ ...p, question: e.target.value }))} placeholder="题目" className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none focus:border-indigo-400" />
          <textarea value={newQ.myAnswer} onChange={e => setNewQ(p => ({ ...p, myAnswer: e.target.value }))} placeholder="我的回答" rows={2} className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none resize-none" />
          <textarea value={newQ.weakness} onChange={e => setNewQ(p => ({ ...p, weakness: e.target.value }))} placeholder="不足" rows={1} className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none resize-none" />
          <textarea value={newQ.optimizedAnswer} onChange={e => setNewQ(p => ({ ...p, optimizedAnswer: e.target.value }))} placeholder="优化答案" rows={2} className="w-full text-[11px] border border-stone-200 rounded px-2 py-1 outline-none resize-none" />
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[9px] text-stone-400">分项评分:</span>
            {INTERVIEW_DIMENSIONS_V2.map(dim => (
              <label key={dim.key} className="flex items-center gap-0.5 text-[9px] text-stone-500">
                {dim.label}
                <input type="number" min={1} max={5} value={newQ.scores[dim.key] || ''} onChange={e => setNewQ(p => ({ ...p, scores: { ...p.scores, [dim.key]: parseInt(e.target.value) || 0 } }))}
                  className="w-8 text-[9px] border border-stone-200 rounded px-1 py-0.5 outline-none" />
              </label>
            ))}
          </div>
          <button type="button" onClick={addQuestion} className="text-[11px] px-3 py-1 rounded-md bg-indigo-600 text-white">加入题目列表</button>
        </div>

        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">📌 下次行动</label>
          <textarea value={form.nextActions} onChange={e => set('nextActions', e.target.value)} rows={2} placeholder="下次需要准备的内容..."
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 resize-none" />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
          <button type="submit" className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">
            {initial ? '保存修改' : '保存复盘'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
