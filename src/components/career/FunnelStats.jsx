import { useMemo } from 'react';

const STAGES = [
  { key: 'watching',   label: '关注',  fg: '#57534e', bar: '#78716c', desc: '所有关注岗位' },
  { key: 'applied',    label: '投递',  fg: '#1d4ed8', bar: '#2563eb', desc: '已提交申请' },
  { key: 'written',    label: '笔试',  fg: '#b45309', bar: '#d97706', desc: '完成笔试' },
  { key: 'interview',  label: '面试',  fg: '#6d28d9', bar: '#7c3aed', desc: '进入面试流程' },
  { key: 'offer',      label: 'Offer', fg: '#047857', bar: '#059669', desc: '获得录用' },
];

export default function FunnelStats({ companies, interviews }) {
  const counts = useMemo(() => {
    const total = (companies || []).length;
    const applied = (companies || []).filter(x => (x.statusHistory || []).some(h => h.status === 'applied') || x.appliedDate).length;
    const written = (companies || []).filter(x => (x.statusHistory || []).some(h => h.status === 'written')).length;
    const interviewing = (companies || []).filter(x => (x.statusHistory || []).some(h =>
      ['first_round', 'second_round', 'hr_round', 'final_round'].includes(h.status)
    )).length;
    const offered = (companies || []).filter(x => x.status === 'offer').length;
    return { watching: total, applied, written, interview: interviewing, offer: offered };
  }, [companies, interviews]);

  const stages = STAGES.map(s => ({ ...s, count: counts[s.key] || 0 }));
  const maxCount = Math.max(1, ...stages.map(s => s.count));
  const pct = (from, to) => (!from || !to ? null : Math.round((to / from) * 100));

  const overallRate = counts.watching > 0 ? Math.round((counts.offer / counts.watching) * 100) : 0;
  const conversions = stages.map((s, i) => {
    if (i === 0) return null;
    const from = stages[i - 1];
    return { from: from.key, to: s.key, rate: pct(from.count, s.count), dropoff: from.count - s.count };
  }).filter(Boolean);

  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-stone-800">📊 秋招漏斗</span>
          <span className="text-[11px] text-stone-400">基于投递时间线自动统计</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
          <span>总转化率</span>
          <span className={`font-bold font-mono text-[13px] ${overallRate > 0 ? 'text-emerald-600' : 'text-stone-300'}`}>{overallRate}%</span>
        </div>
      </div>

      {/* 漏斗 — 固定布局，无 absolute 重叠 */}
      <div className="flex items-end gap-4 mb-4">
        {stages.map((stage) => {
          const heightPct = Math.max(8, Math.round((stage.count / maxCount) * 100));
          return (
            <div key={stage.key} className="flex-1 flex flex-col items-center">
              {/* ① count 区域 (固定高度) */}
              <div className="h-7 flex items-end justify-center">
                <span className="text-[18px] font-bold font-mono text-stone-800 leading-none">{stage.count}</span>
              </div>
              {/* ② 柱状图区域 (固定容器) */}
              <div className="w-full h-20 flex items-end justify-center mt-1">
                <div
                  className="w-10 rounded-t-md transition-all duration-300"
                  style={{ height: `${heightPct}%`, backgroundColor: stage.bar, minHeight: 4 }}
                />
              </div>
              {/* ③ 阶段名称 */}
              <div className="mt-2 text-[12px] font-semibold text-stone-700">{stage.label}</div>
              {/* ④ 用户描述 */}
              <div className="mt-0.5 text-[10.5px] text-stone-400 text-center leading-snug">{stage.desc}</div>
            </div>
          );
        })}
      </div>

      {/* 转化率 */}
      <div className="flex items-center gap-2 flex-wrap border-t border-stone-100 pt-4">
        {conversions.map(c => {
          const toStage = STAGES.find(s => s.key === c.to);
          const fromStage = STAGES.find(s => s.key === c.from);
          return (
            <div key={c.to} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-stone-50 text-[11px]">
              <span className="text-stone-500">{fromStage?.label} → {toStage?.label}</span>
              <span className="font-bold font-mono" style={{ color: toStage?.fg }}>{c.rate}%</span>
              {c.dropoff > 0 && <span className="text-stone-400 text-[10px]">(-{c.dropoff})</span>}
            </div>
          );
        })}
        {conversions.length === 0 && <span className="text-[11px] text-stone-400">暂无数据，添加岗位后自动计算</span>}
      </div>
    </div>
  );
}
