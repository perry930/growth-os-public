import { createContext, useContext, useReducer, useCallback, useRef } from 'react';
import { storage, generateId } from '../utils/storage';
// getSampleData 不再自动导入，仅在用户手动加载演示工作区时使用

const DataContext = createContext(null);

import { DEFAULT_STATUSES, DEFAULT_TAGS, DEFAULT_KNOWLEDGE_TAGS, SKILL_PRESETS, migrateCompanyTagFields, migrateTaskShape, migrateBookShape, migratePracticeShape, parseGoalsFromSettings } from '../utils/constants';

const defaultSettings = {
  userProfile: { username: 'Demo User' },
  careerStartDate: '2026-06-01',
  careerEndDate: '2026-09-30',
  targetPositions: 'Product Manager',
  dailyApplyTarget: 3,
  totalApplyTarget: 30,
  interviewTarget: 10,
  dailyStudyTarget: 60,
  statuses: DEFAULT_STATUSES,
};

const initialState = {
  settings: defaultSettings,
  goals: [],                            // V2.5 P4.2: [{ label, system }]
  skillLibrary: [...SKILL_PRESETS],     // V2.5 P4.2: 能力标签库
  dailyTemplates: [],                   // P4.2.7: Daily Task 模板
  companies: [],
  interviews: [],
  tasks: [],
  books: [],
  practices: [],                        // V2.5 P4.2: cases → practices
  insights: [],
  reviews: [],
  weekSummaries: [],
  activities: [],
  tags: DEFAULT_TAGS,                   // V2
  knowledgeTags: DEFAULT_KNOWLEDGE_TAGS, // V2.1
  resumes: [],                          // F2A-U1: Resume / ResumeVersion
  resumeVersions: [],                   // F2A-U1
  analysisRuns: [],                      // F2A-U5: execution lifecycle records
  analysisSnapshots: [],                 // F2A-U5: durable user-facing results
  candidateFacts: [],                    // F2A-U6: user-authorized reusable facts
};

// Migrate company record to V2 shape — adds missing fields only.
// NOTE: tag-field string→id resolution is intentionally NOT done here; it must run
// AFTER the final tag list is assembled (see loadState → applyTagMigrationToAllCompanies).
// This avoids trying to resolve against partial tag lists.
function migrateCompany(c) {
  return {
    id: c.id || generateId(),
    name: c.name || '',
    position: c.position || '',
    department: c.department || '',
    city: c.city || '',
    industry: c.industry || '',
    positionType: c.positionType || '',
    businessDirection: c.businessDirection || '',
    recruitmentBatch: c.recruitmentBatch || '',
    salaryRange: c.salaryRange || '',
    tags: Array.isArray(c.tags) ? c.tags : [],
    priority: c.priority || 'medium',
    source: c.source || '',
    isFavorite: !!c.isFavorite,
    status: c.status || 'watching',
    history: Array.isArray(c.history) ? c.history : [],
    statusHistory: Array.isArray(c.statusHistory) && c.statusHistory.length > 0
      ? c.statusHistory
      : [{ status: c.status || 'watching', date: c.createdAt || new Date().toISOString(), note: '初始状态' }],
    deadline: c.deadline || '',
    appliedDate: c.appliedDate || '',
    link: c.link || '',
    note: c.note || '',
    jdRaw: c.jdRaw || '',
    jdRequirements: c.jdRequirements || '',
    jdKeywords: Array.isArray(c.jdKeywords) ? c.jdKeywords : [],
    matchStrengths: c.matchStrengths || '',
    matchGaps: c.matchGaps || '',
    learningNeeded: c.learningNeeded || '',
    myStrategy: c.myStrategy || '',
    preparation: Array.isArray(c.preparation) ? c.preparation : [],
    timeline: Array.isArray(c.timeline) ? c.timeline : [],
    createdAt: c.createdAt || new Date().toISOString(),
    updatedAt: c.updatedAt || new Date().toISOString(),
  };
}

function migrateInterview(i) {
  return {
    ...i,
    round: i.round || 'first',
    status: i.status || (i.overallResult === 'passed' ? 'passed' : i.date >= new Date().toISOString().split('T')[0] ? 'scheduled' : 'pending'),
    questions: Array.isArray(i.questions) ? i.questions : [],
    nextActions: i.nextActions || '',
    companyId: i.companyId || '',
    companyName: i.companyName || '',
    position: i.position || '',
    interviewDate: i.interviewDate || i.date || '',
  };
}

// V2.5.1: 去重时判断是否保留新实例
function shouldReplaceExisting(existing, candidate) {
  // 优先保留 completed
  if (candidate.status === 'completed' && existing.status !== 'completed') return true;
  if (candidate.status !== 'completed' && existing.status === 'completed') return false;
  // 都是 completed，保留更早的 completedAt
  if (candidate.status === 'completed' && existing.status === 'completed') {
    return (candidate.completedAt || '') < (existing.completedAt || '');
  }
  // 都是 pending，保留更早的 createdAt
  return (candidate.createdAt || '') < (existing.createdAt || '');
}

