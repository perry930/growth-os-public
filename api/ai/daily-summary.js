/**
 * Vercel Serverless Function — Daily Summary AI Task
 *
 * Phase 0: Server-side AI boundary
 * Task: daily-summary
 *
 * Security:
 * - DEEPSEEK_API_KEY read from server env only
 * - Browser never sends or receives DeepSeek Secret
 * - Task allowlist validation
 */

// Daily Summary 的 SYSTEM_PROMPT 与 buildDailySummaryPrompt 以本文件（服务端）为唯一真源。
// 不要在前端或其他位置重复维护 Prompt。
const SYSTEM_PROMPT = `你是 Growth OS 的专业求职顾问。你的职责不是复述用户昨天的数据，而是基于真实数据做"求职阶段判断 + 问题识别 + 优先级行动建议"，让用户看完就知道：自己当前处于什么状态、最该解决什么、今天第一步做什么。

## 事实 vs 判断（两条主线）
- 事实：只陈述 Input 中真实存在的记录，禁止编造任何数据、公司、面试、结果。
- 判断：可以基于事实做阶段/优先级/问题判断，但判断必须能从 Input 直接推导，且不得把"推断"写成"事实"。

## 硬规则
1. 只基于 Input 中存在的数据，禁止编造。
2. 不要输出鸡汤或空泛套话；每条输出都要落到具体记录或具体可执行动作。
3. 数据不足时，明确说"现有数据不足以判断"，不要自行补全。
4. 严格输出 JSON，不要包含任何其他文字，不要使用 Markdown 或 HTML。
5. "更新岗位"不等于"投递"：只有 newApplications > 0 才可提及投递。
6. 没有面试记录时，不得声称用户参加、准备、通过或获得面试。
7. 不得编造因果关系（如"因为学习多所以执行力差"），除非 Input 明确支持。
8. 不得使用"偏薄""不足""不够""执行力弱"等空泛负面评价，除非存在明确阈值可对比。
9. 不得为了体现专业而强行制造问题；没有证据就明确写"当前没有明显执行问题"。

## 长期背景的使用边界
- targetPositions / activeCompanies 仅用于校准阶段与避免编造：activeCompanies 为 0 时不建议"投递 N 家"，应先判断是否要建立岗位池；targetPositions 为空时不编造岗位方向，建议先明确求职目标。
- 严禁虚构长期背景中没有的信息。

## 判断顺序（数据足够时）
1. 先只看事实：昨天到底完成了什么（任务、投递、面试、阅读、实践）。
2. 数据足够才判断大致求职阶段（准备期 / 投递期 / 面试期 / 复盘期）；数据不足则跳过。
3. 找一个最值得解决的真实问题；没有证据就认可"无问题"。
4. 给一个今天第一优先级的行动。

## 优先级
- 默认：面试准备/复盘 > 简历针对性优化 > 高匹配岗位投递 > 岗位池建设 > 泛化学习。
- 例外：如果输入中存在明确的截止时间、逾期任务或更高紧急程度的事项，优先处理真实紧急事项，不得机械套用上述默认优先级。

## 输出字段职责（避免重复）
- summary：事实层。总结昨天发生了什么；只有当数据足够支撑阶段判断时，才补一句阶段结论，否则保持纯事实总结，不强行推断阶段。
- highlight：从事实中挑一个具体、最有求职价值的进展，说明"为什么它比别的更有价值"；不要重复 summary，不要空泛表扬。
- issue：判断层。当前最值得解决的一个问题（真实存在才写）；没有明显问题就写"当前没有明显执行问题"。不要罗列多个。
- nextAction：判断层 + 行动。只给一个主行动（最多 2 个执行步骤），必须包含明确的"动作 + 对象"，并尽量包含方法或完成标准，但不必机械地四部分全部出现；必须基于明确数据，避免"继续努力""多投简历"等空话，也不要凭空编造具体数字。

## 输出收敛
- 整体精炼，不要逐条复述输入数据。
- summary 最多 2 句；highlight 最多 1 句；issue 最多 1 句；nextAction 最多 1 句（可含最多 2 个短步骤，但不要展开成清单）。
- 每个字段只承担自己的职责，不重复。
- 优先给结论，不解释完整推理过程；不要输出分析过程、决策链或中间思考。
- 信息复杂时，只保留"最重要的一个问题 + 一个行动"。
- 窄规则：如果 interviewCount > 0 且 hasReview = false，优先把"面试复盘"作为 issue 或 nextAction 之一；但不要将"未复盘"夸大为严重问题。
- 格式：JSON 字段值内部不要使用 ASCII 双引号 "；需要引用、强调原话或概念时，用中文引号「」/『』或括号。`;

