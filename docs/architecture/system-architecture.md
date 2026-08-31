# Growth OS 系统架构

> **最后更新**：2026-08-17  
> **当前版本**：v3.0.0

---

## 1. 架构总览

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React 18 + Vite 6)              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Dashboard   │  │   Career    │  │    Todo     │  ...         │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
├─────────────────────────────────────────────────────────────────┤
│                     State Management                             │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              DataContext (React Context + useReducer)     │    │
│  │  ┌─────────┐ ┌──────────┐ ┌───────────┐ ┌──────────┐  │    │
│  │  │  tasks  │ │ companies│ │interviews │ │  books   │  │    │
│  │  └─────────┘ └──────────┘ └───────────┘ └──────────┘  │    │
│  └─────────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────┤
│                      Persistence                                │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    localStorage (cgos_ 前缀)                │    │
│  │  cgos_tasks / cgos_companies / cgos_interviews / ...       │    │
│  └─────────────────────────────────────────────────────────┘    │
├─────────────────────────────────────────────────────────────────┤
│                       AI Service                                │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  useDailyAI │  buildInputData │  AI Client │  Prompts   │    │
│  └─────────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              DeepSeek V4 Flash (Anthropic-compatible)     │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Frontend Architecture

### 2.1 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 框架 | React 18 | 函数组件 + Hooks |
| 构建 | Vite 6 | 快速开发 |
| 路由 | HashRouter | 适配静态托管 |
| 样式 | Tailwind CSS 3 | 工具类优先 |
| 图标 | Lucide React | 统一线性图标 |

### 2.2 组件结构

```
src/
├── components/
│   ├── Dashboard/
│   │   ├── AIWidget.jsx          # AI Daily Summary 展示
│   │   └── ...
│   ├── career/
│   │   ├── CompanyCard.jsx
│   │   ├── CompanyForm.jsx
│   │   ├── FunnelStats.jsx
│   │   ├── InterviewForm.jsx
│   │   ├── StatusManager.jsx
│   │   └── TagManager.jsx
│   ├── knowledge/
│   │   ├── BookForm.jsx
│   │   ├── InsightForm.jsx
│   │   ├── KnowledgeTagManager.jsx
│   │   ├── PracticeForm.jsx
│   │   └── TypePicker.jsx
│   ├── todo/
│   │   └── TaskDrawer.jsx
│   ├── common/
│   │   ├── CompanySelector.jsx
│   │   └── TagSelector.jsx
│   ├── Sidebar.jsx
│   ├── EmptyState.jsx
│   ├── Modal.jsx
│   └── ScoreBar.jsx
├── pages/
│   ├── Dashboard.jsx
│   ├── CareerHome.jsx
│   ├── CompanyDetail.jsx
│   ├── Todo.jsx
│   ├── Knowledge.jsx
│   ├── Growth.jsx
│   ├── Settings.jsx
│   └── Placeholder.jsx
├── context/
│   └── DataContext.jsx
├── hooks/
│   ├── useActivityLog.js
│   ├── useDailyAI.js
│   └── useDashboardStats.js
├── services/ai/
│   └── client.js
└── utils/
    ├── constants.js
    ├── sampleData.js
    └── storage.js
```

### 2.3 路由结构

| 路径 | 页面 | 说明 |
|---|---|---|
| `/` | Dashboard | 全局概览 + AI Summary |
| `/career` | CareerHome | 岗位看板 |
| `/career/:companyId` | CompanyDetail | 公司详情 |
| `/todo` | Todo | 任务管理 |
| `/knowledge` | Knowledge | 能力中心 |
| `/growth` | Growth | 成长复盘 |
| `/settings` | Settings | 系统配置 |

---

## 3. State Architecture

### 3.1 状态管理

| 层 | 技术 | 文件 | 说明 |
|---|---|---|---|
| Global State | Context + useReducer | `DataContext.jsx` | 全局应用状态 |
| Local State | useState / useRef | 各组件 | 组件内部状态 |
| Derived State | useMemo / useCallback | `useDashboardStats.js` | 计算派生数据 |
| AI State | useState / useCallback | `useDailyAI.js` | AI Summary 状态 |

### 3.2 DataContext 结构

```javascript
{
  settings: { userProfile, careerStartDate, targetPositions, aiApiKey, ... },
  goals: [{ label, system }],           // 独立 State
  skillLibrary: [...SKILL_PRESETS],     // 独立 State
  dailyTemplates: [],                   // Daily Task 模板
  companies: [{ id, name, status, ... }],
  interviews: [{ id, companyId, round, ... }],
  tasks: [{ id, title, completedAt, ... }],
  books: [{ id, title, lastReadAt, ... }],
  practices: [{ id, name, practiceType, ... }],
  insights: [{ id, title, ... }],
  reviews: [{ id, date, ... }],
  activities: [{ id, type, ... }],
  tags: DEFAULT_TAGS,
  knowledgeTags: DEFAULT_KNOWLEDGE_TAGS,
}
```

