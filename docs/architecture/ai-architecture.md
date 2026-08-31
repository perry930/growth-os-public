# Growth OS AI 架构

> **最后更新**：2026-08-20  
> **当前版本**：v3.0.0

---

## 1. AI 架构总览

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    AIWidget.jsx                          │   │
│  │              展示 summary/highlight/issue/nextAction     │   │
│  └─────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                       AI Hook Layer                              │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    useDailyAI.js                         │   │
│  │  ┌─────────────┐ ┌──────────────┐ ┌──────────────┐    │   │
│  │  │getSummary() │ │saveSummary() │ │generateSummary│    │   │
│  │  └─────────────┘ └──────────────┘ └──────────────┘    │   │
│  │  ┌─────────────┐ ┌──────────────┐ ┌──────────────┐    │   │
│  │  │buildInputData│ │hasSufficient │ │generateFinger│    │   │
│  │  │             │ │   Data()     │ │   print()    │    │   │
│  │  └─────────────┘ └──────────────┘ └──────────────┘    │   │
│  └─────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                       AI Client Layer                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    client.js                             │   │
│  │  ┌─────────────────────────────────────────────────┐   │   │
│  │  │  createAIClient(apiKey) → { generate() }         │   │   │
│  │  │  - DeepSeek API 封装                             │   │   │
│  │  │  - 错误处理                                      │   │   │
│  │  │  - text block 提取                               │   │   │
│  │  └─────────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│            Server Prompt Layer（api/ai/daily-summary.js 唯一真源）   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  SYSTEM_PROMPT                                           │   │
│  │    - 角色 / 事实vs判断 / 硬规则 / 判断顺序 / 优先级        │   │
│  │    - 四字段职责 / 输出收敛 / 引号规则 / 面试未复盘规则      │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  buildDailySummaryPrompt(date, data)                     │   │
│  │    - 昨日数据 + 长期背景 → 文本格式 + 输出指令             │   │
│  └─────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│                          Model                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              DeepSeek V4 Flash                          │   │
│  │  - Anthropic-compatible API                            │   │
│  │  - thinking: disabled                                  │   │
│  │  - max_tokens: 1024                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. AI Hook Layer

### 2.1 useDailyAI.js

| 函数 | 职责 |
|---|---|
| `getSummary(date)` | 从 localStorage 读取缓存 |
| `saveSummary(summary)` | 保存到 localStorage |
| `generateSummary(date, forceRetry)` | 生成/重新生成 Summary |
| `buildInputData(state, date)` | Raw Data → Derived Data |
| `hasSufficientData(inputData)` | 判断数据是否充足 |
| `generateFingerprint(inputData)` | 生成输入数据指纹 |

### 2.2 缓存逻辑

```
generateSummary(date)
  ↓
buildInputData() → inputData
  ↓
generateFingerprint(inputData) → currentFingerprint
  ↓
getSummary(date) → existing cache
  ↓
比较 existing.inputFingerprint === currentFingerprint
  ↓
相同 → 使用缓存
不同 → 重新生成（覆盖旧缓存）
```

### 2.3 状态机

```
不存在 → generating → success
                  → insufficient_data
                  → error → autoCompensated → 手动重试
```

---

## 3. AI Client Layer

### 3.1 client.js

| 配置 | 值 |
|---|---|
| Provider | DeepSeek |
| Model | `deepseek-v4-flash` |
| API URL | `https://api.deepseek.com/anthropic` |
| Thinking | `{ type: 'disabled' }`（已实现，见请求体） |
| Max Tokens | 1024 |

> 已实现说明：请求体中实际包含 `thinking: { type: 'disabled' }`；`system` 与 user 消息取自服务端 `api/ai/daily-summary.js` 中的 `SYSTEM_PROMPT` 与 `buildDailySummaryPrompt`（**服务端为 Daily Summary Prompt 唯一真源**）。

### 3.2 请求格式

