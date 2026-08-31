import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { ACTIVITY_TYPES, getDailyHeroQuote } from '../utils/constants';
import { generateId } from '../utils/storage';
import Modal from '../components/Modal';
import AIWidget from '../components/Dashboard/AIWidget';

function Card({ children, className = '' }) {
  return <div className={`bg-white border border-stone-200 rounded-xl shadow-sm card-base ${className}`}>{children}</div>;
}

function TimelineItem({ icon, text, time }) {
  return (
    <div className="relative pl-5 pb-4 border-l border-stone-200 last:pb-0 last:border-transparent">
      <div className="absolute left-[-4px] top-1 w-2 h-2 rounded-full bg-indigo-400 ring-2 ring-white"></div>
      <div className="flex items-center gap-2">
        <span className="text-[13px] text-stone-700">{icon} {text}</span>
        <span className="text-[11px] text-stone-400 ml-auto flex-shrink-0">{time}</span>
      </div>
    </div>
  );
}

// ─── Learning Modal（v1.0.1 升级：可选类型快速记录） ─────────
const LEARN_TYPES = [
  { id: 'book', label: '阅读', icon: '📚' },
  { id: 'practice', label: '实践', icon: '🧩' },
  { id: 'insight', label: '行业洞察', icon: '💡' },
];