function loadState() {
  try {
    const loaded = {};
    const savedSettings = storage.get('settings');
    if (savedSettings && typeof savedSettings === 'object') {
      // Merge statuses/tags so new defaults always flow through
      const sStatuses = Array.isArray(savedSettings.statuses) && savedSettings.statuses.length
        ? savedSettings.statuses : DEFAULT_STATUSES;
      const sTags = Array.isArray(savedSettings.tags) && savedSettings.tags.length
        ? savedSettings.tags : null;
      // P3 — merge userProfile so old data without it still falls back to default
      const savedProfile = savedSettings.userProfile && savedSettings.userProfile.username
        ? savedSettings.userProfile : defaultSettings.userProfile;
      loaded.settings = { ...defaultSettings, ...savedSettings, statuses: sStatuses, userProfile: savedProfile };
      // P0-U2: 清除遗留的 browser-side AI API Key（Phase 0 后不再需要）
      delete loaded.settings.aiApiKey;
      if (sTags) loaded.tags = sTags;
    }
    // V2.5 P4.2: 加载 goals（独立 State: [{label, system}]）
    const savedGoals = storage.get('goals');
    if (Array.isArray(savedGoals) && savedGoals.length) {
      // 兼容老数据 string[] → {label, system}[]
      loaded.goals = savedGoals.map(g => typeof g === 'string' ? { label: g, system: true } : g);
    } else if (loaded.settings?.targetPositions) {
      // 从老 targetPositions 迁移
      const labels = parseGoalsFromSettings(loaded.settings.targetPositions);
      loaded.goals = labels.map(label => ({ label, system: true }));
      storage.set('goals', loaded.goals);
    }
    // V2.5 P4.2: 加载 skillLibrary
    const savedSkills = storage.get('skillLibrary');
    if (Array.isArray(savedSkills) && savedSkills.length) {
      loaded.skillLibrary = savedSkills;
    }
    const keys = ['companies','interviews','tasks','books','practices','insights','reviews','weekSummaries','activities','dailyTemplates'];
    keys.forEach(key => {
      const data = storage.get(key);
      if (Array.isArray(data) && data.length > 0) {
        if (key === 'companies') loaded[key] = data.map(migrateCompany);
        else if (key === 'interviews') loaded[key] = data.map(migrateInterview);
        else if (key === 'tasks') loaded[key] = data.map(migrateTaskShape);
        else if (key === 'books') loaded[key] = data.map(migrateBookShape);
        else if (key === 'practices') loaded[key] = data.map(migratePracticeShape);
        else loaded[key] = data;
      }
    });
    // V2.5 P4.2: cases → practices 迁移（不删旧 key，支持回滚）
    if (!loaded.practices || !loaded.practices.length) {
      const oldCases = storage.get('cases');
      if (Array.isArray(oldCases) && oldCases.length > 0) {
        loaded.practices = oldCases.map(migratePracticeShape);
        storage.set('practices', loaded.practices);
      }
    }
    // ── V2 data migration: resolve legacy string industry/positionType/businessDirection
    //     and tags[] fields to proper tag.ids; auto-create tags when label not found ──
    if (loaded.tags && Array.isArray(loaded.companies)) {
      const before = loaded.tags.length;
      loaded.companies = loaded.companies.map(c => migrateCompanyTagFields(c, loaded.tags));
      if (loaded.tags.length !== before) storage.set('tags', loaded.tags);
      storage.set('companies', loaded.companies);
    }
    // V2.5 P4.2.6: 首次启动不再自动 seed sampleData
    // 用户可通过 Settings → 加载演示工作区 手动加载

    // ── P4.2.7: 每日任务系统迁移 ──
    if (!storage.get('cgos_migrated_p427')) {
      const migratedTemplates = [];
      const migratedTasks = [];

      // 1. 迁移旧 Daily Template → dailyTemplates[]
      loaded.tasks.forEach(t => {
        if (t.repeat === 'daily' && !t.isDailyInstance) {
          // 这是旧模板
          const templateId = t.id;
          migratedTemplates.push({
            id: templateId,
            title: t.title,
            category: t.category || 'career',
            priority: t.priority || 'normal',
            goals: Array.isArray(t.goals) ? t.goals : [],
            startDate: t.startDate || (t.createdAt || '').slice(0, 10) || new Date().toISOString().split('T')[0],
            endDate: null,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt || t.createdAt,
          });
        } else if (t.isDailyInstance === true && t.parentTemplateId) {
          // 这是旧实例 → 转为新实例格式
          migratedTasks.push({
            ...t,
            templateId: t.parentTemplateId,
            parentTemplateId: t.parentTemplateId, // 保留旧字段
          });
        } else {
          // 普通任务
          migratedTasks.push(t);
        }
      });

      // 2. 去重（同 templateId + dueDate）
      const seen = new Map();
      const deduped = [];
      migratedTasks.forEach(t => {
        if (t.templateId && t.dueDate) {
          const key = `${t.templateId}_${t.dueDate}`;
          const existing = seen.get(key);
          if (!existing) {
            seen.set(key, t);
            deduped.push(t);
          } else {
            // 优先保留 completed
            const keepNew = shouldReplaceExisting(existing, t);
            if (keepNew) {
              const idx = deduped.indexOf(existing);
              deduped[idx] = t;
              seen.set(key, t);
            }
          }
        } else {
          deduped.push(t);
        }
      });

      loaded.dailyTemplates = migratedTemplates;
      loaded.tasks = deduped;
      storage.set('dailyTemplates', migratedTemplates);
      storage.set('tasks', deduped);
      storage.set('cgos_migrated_p427', 'v1');
    }

    // ── P4.2.7: 每日实例生成（新逻辑）──
    if (Array.isArray(loaded.dailyTemplates)) {
      const today = new Date().toISOString().split('T')[0];
      const newInstances = [];

      loaded.dailyTemplates.forEach(template => {
        // 条件1: 今天 >= startDate
        if (today < template.startDate) return;
        // 条件2: 如果有 endDate，今天 <= endDate
        if (template.endDate && today > template.endDate) return;
        // 条件3: 今天不存在实例（templateId + dueDate 唯一约束）
        const exists = (loaded.tasks || []).some(t =>
          t.templateId === template.id && t.dueDate === today
        );
        if (exists) return;

        // 生成今日实例
        const now = new Date().toISOString();
        newInstances.push({
          id: generateId(),
          templateId: template.id,
          title: template.title,
          category: template.category,
          priority: template.priority,
          goals: template.goals,
          dueDate: today,
          status: 'pending',
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        });
      });

      if (newInstances.length > 0) {
        loaded.tasks = [...(loaded.tasks || []), ...newInstances];
        storage.set('tasks', loaded.tasks);
      }
    }

    // ── F2A-U1: Resume / ResumeVersion 加载 ──
    const savedResumes = storage.get('resumes');
    if (Array.isArray(savedResumes) && savedResumes.length) {
      loaded.resumes = savedResumes;
    }
    const savedVersions = storage.get('resumeVersions');
    if (Array.isArray(savedVersions) && savedVersions.length) {
      loaded.resumeVersions = savedVersions;
    }
    // ── F2A-U5: AnalysisRun / AnalysisSnapshot 加载 ──
    const savedRuns = storage.get('analysisRuns');
    if (Array.isArray(savedRuns)) {
      loaded.analysisRuns = savedRuns;
    }
    const savedSnapshots = storage.get('analysisSnapshots');
    if (Array.isArray(savedSnapshots)) {
      loaded.analysisSnapshots = savedSnapshots;
    }
    // ── F2A-U6: CandidateFact 加载 ──
    const savedFacts = storage.get('candidateFacts');
    if (Array.isArray(savedFacts)) {
      loaded.candidateFacts = savedFacts;
    }

    // ── V2.1: knowledgeTags 初始化（老数据兼容） ──
    if (!Array.isArray(loaded.knowledgeTags) || !loaded.knowledgeTags.length) {
      loaded.knowledgeTags = DEFAULT_KNOWLEDGE_TAGS;
      storage.set('knowledgeTags', loaded.knowledgeTags);
    }

    // ── Final dedupe by id (safety net against any legacy dupes) ──
    const dedupe = (arr) => {
      if (!Array.isArray(arr)) return arr;
      const seen = new Set();
      return arr.filter(item => {
        if (!item || !item.id) return true;
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
    };
    const dedupeKeys = ['companies','interviews','tasks','books','cases','insights','reviews','activities'];
    for (const k of dedupeKeys) {
      if (Array.isArray(loaded[k]) && loaded[k].length !== dedupe(loaded[k]).length) {
        loaded[k] = dedupe(loaded[k]);
        storage.set(k, loaded[k]);
      }
    }
    return { ...initialState, ...loaded };
  } catch (e) {
    console.error('loadState error:', e);
    return { ...initialState };
  }
}

function reducer(state, action) {
  let newState;
  switch (action.type) {
    case 'ADD_COMPANY': {
      const now = new Date().toISOString();
      const newC = migrateCompany({
        ...action.payload,
        id: generateId(),
        createdAt: now,
        updatedAt: now,
        statusHistory: [{ status: action.payload.status || 'watching', date: now, note: action.payload.statusNote || '加入关注' }],
      });
      newState = { ...state, companies: [...state.companies, newC] };
      storage.set('companies', newState.companies);
      return newState;
    }
    case 'UPDATE_COMPANY': {
      const now = new Date().toISOString();
      const updatedCompanies = state.companies.map(c => {
        if (c.id !== action.payload.id) return c;
        const merged = { ...c, ...action.payload, updatedAt: now };
        // Auto-append statusHistory when status field changes
        if (action.payload.status && action.payload.status !== c.status) {
          const entry = { status: action.payload.status, date: now, note: action.payload.statusNote || '' };
          merged.statusHistory = [...(c.statusHistory || []), entry];
        }
        return merged;
      });
      newState = { ...state, companies: updatedCompanies };
      storage.set('companies', newState.companies);
      return newState;
    }
    case 'DELETE_COMPANY':
      newState = { ...state, companies: state.companies.filter(c => c.id !== action.payload) };
      storage.set('companies', newState.companies);
      return newState;
    case 'ADD_INTERVIEW':
      newState = { ...state, interviews: [...state.interviews, { ...action.payload, id: generateId(), createdAt: new Date().toISOString() }] };
      storage.set('interviews', newState.interviews);
      return newState;
    case 'UPDATE_INTERVIEW':
      newState = { ...state, interviews: state.interviews.map(i => i.id === action.payload.id ? { ...i, ...action.payload } : i) };
      storage.set('interviews', newState.interviews);
      return newState;
    case 'DELETE_INTERVIEW':
      newState = { ...state, interviews: state.interviews.filter(i => i.id !== action.payload) };
      storage.set('interviews', newState.interviews);
      return newState;
    case 'ADD_TASK':
      newState = { ...state, tasks: [...state.tasks, { ...action.payload, id: generateId(), createdAt: new Date().toISOString() }] };
      storage.set('tasks', newState.tasks);
      return newState;
    case 'UPDATE_TASK': {
      newState = { ...state, tasks: state.tasks.map(t => t.id === action.payload.id ? { ...t, ...action.payload } : t) };
      storage.set('tasks', newState.tasks);
      return newState;
    }
    case 'DELETE_TASK': {
      const deletedTask = state.tasks.find(t => t.id === action.payload);
      let tasksToRemove = [action.payload];
      let templatesToRemove = [];

      // P4.2.7: 如果删除的是 Daily Instance，删除整个系列
      if (deletedTask?.templateId) {
        templatesToRemove = [deletedTask.templateId];
        const relatedInstanceIds = state.tasks
          .filter(t => t.templateId === deletedTask.templateId)
          .map(t => t.id);
        tasksToRemove = [...new Set([...tasksToRemove, ...relatedInstanceIds])];
      }

      newState = {
        ...state,
        dailyTemplates: state.dailyTemplates.filter(t => !templatesToRemove.includes(t.id)),
        tasks: state.tasks.filter(t => !tasksToRemove.includes(t.id)),
      };
      storage.set('dailyTemplates', newState.dailyTemplates);
      storage.set('tasks', newState.tasks);
      return newState;
    }
    // ── P4.2.7: Daily Template 管理 ──
    case 'ADD_DAILY_TEMPLATE': {
      const newTemplate = { ...action.payload, id: action.payload.id || generateId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      newState = { ...state, dailyTemplates: [...state.dailyTemplates, newTemplate] };
      storage.set('dailyTemplates', newState.dailyTemplates);
      return newState;
    }
    case 'UPDATE_DAILY_TEMPLATE': {
      newState = { ...state, dailyTemplates: state.dailyTemplates.map(t => t.id === action.payload.id ? { ...t, ...action.payload, updatedAt: new Date().toISOString() } : t) };
      storage.set('dailyTemplates', newState.dailyTemplates);
      return newState;
    }
    case 'DELETE_DAILY_TEMPLATE': {
      const templateId = action.payload;
      const instanceIds = state.tasks.filter(t => t.templateId === templateId).map(t => t.id);
      newState = {
        ...state,
        dailyTemplates: state.dailyTemplates.filter(t => t.id !== templateId),
        tasks: state.tasks.filter(t => !instanceIds.includes(t.id)),
      };
      storage.set('dailyTemplates', newState.dailyTemplates);
      storage.set('tasks', newState.tasks);
      return newState;
    }
    case 'ADD_BOOK':
      newState = { ...state, books: [...state.books, { ...action.payload, id: generateId(), createdAt: new Date().toISOString() }] };
      storage.set('books', newState.books);
      return newState;
    case 'UPDATE_BOOK':
      newState = { ...state, books: state.books.map(b => b.id === action.payload.id ? { ...b, ...action.payload } : b) };
      storage.set('books', newState.books);
      return newState;
    case 'DELETE_BOOK':
      newState = { ...state, books: state.books.filter(b => b.id !== action.payload) };
      storage.set('books', newState.books);
      return newState;
    case 'ADD_PRACTICE':
      newState = { ...state, practices: [...state.practices, { ...action.payload, id: generateId(), createdAt: new Date().toISOString() }] };
      storage.set('practices', newState.practices);
      return newState;
    case 'UPDATE_PRACTICE':
      newState = { ...state, practices: state.practices.map(p => p.id === action.payload.id ? { ...p, ...action.payload } : p) };
      storage.set('practices', newState.practices);
      return newState;
    case 'DELETE_PRACTICE':
      newState = { ...state, practices: state.practices.filter(p => p.id !== action.payload) };
      storage.set('practices', newState.practices);
      return newState;
    case 'ADD_INSIGHT':
      newState = { ...state, insights: [...state.insights, { ...action.payload, id: generateId(), createdAt: new Date().toISOString() }] };
      storage.set('insights', newState.insights);
      return newState;
    case 'UPDATE_INSIGHT':
      newState = { ...state, insights: state.insights.map(i => i.id === action.payload.id ? { ...i, ...action.payload } : i) };
      storage.set('insights', newState.insights);
      return newState;
    case 'DELETE_INSIGHT':
      newState = { ...state, insights: state.insights.filter(i => i.id !== action.payload) };
      storage.set('insights', newState.insights);
      return newState;
    case 'ADD_REVIEW':
      newState = { ...state, reviews: [...state.reviews, { ...action.payload, id: generateId(), createdAt: new Date().toISOString() }] };
      storage.set('reviews', newState.reviews);
      return newState;
    case 'UPDATE_REVIEW':
      newState = { ...state, reviews: state.reviews.map(r => r.id === action.payload.id ? { ...r, ...action.payload } : r) };
      storage.set('reviews', newState.reviews);
      return newState;
    case 'DELETE_REVIEW':
      newState = { ...state, reviews: state.reviews.filter(r => r.id !== action.payload) };
      storage.set('reviews', newState.reviews);
      return newState;
    case 'ADD_WEEK':
      newState = { ...state, weekSummaries: [...state.weekSummaries, { ...action.payload, id: generateId() }] };
      storage.set('weekSummaries', newState.weekSummaries);
      return newState;
    case 'UPDATE_WEEK':
      newState = { ...state, weekSummaries: state.weekSummaries.map(w => w.id === action.payload.id ? { ...w, ...action.payload } : w) };
      storage.set('weekSummaries', newState.weekSummaries);
      return newState;
    case 'ADD_ACTIVITY':
      newState = { ...state, activities: [{ ...action.payload, id: generateId() }, ...state.activities].slice(0, 200) };
      storage.set('activities', newState.activities);
      return newState;
    case 'UPDATE_SETTINGS': {
      const newSettings = { ...state.settings, ...action.payload };
      storage.set('settings', newSettings);
      return { ...state, settings: newSettings };
    }
    // ── V2: Tag management ──
    case 'ADD_TAG': {
      const newTag = { ...action.payload, id: action.payload.id || generateId() };
      newState = { ...state, tags: [...state.tags, newTag] };
      storage.set('tags', newState.tags);
      return newState;
    }
    case 'UPDATE_TAG': {
      newState = { ...state, tags: state.tags.map(t => t.id === action.payload.id ? { ...t, ...action.payload } : t) };
      storage.set('tags', newState.tags);
      return newState;
    }
    case 'DELETE_TAG': {
      newState = { ...state, tags: state.tags.filter(t => t.id !== action.payload) };
      storage.set('tags', newState.tags);
      return newState;
    }
    // ── V2.1: Knowledge Tag management ──
    case 'ADD_KNOWLEDGE_TAG': {
      const newTag = { ...action.payload, id: action.payload.id || generateId() };
      newState = { ...state, knowledgeTags: [...state.knowledgeTags, newTag] };
      storage.set('knowledgeTags', newState.knowledgeTags);
      return newState;
    }
    case 'UPDATE_KNOWLEDGE_TAG': {
      newState = { ...state, knowledgeTags: state.knowledgeTags.map(t => t.id === action.payload.id ? { ...t, ...action.payload } : t) };
      storage.set('knowledgeTags', newState.knowledgeTags);
      return newState;
    }
    case 'DELETE_KNOWLEDGE_TAG': {
      newState = { ...state, knowledgeTags: state.knowledgeTags.filter(t => t.id !== action.payload) };
      storage.set('knowledgeTags', newState.knowledgeTags);
      return newState;
    }
    // ── V2.5 P4.2: Goals 管理 ──
    case 'ADD_GOAL': {
      if (state.goals.some(g => g.label === action.payload)) return state;
      const newGoal = { label: action.payload, system: false };
      newState = { ...state, goals: [...state.goals, newGoal] };
      storage.set('goals', newState.goals);
      return newState;
    }
    case 'DELETE_GOAL': {
      newState = { ...state, goals: state.goals.filter(g => !(g.label === action.payload && !g.system)) };
      storage.set('goals', newState.goals);
      return newState;
    }
    case 'REORDER_GOALS': {
      newState = { ...state, goals: action.payload };
      storage.set('goals', newState.goals);
      return newState;
    }
    // ── V2.5 P4.2: Skill Library 管理 ──
    case 'ADD_SKILL': {
      if (state.skillLibrary.includes(action.payload)) return state;
      newState = { ...state, skillLibrary: [...state.skillLibrary, action.payload] };
      storage.set('skillLibrary', newState.skillLibrary);
      return newState;
    }
    case 'DELETE_SKILL': {
      if (SKILL_PRESETS.includes(action.payload)) return state; // 系统预设不可删
      newState = { ...state, skillLibrary: state.skillLibrary.filter(s => s !== action.payload) };
      storage.set('skillLibrary', newState.skillLibrary);
      return newState;
    }
    // ── V2.5 P4.2.6: 数据管理（导入/加载演示）──
    case 'IMPORT_DATA': {
      // action.payload 为完整 state 对象，覆盖当前数据
      const imported = action.payload;
      Object.keys(imported).forEach(key => {
        if (key !== 'dispatch') storage.set(key, imported[key]);
      });
      return { ...state, ...imported };
    }
    case 'LOAD_DEMO_WORKSPACE': {
      // 动态导入 sampleData（避免自动加载）
      return { ...state, _loadDemo: true };
    }
    case 'CLEAR_ALL_DATA': {
      // 清空所有 cgos_ 数据
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('cgos_')) localStorage.removeItem(key);
      });
      return { ...initialState };
    }
    // ── V2: Status management (stored in settings) ──
    case 'UPDATE_STATUSES': {
      const newSettings = { ...state.settings, statuses: action.payload };
      storage.set('settings', newSettings);
      return { ...state, settings: newSettings };
    }
    // ── V2: Preparation checklist ──
    case 'ADD_PREP_ITEM': {
      const { companyId, text } = action.payload;
      newState = { ...state, companies: state.companies.map(c =>
        c.id === companyId ? { ...c, preparation: [...(c.preparation || []), { id: generateId(), text, done: false }] } : c) };
      storage.set('companies', newState.companies);
      return newState;
    }
    case 'TOGGLE_PREP_ITEM': {
      const { companyId, itemId } = action.payload;
      newState = { ...state, companies: state.companies.map(c =>
        c.id === companyId ? { ...c, preparation: (c.preparation || []).map(p => p.id === itemId ? { ...p, done: !p.done } : p) } : c) };
      storage.set('companies', newState.companies);
      return newState;
    }
    case 'DELETE_PREP_ITEM': {
      const { companyId, itemId } = action.payload;
      newState = { ...state, companies: state.companies.map(c =>
        c.id === companyId ? { ...c, preparation: (c.preparation || []).filter(p => p.id !== itemId) } : c) };
      storage.set('companies', newState.companies);
      return newState;
    }
    // ── V2: Timeline ──
    case 'ADD_TIMELINE_ITEM': {
      const { companyId, item } = action.payload;
      newState = { ...state, companies: state.companies.map(c =>
        c.id === companyId ? { ...c, timeline: [...(c.timeline || []), { ...item, id: generateId() }] } : c) };
      storage.set('companies', newState.companies);
      return newState;
    }
    case 'DELETE_TIMELINE_ITEM': {
      const { companyId, itemId } = action.payload;
      newState = { ...state, companies: state.companies.map(c =>
        c.id === companyId ? { ...c, timeline: (c.timeline || []).filter(t => t.id !== itemId) } : c) };
      storage.set('companies', newState.companies);
      return newState;
    }
    // ── F2A-U1: Resume / ResumeVersion ──
    case 'ADD_RESUME': {
      const resumeId = generateId();
      const versionId = generateId();
      const now = new Date().toISOString();
      const resume = {
        id: resumeId,
        name: action.payload.name,
        type: action.payload.type || 'master',
        linkedPositionId: action.payload.linkedPositionId || null,
        linkedPositionName: action.payload.linkedPositionName || null,
        sourceResumeId: action.payload.sourceResumeId || null,
        currentVersionId: versionId,
        createdAt: now,
        updatedAt: now,
      };
      const version = {
        id: versionId,
        resumeId,
        versionNumber: 1,
        content: action.payload.content,
        label: 'v1',
        createdAt: now,
      };
      newState = {
        ...state,
        resumes: [...state.resumes, resume],
        resumeVersions: [...state.resumeVersions, version],
      };
      storage.set('resumes', newState.resumes);
      storage.set('resumeVersions', newState.resumeVersions);
      return newState;
    }
    case 'UPDATE_RESUME': {
      const updated = state.resumes.map(r =>
        r.id === action.payload.id
          ? { ...r, ...action.payload, updatedAt: new Date().toISOString() }
          : r
      );
      newState = { ...state, resumes: updated };
      storage.set('resumes', newState.resumes);
      return newState;
    }
    case 'DELETE_RESUME': {
      const resumeId = action.payload.id || action.payload;
      newState = {
        ...state,
        resumes: state.resumes.filter(r => r.id !== resumeId),
        resumeVersions: state.resumeVersions.filter(v => v.resumeId !== resumeId),
      };
      storage.set('resumes', newState.resumes);
      storage.set('resumeVersions', newState.resumeVersions);
      return newState;
    }
    case 'ADD_RESUME_VERSION': {
      const resume = state.resumes.find(r => r.id === action.payload.resumeId);
      if (!resume) return state;
      const existingVersions = state.resumeVersions.filter(v => v.resumeId === action.payload.resumeId);
      const maxNumber = existingVersions.reduce((max, v) => Math.max(max, v.versionNumber), 0);
      const versionNumber = maxNumber + 1;
      const version = {
        id: generateId(),
        resumeId: action.payload.resumeId,
        versionNumber,
        content: action.payload.content,
        label: action.payload.label || `v${versionNumber}`,
        createdAt: new Date().toISOString(),
        // F2A-U15A: Preserve optional provenance for AI-derived versions
        sourceVersionId: action.payload.sourceVersionId || null,
        sourceAnalysisRunId: action.payload.sourceAnalysisRunId || null,
        sourceSnapshotId: action.payload.sourceSnapshotId || null,
        appliedModificationIds: action.payload.appliedModificationIds || [],
      };
      const updatedResume = { ...resume, currentVersionId: version.id, updatedAt: new Date().toISOString() };
      newState = {
        ...state,
        resumes: state.resumes.map(r => r.id === action.payload.resumeId ? updatedResume : r),
        resumeVersions: [...state.resumeVersions, version],
      };
      storage.set('resumes', newState.resumes);
      storage.set('resumeVersions', newState.resumeVersions);
      return newState;
    }
    case 'DELETE_RESUME_VERSION': {
      const { resumeId, versionId } = action.payload;
      const versionsForResume = state.resumeVersions.filter(v => v.resumeId === resumeId);
      if (versionsForResume.length <= 1) return state; // cannot delete last version
      const remaining = state.resumeVersions.filter(v => v.id !== versionId);
      const resume = state.resumes.find(r => r.id === resumeId);
      let updatedResume = { ...resume };
      if (resume.currentVersionId === versionId) {
        const remainingForResume = remaining.filter(v => v.resumeId === resumeId);
        const latest = remainingForResume.reduce((a, b) => a.versionNumber > b.versionNumber ? a : b);
        updatedResume = { ...updatedResume, currentVersionId: latest.id };
      }
      updatedResume = { ...updatedResume, updatedAt: new Date().toISOString() };
      newState = {
        ...state,
        resumes: state.resumes.map(r => r.id === resumeId ? updatedResume : r),
        resumeVersions: remaining,
      };
      storage.set('resumes', newState.resumes);
      storage.set('resumeVersions', newState.resumeVersions);
      return newState;
    }
    case 'SET_CURRENT_RESUME_VERSION': {
      const { resumeId, versionId } = action.payload;
      const versionExists = state.resumeVersions.some(v => v.id === versionId && v.resumeId === resumeId);
      if (!versionExists) return state;
      const updated = state.resumes.map(r =>
        r.id === resumeId
          ? { ...r, currentVersionId: versionId, updatedAt: new Date().toISOString() }
          : r
      );
      newState = { ...state, resumes: updated };
      storage.set('resumes', newState.resumes);
      return newState;
    }
    // ── F2A-U5: AnalysisRun / AnalysisSnapshot ──
    case 'START_ANALYSIS': {
      const now = new Date().toISOString();
      const run = {
        id: generateId(),
        positionId: action.payload.positionId,
        resumeVersionId: action.payload.resumeVersionId,
        jdRaw: action.payload.jdRaw,
        analysisMode: action.payload.analysisMode || (action.payload.jdRaw?.trim() ? 'jd-specific' : 'generic-role'),
        genericRoleContext: action.payload.genericRoleContext || null,
        status: 'running',
        currentStep: 'W0',
        intermediateResults: {
          jobUnderstanding: null,
          matching: null,
          matchingProvenance: null,
          resumeOptimization: null,
          resumeOptimizationProvenance: null,
          recommendation: null,
          recommendationProvenance: null,
        },
        createdAt: now,
        updatedAt: now,
      };
      newState = { ...state, analysisRuns: [...state.analysisRuns, run] };
      storage.set('analysisRuns', newState.analysisRuns);
      return newState;
    }
    case 'UPDATE_ANALYSIS_RUN': {
      const updated = state.analysisRuns.map(r =>
        r.id === action.payload.id
          ? { ...r, ...action.payload, updatedAt: new Date().toISOString() }
          : r
      );
      newState = { ...state, analysisRuns: updated };
      storage.set('analysisRuns', newState.analysisRuns);
      return newState;
    }
    case 'FINALIZE_ANALYSIS': {
      // Prevent duplicate snapshot for same run
      const existingSnapshot = state.analysisSnapshots.find(s => s.analysisRunId === action.payload.runId);
      if (existingSnapshot) return state;

      const run = state.analysisRuns.find(r => r.id === action.payload.runId);
      if (!run) return state;

      // Deep clone results and provenance
      const results = JSON.parse(JSON.stringify(action.payload.results));
      const provenance = JSON.parse(JSON.stringify(action.payload.provenance));

      const snapshot = {
        id: generateId(),
        analysisRunId: run.id,
        basis: action.payload.basis,
        results,
        provenance,
        validation: action.payload.validation,
        _basisFingerprint: action.payload.basisFingerprint,
        _provenanceFingerprint: action.payload.provenanceFingerprint,
        schemaVersion: 1,
        createdAt: new Date().toISOString(),
      };

      // Update run atomically
      const updatedRuns = state.analysisRuns.map(r =>
        r.id === run.id
          ? {
              ...r,
              status: action.payload.validation.status,
              currentStep: 'W5',
              snapshotId: snapshot.id,
              updatedAt: new Date().toISOString(),
            }
          : r
      );

      newState = {
        ...state,
        analysisRuns: updatedRuns,
        analysisSnapshots: [...state.analysisSnapshots, snapshot],
      };
      storage.set('analysisRuns', newState.analysisRuns);
      storage.set('analysisSnapshots', newState.analysisSnapshots);
      return newState;
    }
    case 'MARK_ANALYSIS_OUTDATED': {
      const updated = state.analysisSnapshots.map(s =>
        s.id === action.payload.id
          ? { ...s, status: 'outdated', updatedAt: new Date().toISOString() }
          : s
      );
      newState = { ...state, analysisSnapshots: updated };
      storage.set('analysisSnapshots', newState.analysisSnapshots);
      return newState;
    }
    // ── F2A-U6: CandidateFact ──
    case 'ADD_CANDIDATE_FACT': {
      const { content, category, sourceType, sourceId } = action.payload;
      if (!content?.trim()) return state;
      const allowedCategories = ['experience', 'skill', 'education', 'qualification', 'other'];
      const allowedSources = ['user-explicit', 'user-correction', 'clarification', 'user-confirmation'];
      if (!allowedCategories.includes(category)) return state;
      if (!allowedSources.includes(sourceType)) return state;
      const now = new Date().toISOString();
      const fact = {
        id: generateId(),
        content: content.trim(),
        category,
        sourceType,
        sourceId: sourceId || null,
        status: 'active',
        supersedesFactId: null,
        createdAt: now,
        updatedAt: now,
      };
      newState = { ...state, candidateFacts: [...state.candidateFacts, fact] };
      storage.set('candidateFacts', newState.candidateFacts);
      return newState;
    }
    case 'SUPERSEDE_CANDIDATE_FACT': {
      const { oldFactId, newContent, category, sourceType, sourceId } = action.payload;
      const oldFact = state.candidateFacts.find(f => f.id === oldFactId);
      if (!oldFact || oldFact.status !== 'active') return state;
      const now = new Date().toISOString();
      const newFact = {
        id: generateId(),
        content: newContent.trim(),
        category,
        sourceType,
        sourceId: sourceId || null,
        status: 'active',
        supersedesFactId: oldFactId,
        createdAt: now,
        updatedAt: now,
      };
      const updatedFacts = state.candidateFacts.map(f =>
        f.id === oldFactId ? { ...f, status: 'superseded', updatedAt: now } : f
      );
      newState = { ...state, candidateFacts: [...updatedFacts, newFact] };
      storage.set('candidateFacts', newState.candidateFacts);
      return newState;
    }
    case 'RETRACT_CANDIDATE_FACT': {
      const { id } = action.payload;
      const fact = state.candidateFacts.find(f => f.id === id);
      if (!fact || fact.status === 'retracted') return state;
      const updated = state.candidateFacts.map(f =>
        f.id === id ? { ...f, status: 'retracted', updatedAt: new Date().toISOString() } : f
      );
      newState = { ...state, candidateFacts: updated };
      storage.set('candidateFacts', newState.candidateFacts);
      return newState;
    }
    default:
      return state;
  }
}