```json
{
  "model": "deepseek-v4-flash",
  "max_tokens": 1024,
  "thinking": { "type": "disabled" },
  "system": "<SYSTEM_PROMPT>",
  "messages": [{ "role": "user", "content": "<buildDailySummaryPrompt output>" }]
}
```

### 3.3 响应处理

```javascript
// 正常响应
data.content.find(block => block.type === 'text').text

// 异常处理
if (!textBlock?.text) {
  throw new Error('AI 返回内容格式异常：未找到 text block');
}

// 服务端可靠性（已实现）
// 返回后在服务端 JSON.parse(text) 校验：合法直接返回；非法自动重调模型 1 次；
// 两次均非法则返回 success:false，由前端沿用失败/重新生成机制（最多 2 次调用）。
```

---

## 4. Prompt Layer

### 4.1 SYSTEM_PROMPT 结构

```
角色（专业求职顾问 / 决策助手）
  ↓
事实 vs 判断（两条主线）
  ↓
硬规则（9 条：事实/禁鸡汤/数据不足/严格JSON/投递≠更新/无面试不得声称/因果边界/评价边界/不强行诊断）
  ↓
长期背景使用边界（targetPositions / activeCompanies 仅用于校准与避免编造）
  ↓
判断顺序（数据足够时）：事实 → 阶段 → 问题 → 行动
  ↓
优先级（默认 + 逾期/紧急例外）
  ↓
输出字段职责（summary/highlight/issue/nextAction，避免重复）
  ↓
输出收敛（精炼、句数上限、不输出思考过程）
  ↓
面试未复盘窄规则 + JSON 字段避免 ASCII 双引号
```

### 4.2 buildDailySummaryPrompt 结构

```
<date>2026-08-20</date>

## 昨日数据
- 完成任务（N）：title1、title2
- 新增投递：N 个岗位
- 面试：N 场
...

## 长期背景
- 求职目标：产品经理
- 当前活跃岗位：N 家

请按系统提示中的分析框架，严格输出以下 JSON 格式（不要 Markdown，不要任何其他文字）：
{"summary":"...","highlight":"...","issue":"...","nextAction":"..."}
```

---

## 5. 模型选择

### 5.1 为什么选择 DeepSeek

| 因素 | 说明 |
|---|---|
| 成本 | 比 Claude/GPT 低一个数量级 |
| 中文能力 | 中文理解能力强 |
| Anthropic-compatible | 兼容 Claude API 格式，易于迁移 |
| 响应速度 | Flash 模型速度快 |

### 5.2 为什么关闭 Thinking

| 原因 | 说明 |
|---|---|
| 任务简单 | 结构化数据 → 固定 JSON，无需复杂推理 |
| 成本控制 | Thinking 消耗大量 token |
| 速度 | Flash + 无 thinking = 更快响应 |

---

## 6. AI Feature 通用架构

当前 AI 架构设计为可复用：

| 层 | 文件 | 可复用性 |
|---|---|---|
| Hook | `useDailyAI.js` | 可抽象为 `useAIFeature` |
| Client | `client.js` | 可切换模型 |
| Prompt | `api/ai/daily-summary.js`（服务端唯一真源） | 可扩展为 Prompt Registry |
| Model | DeepSeek | 可替换为其他模型 |

未来 Feature 2（简历分析 + 岗位推荐）可复用此架构。

---

## 7. AI Security Architecture

### 7.1 Current Implementation（已实现）

```
Browser
  → Vercel Serverless Function（api/ai/daily-summary.js）
  → DeepSeek API
```

| 项目 | 当前状态 |
|---|---|
| DeepSeek API Key 存储 | 仅服务端环境变量 `process.env.DEEPSEEK_API_KEY` |
| API 调用发起方 | Vercel Serverless Function（服务端） |
| Browser 是否持有 Key | 否（`loadState` 会清除遗留的 `settings.aiApiKey`） |
| **安全状态** | **✅ 安全 — API Key 不暴露于 browser bundle/runtime** |

