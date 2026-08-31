import { useData } from '../context/DataContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Settings, BookOpen, TrendingUp, Briefcase, LayoutDashboard, ListTodo, FileText } from 'lucide-react';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { daysBetween } from '../utils/constants';

const NAV_ITEMS = [
  { id: 'dashboard', label: '总览',     icon: LayoutDashboard, path: '/' },
  { id: 'career',    label: '求职',     icon: Briefcase,      path: '/career' },
  { id: 'todo',      label: '待办',     icon: ListTodo,       path: '/todo' },
  { id: 'knowledge', label: '知识库',   icon: BookOpen,        path: '/knowledge' },
  { id: 'growth',    label: '成长中心', icon: TrendingUp,     path: '/growth' },
  { id: 'resume',   label: '简历',     icon: FileText,        path: '/resume' },
];

function PulseDot() {
  return <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot inline-block"></span>;
}

export default function Sidebar() {
  const { state } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const { companies, tasks, books, practices, interviews } = state;
  const { streakInfo, learningHours, todayStats } = useDashboardStats();

  const username = state.settings?.userProfile?.username || '求职者';
  const appliedCount = companies.filter(c => c.appliedDate && c.status !== 'watching').length;
  const practiceCount = practices.length;
  const interviewCount = interviews.length;
  // V2.5.1: 今日任务统计（所有 dueDate === today 的任务，不区分类型）
  const todayCompleted = todayStats.tasksCompletedToday;
  const todayPlanned = todayStats.tasksPlannedToday;

  // 动态计算秋招天数
  const careerStart = state.settings?.careerStartDate;
  const dayCount = careerStart ? daysBetween(careerStart, new Date().toISOString()) + 1 : 0;

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="w-[240px] bg-white border-r border-stone-200/80 flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="h-[56px] flex items-center px-4 border-b border-stone-100">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-r from-indigo-700 to-indigo-500 flex items-center justify-center mr-2.5 shadow-sm">
          <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3z"/>
          </svg>
        </div>
        <div>
          <div className="text-[13px] font-semibold text-stone-800 tracking-tight leading-tight">成长工作台</div>
          <div className="text-[10.5px] text-stone-400 leading-tight">Growth OS v1.0</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 px-2.5 space-y-px overflow-y-auto">
        <div className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest px-3 mb-1.5 mt-1">工作台</div>
        {NAV_ITEMS.map(item => {
          const active = isActive(item.path);
          const Icon = item.icon;
          const badge = item.id === 'career' ? companies.length
            : item.id === 'todo' ? `${todayCompleted}/${todayPlanned}`
            : item.id === 'knowledge' ? books.length + practices.length
            : null;
          return (
            <div
              key={item.id}
              className={`flex items-center gap-2.5 px-3 py-[8px] rounded-r-md cursor-pointer text-[13.5px] transition-all ${
                active
                  ? 'border-l-[3px] border-indigo-700 bg-indigo-50/70 text-indigo-700 font-medium'
                  : 'text-stone-500 hover:bg-stone-50 border-l-[3px] border-transparent'
              }`}
              onClick={() => navigate(item.path)}
            >
              <Icon className="w-[16px] h-[16px] flex-shrink-0" />
              <span className="font-medium">{item.label}</span>
              {badge !== null && (
                <span className={`ml-auto text-[10.5px] font-mono ${active ? 'text-indigo-500' : 'text-stone-400'}`}>{badge}</span>
              )}
            </div>
          );
        })}
      </nav>

      {/* Growth Status */}
      <div className="px-4 py-3 border-t border-stone-100 bg-stone-50/50">
        <div className="flex items-center gap-2 mb-2.5">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
            <span className="text-[10px] font-semibold text-white">P</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-medium text-stone-700 truncate" title={username}>{username}的秋招</div>
            <div className="text-[10.5px] text-stone-400">{dayCount > 0 ? `Day ${dayCount} / 进行中` : '进行中'}</div>
          </div>
          <PulseDot />
        </div>
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="bg-white rounded px-1 py-1.5 border border-stone-100">
            <div className="text-[12.5px] font-bold font-mono text-stone-800 leading-none">{appliedCount}</div>
            <div className="text-[9.5px] text-stone-400 mt-0.5">投递</div>
          </div>
          <div className="bg-white rounded px-1 py-1.5 border border-stone-100">
            <div className="text-[12.5px] font-bold font-mono text-emerald-600 leading-none">{learningHours}<span className="text-[9px]">h</span></div>
            <div className="text-[9.5px] text-stone-400 mt-0.5">学习</div>
          </div>
          <div className="bg-white rounded px-1 py-1.5 border border-stone-100">
            <div className="text-[12.5px] font-bold font-mono text-stone-800 leading-none">{practiceCount}</div>
            <div className="text-[9.5px] text-stone-400 mt-0.5">案例</div>
          </div>
          <div className="bg-white rounded px-1 py-1.5 border border-stone-100">
            <div className="text-[12.5px] font-bold font-mono text-amber-600 leading-none">{interviewCount}</div>
            <div className="text-[9.5px] text-stone-400 mt-0.5">面试</div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[10.5px] text-stone-500">
            {streakInfo.current > 0 ? `🔥 连续 ${streakInfo.current} 天` : '🌱 开始你的成长之旅'}
          </span>
          <span className="text-[10.5px] font-mono text-indigo-500 font-medium">
            {todayCompleted}/{todayPlanned}
          </span>
        </div>
        <div className="mt-1 h-1 bg-stone-200 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-300" style={{ width: `${todayPlanned > 0 ? Math.round((todayCompleted / todayPlanned) * 100) : 0}%` }} />
        </div>
        {/* Settings */}
        <div className="mt-3 pt-3 border-t border-stone-100">
          <div
            className={`flex items-center gap-2.5 px-2 py-[7px] rounded-md cursor-pointer text-[13px] transition-all ${
              location.pathname === '/settings'
                ? 'bg-indigo-50/70 text-indigo-700 font-medium'
                : 'text-stone-500 hover:bg-stone-50'
            }`}
            onClick={() => navigate('/settings')}
          >
            <Settings className="w-[15px] h-[15px]" />
            <span className="font-medium">设置</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
