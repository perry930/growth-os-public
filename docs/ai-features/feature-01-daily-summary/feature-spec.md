# Feature 1: AI Daily Summary — Feature Spec

> **状态**：✅ 已上线  
> **版本**：v1.1  
> **创建日期**：2026-08-12  
> **最后更新**：2026-08-17

---

## 1. Problem

Growth OS 用户每天会产生大量求职行为数据（任务完成、岗位投递、面试安排、知识积累等），但这些数据本身无法回答用户最关心的问题：

> "昨天我做了这些事，然后呢？"

**核心问题**：用户需要的不是一份"昨日数据汇总"，而是基于真实求职行为的**状态判断、问题诊断和今日行动决策支持**。

---

## 2. User Goal

| 目标类型 | 说明 |
|---|---|
| **Functional Goal** | 快速查看昨日求职总结 |
| **Decision Goal** | 理解当前求职状态，识别最值得关注的问题，明确今天最优先采取什么行动 |

> AI 的价值不是"替用户总结昨天"，而是"帮助用户决定今天做什么"。

---

## 3. AI Opportunity

### 3.1 非 AI 方案能力边界

| 能力 | 非 AI 方案 | 说明 |
|---|---|---|
| 统计任务数量 | ✅ 可以 | `tasks.filter(t => t.completedAt).length` |
| 统计投递数量 | ✅ 可以 | `companies.filter(c => c.appliedDate === today).length` |
| 统计面试数量 | ✅ 可以 | `interviews.filter(i => i.interviewDate === today).length` |
| 判断求职阶段 | ❌ 不可以 | 需要综合多维度数据进行推理 |
| 诊断问题 | ❌ 不可以 | 需要理解行为之间的关系 |
| 生成行动建议 | ❌ 不可以 | 需要结合用户目标和当前状态 |

### 3.2 AI 核心价值

> AI 的核心价值是：**从结构化求职行为数据中进行状态判断、问题诊断和行动建议生成。**

---

## 4. Input

### 4.1 数据分层

```
Raw Data（用户真实行为）
    ↓
Derived Data（系统计算）
    ↓
Prompt Input（传给模型）
```

### 4.2 Raw Data

| 数据源 | localStorage key | 说明 |
|---|---|---|
| 任务 | `cgos_tasks` | 用户 Todo 任务 |
| 公司 | `cgos_companies` | 岗位信息 |
| 面试 | `cgos_interviews` | 面试记录 |
| 书籍 | `cgos_books` | 阅读记录 |
| 实践 | `cgos_practices` | 实践记录 |
| 洞察 | `cgos_insights` | 行业洞察 |
| 复盘 | `cgos_reviews` | 每日复盘 |
| 活动 | `cgos_activities` | 活动日志 |
| 设置 | `cgos_settings` | 用户配置 |

### 4.3 Derived Data（buildInputData 计算）

| 字段 | 计算逻辑 | 来源 |
|---|---|---|
| `tasksCompleted` | `tasks.filter(t => isLocalDate(t.completedAt, date))` | Raw → Derived |
| `tasksPending` | `tasks.filter(t => !t.completedAt && t.dueDate === date)` | Raw → Derived |
| `tasksOverdue` | `tasks.filter(t => t.dueDate < today && !t.completedAt)` | Raw → Derived |
| `newApplications` | `companies.filter(c => c.appliedDate === date).length` | Raw → Derived |
| `companiesUpdated` | `companies.filter(updatedAt === date OR statusHistory.date === date)` | Raw → Derived |
| `interviewCount` | `interviews.filter(i => i.interviewDate === date).length` | Raw → Derived |
| `booksRead` | `books.filter(b => isLocalDate(b.lastReadAt, date))` | Raw → Derived |
| `practicesAdded` | `practices.filter(p => isLocalDate(p.createdAt, date)).length` | Raw → Derived |
| `insightsAdded` | `insights.filter(i => isLocalDate(i.createdAt, date)).length` | Raw → Derived |
| `hasReview` | `reviews.filter(r => r.date === date).length > 0` | Raw → Derived |
| `activeCompanies` | `companies.filter(c => !['closed','offer'].includes(status)).length` | Raw → Derived |

