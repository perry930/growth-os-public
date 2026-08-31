# Career Growth OS

> A personal career operating system that connects job opportunity management, task execution, learning, reflection, and AI-assisted decisions.

**Career Growth OS** 是一个围绕求职目标，将岗位管理、任务执行、知识沉淀、成长复盘与 AI 辅助连接起来的个人职业成长系统。

![Dashboard](screenshots/dashboard.png)

---

## Why I Built This

求职过程中，信息散落在 Excel、Todo、笔记、AI Chat 等不同工具里。但真正缺少的不是又一个求职工具，而是一套能够连接 **Opportunity → Execution → Learning → Reflection → AI Insight → Next Action** 的闭环系统。

这个闭环让求职从"被动记录"变成"主动推进"：每个岗位机会拆解为具体任务，每次执行沉淀为可复用的知识，每天的复盘通过 AI 转化为下一步行动。

---

## Product Overview

| Module | What it does |
|---|---|
| **Dashboard** | 全局概览：今日完成率、投递统计、学习时长、连续行动天数、AI 每日总结 |
| **Career** | 岗位看板（Kanban Pipeline）、公司详情、面试复盘、准备清单、时间线 |
| **Todo** | 任务管理、每日任务（模板 + 实例）、岗位关联、优先级评分 |
| **Knowledge** | 能力积累引擎：阅读 / 实践 / 洞察，关联岗位与能力标签 |
| **Growth** | 成长日志、活动记录、每日复盘 |
| **AI** | 基于真实求职行为数据，自动生成阶段判断、问题诊断和行动建议 |

---

## Product Flow

```
Job Opportunity
      ↓
    Task
      ↓
 Execution
      ↓
 Knowledge
      ↓
Reflection
      ↓
 AI Insight
      ↓
 Next Action
```

这不只是"岗位管理工具"。核心差异在于：**数据在闭环中流动**。一个岗位机会会自动关联任务、知识积累和面试复盘；AI 的输入来自这些结构化行为数据，而非纯聊天上下文。

---

## Screenshots

| Dashboard | Career Pipeline |
|---|---|
| ![Dashboard](screenshots/dashboard.png) | ![Career](screenshots/career-pipeline.png) |

| Company Detail | Todo |
|---|---|
| ![Company Detail](screenshots/company-detail.png) | ![Todo](screenshots/todo.png) |

| Growth | Knowledge |
|---|---|
| ![Growth](screenshots/growth.png) | ![Knowledge](screenshots/knowledge.png) |

---

## AI Product Design

AI 不只是调用模型。本项目采用完整的产品设计框架：

```
Input → Context → Workflow/Tool → Model → Output → Evaluation → Feedback → Optimization
```

### AI Daily Summary

基于用户每日真实求职行为（任务完成、岗位投递、面试安排、知识积累），AI 自动生成：

- **summary**：昨日事实 + 当前阶段判断
- **highlight**：最有求职价值的进展
- **issue**：最值得解决的一个问题
- **nextAction**：今天第一优先级的行动（含动作 + 对象 + 方法）

### 一次真实的优化案例

1. **发现问题**：业务评估发现 AI "求职专家程度不足"
2. **追踪调用链**：发现服务端 Prompt 与前端设计 Prompt 漂移——线上实际生效的是简化版，丰富版从未被调用
3. **A/B Evaluation**：固定 5 个业务场景对比，新版专家度明显提升
4. **发现截断**：新版出现 `max_tokens=1024` 截断，多场景返回空 text
5. **根因定位**：通过 `stop_reason: max_tokens` 定位到 hidden thinking 消耗全部 output token
6. **修复**：补 `thinking:{type:'disabled'}` 后，output token 从 1024 降至约 104–161
7. **最终结果**：7/7 场景首次 JSON 成功、0 截断、0 实际 retry

> **核心认知**：Prompt 负责提高成功概率，代码负责结构化输出可靠性。

详见：[docs/ai-design.md](docs/ai-design.md)

---

## Key Product Decisions

### 1. Career 与 Todo 关联

- **Problem**：岗位管理和任务执行通常是两个独立模块
- **Decision**：Task 通过 `linkedCompanyId` 关联 Company，Dashboard 的 Top 3 优先级同时考虑任务和岗位
- **Why**：求职的核心单元不是"任务"或"岗位"，而是"为了某个岗位需要做什么"

### 2. Interview Review 结构化

- **Problem**：面试复盘容易变成纯文字记录，难以复用
- **Decision**：结构化记录每道题的问题、我的回答、不足、优化回答、能力评分
- **Why**：结构化数据才能被 AI 读取，用于后续的匹配度分析和面试准备

### 3. Daily Task 模板 + 实例

- **Problem**：每日任务（如"每天阅读 30 分钟"）和普通任务混在一起
- **Decision**：采用 Template + Instance 模式，模板按日期生成实例
- **Why**：既支持每日重复，又保留每天独立的完成状态和历史

### 4. AI 输入必须来自结构化行为数据

- **Problem**：AI 总结容易变成"聊天机器人"，输出泛泛而谈
- **Decision**：AI 的输入严格来自应用内结构化数据（任务、投递、面试、阅读等），而非自由文本
- **Why**：只有基于真实行为数据的 AI 判断才有"事实 vs 判断"的边界，才能验证准确性

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Frontend                          │
│  React 18 + Vite + HashRouter + Tailwind CSS        │
│  State: React Context + useReducer                  │
│  Persistence: localStorage                          │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│              Vercel Serverless Function              │
│  /api/ai/daily-summary                              │
│  /api/ai/resume-analysis                            │
│  API Key 仅存在于服务端环境变量                       │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│                  DeepSeek API                        │
│  Model: DeepSeek V4 Flash                           │
└─────────────────────────────────────────────────────┘
```

**安全设计**：浏览器从不接触 DeepSeek API Key。所有 AI 调用通过 Vercel Serverless 中转，Key 仅存在于服务端环境变量。

详见：[docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) | [docs/architecture/ai-architecture.md](docs/architecture/ai-architecture.md)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite 6 |
| Styling | Tailwind CSS 3 |
| Routing | React Router 7 (HashRouter) |
| State | React Context + useReducer |
| Persistence | localStorage |
| AI | DeepSeek V4 Flash (via Vercel Serverless) |
| Lint | Oxlint |

---

## Getting Started

```bash
# 安装依赖
npm ci

# 配置 AI（可选）
cp .env.example .env.local
# 在 .env.local 中填入 DEEPSEEK_API_KEY

# 启动开发服务器
npm run dev
# http://localhost:5173
```

**不配置 API Key 也可以体验全部前端功能**（Dashboard、Career、Todo、Knowledge、Growth）。只有 AI Daily Summary 和简历分析需要 Key。

打开应用后，进入 **Settings → 加载演示工作区** 即可体验 Demo Data。

---

## Demo Data & Privacy

本仓库使用 Demo Data，**不包含**：

- 真实求职记录或投递数据
- 私人面试内容
- API Key 或 Token
- 私人 LocalStorage 数据
- 私人联系方式

所有数据均为虚构的示例数据，仅用于展示产品功能。

---

## Project Status

这是一个持续迭代的个人产品项目，当前版本 v1.0.0。

**已实现**：Dashboard、Career Pipeline、Todo、Knowledge、Growth、AI Daily Summary

**设计中**：简历-岗位匹配分析（AI Feature 2A，架构与 Prompt 设计阶段）

---

## License

MIT