function LearningModal({ open, onClose, onSave }) {
  const [type, setType] = useState('book');
  // book fields
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(30);
  const [notes, setNotes] = useState('');
  // case fields
  const [productName, setProductName] = useState('');
  const [industry, setIndustry] = useState('');
  const [caseCoreView, setCaseCoreView] = useState('');
  // insight fields
  const [insightTitle, setInsightTitle] = useState('');
  const [source, setSource] = useState('');
  const [coreView, setCoreView] = useState('');
  const [timeSpent, setTimeSpent] = useState(15);

  const resetFields = () => {
    setTitle(''); setMinutes(30); setNotes('');
    setProductName(''); setIndustry(''); setCaseCoreView('');
    setInsightTitle(''); setSource(''); setCoreView(''); setTimeSpent(15);
    setType('book');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (type === 'book') {
      if (!title.trim() || minutes <= 0) return;
      onSave({
        kind: 'book',
        data: {
          title: title.trim(),
          author: '自学',
          status: 'reading',
          startDate: new Date().toISOString().split('T')[0],
          endDate: null,
          coreView: notes.trim() || title.trim(),
          myThought: '',
          application: '',
          sessionMinutes: minutes,
          totalMinutes: minutes,
          lastReadAt: new Date().toISOString(),
        },
      });
    } else if (type === 'practice') {
      if (!productName.trim() || !caseCoreView.trim()) return;
      onSave({
        kind: 'practice',
        data: {
          name: productName.trim(),
          practiceType: 'analysis',
          content: { description: caseCoreView.trim() },
          goals: [],
          skills: [],
          summary: null,
        },
      });
    } else if (type === 'insight') {
      if (!insightTitle.trim() || !coreView.trim()) return;
      onSave({
        kind: 'insight',
        data: {
          title: insightTitle.trim(),
          industry: industry.trim(),
          source: source.trim(),
          coreView: coreView.trim(),
          myAnalysis: '',
          opportunity: '',
          timeSpent: timeSpent || 0,
        },
      });
    }
    resetFields();
  };

  const isBookValid = title.trim() && minutes > 0;
  const isCaseValid = productName.trim() && caseCoreView.trim();
  const isInsightValid = insightTitle.trim() && coreView.trim();
  const isValid = type === 'book' ? isBookValid : type === 'case' ? isCaseValid : isInsightValid;

  return (
    <Modal open={open} onClose={onClose} title="📝 快速记录">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 类型选择 */}
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">类型</label>
          <div className="mt-1 flex gap-2">
            {LEARN_TYPES.map(t => (
              <button key={t.id} type="button" onClick={() => setType(t.id)}
                className={`flex-1 px-3 py-2 rounded-lg text-[12px] font-medium border transition-all flex items-center justify-center gap-1.5 ${
                  type === t.id
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                    : 'border-stone-200 text-stone-500 hover:border-stone-300'
                }`}>
                <span>{t.icon}</span>{t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 阅读字段 */}
        {type === 'book' && (
          <>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">书名 / 学习内容 *</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus
                placeholder="例如：阅读《俞军产品方法论》第三章"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">学习时长（分钟）*</label>
              <div className="mt-1 flex items-center gap-3">
                <input type="number" value={minutes} onChange={e => setMinutes(parseInt(e.target.value) || 0)} min={1} max={600}
                  className="w-24 border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
                <div className="flex gap-1.5">
                  {[15, 30, 45, 60, 90].map(m => (
                    <button key={m} type="button" onClick={() => setMinutes(m)}
                      className={`px-2 py-1 rounded-md text-[11px] transition-all ${minutes === m ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}>
                      {m}min
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">笔记 / 心得</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="今天学到了什么..."
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
            </div>
          </>
        )}

        {/* 案例字段 */}
        {type === 'case' && (
          <>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">产品名 *</label>
              <input type="text" value={productName} onChange={e => setProductName(e.target.value)} autoFocus
                placeholder="例如：微信、抖音"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">行业</label>
              <input type="text" value={industry} onChange={e => setIndustry(e.target.value)}
                placeholder="例如：即时通讯/社交"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">核心观点 / 优化建议 *</label>
              <textarea value={caseCoreView} onChange={e => setCaseCoreView(e.target.value)} rows={3} placeholder="这个产品最值得学的点是什么？"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
            </div>
          </>
        )}

        {/* 洞察字段 */}
        {type === 'insight' && (
          <>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">标题 *</label>
              <input type="text" value={insightTitle} onChange={e => setInsightTitle(e.target.value)} autoFocus
                placeholder="例如：2026年AI产品经理需求报告"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">行业</label>
                <input type="text" value={industry} onChange={e => setIndustry(e.target.value)}
                  placeholder="例如：AI/互联网"
                  className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">来源</label>
                <input type="text" value={source} onChange={e => setSource(e.target.value)}
                  placeholder="例如：晚点LatePost"
                  className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">核心观点 *</label>
              <textarea value={coreView} onChange={e => setCoreView(e.target.value)} rows={2} placeholder="这条信息最核心的观点是什么？"
                className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400 ring-0 resize-none" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">阅读时长（分钟）</label>
              <div className="mt-1 flex items-center gap-3">
                <input type="number" value={timeSpent} onChange={e => setTimeSpent(parseInt(e.target.value) || 0)} min={0} max={600}
                  className="w-24 border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
                <div className="flex gap-1.5">
                  {[10, 15, 20, 30, 45, 60].map(m => (
                    <button key={m} type="button" onClick={() => setTimeSpent(m)}
                      className={`px-2 py-1 rounded-md text-[11px] transition-all ${timeSpent === m ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'}`}>
                      {m}min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg text-[12px] text-stone-600 hover:bg-stone-100">取消</button>
          <button type="submit" disabled={!isValid}
            className="px-4 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
            保存
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Dashboard() {
  const { state, dispatch } = useData();
  const navigate = useNavigate();
  const { companies, tasks, books, practices, settings, interviews } = state;
  const stats = useDashboardStats();
  const [learningModalOpen, setLearningModalOpen] = useState(false);

  const { taskStats, applyStats, learningHours, streakInfo, countdown, top3, todayActivities, todayStats } = stats;

  const completionRate = taskStats.rate;

  const handleSaveLearning = ({ kind, data }) => {
    // 根据类型 dispatch 对应 ADD 动作（AUTO_ACTIVITY 自动记录 Activity）
    dispatch({ type: `ADD_${kind.toUpperCase()}`, payload: data });
    setLearningModalOpen(false);
  };

  const timeStr = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const today = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' });
  const dailyTarget = settings?.dailyApplyTarget || 3;
  const heroQuote = getDailyHeroQuote(settings?.targetPositions, tasks, interviews, companies);

  // 空数据 Onboarding
  const hasAnyData = tasks.length > 0 || companies.length > 0 || books.length > 0 || practices.length > 0;
  if (!hasAnyData) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center">
        <div className="text-[48px] mb-4">👋</div>
        <h1 className="text-[24px] font-semibold text-stone-800 mb-2">欢迎来到 Growth OS</h1>
        <p className="text-[14px] text-stone-500 mb-8">你的求职成长操作系统</p>
        <div className="bg-white border border-stone-200 rounded-xl p-6 max-w-md w-full text-left mb-6">
          <div className="text-[13px] font-semibold text-stone-800 mb-4">建议下一步</div>
          <div className="space-y-3 text-[12.5px] text-stone-600">
            <div className="flex items-center gap-3"><span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[11px] font-bold">1</span><span>添加你的求职目标（Settings）</span></div>
            <div className="flex items-center gap-3"><span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[11px] font-bold">2</span><span>新建第一家公司（Career）</span></div>
            <div className="flex items-center gap-3"><span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[11px] font-bold">3</span><span>创建今天的任务（Todo）</span></div>
            <div className="flex items-center gap-3"><span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[11px] font-bold">4</span><span>记录第一篇阅读（Knowledge）</span></div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={() => navigate('/settings')} className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white text-[13px] font-medium hover:bg-indigo-700 transition-colors shadow-sm">
            开始使用
          </button>
          <button onClick={() => {
            import('../utils/sampleData').then(({ getSampleData }) => {
              const sample = getSampleData();
              dispatch({ type: 'IMPORT_DATA', payload: {
                settings: { ...state.settings, ...sample.settings },
                companies: (sample.companies || []).map(c => ({ ...c, id: c.id || generateId(), statusHistory: [{ status: c.status || 'watching', date: c.createdAt || new Date().toISOString(), note: '初始状态' }] })),
                interviews: (sample.interviews || []).map(i => ({ ...i, id: i.id || generateId() })),
                tasks: (sample.tasks || []).map(t => ({ ...t, id: t.id || generateId(), status: t.status || 'pending' })),
                books: (sample.books || []).map(b => ({ ...b, id: b.id || generateId() })),
                practices: (sample.practices || []).map(p => ({ ...p, id: p.id || generateId(), content: p.content || {} })),
                insights: (sample.insights || []).map(i => ({ ...i, id: i.id || generateId() })),
                reviews: (sample.reviews || []).map(r => ({ ...r, id: r.id || generateId() })),
                activities: (sample.activities || []).map(a => ({ ...a, id: a.id || generateId() })),
                goals: [{ label: 'Product Manager', system: true }],
                skillLibrary: ['分析思考', '沟通协作', '数据能力', '项目管理', '业务理解'],
                tags: state.tags,
                knowledgeTags: state.knowledgeTags,
              }});
            });
          }} className="px-6 py-2.5 rounded-lg bg-white border border-stone-200 text-stone-700 text-[13px] font-medium hover:bg-stone-50 transition-colors">
            加载演示数据
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-r from-indigo-800 via-indigo-700 to-indigo-500 rounded-xl p-4 md:p-5 relative overflow-hidden">
        <div className="relative flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <div>
            <div className="text-white/55 text-[12px] font-medium tracking-wide mb-1">Good Evening, {state.settings?.userProfile?.username || '求职者'} ✨</div>
            <h1 className="text-[20px] md:text-[24px] font-semibold text-white tracking-tight mb-3">今天也要持续成长</h1>
            <div className="flex flex-wrap items-center gap-3 md:gap-5">
              <div><div className="text-white/40 text-[10px]">TODAY</div><div className="text-[13px] text-white font-medium">{today}</div></div>
              <div className="hidden md:block w-px h-6 bg-white/15"></div>
              <div><div className="text-white/40 text-[10px]">GOAL</div><div className="text-[13px] text-white font-medium">投递 {dailyTarget} 个岗位</div></div>
              <div className="hidden md:block w-px h-6 bg-white/15"></div>
              <div><div className="text-white/40 text-[10px]">COUNTDOWN</div><div className="text-[13px] text-white font-medium">{countdown} 天</div></div>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5 self-start md:self-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-dot"></span>
            <span className="text-[12px] text-white/70">执行中</span>
          </div>
        </div>
      </div>

      {/* AI 每日成长总结 */}
      <AIWidget />

      {/* Stats — rule 1 streak, rule 3 learning */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-5 mb-2">
        <Card className="p-4 md:p-5 col-span-2 md:col-span-2">
          <div className="flex items-start justify-between mb-2">
            <span className="text-[12.5px] text-stone-500 font-medium">任务完成率</span>
            <div className="w-6 h-6 rounded bg-stone-50 flex items-center justify-center text-[13px]">📊</div>
          </div>
          <div className="text-[28px] font-bold font-mono text-stone-800 leading-none mb-1">{completionRate}<span className="text-[14px] text-stone-400">%</span></div>
          <div className="text-[11.5px] text-stone-400 mb-1.5">已完成 {taskStats.completed} / {taskStats.total}</div>
          <div className="h-1 bg-stone-100 rounded-full overflow-hidden mb-3"><div className="h-full bg-indigo-500 rounded-full" style={{ width: `${completionRate}%` }} /></div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100">
            <div><div className="text-[13px] font-bold font-mono text-stone-800 leading-none">{todayStats.tasksCompletedToday}</div><div className="text-[10px] text-stone-500 mt-0.5">今日完成</div></div>
            <div><div className="text-[13px] font-bold font-mono text-stone-800 leading-none">{todayStats.tasksRemainingToday}</div><div className="text-[10px] text-stone-500 mt-0.5">今日剩余</div></div>
            <div><div className="text-[13px] font-bold font-mono text-stone-800 leading-none">{todayStats.overdue}</div><div className="text-[10px] text-rose-500 mt-0.5">逾期</div></div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between mb-2">
            <span className="text-[12.5px] text-stone-500 font-medium">今日投递</span>
            <div className="w-6 h-6 rounded bg-stone-50 flex items-center justify-center text-[13px]">📮</div>
          </div>
          <div className="text-[28px] font-bold font-mono text-stone-800 leading-none mb-1">{applyStats.today}<span className="text-[14px] text-stone-400"> / {dailyTarget}</span></div>
          <div className="text-[11.5px] text-stone-400 mb-1.5">总进度 {applyStats.total} / {applyStats.totalTarget}</div>
          <div className="h-1 bg-stone-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(applyStats.today / applyStats.dailyTarget * 100, 100)}%` }} /></div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between mb-2">
            <span className="text-[12.5px] text-stone-500 font-medium">今日学习</span>
            <div className="w-6 h-6 rounded bg-stone-50 flex items-center justify-center text-[13px]">📚</div>
          </div>
          <div className="text-[28px] font-bold font-mono text-stone-800 leading-none mb-1">{learningHours}<span className="text-[14px] text-stone-400"> hrs</span></div>
          <div className="text-[11.5px] text-stone-400 mb-1.5">目标 {(settings?.dailyStudyTarget || 60)} 分钟</div>
          <div className="h-1 bg-stone-100 rounded-full overflow-hidden"><div className="h-full bg-amber-500 rounded-full" style={{ width: `${Math.min(learningHours * 60 / (settings?.dailyStudyTarget || 60) * 100, 100)}%` }} /></div>
        </Card>
        <Card className="p-5">
          <div className="flex items-start justify-between mb-2">
            <span className="text-[12.5px] text-stone-500 font-medium">连续成长</span>
            <div className="w-6 h-6 rounded bg-stone-50 flex items-center justify-center text-[13px]">🔥</div>
          </div>
          <div className="text-[28px] font-bold font-mono text-stone-800 leading-none mb-1">{streakInfo.current}<span className="text-[14px] text-stone-400"> 天</span></div>
          <div className="text-[11.5px] text-stone-400 mb-1.5">最长 {streakInfo.longest} 天</div>
          <div className="h-1 bg-stone-100 rounded-full overflow-hidden"><div className="h-full bg-rose-400 rounded-full" style={{ width: `${Math.min(streakInfo.current * 10, 100)}%` }} /></div>
        </Card>
      </div>

      {/* Top 3 + Today activities — rule 2 Top3 + rule 4 today log */}
      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-3 p-5">
          {/* Rule 2: Top 3 优先级排序 */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-[15px] font-semibold text-stone-800">📌 Top 3</span>
            <span className="text-[11px] text-stone-400">时间 × 优先级 × 目标关联</span>
          </div>
          {top3.length === 0 ? (
            <div className="text-[13px] text-stone-400 py-6 text-center">今天没有待办，添加一个吧</div>
          ) : (
            <div className="space-y-2">
              {top3.map((item, i) => (
                <div key={item.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-stone-50 hover:bg-stone-100 transition-colors">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white ${i === 0 ? 'bg-amber-500' : i === 1 ? 'bg-stone-400' : 'bg-amber-700'}`}>{i + 1}</span>
                  <span className="text-[13px] font-medium text-stone-800 flex-1 truncate">{item.title}</span>
                  {item.type === 'task' && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${item.priority === 'high' ? 'bg-rose-50 text-rose-600' : item.priority === 'normal' ? 'bg-amber-50 text-amber-600' : 'bg-stone-100 text-stone-500'}`}>
                      {item.priority === 'high' ? '重要' : item.priority === 'normal' ? '普通' : '低'}
                    </span>
                  )}
                  {item.dueDate && (
                    <span className="text-[10px] text-stone-400">{item.dueDate.slice(5)}</span>
                  )}
                  <span className="text-[10px] font-mono text-stone-300 ml-1">{item.score}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Activities timeline */}
        <div className="col-span-2 space-y-3">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-semibold text-stone-800">今日动态</span>
              <span className="text-[11px] text-stone-400">{todayActivities.length} 条记录</span>
            </div>
            {todayActivities.length === 0 ? (
              <div className="text-[12px] text-stone-400 py-4 text-center">今天还没有记录</div>
            ) : (
              <div className="space-y-0">
                {todayActivities.map(a => {
                  const actType = ACTIVITY_TYPES[a.type];
                  return (
                    <TimelineItem key={a.id} icon={actType?.icon || '✅'} text={a.title} time={timeStr(a.createdAt)} />
                  );
                })}
              </div>
            )}
          </Card>

          {/* Quick actions — rule 6: 学习按钮触发 Modal */}
          <Card className="p-5 bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border-indigo-100/50">
            <div className="text-[11px] text-indigo-500 font-medium mb-2">💡 今日寄语</div>
            <div className="text-[12px] text-stone-700 leading-relaxed">"{heroQuote}"</div>
          </Card>
        </div>
      </div>

      {/* Rule 6: 快速操作（含学习 Modal） */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button onClick={() => navigate('/career')} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-left transition-colors border border-indigo-100">
          <span className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center text-[14px] font-bold text-indigo-600">+</span>
          <div><div className="text-[12.5px] font-medium text-indigo-700">添加岗位</div><div className="text-[10px] text-indigo-400">跳转到 Career</div></div>
        </button>
        <button onClick={() => navigate('/todo')} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-left transition-colors border border-emerald-100">
          <span className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-[14px] font-bold text-emerald-600">+</span>
          <div><div className="text-[12.5px] font-medium text-emerald-700">添加任务</div><div className="text-[10px] text-emerald-400">跳转到 Todo</div></div>
        </button>
        <button onClick={() => setLearningModalOpen(true)} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-left transition-colors border border-amber-100">
          <span className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center text-[14px] font-bold text-amber-600">+</span>
          <div><div className="text-[12.5px] font-medium text-amber-700">记录学习</div><div className="text-[10px] text-amber-400">输入时长与内容</div></div>
        </button>
        <button onClick={() => navigate('/career')} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-left transition-colors border border-purple-100">
          <span className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center text-[14px]">🎤</span>
          <div><div className="text-[12.5px] font-medium text-purple-700">面试复盘</div><div className="text-[10px] text-purple-400">Career → 面试</div></div>
        </button>
      </div>

      {/* Rule 6: Learning Modal */}
      <LearningModal open={learningModalOpen} onClose={() => setLearningModalOpen(false)} onSave={handleSaveLearning} />
    </div>
  );
}