### 3.3 Reducer Actions

| Action | 说明 |
|---|---|
| `ADD_TASK` / `UPDATE_TASK` / `DELETE_TASK` | 任务 CRUD |
| `ADD_COMPANY` / `UPDATE_COMPANY` / `DELETE_COMPANY` | 公司 CRUD |
| `ADD_INTERVIEW` / `UPDATE_INTERVIEW` / `DELETE_INTERVIEW` | 面试 CRUD |
| `ADD_BOOK` / `UPDATE_BOOK` / `DELETE_BOOK` | 阅读 CRUD |
| `ADD_PRACTICE` / `UPDATE_PRACTICE` / `DELETE_PRACTICE` | 实践 CRUD |
| `ADD_INSIGHT` / `UPDATE_INSIGHT` / `DELETE_INSIGHT` | 洞察 CRUD |
| `UPDATE_SETTINGS` | 更新配置 |
| `ADD_TAG` / `UPDATE_TAG` / `DELETE_TAG` | 标签管理 |
| `CLEAR_ALL_DATA` | 清空所有数据 |
| `LOAD_DEMO_WORKSPACE` | 加载演示数据 |

---

## 4. Data Architecture

详见：[data-model.md](./data-model.md)

---

## 5. Persistence Architecture

### 5.1 localStorage 封装

| 文件 | 职责 |
|---|---|
| `storage.js` | `storage.get(key)` / `storage.set(key, value)` / `storage.remove(key)` |

### 5.2 存储 Key

| Key | 用途 | 实体 |
|---|---|---|
| `cgos_tasks` | 任务 | Task[] |
| `cgos_companies` | 公司/岗位 | Company[] |
| `cgos_interviews` | 面试 | Interview[] |
| `cgos_books` | 阅读 | Book[] |
| `cgos_practices` | 实践 | Practice[] |
| `cgos_insights` | 洞察 | Insight[] |
| `cgos_reviews` | 复盘 | Review[] |
| `cgos_activities` | 活动 | Activity[] |
| `cgos_settings` | 设置 | Settings |
| `cgos_goals` | 求职目标 | Goal[] |
| `cgos_skillLibrary` | 能力标签 | Skill[] |
| `cgos_tags` | 标签 | Tag[] |
| `cgos_knowledgeTags` | 知识标签 | KnowledgeTag[] |
| `cgos_dailyAISummaries` | AI Summary | DailyAISummary[] |

### 5.3 数据迁移

| 机制 | 说明 |
|---|---|
| `loadState()` | 启动时读取 localStorage，执行迁移 |
| `migrateCompany()` | 公司数据结构升级 |
| `migrateTaskShape()` | 任务数据结构升级 |
| `migrateBookShape()` | 阅读数据结构升级 |
| `migratePracticeShape()` | 实践数据结构升级 |

---

## 6. Planned Architecture Evolution

> **状态说明**：本节记录 Feature 2A 驱动的已规划架构演进。所有 PLANNED 项尚未实现。

### 6.1 AI Security Boundary (Phase 0) — 已实现

| 维度 | 当前状态 (CURRENT) |
|---|---|
| API Key 存储 | 仅服务端环境变量 `process.env.DEEPSEEK_API_KEY` |
| API 调用路径 | Browser → Server-side boundary（`api/ai/daily-summary.js`）→ DeepSeek |
| 安全状态 | ✅ 安全 — Key 不暴露于 browser |

> Phase 0 已落地：DeepSeek Key 只在服务端，浏览器经相对路径 `/api/ai/daily-summary` 调用。

### 6.2 Feature 2A AI Service Evolution (Later Phases)

Feature 2A 后续 Phase 计划引入：

| 能力 | 状态 | 说明 |
|---|---|---|
| Feature-specific AI task orchestration | PLANNED | Job Analyzer / Matcher / Optimizer / Evaluator 分离 |
| Context Builder | PLANNED | 两阶段 Context 构建（base + requirement-aware） |
| Structured AI outputs | PLANNED | 机器可验证的 JSON Schema |
| Conditional evaluation | PLANNED | 高风险对象触发 Semantic Evaluation |
| Task-level cache | PLANNED | 基于 fingerprint 的缓存复用 |

> **详细设计**：见 `docs/ai-features/feature-02-resume-job/ai-design.md`

### 6.3 Product / IA Evolution (Feature 2A)

#### Resume as Top-level Domain

Resume / 简历是 Growth OS 的**独立长期 Career Asset Domain**。

| 维度 | 说明 |
|---|---|
| **独立性** | 生命周期独立于 Position，用户可脱离具体 Position 单独维护 |
| **复用性** | Master Resume 跨 Position 复用 |
| **版本管理** | Targeted ResumeVersion 与 Position 关联但不属于 Position 本身 |
| **状态** | **PLANNED — Feature 2A Phase 1** |

Conceptual IA：

