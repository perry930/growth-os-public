# AI Daily Summary — Product Design & Optimization

> 本文档描述 Career Growth OS 中 AI Daily Summary 的产品设计框架和一次真实的优化过程。

---

## 1. Problem

AI 总结类产品容易陷入以下问题：

- **泛泛而谈**：输出"继续努力""保持学习"等空话
- **重复事实**：只是把输入数据重新排列，没有判断
- **缺乏专业判断**：无法识别求职阶段、诊断真正问题
- **Next Action 不可执行**：建议停留在"多投简历"层面

本项目的目标：**让 AI 输出达到求职顾问的专业程度**——用户看完就知道自己处于什么状态、最该解决什么、今天第一步做什么。

---

## 2. Feature Framework

AI 不只是调用模型，而是采用完整的产品设计框架：

```
Input → Context → Workflow/Tool → Model → Output → Evaluation → Feedback → Optimization
```

每一层都有明确的设计和验证方法。

---

## 3. Input & Context

### 数据分层

```
Raw Data（用户真实行为）
    ↓
Derived Data（系统计算）
    ↓
Prompt Input（传给模型）
```

### Raw Data 来源

| 数据源 | 说明 |
|---|---|
| 任务 | 用户 Todo 任务（含完成时间、关联岗位） |
| 公司 | 岗位信息（含投递日期、状态变更） |
| 面试 | 面试记录（含轮次、日期） |
| 书籍 | 阅读记录（含时长） |
| 实践 | 产品分析实践 |
| 洞察 | 行业洞察 |
| 复盘 | 每日复盘 |
| 活动 | 活动日志 |

### Derived Data（系统计算后传给模型）

| 字段 | 计算逻辑 |
|---|---|
| tasksCompleted | 昨日完成的任务 |
| tasksPending | 昨日到期的未完成任务 |
| tasksOverdue | 逾期任务 |
| newApplications | 昨日新增投递数 |
| companiesUpdated | 昨日更新的公司 |
| interviewCount | 昨日面试数 |
| booksRead | 昨日阅读记录 |
| practicesAdded | 昨日新增实践 |
| insightsAdded | 昨日新增洞察 |
| hasReview | 昨日是否有复盘 |
| activeCompanies | 活跃岗位数 |
| targetPositions | 目标岗位方向 |

### 设计原则

> **AI 的输入必须来自结构化真实行为数据，而非纯聊天上下文。**

原因：
1. 结构化数据让"事实 vs 判断"有明确边界
2. 可以验证 AI 输出的事实准确性
3. 避免 AI 编造用户没有提供的信息

---

## 4. Workflow

```
用户产生求职行为
    ↓
Growth OS 持久化到 localStorage
    ↓
useDailyAI Hook 触发
    ↓
是否存在历史 Summary？
    ├── Yes, fingerprint 匹配 → 直接展示缓存
    └── No → buildInputData 获取昨日数据
         ↓
    数据是否充足？
        ├── No → 展示 insufficient_data
        └── Yes → 服务端构建 Prompt
             ↓
         服务端调用 DeepSeek
             ↓
         模型按判断框架推理
             ↓
         生成 JSON
             ↓
         服务端校验 + 保存
             ↓
         AIWidget 前端展示
```

---

## 5. Model

| 配置项 | 值 | 说明 |
|---|---|---|
| Provider | DeepSeek | 通过 Anthropic-compatible API 调用 |
| Model | DeepSeek V4 Flash | 当前使用模型 |
| Thinking | disabled | 关闭 thinking 模式（详见优化案例） |
| Max Tokens | 1024 | 输出上限 |

**重要原则**：模型不是系统事实来源。事实来自应用数据，模型负责解释和决策。

---

## 6. Output

### JSON Schema

```json
{
  "summary": "string",
  "highlight": "string",
  "issue": "string",
  "nextAction": "string"
}
```

### Decision Chain

四个字段不是四段重复总结，而是一条 Decision Chain：

```
事实（summary）
  → 价值判断（highlight）
    → 问题判断（issue）
      → 行动建议（nextAction）
```

