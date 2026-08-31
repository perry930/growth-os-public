/**
 * useDailyAI — AI-04 每日成长总结 Hook
 * 严格遵循 docs/ai/AI-04-SPEC.md
 */

import { useState, useCallback, useRef } from 'react';
import { useData } from '../context/DataContext';
import { storage } from '../utils/storage';
import { requestAI } from '../services/ai/client';

const STORAGE_KEY = 'dailyAISummaries';

// 本地时区日期
const getLocalDateStr = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getYesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateStr(d);
};

const getToday = () => getLocalDateStr(new Date());

// 判断是否为本地日期
const isLocalDate = (isoStr, dateStr) => {
  if (!isoStr) return false;
  const d = new Date(isoStr);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10) === dateStr;
};

// 构建昨日数据
function buildInputData(state, date) {
  const tasksCompleted = state.tasks.filter(t => isLocalDate(t.completedAt, date));
  const tasksPending = state.tasks.filter(t => !t.completedAt && t.dueDate === date);
  const tasksOverdue = state.tasks.filter(t =>
    t.dueDate && t.dueDate < getToday() && !t.completedAt
  );

  const newApplications = state.companies.filter(c => c.appliedDate === date).length;
  const companiesUpdated = state.companies.filter(c => isLocalDate(c.updatedAt, date)).map(c => c.name);
  const companiesWithStatusChange = state.companies.filter(c =>
    (c.statusHistory || []).some(h => h.date === date)
  );
  const allCompanyUpdates = [...new Set([...companiesUpdated, ...companiesWithStatusChange.map(c => c.name)])];

  const interviews = state.interviews.filter(i => i.interviewDate === date);

  const booksRead = state.books.filter(b => isLocalDate(b.lastReadAt, date));
  const practicesAdded = state.practices.filter(p => isLocalDate(p.createdAt, date)).length;
  const insightsAdded = state.insights.filter(i => isLocalDate(i.createdAt, date)).length;

  const reviews = state.reviews.filter(r => r.date === date);
  const activities = state.activities.filter(a => isLocalDate(a.createdAt, date));

  const activeCompanies = state.companies.filter(c =>
    !['closed', 'offer'].includes(c.status)
  ).length;


  return {
    tasksCompleted: tasksCompleted.map(t => ({ title: t.title, category: t.category })),
    tasksPending: tasksPending.map(t => ({ title: t.title, dueDate: t.dueDate })),
    tasksOverdue: tasksOverdue.map(t => ({ title: t.title, dueDate: t.dueDate })),
    newApplications,
    companiesUpdated: allCompanyUpdates,
    interviewCount: interviews.length,
    booksRead: booksRead.map(b => ({ title: b.title, minutes: b.sessionMinutes || 0 })),
    practicesAdded,
    insightsAdded,
    hasReview: reviews.length > 0,
    activitiesCount: activities.length,
    activeCompanies,
    targetPositions: state.settings?.targetPositions,
  };
}

// 判断是否有足够数据
function hasSufficientData(inputData) {
  const highValue = inputData.tasksCompleted.length +
    inputData.newApplications +
    inputData.companiesUpdated.length +
    inputData.interviewCount +
    inputData.practicesAdded +
    inputData.insightsAdded +
    (inputData.hasReview ? 1 : 0);

  if (highValue >= 1) return true;

  const learning = inputData.booksRead.length;
  return highValue + learning >= 2;
}

// 数据不足时的默认内容
const INSUFFICIENT_DATA_CONTENT = {
  summary: '昨日可记录的数据较少。',
  highlight: '暂无足够数据识别明显进展。',
  issue: '昨日有效行为记录不足。',
  nextAction: '今天至少完成并记录两项关键行动。',
};

