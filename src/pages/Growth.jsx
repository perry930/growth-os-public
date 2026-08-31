/**
 * Growth — 成长中心（能力画像 / 成长趋势 / 成长轨迹 / 里程碑）
 * V2.5 P4.2: 从「成长轨迹」升级为「成长中心」
 * Growth 是展示层（View Layer），不维护独立数据模型，全部来源于现有数据聚合。
 */

import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { ACTIVITY_TYPES, CAPABILITY_WEIGHTS } from '../utils/constants';

const TABS = [
  { id: 'capability', label: '能力', icon: '🎯' },
  { id: 'trend', label: '趋势', icon: '📈' },
  { id: 'timeline', label: '轨迹', icon: '🌱' },
  { id: 'milestone', label: '里程碑', icon: '🏆' },
];

const MILESTONE_RULES = [
  { type: 'book_count', label: '阅读', thresholds: [1, 5, 10, 30, 50], icon: '📚' },
  { type: 'practice_count', label: '实践', thresholds: [1, 5, 10, 30], icon: '🧩' },
  { type: 'task_complete_count', label: '完成任务', thresholds: [10, 50, 100, 200], icon: '✅' },
  { type: 'streak_days', label: '连续成长', thresholds: [7, 14, 30, 60, 100], icon: '🔥' },
];

