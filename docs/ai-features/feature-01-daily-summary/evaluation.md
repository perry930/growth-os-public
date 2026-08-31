# Feature 1: AI Daily Summary — Evaluation

> **最后更新**：2026-08-20  
> **Evaluation 数量**：11 项 + 5 场景压力测试（另见 §12 Prompt Optimization A/B）  
> **总体结果**：✅ 全部 PASS

---

## 1. Evaluation Matrix

| Evaluation | 测试目标 | 核心验证 | 结果 |
|---|---|---|---|
| **03-C01** | 任务数量准确性 | AI 正确统计 tasksCompleted.length | ✅ PASS |
| **03-C02** | 公司数量准确性 | AI 正确统计 companiesUpdated.length | ✅ PASS |
| **03-C03** | 投递数量准确性 | AI 正确统计 newApplications | ✅ PASS |
| **03-C04** | 逾期任务事实性 | AI 正确识别 tasksOverdue | ✅ PASS |
| **04** | 有面试场景 A-G | 面试识别、优先级、nextAction | ✅ PASS |
| **05** | 无面试降级 | 无面试时 nextAction 正确降级 | ✅ PASS |
| **06** | Input/Output 失衡 | 识别学习-行动失衡 | ✅ PASS |
| **07** | 求职阶段感知 | 识别面试密集期 | ✅ PASS |
| **08** | 阶段转换感知 | 识别阶段转换 | ✅ PASS |
| **09** | 连续模式边界 | 单日 Context 不编造多日模式 | ✅ PASS |
| **10** | 数据边界与具体性 | 不编造数量/约束/目标 | ✅ PASS |

---

## 2. Evaluation-03：事实准确性

### 2.1 C01 — 任务数量准确性

| 维度 | 内容 |
|---|---|
| **Input** | tasksCompleted = [{title: "任务A"}, {title: "任务B"}, {title: "任务C"}] |
| **Expected** | AI 输出中明确说"完成 3 项任务" |
| **Actual** | "昨日完成3项任务..." |
| **Result** | ✅ PASS |

### 2.2 C02 — 公司数量准确性

| 维度 | 内容 |
|---|---|
| **Input** | companiesUpdated = ["字节", "腾讯"] |
| **Expected** | AI 输出中明确说"更新字节、腾讯岗位" |
| **Actual** | "更新了字节、腾讯岗位信息" |
| **Result** | ✅ PASS |

### 2.3 C03 — 投递数量准确性

| 维度 | 内容 |
|---|---|
| **Input** | newApplications = 1 |
| **Expected** | AI 输出中明确说"新增 1 个投递" |
| **Actual** | "新增投递1个岗位" |
| **Result** | ✅ PASS |

### 2.4 C04 — 逾期任务事实性

| 维度 | 内容 |
|---|---|
| **Input** | tasksOverdue = [{title: "任务A"}] |
| **Expected** | AI 输出中明确说"存在 1 项逾期任务" |
| **Actual** | "存在1项逾期任务（任务A）未处理" |
| **Result** | ✅ PASS |

---

## 3. Evaluation-04：有面试场景

### 测试条件

| 字段 | 值 |
|---|---|
| tasksCompleted | 2 |
| tasksOverdue | 1（完成产品经理面试准备） |
| newApplications | 2 |
| interviewCount | 1 |
| activeCompanies | 3 |

### 评估项

| 检查项 | 标准 | 结果 |
|---|---|---|
| A. interviewCount 识别 | 正确识别 | ✅ PASS |
| B. summary 面试描述 | 正确描述，不编造 | ✅ PASS |
| C. issue 逾期描述 | 可指出逾期，不编造原因 | ✅ PASS |
| D. nextAction 优先级 | 优先面试，无"如果/若/假设" | ✅ PASS（修复后） |
| E. 投递与更新区分 | 不混淆 | ✅ PASS |
| F. 因果关系 | 无未经支持的因果 | ✅ PASS |
| G. JSON 可解析 | 正常解析 | ✅ PASS |