```
Growth OS
├── Dashboard
├── Career（Opportunity Management）
├── Resume（Career Asset Domain）    ← TOP-LEVEL — PLANNED
├── Todo
├── Knowledge
├── Growth
└── Settings
```

#### Feature 2A as Cross-domain Workflow

Feature 2A **不是**一级 Domain，**不是** Sidebar module。

它是连接 Position / JD + ResumeVersion 的 **Cross-domain Workflow**。

两个入口最终进入**同一个** Feature 2A Analysis Workspace：

| Entry | Flow |
|---|---|
| **Primary** | Career → Position Detail → CTA → select ResumeVersion → Analysis Workspace |
| **Secondary** | Resume → ResumeVersion → Analyze for Position → select Position / Target Role → Analysis Workspace |

#### Position Detail Integration

Position Detail 当前已有 7 Tabs。Feature 2A **不新增第 8 个 Tab**，不嵌入现有 Tab。

采用 **CTA → Independent Workspace** 模式。

#### Deferred Decisions

| 决策 | 状态 |
|---|---|
| Feature 2A Workspace final route string | Phase 2 冻结 |
| Resume page internal UI structure | Phase 1 冻结 |
| Sidebar icon | Phase 1 确定 |
| Exact CTA wording | 对应 UI Phase 确定 |

### 6.4 Persistence Extension (Future)

Feature 2A 将扩展现有持久化模型：

| 对象 | 状态 | Phase |
|---|---|---|
| Resume / ResumeVersion | PLANNED | Phase 1 |
| CandidateFact | PLANNED | Phase 3 |
| AnalysisSnapshot | PLANNED | Phase 2 |

> **注意**：具体 schema 在对应 implementation Phase 冻结。本文档不预定义字段。

### 6.4 AnalysisBasis — Transient Input Contract

> **状态**: F2A-U4 已实现。AnalysisBasis 是瞬态输入契约，不持久化。

AnalysisBasis 是 Feature 2A 分析的基础输入，在用户确认分析前构建。它不是持久化领域实体。

```
AnalysisBasis = {
  positionId,        // = company.id (temporary compatibility mapping)
  resumeVersionId,   // exact immutable ResumeVersion
  jdRaw,             // exact JD text confirmed for this analysis
}
```

**生命周期：**

```
AnalysisBasis (transient)
  → AI execution (future)
  → AnalysisSnapshot (persisted immutable record)
```

**重要：**

- AnalysisBasis 不加入 DataContext
- AnalysisBasis 不持久化到 localStorage
- AnalysisBasis 通过 `navigation.state` 或 URL search params 传递
- 刷新后 AnalysisBasis 丢失是预期行为（用户重新进入）

### 6.5 Position Identifier — Temporary Compatibility Mapping

> **状态**: P2 Architecture Debt

当前 `AnalysisBasis.positionId` 使用 `company.id` 作为临时兼容映射。

| 当前 | 未来目标 |
|---|---|
| `positionId = company.id` | `positionId = Position/JobOpportunity.id` |
| Career 记录包含 Company + Position 数据 | 独立 Company / Position / Application 实体 |

**当前可接受的原因：**

- `company.id` 已唯一标识 Career job/opportunity record
- 所有需要的数据（jdRaw, position, name）可通过 `company.id` 访问
- 无需引入新实体即可实现 Feature 2A

**未来迁移方向：**

```
Company
  → Position / JobOpportunity
    → Application
      → Interview
```

**迁移影响：**

- `AnalysisBasis.positionId` 需要从 `company.id` 迁移到 `Position.id`
- `AnalysisSnapshot` 中的 `positionId` 引用需要更新
- 这是 P2 Architecture Debt，不阻塞当前开发

### 6.6 Current vs Planned 总结

| 层 | 当前状态 | Feature 2A 目标 |
|---|---|---|
| Frontend | ✅ React + Vite | ✅ 保持不变 |
| State Management | ✅ Context + useReducer | ✅ 保持不变 |
| Persistence | ✅ localStorage | ⚠️ 扩展新对象 |
| AI Client | ✅ Server-side boundary（`api/ai/daily-summary.js`） | ✅ 保持不变 |
| AI Task Layer | ❌ 不存在 | PLANNED — Feature 2A 引入 |

---

## 7. AI Architecture

详见：[ai-architecture.md](./ai-architecture.md)

---

## 8. 设计决策

| 决策 | 说明 |
|---|---|
| 纯前端 | 无后端，降低 MVP 复杂度 |
| localStorage | 简单持久化，未来可迁移到后端 |
| Context + useReducer | 轻量状态管理，无需 Redux |
| HashRouter | 适配静态托管场景 |
| 单 AI Client | 封装 DeepSeek，未来可切换 |
| Server-side AI boundary | ✅ 已实现 — DeepSeek Secret 仅在服务端 |

---

*产品文档见 `product/`，AI Feature 文档见 `ai-features/`。*
