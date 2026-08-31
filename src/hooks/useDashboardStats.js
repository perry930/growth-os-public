import { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { isToday, isSameDay, daysBetween, TOP3_WEIGHTS } from '../utils/constants';

export function useDashboardStats() {
  const { state } = useData();
  const { tasks, companies, books, practices, reviews, activities, settings, insights } = state;

  // ── 1. 今日完成率 ──
  // 今日计划：dueDate === today 的所有真实任务（普通任务 + Daily Instance）
  // dailyTemplates 不在 tasks 中，自动排除
  // 今日完成：status === completed
  const taskStats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const tasksPlannedToday = tasks.filter(t => t.dueDate === todayStr);
    const completedToday = tasksPlannedToday.filter(t => t.status === 'completed');
    const rate = tasksPlannedToday.length > 0 ? Math.round((completedToday.length / tasksPlannedToday.length) * 100) : 0;
    return { total: tasksPlannedToday.length, completed: completedToday.length, rate };
  }, [tasks]);

  // ── 2. Today applications ──
  const applyStats = useMemo(() => {
    const today = companies.filter(c => isToday(c.appliedDate)).length;
    const total = companies.filter(c => c.appliedDate && c.status !== 'watching').length;
    return { today, total, dailyTarget: settings?.dailyApplyTarget || 3, totalTarget: settings?.totalApplyTarget || 30 };
  }, [companies, settings]);

  // ── 3. Learning hours (today) ──
  const learningHours = useMemo(() => {
    let minutes = 0;
    books.forEach(b => { if (isToday(b.lastReadAt)) minutes += (b.sessionMinutes || 0); });
    practices.forEach(p => { if (isToday(p.createdAt) && p.timeSpent) minutes += p.timeSpent; });
    insights.forEach(i => { if (isToday(i.createdAt) && i.timeSpent) minutes += i.timeSpent; });
    return Math.round(minutes / 60 * 10) / 10; // round to 0.1 hour
  }, [books, practices, insights]);

  // ── 4. Streak days ──
  const streakInfo = useMemo(() => {
    const careerStart = settings?.careerStartDate || '2026-06-01';
    const today = new Date();

    const hasGrowth = (date) => {
      if (tasks.some(t => isSameDay(t.completedAt, date))) return true;
      if (books.some(b => isSameDay(b.lastReadAt, date) && (b.sessionMinutes || 0) > 0)) return true;
      if (practices.some(p => isSameDay(p.createdAt, date))) return true;
      if (reviews.some(r => isSameDay(r.date, date))) return true;
      if (activities.some(a => isSameDay(a.createdAt, date) && a.type === 'interview_review')) return true;
      if (companies.some(c => isSameDay(c.createdAt, date))) return true;
      return false;
    };

    // Current streak (from today backwards)
    let streak = 0;
    for (let d = new Date(today); d >= new Date(careerStart); d.setDate(d.getDate() - 1)) {
      if (hasGrowth(d)) streak++;
      else if (d < today) break; // allow today to be empty
    }

    // Longest streak (from career start to today)
    let longest = 0;
    let currentRun = 0;
    for (let d = new Date(careerStart); d <= today; d.setDate(d.getDate() + 1)) {
      if (hasGrowth(d)) { currentRun++; longest = Math.max(longest, currentRun); }
      else { currentRun = 0; }
    }

    return { current: streak, longest: Math.max(longest, streak) };
  }, [tasks, books, companies, practices, reviews, activities, settings]);

  // ── 5. Countdown to career end ──
  const countdown = useMemo(() => {
    const end = settings?.careerEndDate || '2026-09-30';
    const days = daysBetween(new Date().toISOString(), end);
    return Math.max(0, days);
  }, [settings]);

  // ── 6. Top 3 actions ──
  const top3 = useMemo(() => {
    const today = new Date();
    const candidates = [];

    // From incomplete tasks
    tasks.filter(t => !t.completedAt).forEach(t => {
      let score = 100;
      // Deadline (40% weight → 0~40 pts)
      if (t.dueDate) {
        const daysLeft = daysBetween(today.toISOString(), t.dueDate);
        if (daysLeft <= 0) score += 40;
        else if (daysLeft <= 1) score += 35;
        else if (daysLeft <= 3) score += 25;
        else if (daysLeft <= 7) score += 15;
        else score += 5;
      }
      // Priority (25% weight → 0~25 pts)
      if (t.priority === 'high') score += 25;
      else if (t.priority === 'normal') score += 12;
      else score += 5;
      // Goal relevance (20% weight)
      if (t.category === 'career') score += 20;
      else if (t.category === 'study') score += 10;
      else score += 5;
      // Pinned (10% weight)
      if (t.isPinned) score += 10;
      // Review bonus (5% weight)
      if (t.category === 'career' && !t.completedAt) score += 5;
      // Career bonus
      if (t.category === 'career') score += TOP3_WEIGHTS.careerBonus;

      candidates.push({ id: t.id, title: t.title, type: 'task', category: t.category, priority: t.priority, dueDate: t.dueDate, score });
    });

    // From companies needing action
    companies.filter(c => ['preparing', 'watching', 'applied', 'written', 'first_round', 'second_round'].includes(c.status)).forEach(c => {
      let score = 80;
      if (c.deadline) {
        const daysLeft = daysBetween(today.toISOString(), c.deadline);
        if (daysLeft <= 1) score += 40;
        else if (daysLeft <= 3) score += 30;
        else if (daysLeft <= 7) score += 15;
      }
      score += TOP3_WEIGHTS.careerBonus; // career bonus
      candidates.push({ id: c.id, title: `${c.status === 'preparing' ? '投递' : '跟进'} ${c.name} ${c.position}`, type: 'company', score });
    });

    // Sort and take top 3
    return candidates.sort((a, b) => b.score - a.score).slice(0, 3);
  }, [tasks, companies]);

  // ── 7. Today activities (recent 5) ──
  const todayActivities = useMemo(() => {
    return activities
      .filter(a => isToday(a.createdAt))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
  }, [activities]);

  // ── 8. Upcoming deadlines ──
  const upcomingDeadlines = useMemo(() => {
    const today = new Date();
    return companies
      .filter(c => c.deadline && !['offer', 'closed'].includes(c.status))
      .map(c => ({ ...c, daysLeft: daysBetween(today.toISOString(), c.deadline) }))
      .filter(c => c.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 4);
  }, [companies]);

  // ── 9. 今日统计（统一口径）──
  // 今日计划：dueDate === today 的所有真实任务（普通任务 + Daily Instance）
  // dailyTemplates 不在 tasks 中，自动排除
  // 历史任务不参与今日统计
  const todayStats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const all = tasks || [];
    const tasksPlannedToday = all.filter(t => t.dueDate === todayStr);
    const tasksCompletedToday = tasksPlannedToday.filter(t => t.status === 'completed');
    const tasksRemainingToday = tasksPlannedToday.filter(t => t.status !== 'completed');
    const highPriorityToday = tasksRemainingToday.filter(t => t.priority === 'high');
    const overdue = all.filter(t => t.dueDate && t.dueDate < todayStr && t.status !== 'completed');
    const completionRate = tasksPlannedToday.length > 0
      ? Math.round((tasksCompletedToday.length / tasksPlannedToday.length) * 100)
      : 0;
    // V2.5.1: 每日任务统计（仅统计今日 Daily Instance）
    const dailyTasksToday = all.filter(t => t.templateId && t.dueDate === todayStr);
    const dailyTasksCompletedToday = dailyTasksToday.filter(t => t.status === 'completed');
    return {
      tasksPlannedToday: tasksPlannedToday.length,
      tasksCompletedToday: tasksCompletedToday.length,
      tasksRemainingToday: tasksRemainingToday.length,
      highPriorityToday: highPriorityToday.length,
      overdue: overdue.length,
      completionRate,
      dailyTasksPlannedToday: dailyTasksToday.length,
      dailyTasksCompletedToday: dailyTasksCompletedToday.length,
    };
  }, [tasks]);

  // ── 10. Category stats ──
  const categoryStats = useMemo(() => {
    const cats = {};
    (tasks || []).filter(t => !t.completedAt).forEach(t => {
      cats[t.category] = (cats[t.category] || 0) + 1;
    });
    return cats;
  }, [tasks]);

  return {
    taskStats,
    applyStats,
    learningHours,
    streakInfo,
    countdown,
    top3,
    todayActivities,
    upcomingDeadlines,
    todayStats,
    categoryStats,
    settings,
  };
}