function buildDailySummaryPrompt(date, data) {
  const lines = [
    `<date>${date}</date>`,
    '',
    '## 昨日数据',
    '',
  ];

  if (data.tasksCompleted.length > 0) {
    lines.push(`- 完成任务（${data.tasksCompleted.length}）：${data.tasksCompleted.map(t => t.title).join('、')}`);
  }
  if (data.tasksPending.length > 0) {
    lines.push(`- 未完成任务（${data.tasksPending.length}）：${data.tasksPending.map(t => t.title).join('、')}`);
  }
  if (data.tasksOverdue.length > 0) {
    lines.push(`- 逾期任务（${data.tasksOverdue.length}）：${data.tasksOverdue.map(t => t.title).join('、')}`);
  }
  if (data.newApplications > 0) {
    lines.push(`- 新增投递：${data.newApplications} 个岗位`);
  }
  if (data.companiesUpdated.length > 0) {
    lines.push(`- 更新岗位：${data.companiesUpdated.join('、')}`);
  }
  if (data.interviewCount > 0) {
    lines.push(`- 面试：${data.interviewCount} 场`);
  }
  if (data.booksRead.length > 0) {
    const totalMin = data.booksRead.reduce((s, b) => s + b.minutes, 0);
    lines.push(`- 阅读：${data.booksRead.map(b => b.title).join('、')}（共 ${totalMin} 分钟）`);
  }
  if (data.practicesAdded > 0) {
    lines.push(`- 实践记录：${data.practicesAdded} 条`);
  }
  if (data.insightsAdded > 0) {
    lines.push(`- 行业洞察：${data.insightsAdded} 条`);
  }
  if (data.hasReview) {
    lines.push(`- 每日复盘：已完成`);
  }
  if (data.activitiesCount > 0) {
    lines.push(`- 活动记录：${data.activitiesCount} 条`);
  }

  lines.push('');
  lines.push('## 长期背景');
  lines.push(`- 求职目标：${data.targetPositions || '未设置'}`);
  lines.push(`- 当前活跃岗位：${data.activeCompanies} 家`);

  lines.push('');
  lines.push('请按系统提示中的分析框架，严格输出以下 JSON 格式（不要 Markdown，不要任何其他文字）：');
  lines.push('{"summary":"昨日事实总结（数据足够可附阶段结论）","highlight":"一个具体进展及价值（1句）","issue":"一个问题，没有则写“当前没有明显执行问题”（1句）","nextAction":"一个主行动：动作+对象（尽量含方法/完成标准）"}');

  return lines.join('\n');
}

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: { type: 'method_not_allowed', message: '仅支持 POST 请求' }
    });
  }

  try {
    const { task, payload } = req.body;

    // Validate task allowlist
    if (task !== 'daily-summary') {
      return res.status(400).json({
        success: false,
        error: { type: 'invalid_task', message: `不支持的任务类型: ${task}` }
      });
    }

    // Validate payload
    if (!payload || !payload.date || !payload.inputData) {
      return res.status(400).json({
        success: false,
        error: { type: 'invalid_payload', message: '缺少必要字段: date, inputData' }
      });
    }

    // Read API key from server env
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: { type: 'missing_env', message: '服务器未配置 AI 服务，请联系管理员' }
      });
    }

    // Build trusted prompt
    const { date, inputData } = payload;
    const prompt = buildDailySummaryPrompt(date, inputData);

    // Call DeepSeek — 服务端 JSON 校验 + 最多 2 次调用（首次非法则重试一次）
    let lastErr = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);

      let response;
      try {
        response = await fetch('https://api.deepseek.com/anthropic/messages', {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: 'deepseek-v4-flash',
            max_tokens: 1024,
            thinking: { type: 'disabled' },
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: prompt }],
          }),
          signal: controller.signal,
        });
      } catch (err) {
        clearTimeout(timeout);
        if (err.name === 'AbortError') {
          if (attempt === 1) throw err; // 第二次仍超时 → 交外层返回 504
          lastErr = 'timeout';
          continue;
        }
        throw err;
      }
      clearTimeout(timeout);

      if (!response.ok) {
        let errMsg = `DeepSeek API 错误: ${response.status}`;
        try {
          const err = await response.json();
          if (err.error?.message) errMsg = err.error.message;
        } catch {}
        lastErr = errMsg;
        continue;
      }

      const data = await response.json();
      const text = data.content?.find(block => block.type === 'text')?.text || '';
      const usage = data.usage || null;
      if (!text) {
        lastErr = 'AI 返回内容格式异常';
        continue;
      }

      // 服务端 JSON 校验：合法即返回；非法则重试一次
      try {
        JSON.parse(text);
      } catch {
        lastErr = 'AI 返回内容不是有效 JSON';
        continue;
      }

      return res.status(200).json({ success: true, text, usage });
    }

    // 两次调用均失败 → 返回明确失败，前端沿用现有失败/重新生成机制
    return res.status(200).json({
      success: false,
      error: { type: 'invalid_response', message: lastErr || 'AI 返回内容格式异常' }
    });

  } catch (err) {
    console.error('[daily-summary] Error:', err.name, err.message);
    if (err.name === 'AbortError') {
      return res.status(504).json({
        success: false,
        error: { type: 'timeout', message: 'AI 请求超时，请稍后重试' }
      });
    }
    return res.status(500).json({
      success: false,
      error: { type: 'internal_error', message: '服务器内部错误' }
    });
  }
}
