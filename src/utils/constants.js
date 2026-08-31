// Career Kanban Status
export const CAREER_STATUS = {
  watching:    { label: '待关注',   color: 'bg-stone-400',  badge: 'bg-stone-100 text-stone-600' },
  preparing:   { label: '准备投递', color: 'bg-blue-400',   badge: 'bg-blue-50 text-blue-600' },
  applied:     { label: '已投递',   color: 'bg-indigo-400',  badge: 'bg-indigo-50 text-indigo-600' },
  written:     { label: '笔试',     color: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-600' },
  first_round: { label: '一面',     color: 'bg-purple-400',  badge: 'bg-purple-50 text-purple-600' },
  second_round:{ label: '二面',     color: 'bg-cyan-400',    badge: 'bg-cyan-50 text-cyan-600' },
  offer:       { label: 'Offer',    color: 'bg-emerald-400', badge: 'bg-emerald-100 text-emerald-700' },
  closed:      { label: '已结束',   color: 'bg-stone-300',   badge: 'bg-stone-100 text-stone-500' },
};

export const CAREER_STATUS_ORDER = ['watching','preparing','applied','written','first_round','second_round','offer'];

// ─── Default statuses (V2: dynamic; stored in settings.statuses at runtime) ───
export const DEFAULT_STATUSES = [
  { id: 'watching',     label: '待关注',   color: 'stone',    badge: 'bg-stone-100 text-stone-600',     dot: 'bg-stone-400' },
  { id: 'preparing',    label: '准备投递', color: 'blue',     badge: 'bg-blue-50 text-blue-600',       dot: 'bg-blue-400' },
  { id: 'applied',      label: '已投递',   color: 'indigo',   badge: 'bg-indigo-50 text-indigo-600',   dot: 'bg-indigo-400' },
  { id: 'written',      label: '笔试',     color: 'amber',    badge: 'bg-amber-50 text-amber-600',     dot: 'bg-amber-400' },
  { id: 'first_round',  label: '一面',     color: 'purple',   badge: 'bg-purple-50 text-purple-600',   dot: 'bg-purple-400' },
  { id: 'second_round', label: '二面',     color: 'cyan',     badge: 'bg-cyan-50 text-cyan-600',       dot: 'bg-cyan-400' },
  { id: 'hr_round',     label: 'HR面',     color: 'teal',     badge: 'bg-teal-50 text-teal-600',       dot: 'bg-teal-400' },
  { id: 'offer',        label: 'Offer',    color: 'emerald',  badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-400' },
  { id: 'closed',       label: '已结束',   color: 'stone',    badge: 'bg-stone-100 text-stone-500',    dot: 'bg-stone-300' },
];
export const DEFAULT_STATUS_ORDER = DEFAULT_STATUSES.map(s => s.id);

// Todo
export const TODO_CATEGORIES = {
  career:  { label: '求职',     color: 'bg-indigo-50 text-indigo-600' },
  study:   { label: '学习',     color: 'bg-emerald-50 text-emerald-600' },
  project: { label: '项目',     color: 'bg-purple-50 text-purple-600' },
  growth:  { label: '能力提升', color: 'bg-amber-50 text-amber-600' },
  health:  { label: '健康',     color: 'bg-rose-50 text-rose-600' },
  life:    { label: '生活',     color: 'bg-cyan-50 text-cyan-600' },
};

export const TODO_CATEGORY_ORDER = ['career', 'study', 'project', 'growth', 'health', 'life'];

export const TODO_PRIORITIES = {
  high:   { label: '重要', color: 'bg-rose-400' },
  normal: { label: '普通', color: 'bg-amber-400' },
  low:    { label: '低',   color: 'bg-stone-300' },
};

// ─── V2 P3: Task Status ───
export const TASK_STATUS = {
  pending:   { label: '未开始',   color: 'bg-stone-100 text-stone-600' },
  doing:     { label: '进行中',    color: 'bg-blue-100 text-blue-600' },
  waiting:   { label: '等待反馈', color: 'bg-amber-100 text-amber-600' },
  completed: { label: '已完成',  color: 'bg-emerald-100 text-emerald-700' },
};

// ─── V2 P3: Task Source ───
export const TASK_SOURCE = {
  manual:  { label: '手动创建' },
  career:  { label: '岗位关联' },
  growth:  { label: '成长模块' },
  ai:      { label: 'AI 生成' },
};

// ─── V2 P3: migrate task shape (backward-compatible) ───
export function migrateTaskShape(task) {
  if (!task) return task;
  const now = new Date().toISOString();
  return {
    id: task.id,
    title: task.title || '',
    category: task.category || 'career',
    priority: task.priority || 'normal',
    dueDate: task.dueDate || null,
    completedAt: task.completedAt || null,
    isPinned: !!task.isPinned,
    createdAt: task.createdAt || now,
    // P3 新增字段
    description: task.description || '',
    status: task.status || (task.completedAt ? 'completed' : 'pending'),
    linkedCompanyId: task.linkedCompanyId || null,
    linkedPosition: task.linkedPosition || null,
    checklist: Array.isArray(task.checklist) ? task.checklist : [],
    updatedAt: task.updatedAt || task.createdAt || now,
    source: task.source || 'manual',
    taskTags: Array.isArray(task.taskTags) ? task.taskTags : [],
    // V2.1: 每日任务
    repeat: task.repeat || 'none',
    lastGeneratedDate: task.lastGeneratedDate || null,
    parentTemplateId: task.parentTemplateId || null,
    isDailyInstance: !!task.isDailyInstance,
    // V2.5 P4.2: 适用目标（快照）
    goals: Array.isArray(task.goals) ? task.goals : [],
    // P4.2.7: 每日任务实例关联（旧 parentTemplateId → templateId）
    templateId: task.templateId || task.parentTemplateId || null,
    // 保留旧字段用于 Migration 读取，但运行时不再依赖
    completedForDate: task.completedForDate || null,
    startDate: task.startDate || null,
    deletedDates: Array.isArray(task.deletedDates) ? task.deletedDates : [],
  };
}

// ─── V2.5 P4.2: Skill 预设（抽象大类）───
export const SKILL_PRESETS = [
  '分析思考', '沟通协作', '数据能力', '项目管理', '业务理解', '专业技能', '其它',
];

// ─── V2.5 P4.2: 能力评分权重（Growth 能力画像用）───
export const CAPABILITY_WEIGHTS = {
  reading: 1,    // 阅读
  practice: 2,   // 实践（价值高于阅读）
  interview: 3,  // 面试（P4.3 启用）
};

// ─── V2.5 P4.2: Practice 模板（固定 5 类，支持 system 标记 + version）───
export const PRACTICE_TEMPLATES = [
  {
    id: 'analysis', label: '分析', icon: '📊', system: true, version: 1,
    fields: [
      { key: 'targetUser', label: '目标用户', placeholder: '例如：25-35岁一二线城市用户', type: 'textarea' },
      { key: 'painPoint', label: '痛点', placeholder: '用户未被满足的需求是什么？', type: 'textarea' },
      { key: 'solution', label: '方案', placeholder: '产品如何解决问题？', type: 'textarea' },
      { key: 'businessModel', label: '商业模式', placeholder: '产品如何盈利？', type: 'textarea' },
      { key: 'competitors', label: '竞品', placeholder: '主要竞品有哪些？', type: 'textarea' },
      { key: 'mySuggestion', label: '优化建议', placeholder: '你会怎么改进？', type: 'textarea' },
    ],
  },
  {
    id: 'project', label: '项目', icon: '📁', system: true, version: 1,
    fields: [
      { key: 'background', label: '项目背景', placeholder: '这个项目是做什么的？', type: 'textarea' },
      { key: 'role', label: '我的职责', placeholder: '你在项目中担任什么角色？', type: 'textarea' },
      { key: 'challenge', label: '核心难点', placeholder: '遇到的最大挑战是什么？', type: 'textarea' },
      { key: 'result', label: '成果', placeholder: '最终结果如何？', type: 'textarea' },
      { key: 'review', label: '复盘', placeholder: '有什么收获和教训？', type: 'textarea' },
    ],
  },
  {
    id: 'practice', label: '实践', icon: '🛠', system: true, version: 1,
    fields: [
      { key: 'scenario', label: '实践场景', placeholder: '在什么情况下做的？', type: 'textarea' },
      { key: 'process', label: '实践过程', placeholder: '具体做了什么？', type: 'textarea' },
      { key: 'outcome', label: '实践结果', placeholder: '结果如何？', type: 'textarea' },
      { key: 'insight', label: '关键心得', placeholder: '最大的收获是什么？', type: 'textarea' },
    ],
  },
  {
    id: 'review', label: '复盘', icon: '🔍', system: true, version: 1,
    fields: [
      { key: 'context', label: '背景', placeholder: '什么事需要复盘？', type: 'textarea' },
      { key: 'whatHappened', label: '发生了什么', placeholder: '经过是怎样的？', type: 'textarea' },
      { key: 'analysis', label: '原因分析', placeholder: '为什么会这样？', type: 'textarea' },
      { key: 'improvement', label: '改进方向', placeholder: '下次怎么做得更好？', type: 'textarea' },
    ],
  },
  {
    id: 'other', label: '其它', icon: '📝', system: true, version: 1,
    fields: [
      { key: 'description', label: '内容描述', placeholder: '记录你的内容...', type: 'textarea' },
    ],
  },
];

export const getPracticeTemplate = (typeId) =>
  PRACTICE_TEMPLATES.find(t => t.id === typeId) || PRACTICE_TEMPLATES[PRACTICE_TEMPLATES.length - 1];

// ─── V2.5 P4.2: migrate book shape ───
export function migrateBookShape(book) {
  if (!book) return book;
  const { tagId: _t, linkedCompanyId: _a, linkedCompanyName: _b, linkedPositionName: _c, ...rest } = book;
  return {
    ...rest,
    goals: Array.isArray(book.goals) ? book.goals : [],
    skills: Array.isArray(book.skills) ? book.skills : [],
    summary: book.summary || null,
  };
}

// ─── V2.5 P4.2: migrate practice shape ───
export function migratePracticeShape(c) {
  if (!c) return c;
  const content = {};
  const contentKeys = ['targetUser', 'painPoint', 'solution', 'businessModel', 'competitors', 'mySuggestion',
    'background', 'role', 'challenge', 'result', 'review',
    'scenario', 'process', 'outcome', 'insight',
    'context', 'whatHappened', 'analysis', 'improvement', 'description'];
  contentKeys.forEach(key => { if (c[key]) content[key] = c[key]; });
  const { targetUser: _1, painPoint: _2, solution: _3, businessModel: _4, competitors: _5, mySuggestion: _6,
          background: _7, role: _8, challenge: _9, result: _10, review: _11,
          scenario: _12, process: _13, outcome: _14, insight: _15,
          context: _16, whatHappened: _17, analysis: _18, improvement: _19,
          description: _20, ...rest } = c;
  return {
    ...rest,
    practiceType: c.practiceType || 'analysis',
    goals: Array.isArray(c.goals) ? c.goals : [],
    skills: Array.isArray(c.skills) ? c.skills : [],
    summary: c.summary || null,
    content,
  };
}

// ─── V2.5 P4.2: 解析 Settings.targetPositions → goals ───
export function parseGoalsFromSettings(targetPositions) {
  if (!targetPositions || typeof targetPositions !== 'string') return [];
  return targetPositions.split(/[,，、]/).map(s => s.trim()).filter(Boolean);
}

// Interview dimensions
export const INTERVIEW_DIMENSIONS = [
  { key: 'user_insight',  label: '用户洞察', color: 'bg-indigo-500', text: 'text-indigo-600' },
  { key: 'need_analysis', label: '需求分析', color: 'bg-emerald-500', text: 'text-emerald-600' },
  { key: 'expression',    label: '表达能力', color: 'bg-rose-400', text: 'text-rose-500' },
  { key: 'business',      label: '商业理解', color: 'bg-amber-400', text: 'text-amber-500' },
  { key: 'professional',  label: '专业能力', color: 'bg-purple-500', text: 'text-purple-600' },
];

// Activity Types
export const ACTIVITY_TYPES = {
  task_complete:    { label: '完成任务', icon: '✅', module: 'todo' },
  task_create:      { label: '创建任务', icon: '📝', module: 'todo' },
  company_apply:    { label: '岗位投递', icon: '📮', module: 'career' },
  company_create:   { label: '岗位分析', icon: '🏢', module: 'career' },
  interview_review: { label: '面试复盘', icon: '🎤', module: 'career' },
  practice_create:  { label: '实践', icon: '🧩', module: 'knowledge' },
  book_progress:    { label: '阅读记录', icon: '📖', module: 'knowledge' },
  insight_create:   { label: '行业洞察', icon: '💡', module: 'knowledge' },
  review_write:     { label: '每日复盘', icon: '📅', module: 'growth' },
};

// Dashboard Top3 Score weights
export const TOP3_WEIGHTS = {
  deadline:     0.40,
  priority:     0.25,
  goalRelevance: 0.20,
  pinned:       0.10,
  reviewBonus:  0.05,
  careerBonus:  10,
};

// ─── Default Tags (V2: also stored in state.tags at runtime) ───
export const DEFAULT_TAGS = [
  // 公司行业 industry
  { id:'tag-ind-ai',          label:'AI',         category:'industry',         color:'#6366f1', isSystem:true },
  { id:'tag-ind-internet',    label:'互联网',     category:'industry',         color:'#8b5cf6', isSystem:true },
  { id:'tag-ind-fintech',     label:'金融科技',   category:'industry',         color:'#ec4899', isSystem:true },
  { id:'tag-ind-ecommerce',   label:'电商',       category:'industry',         color:'#f97316', isSystem:true },
  { id:'tag-ind-game',        label:'游戏',       category:'industry',         color:'#eab308', isSystem:true },
  { id:'tag-ind-local',       label:'本地生活',   category:'industry',         color:'#84cc16', isSystem:true },
  { id:'tag-ind-video',       label:'短视频',     category:'industry',         color:'#14b8a6', isSystem:true },
  { id:'tag-ind-music',       label:'音乐',       category:'industry',         color:'#06b6d4', isSystem:true },
  { id:'tag-ind-community',   label:'社区',       category:'industry',         color:'#3b82f6', isSystem:true },
  { id:'tag-ind-finance',     label:'金融',       category:'industry',         color:'#a855f7', isSystem:true },
  { id:'tag-ind-health',      label:'医疗健康',   category:'industry',         color:'#ef4444', isSystem:true },
  { id:'tag-ind-auto',        label:'汽车',       category:'industry',         color:'#f59e0b', isSystem:true },
  { id:'tag-ind-edu',         label:'教育',       category:'industry',         color:'#10b981', isSystem:true },
  { id:'tag-ind-hardware',    label:'硬件',       category:'industry',         color:'#6366f1', isSystem:true },
  { id:'tag-ind-logistics',   label:'物流',       category:'industry',         color:'#8b5cf6', isSystem:true },
  { id:'tag-ind-travel',      label:'旅游',       category:'industry',         color:'#0ea5e9', isSystem:true },
  { id:'tag-ind-ad',          label:'广告',       category:'industry',         color:'#ec4899', isSystem:true },
  // 岗位类型 positionType
  { id:'tag-type-pm',         label:'产品经理',   category:'positionType',     color:'#2563eb', isSystem:true },
  { id:'tag-type-po',         label:'产品运营',   category:'positionType',     color:'#7c3aed', isSystem:true },
  { id:'tag-type-ppm',        label:'项目经理',   category:'positionType',     color:'#db2777', isSystem:true },
  // 业务方向 businessDirection
  { id:'tag-dir-c',           label:'C端产品',   category:'businessDirection',color:'#059669', isSystem:true },
  { id:'tag-dir-b',           label:'B端产品',   category:'businessDirection',color:'#d97706', isSystem:true },
  { id:'tag-dir-ai',          label:'AI产品',    category:'businessDirection',color:'#4f46e5', isSystem:true },
  { id:'tag-dir-biz',         label:'商业化',     category:'businessDirection',color:'#dc2626', isSystem:true },
];
export const TAG_CATEGORIES = ['industry','positionType','businessDirection','source','custom'];
export const getSourceTags = () => DEFAULT_TAGS.filter(t => t.category === 'source');

// ─── Tag safe resolver (never throws; returns fallback) ───
export const FALLBACK_TAG = { id:'__fallback__', label:'未分类', category:'custom', color:'#9ca3af', isSystem:false };
export function findTagById(tags, id) {
  if (!id || !Array.isArray(tags)) return null;
  return tags.find(t => t.id === id) || null;
}
export function resolveTagLabel(tags, id) {
  const t = findTagById(tags, id);
  return t ? t.label : (FALLBACK_TAG.label);
}
export function resolveTagColor(tags, id) {
  const t = findTagById(tags, id);
  return t ? t.color : FALLBACK_TAG.color;
}

// ─── Auto-migration: turn legacy string industry/positionType/businessDirection/tags
//     into tag.id (create tag if not exists). Mutates `tags` in place; returns the
//     set of new tag ids created so the caller can persist. ───
export function ensureTagForLabel(tags, label, category) {
  if (!label) return '';
  const trimmed = String(label).trim();
  if (!trimmed) return '';
  // Already a tag id?
  if (tags.some(t => t.id === trimmed)) return trimmed;
  // Existing label match?
  const existing = tags.find(t => t.category === category && t.label === trimmed);
  if (existing) return existing.id;
  // Create one
  const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  const newId = `auto-${category}-${slug || generateIdShort()}`;
  tags.push({ id:newId, label:trimmed, category, color:hashColor(trimmed), isSystem:false });
  return newId;
}
function generateIdShort() {
  // Avoid Date.now (unavailable in some sandboxes); use Math.random
  return Math.random().toString(36).slice(2, 8);
}
export function migrateCompanyTagFields(company, tags) {
  if (!company || !tags) return company;
  // industry / positionType / businessDirection: keep existing tag ids,
  // convert string labels → tag id (auto-create if missing)
  if (typeof company.industry === 'string' && company.industry && !company.industry.startsWith('tag-') && !company.industry.startsWith('auto-'))
    company.industry = ensureTagForLabel(tags, company.industry, 'industry');
  if (typeof company.positionType === 'string' && company.positionType && !company.positionType.startsWith('tag-') && !company.positionType.startsWith('auto-'))
    company.positionType = ensureTagForLabel(tags, company.positionType, 'positionType');
  if (typeof company.businessDirection === 'string' && company.businessDirection && !company.businessDirection.startsWith('tag-') && !company.businessDirection.startsWith('auto-'))
    company.businessDirection = ensureTagForLabel(tags, company.businessDirection, 'businessDirection');
  // tags[] array — same treatment per element
  if (Array.isArray(company.tags)) {
    company.tags = company.tags.map(t => {
      if (!t) return null;
      if (typeof t === 'string' && t.startsWith('tag-')) return t;
      if (typeof t === 'string') {
        // Could be tag id already in user tags, or a label
        if (tags.some(tg => tg.id === t)) return t;
        return ensureTagForLabel(tags, t, 'custom');
      }
      return t && t.id ? t.id : null;
    }).filter(Boolean);
  }
  return company;
}
export const hashColor = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  const palette = ['#6366f1','#8b5cf6','#ec4899','#f97316','#84cc16','#14b8a6','#3b82f6','#a855f7','#dc2626','#0ea5e9','#10b981','#f59e0b'];
  return palette[Math.abs(h) % palette.length];
};

// ─── Interview round & status config ───
export const INTERVIEW_ROUNDS = [
  { key:'first',   label:'一面' },
  { key:'second',  label:'二面' },
  { key:'hr',      label:'HR面' },
  { key:'final',   label:'终面' },
];
export const INTERVIEW_STATUS = [
  { key:'preparing',  label:'准备中', color:'bg-blue-50 text-blue-600' },
  { key:'scheduled',  label:'已安排', color:'bg-amber-50 text-amber-600' },
  { key:'passed',     label:'通过',   color:'bg-emerald-50 text-emerald-700' },
  { key:'rejected',   label:'未通过', color:'bg-rose-50 text-rose-600' },
  { key:'pending',    label:'待反馈', color:'bg-stone-100 text-stone-600' },
];
export const INTERVIEW_DIMENSIONS_V2 = [
  { key:'product',  label:'产品思维', color:'bg-indigo-500' },
  { key:'express',  label:'表达能力', color:'bg-rose-400' },
  { key:'business', label:'业务理解', color:'bg-amber-400' },
  { key:'tech',     label:'技术理解', color:'bg-emerald-500' },
  { key:'project',  label:'项目经验', color:'bg-purple-500' },
];

// ─── Job source list ───
export const JOB_SOURCES = [
  { key:'official', label:'官网' },
  { key:'nowcoder', label:'牛客' },
  { key:'boss',     label:'BOSS' },
  { key:'referral', label:'内推' },
  { key:'other',    label:'其他' },
];
export const COMPANY_SOURCE_LABEL = Object.fromEntries(JOB_SOURCES.map(s => [s.key, s.label]));

// ─── Priority config ───
export const COMPANY_PRIORITY = {
  high:   { label:'高', color:'bg-rose-400',    text:'text-rose-600' },
  medium: { label:'中', color:'bg-amber-400',   text:'text-amber-600' },
  low:    { label:'低', color:'bg-stone-300',   text:'text-stone-500' },
};

// ─── V2.1: Knowledge 阅读目的标签 ───
export const DEFAULT_KNOWLEDGE_TAGS = [
  { id: 'ktag-work',    label: '💼 工作',  color: '#6366f1', isSystem: true },
  { id: 'ktag-job',     label: '🚀 求职',  color: '#f97316', isSystem: true },
  { id: 'ktag-study',   label: '📚 学习',  color: '#10b981', isSystem: true },
  { id: 'ktag-interest',label: '🎯 兴趣',  color: '#ec4899', isSystem: true },
];

export const findKnowledgeTagById = (tags, id) => {
  if (!id || !Array.isArray(tags)) return null;
  return tags.find(t => t.id === id) || null;
};

export const resolveKnowledgeTagLabel = (tags, id) => {
  const t = findKnowledgeTagById(tags, id);
  return t ? t.label : null;
};

export const resolveKnowledgeTagColor = (tags, id) => {
  const t = findKnowledgeTagById(tags, id);
  return t ? t.color : '#9ca3af';
};

// ─── V2.1: Dashboard 每日寄语系统 ───
// 岗位 → 能力标签映射
export const POSITION_CAPABILITIES = {
  '产品经理': ['product_thinking', 'user_research', 'need_analysis', 'data_analysis', 'business_thinking'],
  '产品运营': ['growth', 'data_analysis', 'campaign_ops', 'user_ops'],
  '项目经理': ['execution', 'communication', 'risk_management', 'project_planning'],
  'pmo': ['execution', 'communication', 'project_planning', 'process_optimization'],
  '数据分析': ['sql', 'metrics', 'data_insight', 'ab_test'],
  '商业分析': ['business_thinking', 'data_insight', 'metrics', 'market_research'],
};

// 通用能力（无岗位匹配时 fallback）
const GENERAL_CAPABILITIES = ['product_thinking', 'execution', 'data_analysis', 'communication', 'learning'];

// 能力池 → 寄语
export const CAPABILITY_QUOTES = {
  product_thinking: [
    { id: 'cp_1', text: '今天试着多问自己一次：这个需求真正解决了什么问题？' },
    { id: 'cp_2', text: '产品的价值，不在于功能多少，而在于用户是否真正需要。' },
    { id: 'cp_3', text: '今天试着多观察一个真实用户，而不是多看一个产品分析。' },
    { id: 'cp_4', text: '少即是多。今天有没有可以砍掉的东西？' },
    { id: 'cp_5', text: '输出，比输入更重要。今天写一份自己的思考。' },
    { id: 'cp_6', text: '不要只想着做什么，先想清楚为什么不做什么。' },
    { id: 'cp_7', text: '今天有没有一个功能，你能用一句话说清它的价值？' },
  ],
  user_research: [
    { id: 'ur_1', text: '今天找一个真实用户聊 10 分钟，比看 10 篇报告更有价值。' },
    { id: 'ur_2', text: '用户说什么不重要，用户做什么才重要。今天试着观察一个行为。' },
    { id: 'ur_3', text: '今天有没有一个你从未想过的使用场景？去发现它。' },
    { id: 'ur_4', text: '共情不是想象，是真正走进对方的场景。今天试一次。' },
  ],
  need_analysis: [
    { id: 'na_1', text: '这个需求是谁提出的？背后的真实问题是什么？今天多追一层。' },
    { id: 'na_2', text: '今天试着区分"用户想要的"和"用户真正需要的"。' },
    { id: 'na_3', text: '一个需求背后往往藏着五个问题。今天试着挖出那五个。' },
    { id: 'na_4', text: '今天有没有一个需求，你能用一句话说清它的优先级为什么是这个？' },
  ],
  data_analysis: [
    { id: 'da_1', text: '今天尝试从一个数字背后找到真正的问题。' },
    { id: 'da_2', text: '数据只有转化成行动，才真正有价值。今天你从数据中得到了什么行动？' },
    { id: 'da_3', text: '今天有没有一个指标，你能说出它的计算逻辑和局限？' },
    { id: 'da_4', text: '别只看数据，试着理解数据背后的用户行为。今天找一个数字，追问它为什么。' },
    { id: 'da_5', text: '今天试着用一句话总结你看到的数据趋势。' },
  ],
  business_thinking: [
    { id: 'bt_1', text: '今天试着从商业角度重新审视一个你熟悉的产品。' },
    { id: 'bt_2', text: '用户价值和商业价值不矛盾。今天试着找到一个同时满足两者的点。' },
    { id: 'bt_3', text: '今天有没有一个商业模式，你能画出它的收入逻辑？' },
    { id: 'bt_4', text: '做产品不只是解决问题，还要想清楚谁来买单。今天思考一次。' },
  ],
  growth: [
    { id: 'gr_1', text: '增长的本质是让用户留下来。今天试着找到一次流失的原因。' },
    { id: 'gr_2', text: '今天有没有一个指标，你能说出它增长或下降的真正原因？' },
    { id: 'gr_3', text: '增长不是拉新，是让用户持续使用。今天试着优化一个留存环节。' },
    { id: 'gr_4', text: '今天试着拆解一个增长案例：它做对了什么？' },
  ],
  campaign_ops: [
    { id: 'co_1', text: '活动结束不是终点，复盘才是。今天试着总结一次活动的得失。' },
    { id: 'co_2', text: '今天试着设计一个不需要预算的增长实验。' },
    { id: 'co_3', text: '一个好的活动，核心是用户愿意主动参与。今天试着找到那个动机。' },
  ],
  user_ops: [
    { id: 'uo_1', text: '今天试着找到一个沉默用户，思考他们为什么沉默。' },
    { id: 'uo_2', text: '用户运营的核心不是打扰，是提供价值。今天试着提供一次价值。' },
    { id: 'uo_3', text: '今天有没有一个用户群体，你能说清他们的核心诉求？' },
  ],
  execution: [
    { id: 'ex_1', text: '推动一件事情落地，比规划十件事情更重要。' },
    { id: 'ex_2', text: '今天有没有一件你一直拖延的事？现在就开始 5 分钟。' },
    { id: 'ex_3', text: '完成比完美更重要。今天试着交付一个不完美但可用的成果。' },
    { id: 'ex_4', text: '执行力不是说做就做，是遇到障碍还能继续推进。今天试着突破一个卡点。' },
    { id: 'ex_5', text: '今天推动了一件重要的事情了吗？' },
  ],
  communication: [
    { id: 'cm_1', text: '今天试着用一句话把你的想法说清楚。' },
    { id: 'cm_2', text: '沟通的关键不是说了什么，是对方听到了什么。今天确认一次对方的理解。' },
    { id: 'cm_3', text: '今天有没有一次沟通，你可以提前准备得更充分？' },
    { id: 'cm_4', text: '协调资源不如先理解对方的优先级。今天试着站在对方角度想一次。' },
  ],
  risk_management: [
    { id: 'rm_1', text: '今天试着找出一个潜在风险，并想好应对方案。' },
    { id: 'rm_2', text: '风险不可怕，可怕的是没有预案。今天为一个不确定的事准备一个 Plan B。' },
    { id: 'rm_3', text: '今天有没有一个你假设"不会出问题"的地方？验证一次。' },
  ],
  project_planning: [
    { id: 'pp_1', text: '计划的价值不在于精确，而在于让你知道什么时候该调整。' },
    { id: 'pp_2', text: '今天试着把一个大目标拆成今天能做的三件小事。' },
    { id: 'pp_3', text: '今天的里程碑达成了吗？如果没有，原因是什么？' },
    { id: 'pp_4', text: '规划之前先问自己：这件事最晚什么时候必须完成？' },
  ],
  process_optimization: [
    { id: 'po_1', text: '今天试着找到一个重复做一次以上的流程，思考能否标准化。' },
    { id: 'po_2', text: '好的流程让坏人做不了坏事，也让好人做事更高效。今天优化一个环节。' },
  ],
  sql: [
    { id: 'sq_1', text: '今天试着写一条 SQL 验证你的一個假设。' },
    { id: 'sq_2', text: 'SQL 不是目的，是获取洞察的工具。今天试着用一个查询回答一个业务问题。' },
    { id: 'sq_3', text: '今天有没有一个数据问题，你能用一条 SQL 直接找到答案？' },
  ],
  metrics: [
    { id: 'me_1', text: '今天试着定义一个你关注指标的计算口径和局限。' },
    { id: 'me_2', text: '指标不是越多越好。今天试着找到最能代表业务健康度的三个指标。' },
    { id: 'me_3', text: '今天有没有一个指标，你能说出它的上升或下降意味着什么？' },
  ],
  data_insight: [
    { id: 'di_1', text: '数据本身没有意义，解读才有。今天试着给一个数据下结论。' },
    { id: 'di_2', text: '今天试着从一组数据中发现一个别人没注意到的趋势。' },
    { id: 'di_3', text: '洞察不是看到数据，是看到数据背后的原因。今天追问一个"为什么"。' },
  ],
  ab_test: [
    { id: 'ab_1', text: '今天试着为一个不确定的方案设计一个最小化的验证实验。' },
    { id: 'ab_2', text: 'A/B 测试不是比哪个更好，是验证假设。今天试着明确你要验证什么。' },
  ],
  market_research: [
    { id: 'mr_1', text: '今天试着分析一个行业报告的核心结论和它可能遗漏的视角。' },
    { id: 'mr_2', text: '今天有没有一个市场趋势，你能说清它对用户意味着什么？' },
  ],
  learning: [
    { id: 'ln_1', text: '学习的关键不在于时长，而在于是否真正理解了一个概念。' },
    { id: 'ln_2', text: '今天试着把学到的一个概念用自己的话讲给别人听。' },
    { id: 'ln_3', text: '输入不如输出。今天写一段你对某个知识点的理解。' },
    { id: 'ln_4', text: '今天有没有一个你"以为自己懂了"的知识点？试着用它解决一个问题。' },
  ],
};

// 特殊状态寄语（优先级最高）
export const STATUS_QUOTES = {
  interview: [
    { id: 'st_iv_1', text: '今天不是准备更多，而是稳定发挥。' },
    { id: 'st_iv_2', text: '面试是双向选择。今天你也准备几个想问对方的问题。' },
    { id: 'st_iv_3', text: '充分准备过的自信，和没有准备的紧张，别人一眼就看得出来。今天安心。' },
    { id: 'st_iv_4', text: '把你能控制的事情做好，剩下的交给对方。今天专注在你能做的准备上。' },
  ],
  deadline: [
    { id: 'st_dl_1', text: '完成比完美更重要。今天把该做的事做完。' },
    { id: 'st_dl_2', text: '截止日期是今天的事，不要拖到明天。现在就行动。' },
    { id: 'st_dl_3', text: '今天有没有一个即将到期的事？优先处理它。' },
  ],
  high_priority: [
    { id: 'st_hp_1', text: '聚焦最重要的一件事情，而不是做更多事情。' },
    { id: 'st_hp_2', text: '高优先级的事做完，今天就是成功的。先啃最难的那块。' },
    { id: 'st_hp_3', text: '今天试着只做三件最重要的事，而不是做十件不那么重要的事。' },
  ],
  heavy_study: [
    { id: 'st_hs_1', text: '学习的关键不在于时长，而在于是否真正理解了一个概念。今天专注一个点。' },
    { id: 'st_hs_2', text: '输入不如输出。今天试着把学到的东西写下来。' },
    { id: 'st_hs_3', text: '今天的学习计划很多？试着找出最核心的一个，把它学透。' },
  ],
};

// 通用寄语（无任何匹配时）
export const GENERAL_QUOTES = [
  { id: 'gn_1', text: '今天的努力，是明天 offer 的基石。' },
  { id: 'gn_2', text: '保持好奇心，保持学习力。' },
  { id: 'gn_3', text: '成长不是线性的，但坚持一定会有回报。' },
  { id: 'gn_4', text: '做难而正确的事，时间会给你答案。' },
  { id: 'gn_5', text: '比昨天进步一点点，就是最好的状态。' },
  { id: 'gn_6', text: '每天做好一件小事，就是最好的长期策略。' },
  { id: 'gn_7', text: '不要焦虑进度，专注于今天能做的事。' },
  { id: 'gn_8', text: '求职是一场马拉松，不是短跑。今天保持节奏。' },
];

// 岗位关键词 → 岗位名映射（用于模糊匹配）
const POSITION_KEYWORDS = [
  { keywords: ['产品经理', 'pm', '产品专员'], position: '产品经理' },
  { keywords: ['产品运营', '运营', 'po'], position: '产品运营' },
  { keywords: ['项目经理', 'pmo'], position: '项目经理' },
  { keywords: ['pmo', '项目管理办公室'], position: 'pmo' },
  { keywords: ['数据分析', '数据分析师'], position: '数据分析' },
  { keywords: ['商业分析', 'ba', 'business analyst'], position: '商业分析' },
];

// 从目标岗位字符串解析出匹配的岗位列表
function parsePositions(targetPositions) {
  if (!targetPositions) return [];
  const lower = targetPositions.toLowerCase();
  const matched = [];
  POSITION_KEYWORDS.forEach(({ keywords, position }) => {
    if (keywords.some(kw => lower.includes(kw.toLowerCase()))) {
      if (!matched.includes(position)) matched.push(position);
    }
  });
  return matched;
}

// 根据岗位列表获取合并后的能力池
function getCapabilityPool(positions) {
  const caps = new Set();
  positions.forEach(pos => {
    const posCaps = POSITION_CAPABILITIES[pos];
    if (posCaps) posCaps.forEach(c => caps.add(c));
  });
  return caps.size > 0 ? [...caps] : GENERAL_CAPABILITIES;
}

// 判断今天是否有特殊情况
function checkTodayStatus(tasks, interviews, companies) {
  const today = new Date().toISOString().split('T')[0];

  // 今天有面试
  const hasInterview = interviews.some(iv => iv.interviewDate === today);
  if (hasInterview) return 'interview';

  // 今天有截止投递
  const hasDeadline = companies.some(c => c.deadline === today && !['offer', 'closed'].includes(c.status));
  if (hasDeadline) return 'deadline';

  // 今天有高优先级未完成任务
  const highPriorityToday = tasks.filter(t => !t.completedAt && t.priority === 'high' && t.dueDate === today);
  if (highPriorityToday.length >= 2) return 'high_priority';

  // 今天学习计划很多（阅读/学习类任务 >= 3）
  const studyToday = tasks.filter(t => !t.completedAt && (t.category === 'study' || t.category === 'growth') && t.dueDate === today);
  if (studyToday.length >= 3) return 'heavy_study';

  return null;
}

// 简单的确定性哈希（日期字符串 → 0~1）
function dateSeed(dateStr) {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = ((hash << 5) - hash) + dateStr.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// 获取最近展示过的寄语 ID 列表
function getRecentQuoteIds() {
  try {
    const raw = localStorage.getItem('cgos_recent_quotes');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // 只保留 30 天内的
    const thirtyDaysAgo = Date.now() - 30 * 24 * 3600 * 1000;
    return (parsed || []).filter(item => item.ts > thirtyDaysAgo).map(item => item.id);
  } catch {
    return [];
  }
}

// 记录今天展示的寄语 ID
function recordQuoteId(quoteId) {
  try {
    const raw = localStorage.getItem('cgos_recent_quotes');
    const list = raw ? JSON.parse(raw) : [];
    const today = new Date().toISOString().split('T')[0];
    // 同一天的覆盖
    const filtered = list.filter(item => item.day !== today);
    filtered.push({ id: quoteId, day: today, ts: Date.now() });
    localStorage.setItem('cgos_recent_quotes', JSON.stringify(filtered));
  } catch {}
}

// 从池中选择一条寄语（确定性 + 避免近期重复）
function selectFromPool(pool, seed, recentIds) {
  // 过滤掉近期展示过的
  let available = pool.filter(q => !recentIds.includes(q.id));
  if (available.length === 0) available = pool; // 全部轮完，重新开始

  const idx = seed % available.length;
  return available[idx];
}

// ─── 主函数：获取今日寄语 ───
export function getDailyHeroQuote(targetPositions, tasks = [], interviews = [], companies = []) {
  const today = new Date().toISOString().split('T')[0];
  const seed = dateSeed(today);
  const recentIds = getRecentQuoteIds();

  // 1. 检查特殊状态
  const status = checkTodayStatus(tasks, interviews, companies);
  if (status && STATUS_QUOTES[status]) {
    const pool = STATUS_QUOTES[status];
    const selected = selectFromPool(pool, seed, recentIds);
    recordQuoteId(selected.id);
    return selected.text;
  }

  // 2. 从岗位能力池推荐
  const positions = parsePositions(targetPositions);
  const capabilityPool = getCapabilityPool(positions);

  // 收集所有匹配的寄语
  const allQuotes = [];
  capabilityPool.forEach(cap => {
    const quotes = CAPABILITY_QUOTES[cap];
    if (quotes) allQuotes.push(...quotes);
  });

  // 如果没有匹配到任何寄语，使用通用池
  if (allQuotes.length === 0) {
    allQuotes.push(...GENERAL_QUOTES);
  }

  const selected = selectFromPool(allQuotes, seed, recentIds);
  recordQuoteId(selected.id);
  return selected.text;
}

// Funnel event types for timeline
export const FUNNEL_STAGES = ['watching','applied','written','interview','offer'];

// Helper
export const getCompanyLogo = (name) => name ? name[0] : '?';

export const isSameDay = (dateStr1, dateStr2) => {
  if (!dateStr1 || !dateStr2) return false;
  const d1 = new Date(dateStr1);
  const d2 = new Date(dateStr2);
  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
};

export const isToday = (dateStr) => {
  if (!dateStr) return false;
  return isSameDay(dateStr, new Date());
};

export const daysBetween = (dateStr1, dateStr2) => {
  const d1 = new Date(dateStr1);
  const d2 = new Date(dateStr2);
  return Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
};