| 字段 | 回答 | 结构 |
|---|---|---|
| summary | 昨天发生了什么？现在处于什么阶段？ | 最重要事实 + 阶段判断 + 一句话结论 |
| highlight | 昨天最值得注意的一个事实是什么？ | 具体进展 + 为什么有价值 |
| issue | 现在最需要解决的一个问题是什么？ | 只诊断一个问题；无问题则明确说明 |
| nextAction | 今天第一优先级做什么？为什么？ | 为什么现在做 + 做什么 + 怎么做 + 完成标准 |

---

## 7. Evaluation

### 评价维度

| 维度 | 验证目标 |
|---|---|
| 事实准确性 | AI 正确统计任务/公司/投递/逾期数量 |
| 无证据推断 | 不编造数量、约束、目标 |
| 场景判断 | 识别面试密集期、阶段转换 |
| 降级行为 | 无面试时不提及面试 |
| 边界控制 | 单日 Context 不编造多日模式 |
| 输出稳定性 | JSON 可解析、无截断 |

### Evaluation 结果

- **11 项标准测试 + 5 场景压力测试，全部 PASS**
- 覆盖：事实准确性、场景判断、边界控制、文案质量
- 每个 Evaluation 有明确 Input、Expected Output、Actual Output、PASS/FAIL

详见：[evaluation.md](ai-features/feature-01-daily-summary/evaluation.md)

---

## 8. Optimization Case（2026-08-20）

### 8.1 发现问题

业务质量评估发现 AI "求职专家程度不足"——输出停留在表面描述，缺乏专业判断。

### 8.2 追踪调用链

追踪线上调用链后发现：

- **服务端 Prompt**（`api/ai/daily-summary.js`）与**前端设计 Prompt**（`src/services/ai/prompts.js`）存在漂移
- **线上实际生效的是服务端简化版，前端丰富版从未被调用**

### 8.3 A/B Evaluation

固定 5 个业务场景，对比 OLD vs NEW Prompt：

- 新版（丰富服务端 Prompt）专家度明显提升
- 阶段判断更准确
- nextAction 落到"动作 + 对象 + 方法"（复盘清单、匹配度分析、建岗位池）

### 8.4 发现截断

新版出现 `max_tokens=1024` 截断：多场景返回空 text、JSON 解析失败。

加入"输出收敛"Prompt 规则**未解决**截断。

### 8.5 根因定位

通过 `stop_reason: max_tokens` 与 `content` 结构定位：

> 模型把全部 1024 个 output token 消耗在**隐藏思考（hidden thinking）**上，text block 为空。

### 8.6 修复

补 `thinking:{type:'disabled'}` 后：

- 5/5 场景有 text
- output token 从 1024 降至约 **104–161**

### 8.7 新问题：JSON 格式抖动

之后又发现偶发"字段内 ASCII 双引号"导致 JSON 非法（非截断，属模型格式化抖动）。

### 8.8 最终方案

- **Prompt 预防**：SYSTEM_PROMPT 增加"JSON 字段值内避免 ASCII 双引号，用中文引号「」/『』"
- **代码兜底**：服务端 `JSON.parse` 校验 + 最多一次自动重试；两次均失败返回 `success:false`

### 8.9 最终结果

- 5 个业务场景 + 2 个格式压力场景：**7/7 首次 JSON 成功、0 截断、0 实际 retry**
- output token 约 **105–146**
- 判断质量保持：识别"面试未复盘"、不武断评价"执行力不足"、给投递后步骤、建岗位池不编投递数、处理逾期/紧急

---

## 9. What I Learned

从 AI Product Manager 角度：

1. **Prompt 只是 AI 系统的一层**：完整的 AI 产品需要 Input、Context、Output、Evaluation、Feedback 全链路设计
2. **必须验证真实线上调用链**：设计稿和线上实际生效的可能不是同一个 Prompt
3. **Evaluation 必须可重复**：固定测试场景、固定 Input，才能对比不同版本
4. **token / stop_reason 属于产品可靠性问题**：模型参数配置（如 thinking）直接影响产品可用性
5. **Prompt 负责提高成功概率，代码负责兜底**：结构化输出的最终保障来自服务端校验/重试，而非仅靠 Prompt