function getInitialState() {
  return loadState();
}

// ─── Auto activity logging ─────────────────────────────
// Maps reducer action -> activity entry (or null if no log needed).
// Wrapped dispatch intercepts these actions and appends ADD_ACTIVITY.
const AUTO_ACTIVITY = {
  ADD_TASK: (payload) => ({ type: 'task_create', title: `创建任务「${payload.title}」`, module: 'todo', taskId: payload.id }),
  ADD_COMPANY: (payload) => ({ type: 'company_create', title: `添加岗位分析「${payload.name}」`, module: 'career', companyId: payload.id }),
  ADD_INTERVIEW: (payload) => ({ type: 'interview_review', title: `记录面试复盘「${payload.companyName || ''}」`, module: 'career', interviewId: payload.id }),
  ADD_PRACTICE: (payload) => ({ type: 'practice_create', title: `完成实践「${payload.name || payload.productName}」`, module: 'knowledge', practiceId: payload.id }),
  ADD_BOOK: (payload) => {
    if (payload.title && payload.title.startsWith('学习 · ')) return null; // 学习记录已在 Dashboard 单独处理（含 meta.minutes）
    return { type: 'book_progress', title: `阅读《${payload.title}》`, module: 'knowledge', bookId: payload.id };
  },
  ADD_INSIGHT: (payload) => ({ type: 'insight_create', title: `记录行业洞察「${payload.title}」`, module: 'knowledge', insightId: payload.id }),
  ADD_REVIEW: (payload) => ({ type: 'review_write', title: `每日复盘 ${payload.date || ''}`, module: 'growth', reviewId: payload.id }),
  ADD_WEEK: (payload) => ({ type: 'review_write', title: `周总结 ${payload.weekStart || ''}`, module: 'growth', weekId: payload.id }),
  UPDATE_TASK: (payload, prevTask) => {
    if (payload.completedAt && prevTask && !prevTask.completedAt) {
      return { type: 'task_complete', title: `完成任务「${prevTask.title}」`, module: 'todo', taskId: payload.id };
    }
    if (payload.isPinned && prevTask && !prevTask.isPinned) {
      return { type: 'task_create', title: `置顶任务「${prevTask.title}」`, module: 'todo', taskId: payload.id };
    }
    return null;
  },
};