export default function Growth() {
  const { state } = useData();
  const { books, practices, insights, tasks, activities } = state;
  const [activeTab, setActiveTab] = useState('capability');

  // 能力画像数据
  const capabilityData = useMemo(() => {
    const scores = {};
    books.forEach(b => {
      (b.skills || []).forEach(s => {
        scores[s] = (scores[s] || 0) + CAPABILITY_WEIGHTS.reading;
      });
    });
    practices.forEach(p => {
      (p.skills || []).forEach(s => {
        scores[s] = (scores[s] || 0) + CAPABILITY_WEIGHTS.practice;
      });
    });
    return Object.entries(scores)
      .sort((a, b) => b[1] - a[1])
      .map(([label, score]) => ({ label, score }));
  }, [books, practices]);

  const maxCapabilityScore = capabilityData.length > 0 ? capabilityData[0].score : 0;

  // 成长趋势数据（过去 30 天）
  const trendData = useMemo(() => {
    const today = new Date();
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      days.push({
        date: dateStr,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        reading: 0,
        practice: 0,
        insight: 0,
        task: 0,
      });
    }
    books.forEach(b => {
      if (b.lastReadAt) {
        const day = days.find(d => d.date === b.lastReadAt.slice(0, 10));
        if (day) day.reading += (b.sessionMinutes || 0);
      }
    });
    practices.forEach(p => {
      const day = days.find(d => d.date === (p.createdAt || '').slice(0, 10));
      if (day) day.practice += 1;
    });
    insights.forEach(i => {
      const day = days.find(d => d.date === (i.createdAt || '').slice(0, 10));
      if (day) day.insight += 1;
    });
    tasks.forEach(t => {
      if (t.completedAt) {
        const day = days.find(d => d.date === t.completedAt.slice(0, 10));
        if (day) day.task += 1;
      }
    });
    return days;
  }, [books, practices, insights, tasks]);

  // 每日活动统计
  const dailyActivity = useMemo(() => {
    const map = {};
    activities.forEach(a => {
      const dateStr = (a.createdAt || '').slice(0, 10);
      if (!map[dateStr]) map[dateStr] = false;
      map[dateStr] = true;
    });
    return map;
  }, [activities]);

  const currentStreak = useMemo(() => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      if (dailyActivity[dateStr]) streak++;
      else if (i > 0) break;
    }
    return streak;
  }, [dailyActivity]);

  // 里程碑计算
  const milestones = useMemo(() => {
    const achieved = [];
    const next = [];

    MILESTONE_RULES.forEach(rule => {
      let current = 0;
      if (rule.type === 'book_count') current = books.length;
      else if (rule.type === 'practice_count') current = practices.length;
      else if (rule.type === 'task_complete_count') current = tasks.filter(t => t.completedAt).length;
      else if (rule.type === 'streak_days') current = currentStreak;

      rule.thresholds.forEach(t => {
        if (current >= t) {
          achieved.push({ ...rule, threshold: t, achieved: true });
        }
      });
      const nextThreshold = rule.thresholds.find(t => t > current);
      if (nextThreshold) {
        next.push({ ...rule, threshold: nextThreshold, current, progress: current / nextThreshold });
      }
    });

    return { achieved: achieved.sort((a, b) => b.threshold - a.threshold), next };
  }, [books, practices, tasks, currentStreak]);

  // 成长轨迹
  const groupedActivities = useMemo(() => {
    const map = {};
    const sorted = [...activities].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    sorted.forEach(a => {
      const d = new Date(a.createdAt);
      const key = d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
      if (!map[key]) map[key] = [];
      map[key].push(a);
    });
    return Object.entries(map);
  }, [activities]);

  return (
    <div className="max-w-[800px]">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[18px] font-semibold text-stone-800 tracking-tight">Growth 成长中心</h1>
          <p className="text-[11px] text-stone-400 mt-0.5">看见每天的成长 · 长期主义</p>
        </div>
        <div className="text-[10px] text-stone-400">连续 {currentStreak} 天</div>
      </div>

      <div className="flex items-center gap-0 border-b border-stone-200 mb-5">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-[12.5px] flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === tab.id ? 'border-indigo-700 text-indigo-700 font-medium' : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}>
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'capability' && (
        <div className="space-y-4">
          {capabilityData.length === 0 ? (
            <EmptyState icon="🎯" title="还没有能力数据" subtitle="阅读书籍、记录实践后，能力画像会自动生成" />
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <div className="text-[13px] font-semibold text-stone-800 mb-4">能力画像</div>
              <div className="space-y-3">
                {capabilityData.map(({ label, score }) => (
                  <div key={label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-stone-600">{label}</span>
                      <span className="text-[11px] font-semibold font-mono text-stone-700">{score}</span>
                    </div>
                    <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all"
                        style={{ width: `${maxCapabilityScore > 0 ? (score / maxCapabilityScore) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 text-[10px] text-stone-400">
                数据来源：阅读记录 + 实践记录（未来将包含面试复盘）
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'trend' && (
        <div className="space-y-4">
          {activities.length === 0 ? (
            <EmptyState icon="📈" title="还没有成长趋势" subtitle="完成任务、记录学习后，趋势图会自动生成" />
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <div className="text-[13px] font-semibold text-stone-800 mb-4">过去 30 天</div>
              <div className="flex items-center gap-4 mb-4 text-[10px]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400" />阅读</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" />实践</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" />洞察</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-stone-300" />任务</span>
              </div>
              <div className="flex items-end gap-1 h-[120px]">
                {trendData.map((day, idx) => {
                  const maxVal = Math.max(...trendData.map(d => d.reading + d.practice + d.insight + d.task), 1);
                  const readingH = (day.reading / maxVal) * 100;
                  const practiceH = (day.practice / maxVal) * 100;
                  const insightH = (day.insight / maxVal) * 100;
                  const taskH = (day.task / maxVal) * 100;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-0.5" title={day.label}>
                      <div className="w-full flex flex-col justify-end h-[100px]">
                        {readingH > 0 && <div className="w-full bg-indigo-400 rounded-t-sm" style={{ height: `${readingH}%` }} />}
                        {practiceH > 0 && <div className="w-full bg-emerald-400" style={{ height: `${practiceH}%` }} />}
                        {insightH > 0 && <div className="w-full bg-amber-400" style={{ height: `${insightH}%` }} />}
                        {taskH > 0 && <div className="w-full bg-stone-300 rounded-b-sm" style={{ height: `${taskH}%` }} />}
                      </div>
                      {idx % 5 === 0 && <span className="text-[8px] text-stone-400">{day.label}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="space-y-4">
          {activities.length === 0 ? (
            <EmptyState icon="🌱" title="还没有成长轨迹" subtitle="完成任务、记录学习、添加岗位等关键操作会自动写入" />
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="text-[13px] font-semibold text-stone-800">共 {activities.length} 条记录</div>
                <div className="text-[11px] text-stone-400">所有关键操作自动追加</div>
              </div>
              <div className="space-y-5">
                {groupedActivities.map(([dateStr, items]) => (
                  <div key={dateStr}>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[12px] font-semibold text-stone-700">{dateStr}</span>
                      <span className="text-[10px] text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded">{items.length} 条</span>
                      <div className="flex-1 h-px bg-stone-100"></div>
                    </div>
                    <div className="space-y-1">
                      {items.map(a => {
                        const actType = ACTIVITY_TYPES[a.type];
                        const time = new Date(a.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
                        const moduleColors = { todo: 'bg-emerald-50 text-emerald-600', career: 'bg-indigo-50 text-indigo-600', knowledge: 'bg-amber-50 text-amber-600', growth: 'bg-purple-50 text-purple-600' };
                        return (
                          <div key={a.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-stone-50 transition-colors">
                            <span className="text-[14px] w-5 text-center flex-shrink-0">{actType?.icon || '📌'}</span>
                            <span className="text-[12.5px] text-stone-700 flex-1">{a.title}</span>
                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${moduleColors[a.module] || 'bg-stone-100 text-stone-500'}`}>{actType?.label || a.type}</span>
                            <span className="text-[10px] text-stone-400 font-mono flex-shrink-0 w-12 text-right">{time}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'milestone' && (
        <div className="space-y-4">
          {milestones.next.length > 0 && (
            <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100/50 rounded-xl p-5">
              <div className="text-[12px] font-semibold text-stone-800 mb-3">🎯 下一个目标</div>
              <div className="space-y-3">
                {milestones.next.slice(0, 3).map((m, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-stone-600">{m.icon} {m.label} {m.threshold}</span>
                      <span className="text-[10px] text-stone-400">{m.current}/{m.threshold}</span>
                    </div>
                    <div className="h-1.5 bg-indigo-200/50 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.min(m.progress * 100, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {milestones.achieved.length > 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <div className="text-[12px] font-semibold text-stone-800 mb-3">🏆 已达成</div>
              <div className="flex flex-wrap gap-2">
                {milestones.achieved.map((m, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-[11px] font-medium">
                    {m.icon} {m.label} {m.threshold}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon="🏆" title="还没有里程碑" subtitle="继续积累，第一个里程碑即将到来" />
          )}
        </div>
      )}
    </div>
  );
}
