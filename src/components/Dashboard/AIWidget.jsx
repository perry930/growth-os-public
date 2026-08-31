/**
 * AIWidget — Dashboard 每日成长总结组件
 * 严格遵循 docs/ai/AI-04-SPEC.md
 */

import { useEffect, useState, useRef } from 'react';
import { useDailyAI } from '../../hooks/useDailyAI';

// 轻量关键词高亮：识别关键判断词并加粗
const KEY_PHRASES = [
  '面试密集期', '面试准备期', '投递期', '求职准备期', '面试复盘期',
  '学习与行动失衡', '学习-行动失衡',
  '求职目标', '简历匹配', '面试准备', '面试复盘', '能力短板',
  '求职输出', '实际行动', '今天第一要务', '当前最主要的问题',
  '最大的问题', '最值得关注', '面试反馈', '针对性补强',
];

// 公司名、数字、完成标准的高亮
const COMPANY_PATTERN = /(字节|腾讯|阿里|美团|京东|拼多多|小红书|快手|网易|百度)/g;
const NUMBER_PATTERN = /(\d+[个位条款份张])/g;
const COMPLETION_PATTERN = /(完成标准|目标是|至少|不少于)/g;

function highlightText(text) {
  if (!text) return text;
  let result = text;
  // 按长度降序，避免短词先匹配导致长词无法完整匹配
  const sorted = [...KEY_PHRASES].sort((a, b) => b.length - a.length);
  for (const phrase of sorted) {
    if (result.includes(phrase)) {
      result = result.replace(phrase, `{{mark}}${phrase}{{/mark}}`);
    }
  }
  // 转换为 JSX 数组
  const parts = result.split(/(\{\{mark\}\}|\{\{\/mark\}\})/);
  const elements = [];
  let marking = false;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === '{{mark}}') { marking = true; continue; }
    if (parts[i] === '{{/mark}}') { marking = false; continue; }
    if (parts[i]) {
      elements.push(
        marking
          ? <strong key={i} className="font-semibold text-stone-900">{parts[i]}</strong>
          : <span key={i}>{parts[i]}</span>
      );
    }
  }
  return elements;
}

// 高亮公司名、数字、完成标准
function highlightEntities(text) {
  if (!text) return text;
  const elements = [];
  let lastIndex = 0;
  const allMatches = [];
  // 收集所有匹配
  let match;
  while ((match = COMPANY_PATTERN.exec(text)) !== null) {
    allMatches.push({ start: match.index, end: match.index + match[0].length, type: 'company' });
  }
  while ((match = NUMBER_PATTERN.exec(text)) !== null) {
    allMatches.push({ start: match.index, end: match.index + match[0].length, type: 'number' });
  }
  while ((match = COMPLETION_PATTERN.exec(text)) !== null) {
    allMatches.push({ start: match.index, end: match.index + match[0].length, type: 'completion' });
  }
  // 按位置排序
  allMatches.sort((a, b) => a.start - b.start);
  // 去重（重叠的取第一个）
  const filtered = [];
  let lastEnd = 0;
  for (const m of allMatches) {
    if (m.start >= lastEnd) {
      filtered.push(m);
      lastEnd = m.end;
    }
  }
  // 构建 JSX
  for (const m of filtered) {
    if (m.start > lastIndex) {
      elements.push(<span key={`t-${lastIndex}`}>{text.slice(lastIndex, m.start)}</span>);
    }
    if (m.type === 'company') {
      elements.push(<strong key={`c-${m.start}`} className="font-semibold text-indigo-700">{text.slice(m.start, m.end)}</strong>);
    } else if (m.type === 'number') {
      elements.push(<strong key={`n-${m.start}`} className="font-semibold text-emerald-700">{text.slice(m.start, m.end)}</strong>);
    } else {
      elements.push(<strong key={`cs-${m.start}`} className="font-semibold text-amber-700">{text.slice(m.start, m.end)}</strong>);
    }
    lastIndex = m.end;
  }
  if (lastIndex < text.length) {
    elements.push(<span key={`t-${lastIndex}`}>{text.slice(lastIndex)}</span>);
  }
  return elements;
}