> 服务端调用边界已落地：DeepSeek Key 只存在于服务端环境变量，浏览器仅通过相对路径调用 `/api/ai/daily-summary`。

---

## 8. Growth OS AI Feature Framework

### 8.1 Project-level AI Design Convention

每个 AI Feature 应按照以下框架设计和审计：

```
Input
  → Context
    → Workflow / Tool
      → Model
        → Output
          → Evaluation
            → Feedback
              → Optimization
```

**说明**：

- 该框架适用于所有 Growth OS AI Feature
- 不同 Feature 可以实现不同复杂度
- 以下不是所有 Feature 的通用要求，而是 Feature-specific implementation：
  - CandidateFact
  - Context Builder
  - Semantic Evaluator
  - Multi-step workflow

### 8.2 Current Feature Implementation Status

| Feature | AI Architecture | 状态 |
|---|---|---|
| Feature 1: AI Daily Summary | 较直接的 browser → client → DeepSeek 调用 | CURRENT |
| Feature 2A: Resume × Job Analysis | 计划采用 task-separated architecture | PLANNED |

---

## 9. AI Layering (Planned)

### 9.1 Layered Architecture

```
Product Feature
  ↓
Feature-specific AI Task / Orchestration Layer
  ↓
Shared AI Transport / Server-side Boundary
  ↓
Provider (DeepSeek / future)
```

| 层 | 当前状态 | Feature 2A 目标 |
|---|---|---|
| Product Feature | ✅ 实现 | ✅ 实现 |
| Feature-specific AI Task Layer | ⚠️ Feature 1 较直接 | PLANNED — 分离 Job Analyzer / Matcher / Optimizer / Evaluator |
| Shared AI Transport / Server-side Boundary | ❌ 不存在 | PLANNED — PHASE 0 |
| Provider | ✅ DeepSeek | ✅ DeepSeek |

---

## 10. Evaluation Convention

### 10.1 Project-level Principles

| 原则 | 说明 |
|---|---|
| Runtime vs Offline 区分 | Runtime reliability 保护用户当前操作；Offline evaluation 用于开发迭代 |
| Code-first validation | 能 deterministic 检查的，不调用 model-as-judge |
| Feature-specific rules | 详细 R1–R5 / Golden Cases 属于各 Feature 文档 |

> **详细 Evaluation 规则**：见各 Feature 的 `evaluation.md`。

---

## 11. AnalysisBasis — Transient Input Contract

> **状态**: F2A-U4 已实现。

AnalysisBasis 是 Feature 2A 分析的基础输入契约。它是瞬态的，不持久化。

```
AnalysisBasis = {
  positionId,        // reference → company.id (temporary)
  resumeVersionId,   // reference → immutable ResumeVersion.id
  jdRaw,             // snapshot → confirmed JD text
}
```

### 字段分类

| 字段 | 类型 | 说明 |
|---|---|---|
| `positionId` | Reference | 指向 Career 记录（临时 = company.id） |
| `resumeVersionId` | Reference | 指向不可变 ResumeVersion |
| `jdRaw` | Snapshot | 本次分析使用的 JD 文本快照 |

### 生命周期

```
用户确认 → AnalysisBasis (transient)
  → AI execution (future phases)
    → AnalysisSnapshot (persisted)
```

### 与 AnalysisSnapshot 的关系

- AnalysisBasis 是输入契约（瞬态）
- AnalysisSnapshot 是输出记录（持久化）
- AnalysisSnapshot 必须能够重建 AnalysisBasis 的上下文

---

*系统架构见 `system-architecture.md`，数据模型见 `data-model.md`。Feature 2A 设计见 `docs/ai-features/feature-02-resume-job/`。*

---

*系统架构见 `system-architecture.md`，数据模型见 `data-model.md`。Feature 2A 设计见 `docs/ai-features/feature-02-resume-job/`。*
