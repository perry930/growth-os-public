/**
 * Demo Workspace（演示工作区）
 * 用于用户体验产品功能，不自动加载。
 * 用户可通过 Settings → 加载演示工作区 手动加载。
 *
 * 注意：此数据不含任何个人隐私信息，仅用于演示产品功能。
 * 所有日期均为相对日期（基于当前时间计算），确保 Demo 始终可用。
 */

import { generateId } from './storage';

// ─── 相对日期工具 ───────────────────────────────────────────────────────────
const ISO = (d) => d.toISOString();
const DATE_STR = (d) => d.toISOString().split('T')[0];
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const daysFromNow = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

const now = new Date();
const today = DATE_STR(now);
const yesterday = DATE_STR(daysAgo(1));
const twoDaysAgo = DATE_STR(daysAgo(2));
const threeDaysAgo = DATE_STR(daysAgo(3));
const nextWeek = DATE_STR(daysFromNow(7));
const lastWeek = DATE_STR(daysAgo(7));

export function getSampleData() {
  return {
    // ─── Career：覆盖不同 Pipeline Status ─────────────────────────────────
    companies: [
      {
        id: 'demo-company-1', name: '示例科技', position: '产品经理', department: '产品部',
        city: '北京', industry: '互联网', positionType: '产品经理', businessDirection: 'C端产品',
        recruitmentBatch: '2026 正式批', priority: 'high', source: 'official', isFavorite: true,
        status: 'first_round', deadline: nextWeek, appliedDate: twoDaysAgo,
        note: '一面准备中', link: '', createdAt: ISO(daysAgo(10)), updatedAt: ISO(daysAgo(1)),
        jdRaw: '负责某 C 端产品的需求调研、产品规划、方案设计。',
        jdRequirements: '3 年以上产品经验；熟悉互联网产品流程。',
        jdKeywords: ['C端', '产品经理', 'PRD'],
        matchStrengths: '有相关实习经历；熟悉产品方法论。',
        matchGaps: '缺乏大规模产品经验。',
        learningNeeded: '学习商业化变现框架。',
        myStrategy: 'Why: 公司赛道好；匹配: 经验直接可用。',
        preparation: [
          { id: 'p1', text: '修改项目经历', done: true },
          { id: 'p2', text: '准备产品案例分析', done: false },
        ],
        timeline: [
          { id: 't1', eventType: 'applied', date: twoDaysAgo, note: '官网投递' },
          { id: 't2', eventType: 'written_test', date: yesterday, note: '笔试通过' },
        ],
      },
      {
        id: 'demo-company-2', name: '示例互联', position: '策略产品经理', department: '战略部',
        city: '上海', industry: '电商', positionType: '产品经理', businessDirection: 'B端产品',
        priority: 'medium', source: 'referral', status: 'applied', deadline: DATE_STR(daysFromNow(14)),
        appliedDate: threeDaysAgo, note: '', link: '', createdAt: ISO(daysAgo(12)), updatedAt: ISO(now),
      },
      {
        id: 'demo-company-3', name: '示例智能', position: 'AI 产品经理', department: 'AI 实验室',
        city: '深圳', industry: 'AI', positionType: '产品经理', businessDirection: 'AI 应用',
        priority: 'high', source: 'official', isFavorite: false,
        status: 'preparing', deadline: DATE_STR(daysFromNow(21)),
        appliedDate: '', note: '需要补充 AI 项目案例', link: '', createdAt: ISO(daysAgo(5)), updatedAt: ISO(daysAgo(2)),
        jdRaw: '负责 AI 产品的需求分析、功能设计，推动大模型能力落地。',
        jdRequirements: '熟悉 LLM 应用；有 Prompt Engineering 经验优先。',
        jdKeywords: ['AI', 'LLM', 'Prompt'],
        matchStrengths: '有 AI 产品分析实践。',
        matchGaps: '缺少规模化 AI 产品落地经验。',
        learningNeeded: '补充 RAG、Agent 相关知识。',
        myStrategy: 'Why: AI 赛道高速成长；匹配: 需补强技术理解。',
        preparation: [{ id: 'p3', text: '整理 AI 项目案例', done: false }],
        timeline: [],
      },
      {
        id: 'demo-company-4', name: '示例金融', position: '产品运营', department: '运营部',
        city: '广州', industry: '金融科技', positionType: '运营', businessDirection: '用户增长',
        priority: 'low', source: 'official', status: 'watching',
        deadline: '', appliedDate: '', note: '观望中', link: '', createdAt: ISO(daysAgo(15)), updatedAt: ISO(daysAgo(8)),
        jdRaw: '', jdRequirements: '', jdKeywords: [],
        matchStrengths: '', matchGaps: '', learningNeeded: '', myStrategy: '',
        preparation: [], timeline: [],
      },
      {
        id: 'demo-company-5', name: '示例教育', position: '产品经理', department: '产品部',
        city: '杭州', industry: '教育', positionType: '产品经理', businessDirection: 'K12',
        priority: 'medium', source: 'referral', status: 'written',
        deadline: DATE_STR(daysFromNow(10)), appliedDate: lastWeek, note: '等待笔试结果',
        link: '', createdAt: ISO(daysAgo(20)), updatedAt: ISO(daysAgo(3)),
        jdRaw: '', jdRequirements: '', jdKeywords: [],
        matchStrengths: '', matchGaps: '', learningNeeded: '', myStrategy: '',
        preparation: [], timeline: [
          { id: 't3', eventType: 'applied', date: lastWeek, note: '内推投递' },
          { id: 't4', eventType: 'written_test', date: threeDaysAgo, note: '完成笔试' },
        ],
      },
    ],

    // ─── Interview：有面试示例 ─────────────────────────────────────────────
    interviews: [
      {
        id: 'demo-iv-1', companyId: 'demo-company-1', companyName: '示例科技', position: '产品经理',
        round: 'first', status: 'scheduled', interviewDate: today,
        questions: [
          {
            question: '请介绍一个你负责的产品',
            myAnswer: '我负责过一款 C 端产品的功能设计...',
            weakness: '表述不够结构化',
            optimizedAnswer: '按 STAR 法则重新组织回答',
            scores: { product: 4, express: 3, business: 3, tech: 3, project: 4 },
          },
        ],
        nextActions: '加强结构化表达', overallResult: null, createdAt: ISO(now),
      },
    ],

    // ─── Todo：关联岗位，有不同状态 ─────────────────────────────────────────
    tasks: [
      // 昨日已完成 → 驱动 AI Daily Summary
      { id: generateId(), title: '投递示例科技产品经理', category: 'career', priority: 'high', dueDate: yesterday, completedAt: ISO(daysAgo(1)), linkedCompanyId: 'demo-company-1', createdAt: ISO(daysAgo(3)) },
      { id: generateId(), title: '完成示例产品案例分析', category: 'study', priority: 'high', dueDate: yesterday, completedAt: ISO(daysAgo(1)), createdAt: ISO(daysAgo(3)) },
      { id: generateId(), title: '阅读《示例产品方法论》', category: 'study', priority: 'normal', dueDate: yesterday, completedAt: ISO(daysAgo(1)), createdAt: ISO(daysAgo(2)) },
      // 今日待办
      { id: generateId(), title: '准备示例科技一面', category: 'career', priority: 'high', dueDate: today, completedAt: null, linkedCompanyId: 'demo-company-1', createdAt: ISO(yesterday) },
      { id: generateId(), title: '整理 AI 项目案例', category: 'study', priority: 'high', dueDate: today, completedAt: null, linkedCompanyId: 'demo-company-3', createdAt: ISO(twoDaysAgo) },
      // 逾期任务
      { id: generateId(), title: '记录面试复盘', category: 'career', priority: 'high', dueDate: twoDaysAgo, completedAt: null, createdAt: ISO(daysAgo(4)) },
      // 未来任务
      { id: generateId(), title: '投递示例互联策略产品经理', category: 'career', priority: 'normal', dueDate: nextWeek, completedAt: null, linkedCompanyId: 'demo-company-2', createdAt: ISO(today) },
    ],

    // ─── Knowledge：学习记录 ───────────────────────────────────────────────
    books: [
      {
        id: generateId(), title: '示例产品方法论', author: '示例作者', status: 'reading',
        startDate: DATE_STR(daysAgo(14)), endDate: null,
        coreView: '用户价值 = 新体验 - 旧体验 - 切换成本',
        myThought: '产品要围绕用户价值创造',
        application: '面试中的产品分析回答',
        sessionMinutes: 45, totalMinutes: 120, lastReadAt: ISO(daysAgo(1)),
        goals: ['产品经理'], skills: ['分析思考', '业务理解'],
        summary: '好产品 = 用户价值 - 旧体验 - 切换成本',
        createdAt: ISO(daysAgo(14)),
      },
    ],
    practices: [
      {
        id: generateId(), name: '示例产品分析', practiceType: 'analysis', industry: '互联网',
        content: {
          targetUser: '25-35岁一二线城市用户',
          painPoint: '信息过载，效率低下',
          solution: '算法推荐 + 人工编辑',
          competitors: '竞品A、竞品B',
          mySuggestion: '增加个性化推荐',
        },
        goals: ['产品经理'], skills: ['分析思考'],
        summary: '算法是核心竞争力，但人工编辑是差异化',
        createdAt: ISO(daysAgo(1)),
      },
    ],
    insights: [
      {
        id: generateId(), title: 'AI 行业趋势观察', industry: 'AI/互联网', source: '示例媒体',
        coreView: 'AI 岗位需求持续增长',
        myAnalysis: '需要强化数据能力和 AI 产品理解',
        opportunity: '提前积累 AI 项目经验',
        timeSpent: 15, createdAt: ISO(daysAgo(2)),
      },
    ],

    // ─── Growth：活动记录 + 复盘 ───────────────────────────────────────────
    reviews: [
      {
        id: generateId(), date: yesterday,
        completed: '投递1个岗位；完成产品案例分析；阅读45分钟',
        learned: '产品方法论的核心是用户价值',
        problems: '时间安排需优化',
        improvements: '早起后先完成最难的任务',
        createdAt: ISO(daysAgo(1)),
      },
    ],
    activities: [
      { id: generateId(), type: 'company_apply', title: '投递示例科技产品经理岗位', module: 'career', createdAt: ISO(daysAgo(1)), meta: {} },
      { id: generateId(), type: 'task_complete', title: '完成每日任务：阅读产品方法论', module: 'todo', createdAt: ISO(daysAgo(1)), meta: {} },
      { id: generateId(), type: 'book_progress', title: '阅读《示例产品方法论》45分钟', module: 'knowledge', createdAt: ISO(daysAgo(1)), meta: {} },
      { id: generateId(), type: 'task_complete', title: '完成示例产品案例分析', module: 'todo', createdAt: ISO(daysAgo(1)), meta: {} },
      { id: generateId(), type: 'practice_add', title: '完成示例产品分析实践', module: 'knowledge', createdAt: ISO(daysAgo(1)), meta: {} },
    ],
    weekSummaries: [],
  };
}