// nextAction 处理：剥离"建议："前缀，提取首句
function processNextAction(text) {
  if (!text) return { prefix: '', first: '', rest: '' };
  // 剥离 "建议：" 前缀
  let content = text;
  if (content.startsWith('建议：') || content.startsWith('建议:')) {
    content = content.slice(3);
  }
  const match = content.match(/^([^。；\n]+[。；]?)/);
  if (match && match[1].length < content.length) {
    return { prefix: '建议：', first: match[1], rest: content.slice(match[1].length) };
  }
  return { prefix: '建议：', first: content, rest: '' };
}

export default function AIWidget() {
  const { getSummary, generateSummary, loading, error, getYesterday } = useDailyAI();
  const [summary, setSummary] = useState(null);
  const hasAttempted = useRef(false);

  useEffect(() => {
    if (hasAttempted.current) return;
    hasAttempted.current = true;

    let cancelled = false;

    const init = async () => {
      const yesterday = getYesterday();
      const existing = getSummary(yesterday);

      if (existing?.status === 'success' || existing?.status === 'insufficient_data') {
        if (!cancelled) setSummary(existing);
        return;
      }

      if (existing?.status === 'generating') {
        const startedAt = new Date(existing.startedAt).getTime();
        if (Date.now() - startedAt < 5 * 60 * 1000) {
          if (!cancelled) setSummary(existing);
          return;
        }
        // 超时，继续执行补偿
      }

      if (existing?.status === 'error' && existing.autoCompensated) {
        if (!cancelled) setSummary(existing);
        return;
      }

      // 触发生成
      try {
        const result = await generateSummary(yesterday);
        if (!cancelled) setSummary(result);
      } catch {
        // 失败时不更新 summary，避免无限循环
      }
    };

    init();
    return () => { cancelled = true; };
  }, [getSummary, generateSummary, getYesterday]);

  if (loading || summary?.status === 'generating') {
    return (
      <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100/50 rounded-xl p-4">
        <div className="flex items-center gap-2 text-[12px] text-indigo-600">
          <span className="inline-block w-3 h-3 rounded-full bg-indigo-400 animate-pulse" />
          正在生成昨日成长总结...
        </div>
      </div>
    );
  }

  if (error || summary?.status === 'error') {
    return (
      <div className="bg-rose-50 border border-rose-100 rounded-xl p-4">
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-rose-600">生成失败：{error || summary?.error}</span>
          <button
            onClick={() => generateSummary(getYesterday(), true).then(setSummary)}
            className="text-[11px] text-rose-600 hover:underline"
          >
            重新生成
          </button>
        </div>
      </div>
    );
  }

  if (!summary || !summary.content) return null;

  const { prefix: nextActionPrefix, first: nextActionFirst, rest: nextActionRest } = processNextAction(summary.content.nextAction);

  return (
    <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100/50 rounded-xl p-4 space-y-3">
      {/* 标题 */}
      <div className="text-[11px] text-indigo-500 font-medium">📊 昨日成长总结</div>

      {/* summary — 第四优先级 */}
      <div className="text-[12px] text-stone-600 leading-relaxed">
        {highlightEntities(highlightText(summary.content.summary))}
      </div>

      {/* highlight — 第三优先级 */}
      {summary.content.highlight && (
        <div className="text-[11px] text-emerald-700 bg-emerald-50/50 rounded px-2 py-1">
          ✨ {highlightEntities(highlightText(summary.content.highlight))}
        </div>
      )}

      {/* issue — 第二优先级 */}
      {summary.content.issue && (
        <div className="text-[11px] text-amber-800 bg-amber-50/50 rounded px-2 py-1">
          ⚠️ {highlightEntities(highlightText(summary.content.issue))}
        </div>
      )}

      {/* nextAction — 第一优先级：独立视觉区域 + "建议：" 锚点 */}
      {summary.content.nextAction && (
        <div className="bg-indigo-50/80 border border-indigo-200/60 rounded-lg p-3 space-y-1">
          <div className="text-[11px] font-semibold text-indigo-700">{nextActionPrefix}</div>
          <div className="text-[12px] text-indigo-900 leading-relaxed">
            {nextActionFirst && <span className="font-semibold">{highlightEntities(nextActionFirst)}</span>}
            {nextActionRest && <span>{highlightEntities(nextActionRest)}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