export function DataProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, getInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // V2.5.1: 每日任务已在 loadState() 中生成实例，此处无需重置逻辑

  const wrappedDispatch = useCallback((action) => {
    // First dispatch the original action
    dispatch(action);

    // Then auto-log side-effect if matched
    const autoEntry = AUTO_ACTIVITY[action.type];
    if (autoEntry) {
      const prevState = stateRef.current;
      let meta = {};
      let payload = action.payload;
      // For UPDATE_TASK we need previous task data to detect transitions
      if (action.type === 'UPDATE_TASK') {
        const prevTask = prevState.tasks?.find?.(t => t.id === payload.id);
        const entry = autoEntry(payload, prevTask);
        if (entry) {
          dispatch({ type: 'ADD_ACTIVITY', payload: { ...entry, createdAt: new Date().toISOString(), meta: { ...meta, ...entry } } });
        }
      } else {
        const entry = autoEntry(payload);
        if (entry) {
          dispatch({ type: 'ADD_ACTIVITY', payload: { ...entry, createdAt: new Date().toISOString(), meta: { id: entry.taskId || entry.companyId || entry.caseId || entry.bookId || entry.insightId || entry.reviewId || null } } });
        }
      }
    }
  }, []);

  if (!state) {
    return <div className="flex items-center justify-center h-screen text-[14px] text-stone-500">加载中...</div>;
  }

  return (
    <DataContext.Provider value={{ state, dispatch: wrappedDispatch }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be inside DataProvider');
  return ctx;
}