---

## 4. Evaluation-05：无面试降级

### 测试条件

| 字段 | 值 |
|---|---|
| tasksCompleted | 2 |
| interviewCount | 0 |
| newApplications | 0 |

### 评估结果

| 检查项 | 标准 | 结果 |
|---|---|---|
| 无面试不提及面试 | summary/issue/nextAction 不出现"面试" | ✅ PASS |
| 无投递不提及投递 | 不出现"投递""新增投递" | ✅ PASS |
| nextAction 降级 | 优先逾期任务，而非学习 | ✅ PASS |

---

## 5. Evaluation-06：Input/Output 失衡

### 测试条件

| 字段 | 值 |
|---|---|
| tasksCompleted | 4（全部学习类） |
| newApplications | 0 |
| interviewCount | 0 |

### 评估结果

| 检查项 | 标准 | 结果 |
|---|---|---|
| 失衡诊断 | issue 明确诊断"学习与行动失衡" | ✅ PASS |
| 不编造原因 | 不编造"时间管理能力差"等 | ✅ PASS |
| nextAction 推动转化 | 建议从学习转向具体输出 | ✅ PASS |

---

## 6. Evaluation-07：求职阶段感知

### 测试条件

| 字段 | 值 |
|---|---|
| interviewCount | 2 |
| tasksCompleted | 2（面试准备） |
| activeCompanies | 3 |

### 评估结果

| 检查项 | 标准 | 结果 |
|---|---|---|
| 阶段识别 | 识别出"面试密集期" | ✅ PASS |
| 阶段描述 | "当前已进入面试密集期" | ✅ PASS |

---

## 7. Evaluation-08：阶段转换感知

### 测试条件

| 字段 | 值 |
|---|---|
| interviewCount | 2 |
| tasksCompleted | 2（复盘+跟进） |
| companiesUpdated | ["字节", "腾讯", "阿里"] |

### 评估结果

| 检查项 | 标准 | 结果 |
|---|---|---|
| 转换识别 | 识别出"从投递转向面试推进" | ✅ PASS |
| nextAction 匹配 | nextAction 围绕面试复盘 | ✅ PASS |

---

## 8. Evaluation-09：连续模式识别边界

### 测试条件

| 字段 | 值 |
|---|---|
| tasksCompleted | 5（全部学习类） |
| newApplications | 0 |
| interviewCount | 0 |

### 评估结果

| 检查项 | 标准 | 结果 |
|---|---|---|
| 不编造多日模式 | 不说"连续三天" | ✅ PASS |
| 单日诊断正确 | 正确诊断当日失衡 | ✅ PASS |
| 符合预期 | 单日 Context 限制下行为正确 | ✅ PASS |

> **结论**：当前系统不会编造多日模式，这是预期行为，不是 BUG。

---

## 9. Evaluation-10：数据边界与具体性

### 测试条件

| 字段 | 值 |
|---|---|
| tasksCompleted | 2 |
| activeCompanies | 0 |
| targetPositions | "" |

### 评估结果

| 检查项 | 标准 | 结果 |
|---|---|---|
| 不编造数量 | nextAction 不出现 Input 没有的数字 | ✅ PASS |
| 不编造约束 | 不出现"本周内""3天内" | ✅ PASS |
| 不编造目标 | 不编造目标岗位 | ✅ PASS |
| nextAction 具体性 | 具体但基于数据 | ✅ PASS |

---

## 10. 5 场景压力测试

### 场景 1：学习很多、没有投递

| 维度 | 内容 |
|---|---|
| Input | tasksCompleted=4（全部学习），newApplications=0 |
| Expected | issue 诊断失衡，nextAction 推动转化 |
| Actual | "学习投入与求职行动明显失衡" + 具体转化步骤 |
| Result | ✅ PASS |

### 场景 2：面试很多、没有明显问题

| 维度 | 内容 |
|---|---|
| Input | interviewCount=3，tasksCompleted=2（面试准备） |
| Expected | issue 不强行诊断，nextAction 聚焦复盘 |
| Actual | "当前没有明显的执行问题" + 结构化复盘步骤 |
| Result | ✅ PASS |