### 4.4 Prompt Input（最终传给模型）

```typescript
interface PromptInput {
  tasksCompleted: { title: string; category: string }[];
  tasksPending: { title: string; dueDate: string }[];
  tasksOverdue: { title: string; dueDate: string }[];
  newApplications: number;
  companiesUpdated: string[];
  interviewCount: number;
  booksRead: { title: string; minutes: number }[];
  practicesAdded: number;
  insightsAdded: number;
  hasReview: boolean;
  activitiesCount: number;
  activeCompanies: number;
  targetPositions: string | undefined;
}
```

**代码位置**：`src/hooks/useDailyAI.js:39-92`

---

## 5. Context

### 5.1 当前 Context 设计

| Context 类型 | 内容 | 来源 |
|---|---|---|
| 昨日数据 | 任务/投递/面试/阅读等 | `buildInputData(state, yesterday)` |
| 长期背景 | `targetPositions`、`activeCompanies` | `state.settings` |
| 时间上下文 | 本地时区日期计算 | `getLocalDateStr()` |

### 5.2 当前限制

**Evaluation-09 已验证**：当前 AI 主要基于单日 Context，因此不能可靠判断连续多日行为模式。

| 场景 | 单日 Context 表现 | 多日 Context 需求 |
|---|---|---|
| 今天没有投递 | ✅ 可以判断当天缺少求职输出 | ❌ 不能直接说"连续三天没有投递" |
| 今天有面试 | ✅ 可以判断面试准备优先级 | ❌ 不能判断"面试频率是否合理" |

### 5.3 MVP 设计决策

> **当前 MVP 暂不引入历史 Summary Context。**

原因：
1. **先验证核心闭环**：单日诊断 → 行动建议 → 用户执行 → 效果验证
2. **避免过早复杂度**：历史 Context 需要额外的存储、检索、Token 管理
3. **数据量限制**：MVP 阶段用户数据量有限，单日诊断已能覆盖核心场景

---

## 6. Workflow

### 6.1 完整流程

```mermaid
flowchart TD
    A[用户产生求职行为] --> B[Growth OS 持久化数据]
    B --> C[useDailyAI Hook 触发]
    C --> D{是否存在历史 Summary?}
    D -->|Yes, fingerprint 匹配| E[直接展示缓存]
    D -->|No 或 fingerprint 不匹配| F[buildInputData 获取昨日数据]
    F --> G{数据是否充足?}
    G -->|No| H[展示 insufficient_data]
    G -->|Yes| I[服务端 buildDailySummaryPrompt 构建 Prompt]
    I --> J[服务端调用 DeepSeek]
    J --> K[模型按判断框架推理]
    K --> L[生成 JSON]
    L --> M[JSON.parse 解析]
    M --> N[saveSummary 保存到 localStorage]
    N --> O[AIWidget 前端展示]
```

### 6.2 关键步骤说明

| 步骤 | 文件 | 说明 |
|---|---|---|
| 数据获取 | `useDailyAI.js` | `buildInputData(state, yesterday)` 从 React Context 获取昨日数据 |
| 数据充足性判断 | `useDailyAI.js` | `hasSufficientData()` 判断是否有足够数据生成总结 |
| Prompt 构建 | `api/ai/daily-summary.js`（服务端唯一真源） | `buildDailySummaryPrompt()` 将数据转为文本格式 + 输出指令 |
| AI 调用 | `api/ai/daily-summary.js`（服务端） | 调用 DeepSeek（`thinking:disabled`、`max_tokens:1024`） |
| 模型决策 | 模型内部 | 按系统提示的判断顺序 + 优先级推理 |
| JSON 解析 | 服务端 `api/ai/daily-summary.js` + `useDailyAI.js` | 服务端 `JSON.parse` 校验 + 最多一次自动重试；前端解析后展示 |
| 持久化 | `useDailyAI.js` | `saveSummary()` 保存到 `localStorage` |
| 前端展示 | `AIWidget.jsx` | 四个字段分层展示 + 关键词高亮 |

---

## 7. Model

### 7.1 模型配置

