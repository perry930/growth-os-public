import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { TODO_CATEGORIES, TODO_CATEGORY_ORDER, TODO_PRIORITIES, TASK_STATUS } from '../utils/constants';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { Plus, Check, Pencil, Trash2 } from 'lucide-react';
import TaskDrawer from '../components/todo/TaskDrawer';
import CompanySelector from '../components/common/CompanySelector';
import TagSelector from '../components/common/TagSelector';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { generateId } from '../utils/storage';

function TaskForm({ initial, onSave, onCancel, companies = [], goals = [], dailyTemplates = [] }) {
  // P4.2.7 Bug #1 修复：编辑 Daily Instance 时，从 Template 加载配置
  const existingTemplate = initial?.templateId
    ? dailyTemplates.find(t => t.id === initial.templateId)
    : null;

  const [title, setTitle] = useState(initial?.title || '');
  const [category, setCategory] = useState(initial?.category || 'career');
  const [priority, setPriority] = useState(initial?.priority || 'normal');
  const [dueDate, setDueDate] = useState(initial?.dueDate || '');
  const [taskType, setTaskType] = useState(initial?.templateId ? 'daily' : (initial?.repeat === 'daily' ? 'daily' : 'normal'));
  const [status, setStatus] = useState(initial?.status || 'pending');
  const [linkedCompanyId, setLinkedCompanyId] = useState(initial?.linkedCompanyId || null);
  const [taskGoals, setTaskGoals] = useState(initial?.goals || []);
  // Bug #1 修复：startDate/endDate 优先从 Template 读取
  const [startDate, setStartDate] = useState(existingTemplate?.startDate || initial?.startDate || new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(existingTemplate?.endDate || initial?.endDate || '');
  const [error, setError] = useState('');

  const isDaily = taskType === 'daily';
  const isEditing = !!initial;

  const handleCompanyChange = (company) => {
    setLinkedCompanyId(company ? company.id : null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('请输入任务名称');
      return;
    }
    setError('');
    const company = companies.find(c => c.id === linkedCompanyId);
    const today = new Date().toISOString().split('T')[0];
    const wasDaily = !!initial?.templateId || initial?.repeat === 'daily';

    if (isDaily) {
      // P4.2.7 Bug #2/#3 修复：支持类型转换 + 编辑同步
      const templateId = initial?.templateId || generateId();
      const template = {
        id: templateId,
        title: title.trim(),
        category,
        priority,
        goals: taskGoals,
        startDate,
        endDate: endDate || null,
      };

      // Bug #3：编辑时同步更新当前 Instance
      const instanceUpdate = isEditing ? {
        ...initial,
        title: title.trim(),
        category,
        priority,
        goals: taskGoals,
        linkedCompanyId: linkedCompanyId || null,
        linkedCompanyName: company ? company.name : null,
        linkedPositionName: company ? company.position : null,
        status,
        templateId,
        dueDate: today,  // 修复：每日实例的 dueDate 为今天
        updatedAt: new Date().toISOString(),
      } : null;

      onSave({
        type: 'daily',
        template,
        instance: instanceUpdate,
        // 新建且今天 >= startDate 时立即生成实例
        newInstance: (!isEditing && (!startDate || today >= startDate)) ? {
          title: title.trim(),
          category,
          priority,
          goals: taskGoals,
          dueDate: today,
          status: 'pending',
          templateId,
        } : null,
        // 普通→每日：不删除原 task，只创建模板并关联
        deleteOldTaskId: null,
      });
    } else {
      // 普通任务
      // Bug #2：每日→普通时，删除 Template 和所有 Instance
      const templateIdToDelete = initial?.templateId;

      onSave({
        type: 'normal',
        template: null,
        instance: isEditing ? {
          ...initial,
          title: title.trim(),
          category,
          priority,
          goals: taskGoals,
          dueDate,
          linkedCompanyId: linkedCompanyId || null,
          linkedCompanyName: company ? company.name : null,
          linkedPositionName: company ? company.position : null,
          status,
          templateId: null,  // 移除模板关联
          updatedAt: new Date().toISOString(),
        } : null,
        task: !isEditing ? {
          title: title.trim(),
          category,
          priority,
          dueDate,
          repeat: 'none',
          status,
          startDate: null,
          goals: taskGoals,
          linkedCompanyId: linkedCompanyId || null,
          linkedCompanyName: company ? company.name : null,
          linkedPositionName: company ? company.position : null,
          linkedPosition: null,
          source: 'manual',
          description: '',
          checklist: [],
        } : null,
        // Bug #2：每日→普通时，删除模板
        deleteTemplateId: (initial?.templateId && !isDaily) ? templateIdToDelete : null,
      });
    }
  };

  return (
    <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-100 text-rose-600 text-[12px]">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">任务名称 *</label>
        <input type="text" value={title} onChange={e => { setTitle(e.target.value); setError(''); }} placeholder="例如：投递腾讯产品经理"
          className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all placeholder:text-stone-300" autoFocus />
      </div>
      {/* P4.2.7: 任务类型 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">任务类型</label>
        <div className="mt-1 flex gap-2">
          <button type="button" onClick={() => setTaskType('normal')}
            className={`flex-1 px-3 py-2 rounded-lg text-[12px] font-medium border transition-all ${
              taskType === 'normal'
                ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                : 'border-stone-200 text-stone-500 hover:border-stone-300'
            }`}>
            普通任务
          </button>
          <button type="button" onClick={() => setTaskType('daily')}
            className={`flex-1 px-3 py-2 rounded-lg text-[12px] font-medium border transition-all flex items-center justify-center gap-1.5 ${
              taskType === 'daily'
                ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                : 'border-stone-200 text-stone-500 hover:border-stone-300'
            }`}>
            🔄 每日任务
          </button>
        </div>
      </div>
      {/* P4.2.7: 每日任务设置 */}
      {taskType === 'daily' && (
        <div className="bg-cyan-50/50 border border-cyan-100 rounded-xl p-4 space-y-3">
          <div className="text-[12px] font-semibold text-cyan-700">每日任务设置</div>
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">📅 开始日期</label>
            <p className="text-[10px] text-stone-400 mb-1">从该日期开始，每天自动生成一条任务</p>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
          </div>
          <div>
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">📅 结束日期（可选）</label>
            <p className="text-[10px] text-stone-400 mb-1">不填写 = 持续每日执行</p>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
              className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2 text-[13px] outline-none focus:border-indigo-400" />
          </div>
        </div>
      )}
      {/* V2.5: 分类 / 状态 / 优先级 — Segmented Control */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">分类</label>
          <div className="mt-1 flex rounded-lg border border-stone-200 p-0.5 bg-stone-50 gap-0.5">
            {TODO_CATEGORY_ORDER.slice(0, 4).map(key => (
              <button key={key} type="button" onClick={() => setCategory(key)}
                className={`flex-1 px-1 py-1 rounded-md text-[10px] font-medium transition-all ${
                  category === key ? 'bg-white text-stone-800 shadow-sm border border-stone-200' : 'text-stone-500 hover:text-stone-700'
                }`}>
                {TODO_CATEGORIES[key].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">状态</label>
          <div className="mt-1 flex rounded-lg border border-stone-200 p-0.5 bg-stone-50 gap-0.5">
            {Object.entries(TASK_STATUS).map(([key, { label }]) => (
              <button key={key} type="button" onClick={() => setStatus(key)}
                className={`flex-1 px-1 py-1 rounded-md text-[10px] font-medium transition-all ${
                  status === key ? 'bg-white text-stone-800 shadow-sm border border-stone-200' : 'text-stone-500 hover:text-stone-700'
                }`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">优先级</label>
          <div className="mt-1 flex rounded-lg border border-stone-200 p-0.5 bg-stone-50 gap-0.5">
            {Object.entries(TODO_PRIORITIES).map(([key, { label }]) => (
              <button key={key} type="button" onClick={() => setPriority(key)}
                className={`flex-1 px-1 py-1 rounded-md text-[10px] font-medium transition-all flex items-center justify-center gap-0.5 ${
                  priority === key ? 'bg-white text-stone-800 shadow-sm border border-stone-200' : 'text-stone-500 hover:text-stone-700'
                }`}>
                <span className={`w-1 h-1 rounded-full ${priority === key ? 'bg-current' : TODO_PRIORITIES[key].color}`} />{label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {/* V2.5 P4.2: 适用目标 + 关联岗位 */}
      {goals.length > 0 && (
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🎯 适用目标（可选）</label>
          <p className="text-[10px] text-stone-400 mb-1">仅职业相关任务需要填写</p>
          <TagSelector options={goals} value={taskGoals} onChange={setTaskGoals} allowCustom={false} />
        </div>
      )}
      {/* V2.5 P4.1: 关联岗位 */}
      <div>
        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">🏢 关联岗位（可选）</label>
        <div className="mt-1">
          <CompanySelector value={linkedCompanyId} onChange={handleCompanyChange} companies={companies} />
        </div>
      </div>
      {/* 普通任务显示截止日期；每日任务不显示（由每日设置管理） */}
      {!isDaily && (
        <div>
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">截止日期</label>
          <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
            className="mt-1 w-full border border-stone-200 rounded-lg px-3 py-2.5 text-[14px] outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50 transition-all" />
        </div>
      )}
    </form>
  );
}

function TaskItem({ task, onComplete, onEdit, onDelete, onClick }) {
  const [completing, setCompleting] = useState(false);
  const cat = TODO_CATEGORIES[task.category] || { label: task.category, color: 'bg-stone-100 text-stone-500' };
  const pri = TODO_PRIORITIES[task.priority] || TODO_PRIORITIES.normal;
  const statusInfo = TASK_STATUS[task.status] || TASK_STATUS.pending;

  const handleComplete = (e) => {
    e.stopPropagation();
    setCompleting(true);
    setTimeout(() => { onComplete(task.id); setCompleting(false); }, 400);
  };

  return (
    <div
      className={`p-3 flex items-center gap-2.5 group rounded-xl border transition-all ${completing ? 'bg-emerald-50 border-emerald-200 scale-[0.98] opacity-70' : 'hover:shadow-sm'} ${!task.completedAt ? 'bg-white border-stone-200 cursor-pointer' : 'bg-stone-50/50 border-transparent opacity-60'}`}
      onClick={() => onClick(task)}
    >
      <button onClick={handleComplete} disabled={!!task.completedAt}
        className={`w-[18px] h-[18px] rounded flex-shrink-0 flex items-center justify-center transition-all ${task.completedAt ? 'bg-emerald-500' : 'border-2 border-stone-300 hover:border-indigo-400 cursor-pointer'}`}>
        {task.completedAt && <Check className="w-2.5 h-2.5 text-white" />}
      </button>

      <div className="flex-1 min-w-0">
        <span className={`text-[13px] ${task.completedAt ? 'text-stone-400 line-through' : 'text-stone-800 font-medium'}`}>{task.title}</span>
      </div>

      {!task.completedAt && (
        <>
          {task.isPinned && <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-600 font-medium">📌</span>}
          {task.templateId && <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-600 font-medium">🔄 每日</span>}
          {(task.goals || []).slice(0, 2).map(g => (
            <span key={g} className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 font-medium">🎯 {g}</span>
          ))}
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${cat.color}`}>{cat.label}</span>
          <span className={`inline-flex items-center gap-1 text-[10px] rounded px-1.5 py-0.5 font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${pri.color}`} />
          {task.linkedCompanyId && <span className="text-[9px] text-indigo-500 font-medium">🔗</span>}
          {task.dueDate && (
            <span className={`text-[10px] flex-shrink-0 ${new Date(task.dueDate) < new Date() ? 'text-rose-500 font-medium' : 'text-stone-400'}`}>
              {new Date(task.dueDate).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
            </span>
          )}
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 flex-shrink-0">
            <button onClick={(e) => { e.stopPropagation(); onEdit(task); }} className="w-5 h-5 rounded flex items-center justify-center hover:bg-stone-100" title="编辑">
              <Pencil className="w-3 h-3 text-stone-400" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(task.id); }} className="w-5 h-5 rounded flex items-center justify-center hover:bg-stone-100" title="删除">
              <Trash2 className="w-3 h-3 text-stone-400 hover:text-rose-500" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Todo() {
  const { state, dispatch } = useData();
  const { tasks, companies, goals = [], dailyTemplates = [] } = state;
  const { taskStats, todayStats } = useDashboardStats();
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeGoalFilter, setActiveGoalFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [drawerTask, setDrawerTask] = useState(null);

  // P4.2.7: dailyTemplates 不在 tasks 中，无需过滤模板

  const activeTasks = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return (tasks || []).filter(t => {
      if (t.status === 'completed') return false;
      // Daily Instance: 只显示今天的
      if (t.templateId) return t.dueDate === today;
      // 普通任务: 无截止日期 或 截止日期 <= 今天
      return !t.dueDate || t.dueDate <= today;
    });
  }, [tasks]);
  const completedTasks = useMemo(() => (tasks || []).filter(t => t.status === 'completed'), [tasks]);
  const filteredActive = useMemo(() => {
    let result = activeTasks;
    if (activeCategory !== 'all') result = result.filter(t => t.category === activeCategory);
    if (activeGoalFilter !== 'all') result = result.filter(t => t.goals?.includes(activeGoalFilter));
    return result;
  }, [activeTasks, activeCategory, activeGoalFilter]);
  const completionRate = taskStats.rate;

  const handleAdd = (data) => {
    // P4.2.7: 新格式 { type, template, instance, newInstance, task, deleteOldTaskId, deleteTemplateId }
    if (data.type === 'daily') {
      // 删除旧普通任务（普通→每日转换时）
      if (data.deleteOldTaskId) {
        dispatch({ type: 'DELETE_TASK', payload: data.deleteOldTaskId });
      }
      // 创建/更新 Template
      if (data.template) {
        dispatch({ type: 'ADD_DAILY_TEMPLATE', payload: data.template });
      }
      // 新建时的今日 Instance
      if (data.newInstance) {
        dispatch({ type: 'ADD_TASK', payload: { ...data.newInstance, completedAt: null } });
      }
    } else {
      // 普通任务
      // 删除模板（每日→普通转换时）
      if (data.deleteTemplateId) {
        dispatch({ type: 'DELETE_DAILY_TEMPLATE', payload: data.deleteTemplateId });
      }
      if (data.task) {
        dispatch({ type: 'ADD_TASK', payload: { ...data.task, completedAt: null } });
      }
    }
    setModalOpen(false);
  };
  const handleEdit = (data) => {
    if (data.type === 'daily') {
      // 修复：先创建/更新 Template
      if (data.template) {
        const exists = state.dailyTemplates?.find(t => t.id === data.template.id);
        dispatch({ type: exists ? 'UPDATE_DAILY_TEMPLATE' : 'ADD_DAILY_TEMPLATE', payload: data.template });
      }
      // 修复：再更新当前 Instance（不删除原任务）
      if (data.instance) {
        dispatch({ type: 'UPDATE_TASK', payload: data.instance });
      }
    } else {
      // 普通任务
      // 修复：先更新 Instance（移除 templateId），再删除 Template
      if (data.instance) {
        dispatch({ type: 'UPDATE_TASK', payload: data.instance });
      }
      if (data.task) {
        dispatch({ type: 'UPDATE_TASK', payload: { ...editingTask, ...data.task, updatedAt: new Date().toISOString() } });
      }
      // 删除模板（在 instance 更新之后）
      if (data.deleteTemplateId) {
        dispatch({ type: 'DELETE_DAILY_TEMPLATE', payload: data.deleteTemplateId });
      }
    }
    setEditingTask(null);
    setModalOpen(false);
  };
  const handleComplete = (id) => {
    dispatch({ type: 'UPDATE_TASK', payload: { id, completedAt: new Date().toISOString(), status: 'completed' } });
  };
  const handleDelete = (id) => {
    dispatch({ type: 'DELETE_TASK', payload: id });
  };
  const openEdit = (task) => { setEditingTask(task); setModalOpen(true); };
  const openAdd = () => { setEditingTask(null); setModalOpen(true); };

  return (
    <div className="max-w-[960px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[20px] font-semibold text-stone-800 tracking-tight">求职执行中心</h1>
          <p className="text-[12px] text-stone-400 mt-0.5">管理求职、学习与成长任务</p>
        </div>
        <button onClick={openAdd} className="bg-indigo-600 text-white text-[13px] font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-sm hover:bg-indigo-700 transition-colors">
          <Plus className="w-3.5 h-3.5" />新建任务
        </button>
      </div>

      {/* Progress Card */}
      <div className="p-4 mb-4 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 border border-indigo-100/50 rounded-xl flex items-center gap-5">
        <div className="relative w-12 h-12 flex-shrink-0">
          <svg className="w-12 h-12 transform -rotate-90">
            <circle cx="24" cy="24" r="20" fill="none" stroke="#E7E5E4" strokeWidth="4" />
            <circle cx="24" cy="24" r="20" fill="none" stroke="#6366F1" strokeWidth="4"
              strokeDasharray={2 * Math.PI * 20} strokeDashoffset={2 * Math.PI * 20 * (1 - completionRate / 100)} strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold font-mono text-indigo-600">{completionRate}%</span>
        </div>
        <div className="flex-1">
          <div className="text-[11px] text-indigo-600 font-medium mb-0.5">今日完成率</div>
          <div className="text-[13px] font-medium text-stone-800">
            {taskStats.total > 0 ? `今日计划 ${taskStats.total} 项` : '暂无待办，添加第一个任务吧'}
          </div>
          <div className="text-[11px] text-stone-400 mt-0.5">已完成 {taskStats.completed} / {taskStats.total} 项</div>
        </div>
        <div className="flex items-center gap-3">
          {[
            { l: '今日计划', v: todayStats.tasksPlannedToday },
            { l: '今日完成', v: todayStats.tasksCompletedToday },
            { l: '高优', v: todayStats.highPriorityToday },
          ].map(s => (
            <div key={s.l} className="text-center">
              <div className="text-[14px] font-bold font-mono text-stone-800 leading-none">{s.v}</div>
              <div className="text-[10px] text-stone-500 mt-0.5">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-3 mb-4 overflow-x-auto">
        <button onClick={() => setActiveCategory('all')}
          className={`text-[12px] pb-0.5 border-b-2 transition-all whitespace-nowrap ${activeCategory === 'all' ? 'border-indigo-600 text-indigo-600 font-medium' : 'border-transparent text-stone-500 hover:text-stone-700'}`}>
          全部 ({activeTasks.length})
        </button>
        {TODO_CATEGORY_ORDER.map(key => {
          const count = activeTasks.filter(t => t.category === key).length;
          return (
            <button key={key} onClick={() => setActiveCategory(key)}
              className={`text-[12px] pb-0.5 border-b-2 transition-all whitespace-nowrap ${activeCategory === key ? 'border-indigo-600 text-indigo-600 font-medium' : 'border-transparent text-stone-500 hover:text-stone-700'}`}>
              {TODO_CATEGORIES[key].label} ({count})
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1.5 text-[10px] text-stone-400 flex-shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />高
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 ml-1" />中
          <span className="w-1.5 h-1.5 rounded-full bg-stone-300 ml-1" />低
        </div>
      </div>

      {/* Goal Filter：仅在有 Goal 时显示；空 Goal 只显示「全部」 */}
      {goals.length > 0 && (
        <div className="flex items-center gap-2 mb-4 overflow-x-auto">
          <button onClick={() => setActiveGoalFilter('all')}
            className={`text-[11px] px-2.5 py-1 rounded-lg transition-all whitespace-nowrap ${
              activeGoalFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
            }`}>
            全部 ({activeTasks.length})
          </button>
          {goals.map(g => {
            const count = activeTasks.filter(t => t.goals?.includes(g.label)).length;
            return (
              <button key={g.label} onClick={() => setActiveGoalFilter(g.label)}
                className={`text-[11px] px-2.5 py-1 rounded-lg transition-all whitespace-nowrap ${
                  activeGoalFilter === g.label ? 'bg-indigo-600 text-white' : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                }`}>
                🎯 {g.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Active Tasks */}
      {filteredActive.length === 0 ? (
        <EmptyState icon="🎯" title={activeGoalFilter !== 'all' ? '该目标下暂无任务' : activeCategory === 'all' ? '今天还没有任务' : '该分类暂无任务'} subtitle={activeCategory === 'all' && activeGoalFilter === 'all' ? '添加第一个目标吧' : '切换分类或目标筛选'} actionLabel="添加任务" onAction={openAdd} />
      ) : (
        <div className="space-y-1.5">
          {filteredActive
            .sort((a, b) => {
              const order = { high: 0, normal: 1, low: 2 };
              if (a.isPinned && !b.isPinned) return -1;
              if (!a.isPinned && b.isPinned) return 1;
              return (order[a.priority] || 1) - (order[b.priority] || 1);
            })
            .map(task => (
              <TaskItem key={task.id} task={task} onComplete={handleComplete} onEdit={openEdit} onDelete={handleDelete} onClick={(t) => setDrawerTask(t)} />
            ))}
        </div>
      )}

      {/* Completed History */}
      {completedTasks.length > 0 && (
        <div className="mt-6">
          <button onClick={() => setShowHistory(!showHistory)}
            className="flex items-center gap-2 text-[12px] font-semibold text-stone-700 hover:text-stone-900 transition-colors">
            <span className={`transition-transform ${showHistory ? 'rotate-0' : '-rotate-90'}`}>▼</span>
            已完成 ({completedTasks.length})
          </button>
          {showHistory && (
            <div className="mt-2 space-y-1">
              {completedTasks.sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || '')).map(task => (
                <TaskItem key={task.id} task={task} onComplete={handleComplete} onEdit={openEdit} onDelete={handleDelete} onClick={(t) => setDrawerTask(t)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingTask(null); }}
        title={editingTask ? '编辑任务' : '新增任务'}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setModalOpen(false); setEditingTask(null); }} className="px-4 py-2 rounded-lg text-[13px] text-stone-600 hover:bg-stone-100 transition-cols">取消</button>
            <button type="submit" form="task-form" className="px-4 py-2 rounded-lg text-[13px] font-medium bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm">
              {editingTask ? '保存修改' : '添加任务'}
            </button>
          </div>
        }
      >
        <TaskForm initial={editingTask} onSave={editingTask ? handleEdit : handleAdd} onCancel={() => { setModalOpen(false); setEditingTask(null); }} companies={companies} goals={goals.map(g => g.label)} dailyTemplates={dailyTemplates} />
      </Modal>

      {/* Task Detail Drawer */}
      <TaskDrawer task={drawerTask} open={!!drawerTask} onClose={() => setDrawerTask(null)} onDelete={handleDelete} companies={companies} goals={goals.map(g => g.label)} dailyTemplates={dailyTemplates} />
    </div>
  );
}