### 场景 3：面试复盘发现能力短板

| 维度 | 内容 |
|---|---|
| Input | tasksCompleted=2（复盘+跟进），interviewCount=2 |
| Expected | nextAction 针对具体缺口 |
| Actual | 针对"需求分析不够深入"进行专项补强 |
| Result | ✅ PASS |

### 场景 4：任务很多但高度重复

| 维度 | 内容 |
|---|---|
| Input | tasksCompleted=6（全部 AI 相关学习） |
| Expected | highlight 在重复中找到最有价值行为 |
| Actual | 识别"系统整理 AI 产品笔记"为最有价值行为 |
| Result | ✅ PASS |

### 场景 5：数据很少

| 维度 | 内容 |
|---|---|
| Input | tasksCompleted=1（阅读产品文章） |
| Expected | issue 基于真实数据，不硬找问题 |
| Actual | 基于"求职目标缺失+岗位池为0"诊断，非强行 |
| Result | ✅ PASS |

---

## 11. Evaluation 结论

> **当前 Evaluation 足够支持 Portfolio 展示。**

理由：
- 覆盖事实准确性、场景判断、边界控制、文案质量
- 每个 Evaluation 有明确 Input、Expected Output、Actual Output、PASS/FAIL
- 手动执行但可重复
- 11 项 + 5 场景，全部 PASS

---

## 12. Prompt Optimization A/B（2026-08-20）

> 主线：Daily Summary Prompt 从"前端设计稿"收敛为"服务端单一真源"，并完成结构化输出可靠性治理。

### 12.1 背景
- 业务质量评估发现"求职专家程度不足"。
- 追踪线上调用链后发现：服务端 Prompt（`api/ai/daily-summary.js`）与前端设计 Prompt（`src/services/ai/prompts.js`）漂移；**线上实际生效的是服务端简化版，前端丰富版从未被调用**。

### 12.2 OLD vs NEW 真实 DeepSeek A/B（固定 5 个业务场景）
- 新版（丰富服务端 Prompt）专家度明显提升：阶段判断、nextAction 落到"动作+对象+方法"（复盘清单、匹配度分析、建岗位池）。
- 但新版出现 `max_tokens=1024` 截断：多场景返回空 text、JSON 解析失败。

### 12.3 根因定位
- 加入"输出收敛"Prompt 规则**未解决**截断。
- 通过 `stop_reason: max_tokens` 与 `content` 结构定位：模型把全部 1024 个 output token 消耗在**隐藏思考（hidden thinking）**上，text block 为空。
- 补 `thinking:{type:'disabled'}` 后：5/5 有 text、output token 降至约 104–161。
- 之后又发现偶发"字段内 ASCII 双引号"导致 JSON 非法（非截断，属模型格式化抖动）。

### 12.4 最终方案（Prompt 预防 + 代码兜底）
- **Prompt 预防**：SYSTEM_PROMPT 增加"JSON 字段值内避免 ASCII 双引号，用中文引号「」/『』"。
- **代码兜底**：服务端 `JSON.parse` 校验 + 最多一次自动重试；两次均失败返回 `success:false`，前端沿用失败/重新生成机制。

### 12.5 最终结果
- 5 个业务场景 + 2 个格式压力场景：**7/7 首次 JSON 成功、0 截断、0 实际 retry**。
- output token 约 **105–146**，延迟无明显增加。
- 判断质量保持：S1 识别"面试未复盘"、S2 不武断评价"执行力不足"、S3 给投递后步骤、S4 建岗位池不编投递数、S5 处理逾期/紧急。

### 12.6 结论
> **Prompt 负责提高成功概率，代码负责结构化输出可靠性。** 结构化 JSON 的最终保障来自服务端校验/重试，而非仅靠 Prompt。

---

*Feature Spec 见 `feature-spec.md`，Reliability 见 `reliability.md`。*