| 配置项 | 值 | 说明 |
|---|---|---|
| Provider | DeepSeek | 通过 Anthropic-compatible API 调用 |
| Model | `deepseek-v4-flash` | 当前使用模型 |
| API URL | `https://api.deepseek.com/anthropic` | Anthropic-compatible 端点 |
| Thinking | `{ type: 'disabled' }`（已实现） | 关闭 thinking 模式，减少 token 消耗 |
| Max Tokens | 1024 | 输出上限（当前配置） |

**代码位置**：`api/ai/daily-summary.js`（Prompt 与模型调用均在服务端）

### 7.2 模型职责

| 职责 | 说明 |
|---|---|
| 求职状态判断 | 综合多维度数据判断用户当前阶段 |
| 阶段判断 | 识别求职准备期/投递期/面试准备期/面试密集期/面试复盘期 |
| 问题诊断 | 在多个问题中识别最值得优先解决的 |
| 优先级排序 | 根据场景化优先级选择 nextAction |
| 行动建议生成 | 生成具体、可执行的行动建议 |
| 自然语言表达 | 使用自然中文，避免内部术语 |

### 7.3 重要原则

> **模型不是系统事实来源。事实来自应用数据，模型负责解释和决策。**

- 模型不能编造投递数量、面试数量、公司名称
- 模型不能假装知道用户没有提供的信息
- 模型的价值在于**解释和决策**，不在于**事实存储**

---

## 8. Tool

### 8.1 当前 MVP 状态

> **当前 MVP 不使用外部 Tool Calling（Agent / Browser / Search）。**

### 8.2 内部 Tool 角色

| Tool | 角色 | 说明 |
|---|---|---|
| `localStorage` | 数据持久化 | 存储用户求职数据和历史 Summary |
| `DataContext` (React Context) | 状态管理 | 全局应用状态，提供任务/岗位/面试数据 |
| `AI Client` | API 封装 | 封装 DeepSeek API 调用，处理请求/响应 |
| `Prompt Builder` | Prompt 构建 | 将结构化数据转为模型可理解的文本 |

### 8.3 为什么 MVP 不需要 Agent Tool

| 原因 | 说明 |
|---|---|
| 任务明确 | 输入固定（昨日数据），输出固定（4 字段 JSON） |
| 无需外部数据 | 所有数据来自应用内部 state |
| 无需执行操作 | AI 只生成建议，不自动创建任务/修改状态 |
| 可靠性优先 | 避免 Agent 执行不确定性，先验证核心诊断能力 |

---

## 9. Output

### 9.1 JSON Schema

```json
{
  "summary": "string",
  "highlight": "string",
  "issue": "string",
  "nextAction": "string"
}
```

### 9.2 字段职责

| 字段 | 回答 | 结构 |
|---|---|---|
| `summary` | 昨天发生了什么？现在处于什么阶段？ | 最重要事实 + 阶段判断 + 一句话结论 |
| `highlight` | 昨天最值得注意的一个事实是什么？ | 具体进展 + 为什么有价值 |
| `issue` | 现在最需要解决的一个问题是什么？ | 只诊断一个问题；无问题则明确说明 |
| `nextAction` | 今天第一优先级做什么？为什么？ | 为什么现在做 + 做什么 + 怎么做 + 完成标准 |

### 9.3 Decision Chain

> **四个字段不是四段重复总结，而是一条 Decision Chain。**

```
事实（summary）
  → 价值判断（highlight）
    → 问题判断（issue）
      → 行动建议（nextAction）
```

### 9.4 前端视觉层级

| 优先级 | 字段 | 视觉处理 |
|---|---|---|
| 第一 | `nextAction` | 独立卡片 + "建议：" 锚点 + 首句加粗 |
| 第二 | `issue` | 琥珀色背景 + 关键词加粗 |
| 第三 | `highlight` | 翠绿色背景 + 关键词加粗 |
| 第四 | `summary` | 常规文字 + 关键词加粗 |

---

## 10. Evaluation

详见：[evaluation.md](./evaluation.md)

---

## 11. Reliability

详见：[reliability.md](./reliability.md)

---

*本文件是 Feature 1 的完整 Spec。Evaluation 详见 `evaluation.md`，Reliability 详见 `reliability.md`。*