// 生成输入数据的指纹，用于判断缓存是否有效
function generateFingerprint(inputData) {
  const key = JSON.stringify({
    tasksCompleted: inputData.tasksCompleted,
    tasksPending: inputData.tasksPending,
    tasksOverdue: inputData.tasksOverdue,
    newApplications: inputData.newApplications,
    companiesUpdated: inputData.companiesUpdated,
    interviewCount: inputData.interviewCount,
    booksRead: inputData.booksRead,
    practicesAdded: inputData.practicesAdded,
    insightsAdded: inputData.insightsAdded,
    hasReview: inputData.hasReview,
    activitiesCount: inputData.activitiesCount,
    activeCompanies: inputData.activeCompanies,
    targetPositions: inputData.targetPositions,
  });
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    const char = key.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

export function useDailyAI() {
  const { state } = useData();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const getSummary = useCallback((date) => {
    const summaries = storage.get(STORAGE_KEY) || [];
    return summaries.find(s => s.date === date) || null;
  }, []);

  const saveSummary = useCallback((summary) => {
    const summaries = storage.get(STORAGE_KEY) || [];
    const filtered = summaries.filter(s => s.date !== summary.date);
    const newValue = [...filtered, summary];
    storage.set(STORAGE_KEY, newValue);
  }, []);

  const generateSummary = useCallback(async (date, forceRetry = false) => {
    // 先构建输入数据，用于指纹比较
    const inputData = buildInputData(stateRef.current, date);
    const currentFingerprint = generateFingerprint(inputData);

    // 检查缓存
    const existing = getSummary(date);
    if (existing) {
      // 手动重试时绕过 error 锁，允许重新执行完整请求
      if (!forceRetry && existing?.status === 'error' && existing.autoCompensated) {
        throw new Error('已自动补偿失败，请手动重试');
      }
      // 如果指纹匹配，说明输入数据未变化，直接使用缓存
      if (existing.inputFingerprint === currentFingerprint) {
        if (existing?.status === 'success' || existing?.status === 'insufficient_data') {
          return existing;
        }
        if (existing?.status === 'generating') {
          const startedAt = new Date(existing.startedAt).getTime();
          if (Date.now() - startedAt < 5 * 60 * 1000) {
            return existing; // 未超时，不重复生成
          }
        }
      }
      // 指纹不匹配 → 数据已变化，需要重新生成（继续执行下面的逻辑）
    }

    setLoading(true);
    setError(null);

    // 保存 generating 状态
    const generatingRecord = {
      date,
      status: 'generating',
      startedAt: new Date().toISOString(),
      inputFingerprint: currentFingerprint,
    };
    saveSummary(generatingRecord);

    try {
      // 检查数据是否充足
      if (!hasSufficientData(inputData)) {
        const insufficientRecord = {
          date,
          status: 'insufficient_data',
          generatedAt: new Date().toISOString(),
          content: INSUFFICIENT_DATA_CONTENT,
          inputFingerprint: currentFingerprint,
        };
        saveSummary(insufficientRecord);
        return insufficientRecord;
      }

      const text = await requestAI('daily-summary', { date, inputData });
      const content = JSON.parse(text);

      const successRecord = {
        date,
        status: 'success',
        generatedAt: new Date().toISOString(),
        content,
        inputFingerprint: currentFingerprint,
        meta: {
          taskCompletionRate: inputData.tasksCompleted.length + inputData.tasksPending.length > 0
            ? Math.round(inputData.tasksCompleted.length / (inputData.tasksCompleted.length + inputData.tasksPending.length) * 100)
            : 0,
          applicationCount: inputData.newApplications,
          learningMinutes: inputData.booksRead.reduce((s, b) => s + b.minutes, 0),
          hasInterview: inputData.interviewCount > 0,
        },
      };

      saveSummary(successRecord);
      return successRecord;
    } catch (err) {
      const errorRecord = {
        date,
        status: 'error',
        error: err.message,
        generatedAt: new Date().toISOString(),
        autoCompensated: true, // 标记已尝试自动补偿
        inputFingerprint: currentFingerprint,
      };
      saveSummary(errorRecord);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [getSummary, saveSummary]);

  return {
    getSummary,
    generateSummary,
    loading,
    error,
    getYesterday,
    getToday,
  };
}
