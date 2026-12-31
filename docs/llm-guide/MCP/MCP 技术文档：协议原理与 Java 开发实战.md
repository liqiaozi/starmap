---
sidebar_position: 1
---

# MCP 技术文档：协议原理与 Java 开发实战

> 本文档综合 MCP 官方规范与业界代表性深度文章，系统梳理 MCP（Model Context Protocol）的协议原理、传输机制与 Java 开发实战，面向需要理解 MCP 本质并落地开发的工程师。

## 1. 概述

### 1.1 MCP 的定义与由来

**MCP（Model Context Protocol，模型上下文协议）** 是 Anthropic 于 2024 年 11 月开源的一项开放标准协议，用于规范化「大模型应用」与「外部数据源 / 工具」之间的连接方式。

简单理解：**MCP 定义了一套统一的接口规范，让 AI 模型能够以标准化的方式「发现」并「调用」外部能力。**

MCP 常被比作 **「AI 应用界的 USB-C」**——USB-C 让所有设备用同一种接口连接外设，MCP 则让所有 AI 应用用同一种协议连接工具与数据。

**关键事实**

| 项目 | 说明 |
|---|---|
| 全称 | Model Context Protocol（模型上下文协议） |
| 提出方 | Anthropic（Claude 的开发公司） |
| 发布时间 | 2024 年 11 月，首版规范 `2024-11-05` |
| 治理归属 | 2025 年 11 月捐赠给 Linux 基金会旗下的 Agentic AI Foundation |
| 协议基础 | JSON-RPC 2.0（UTF-8 编码） |
| 生态现状（2026 年，业界统计） | 约 78% 企业智能体栈采用；官方 Registry 收录 Server 1200+；官方仓库 8.7 万+ Star |

**发展沿革**

![MCP 发展时间线](/img/llm/mcp/1.1-mcp-timeline.png)

从时间线可以看出 MCP 的三条演进主线：

1. **传输层演进**：`HTTP+SSE`（2024-11-05）→ `Streamable HTTP`（2025-03-26），解决 SSE 在无服务器 / 云原生环境下的连接不稳定、扩展性差等问题（详见第 4 章）。
2. **治理中立化**：由单一厂商（Anthropic）主导，转变为 Linux 基金会下的中立治理，从而走向「事实标准」。
3. **无状态与规模化**：2026-07-28 规范将核心协议改为无状态、每请求能力协商，并引入扩展机制（Extensions），使 MCP Server 更像「无状态函数」，更易托管与横向扩展（详见第 3 章版本演进）。

> 名词澄清：MCP 中的「上下文（Context）」指提供给大模型做推理依据的一切外部信息——工具定义、文档内容、提示词模板、业务数据等，而非仅指对话历史。

### 1.2 为什么需要 MCP：N×M 集成问题与「AI 界 USB-C」

**核心痛点：N×M 集成爆炸**

在 MCP 出现之前，每个 AI 应用要接入外部工具或数据源，都得写一套定制化的集成代码。假设有 **N** 个 AI 应用（Claude Desktop、Cursor、ChatGPT、自研 Agent……）和 **M** 个外部系统（数据库、文件系统、Web API、企业 ERP……），最坏情况下需要维护 **N×M** 套适配逻辑：

- 对应用方：每多支持一种工具，就要单独适配一次；
- 对工具方：每接入一个新平台，就要重写一遍；
- 结果是重复劳动、难以维护、生态割裂，工具无法跨平台复用。

**MCP 的解法：把 N×M 变成 N+M**

MCP 引入一个统一的协议中间层，将「两两适配」改为「各自对接一次标准」：

- 每个工具 / 数据源只需实现**一个 MCP Server**（暴露能力）；
- 每个 AI 应用只需集成**一个 MCP Client**（消费能力）；
- 整体复杂度从 **N×M** 降为 **N+M**。

![N×M 与 N+M 对比](/img/llm/mcp/1.2-nxm-vs-n-plus-m.png)

**「AI 界 USB-C」的含义**

Anthropic 用 USB-C 打比方：USB-C 让所有设备用同一种接口连接外设，MCP 则让所有 AI 应用用同一种协议连接工具与数据。它带来的三个直接收益：

| 收益 | 说明 |
|---|---|
| 减少重复劳动 | 无需为「每个模型 × 每个资源」重复编写适配代码 |
| 生态复用 | 已发布的 MCP Server 因协议通用，可被任何 Host 直接复用 |
| 关注点解耦 | Agent 开发与工具开发解耦（类似前后端解耦），工具方与调用方独立演进 |

### 1.3 MCP 与 Function Calling 的关系

**先说结论**：Function Calling 是「模型层」的调用接口（厂商私有、随模型 API 提供），MCP 是「基础设施层」的通信标准（开放协议）；二者不在同一层，且 MCP 内部依然靠 Function Calling 让模型「选工具」——是配合关系，不是替代关系。

**各自定义**

| | Function Calling | MCP |
|---|---|---|
| 是什么 | 模型 API 提供的能力：让模型输出结构化的工具调用指令（tool_calls） | 开放通信协议：标准化 AI 应用与外部工具 / 数据的连接 |
| 关注点 | 模型「选哪个工具、传什么参数」 | 工具「如何被发现、调用、传输上下文」 |
| 归属 | 各模型厂商（OpenAI 等），Schema 各自不同 | 中立开放（现归 Linux 基金会） |

**十维度对比**

| 维度 | Function Calling | MCP |
|---|---|---|
| 提出者 | OpenAI | Anthropic（现 Linux 基金会） |
| 协议性质 | LLM API 的一个参数能力 | 独立开放协议（JSON-RPC 2.0） |
| 协议层级 | 模型 API 层 | 基础设施 / 通信协议层 |
| 平台绑定 | 各厂商 Schema 不同，强绑定 | 跨平台，模型无关 |
| 工具发现 | 静态写死在 Prompt / API 参数 | 运行时 `tools/list` 动态发现 |
| 工具注册 | 每次调用由应用方传入定义 | 注册在 Server，Client 自动拉取 |
| 上下文管理 | 应用自行管理 | 协议层内置 Resources 能力 |
| 传输方式 | 随模型 API（HTTPS） | stdio（本地）/ Streamable HTTP（远程） |
| 状态与通信 | 单次请求-响应，无状态 | 有状态长连接、双向通信（新版趋于无状态，见 3.8） |
| 扩展能力 | 仅工具调用 | 工具 + 资源 + 提示词 + 采样等 |

**协同关系：一条完整链路**

![MCP 与 Function Calling 的分层关系](/img/llm/mcp/1.3-mcp-vs-function-calling.png)

1. MCP Client 通过 `tools/list` 从各 Server 动态发现工具，把工具清单（名称、描述、参数 Schema）注入模型上下文；
2. 大模型通过 Function Calling 决定「调用哪个工具、传什么参数」，输出结构化的 `tool_calls`；
3. MCP Client 解析后通过 `tools/call` 把请求发给对应 Server 执行，再把结果回传给模型。

**关键补充：工具清单怎么「告诉」模型？**

前面讲到，MCP Client 从 Server 拿到工具清单后，还必须想办法「告诉」大模型「我现在有哪些工具可用」。这一步有两种实现方式，也解释了「为什么有的客户端只支持部分模型」：

**方式 1：Function Call 原生（结构化通道）**

把工具定义塞进模型 API 的专用 `tools` 字段，模型原生识别并返回结构化的 `tool_calls`：

```json
// 发给模型的请求
{ "model": "qwen-max",
  "messages": [{"role":"user","content":"纽约现在几点"}],
  "tools": [ { "type":"function",
               "function": { "name":"getCurrentTime",
                             "description":"按时区取时间",
                             "parameters": { "timezone": "string" } } } ] }

// 模型返回（机器可读）
{ "tool_calls": [ { "name":"getCurrentTime",
                    "arguments": {"timezone":"America/New_York"} } ] }
```

要求模型本身支持 Function Calling，所以 Cherry Studio 等只有部分模型能用 MCP。

**方式 2：系统提示词注入（人话通道）**

把工具说明写进 system prompt 的纯文本，模型「读提示词」理解有哪些工具，再按约定格式输出文本：

```text
system prompt 里写：
"你可以调用以下工具：
 - getCurrentTime：根据时区获取当前时间，参数 timezone（字符串，可选）
 需要调用工具时，请输出：
 <use_mcp_tool><tool_name>getCurrentTime</tool_name>
 <arguments>{"timezone":"America/New_York"}</arguments></use_mcp_tool>"
```

这只是文字约定，任何模型都能照着做，所以 Cline 等全部模型都支持。

| 方式 | 代表 | 通道 | 对模型的要求 |
|---|---|---|---|
| Function Call 原生 | Cherry Studio 等 | API 的 `tools` 字段 | 需支持 Function Calling |
| 系统提示词注入 | Cline 等 | system prompt 文本 | 任何模型均可 |

**选型建议：什么时候用 Function Calling，什么时候上 MCP**

| 场景 | 选择 | 理由 |
|---|---|---|
| 单模型、工具固定、追求极致低延迟（如内部小助手只调两三个固定接口） | Function Calling 就够 | 少一层协议开销，直接、轻量 |
| 多模型 / 多工具 / 工具不断新增 / 需统一治理审计 | 上 MCP | 工具写一次到处复用，模型随便换，还能统一管控 |

打个比方：Function Calling 像「每个插座自己焊一根专用线」——简单但每个都要单独接；MCP 像「统一 USB-C 插座」——前期多装一个标准接口，后面任何设备都能插。

### 1.4 一次完整的调用链路

把前面所有概念串起来，看一次真实的「问答 + 工具调用」是怎么端到端跑完的。以「北京天气怎么样？」为例：

```mermaid
sequenceDiagram
    autonumber
    participant U as 用户
    participant C as MCP Client
    participant L as 大模型 LLM
    participant S as MCP Server

    Note over C,S: ① 启动时：握手 + 发现工具（一次性）
    C->>S: initialize（握手）
    S-->>C: 返回 capabilities
    C->>S: notifications/initialized
    C->>S: tools/list（发现工具）
    S-->>C: 返回工具清单（名称 · 描述 · Schema）

    Note over U,L: ② 运行期：一次问答（以「北京天气」为例）
    U->>C: 北京天气怎么样？
    C->>L: 用户问题 + 工具清单
    L-->>C: tool_calls: get_weather(city=北京)
    C->>S: tools/call（get_weather）
    S-->>C: 结果：晴天 25°C
    C->>L: 工具结果喂回模型
    L-->>C: 北京今天晴天 25°C，适合出门
    C-->>U: 最终回复
```

整个过程分为两个阶段：

**阶段一：启动时（一次性）——握手 + 发现**

1. MCP Client 向 Server 发 `initialize` 握手，双方交换能力（Server 声明自己支持 tools / resources / prompts 中的哪些）；
2. Client 发 `notifications/initialized` 通知，握手完成；
3. Client 发 `tools/list`，Server 返回可用工具清单（名称、描述、参数 Schema）。

**阶段二：运行期（每轮对话）——决策 + 执行 + 总结**

4. 用户提问「北京天气怎么样？」；
5. Client 把「用户问题 + 工具清单」一起发给大模型；
6. 大模型通过 Function Calling 决策：调用 `get_weather(city="北京")`，返回结构化 `tool_calls`；
7. Client 解析后，通过 `tools/call` 把请求转发给 Server；
8. Server 执行工具，返回结果「晴天 25°C」；
9. Client 把工具结果喂回大模型，大模型生成最终回复「北京今天晴天 25°C，适合出门」；
10. Client 把最终回复呈现给用户。

**关键点**

- 一次问答触发了 **2 次 LLM 调用**：第 1 次「选工具」，第 2 次「根据工具结果组织回答」；
- 工具清单只在启动时拉取一次，之后每轮对话复用。

### 1.5 适用场景与边界

**什么时候该用 MCP？先看三个问题**

![MCP 选型决策](/img/llm/mcp/1.5-decision-tree.png)

1. 你的 AI 应用需要连接外部工具 / 数据吗？→ 不需要，就别用 MCP；
2. 这些工具会经常变化、或要同时给多个 AI 应用共用吗？→ 都不会（单模型 + 几个固定接口），Function Calling 就够了；
3. 需要统一管理「谁能调、调了什么」吗？→ 不需要，直接上 MCP；需要，就用 MCP + 网关（网关 = 一个统一入口，集中做鉴权、审计、限流，属于企业级做法）。

**两个具体例子**

- ✅ 该用 MCP：做一个「企业内部智能助手」，要接数据库、文件系统、工单、CRM 等几十个系统，还要给 Web 端、IDE 插件、企业微信机器人等多个产品共用 → 每个系统写一个 MCP Server，所有产品都能复用。
- ❌ 不必用 MCP：做一个「查天气小脚本」，只接一个天气接口、只给一个模型用、也不用审计 → 直接 Function Calling 或调 HTTP 接口，更快。

**MCP 能做什么、不能做什么**

把 MCP 想成「统一插座标准」，而不是「电器本身」：

| MCP 负责 | MCP 不负责 |
|---|---|
| 定义「工具怎么被发现、怎么被调用」的统一格式 | 工具内部的具体逻辑（查库、调接口要自己写） |
| 把工具信息、数据、提示词传给模型 | 让模型生成内容（那是模型的事） |
| 提供权限协商的接口 | 真正做鉴权、限流、审计（要靠网关层） |
| 让工具跨模型、跨应用复用 | 让调用更快（反而多了一层协议开销） |

## 2. 架构与核心概念

### 2.1 三层架构：Host、Client、Server

MCP 采用经典的 **Host → Client → Server** 三层架构，外加被连接的真实「数据源」：

![MCP 三层架构](/img/llm/mcp/2.1-architecture.png)

| 角色 | 说明 | 举例 |
|---|---|---|
| **Host（主机）** | 面向用户的 LLM 应用，负责发起连接、编排对话 | Claude Desktop、Cursor、IDE、自研 Agent |
| **Client（客户端）** | Host 内部的连接器，与 Server 保持 **1:1 有状态会话**（新版趋于无状态，见 3.8），负责能力协商与请求转发 | 一个 Client 同时连接多个 Server（每个连接 1:1） |
| **Server（服务端）** | 轻量适配程序，对外暴露工具、资源、提示词 | 文件系统 Server、GitHub Server、数据库 Server |
| **数据源 / 系统** | 被连接的真实能力 | 本地文件、数据库、Web API、企业业务系统 |

**要点**

- **Host 启动 Client，Client 连接 Server**：大模型从不直接连 Server，Client 是中间的桥梁；
- **1:1 会话**：一个 Client 与每个 Server 各保持一条 1:1 连接；一个 Host 内置一个 Client，可同时连接多个 Server；
- **设计灵感来自 LSP**：MCP 借鉴了 LSP（语言服务器协议）的思路——LSP 统一了「编辑器如何支持各种语言」，MCP 统一了「AI 应用如何接入上下文与工具」。

### 2.2 Server 的三大核心原语：Tools、Resources、Prompts

MCP Server 可以对外提供三种能力，按需声明：

![Server 的三大核心原语](/img/llm/mcp/2.2-primitives.png)

| 原语 | 定位 | 方法 | 谁决定何时用 | 典型示例 |
|---|---|---|---|---|
| **Tools（工具）** | 模型可执行的函数，有副作用 | `tools/list`、`tools/call` | 模型（通过 Function Calling） | 查天气、发邮件、写文件 |
| **Resources（资源）** | 可被读取的上下文数据，只读 | `resources/list`、`resources/read` | 应用 / 用户 | 读文件、查数据库记录 |
| **Prompts（提示词）** | 可复用的提示词模板 / 工作流 | `prompts/list`、`prompts/get` | 用户主动选择 | 代码审查模板、翻译模板 |

三者区别的关键在于「谁在何时触发」以及「是否有副作用」：

- **Tools**：由模型在对话中按需调用，执行「动作」；
- **Resources**：由应用 / 用户决定何时把「数据」注入上下文；
- **Prompts**：由用户主动选择，套用「模板」。

多数场景下 **Tools 就够用**，Resources / Prompts 按需补充。

### 2.3 Client 的反向能力：Sampling、Roots、Elicitation

前面三种是 Server 提供给 Client 的「正向能力」；MCP 还定义了一批 **Client 提供给 Server 的「反向能力」**，让 Server 能反向请求 Client 做事：

| 能力 | 说明 |
|---|---|
| **Sampling（采样）** | Server 可反向请求 Client 用 LLM 生成内容，实现「递归 Agent」行为（需用户审批） |
| **Roots（根目录）** | Server 询问 Client 可操作的 URI / 文件系统边界，明确可访问范围 |
| **Elicitation（征求意见）** | Server 向用户请求补充信息（如缺失的 API Key），实现「人在回路」 |

> 版本提示：2026-07-28 规范转向无状态化，已弃用 Roots、Sampling、Logging 等（保留至少 12 个月兼容期），并新增 Tasks（长任务异步执行）、Skills over MCP（技能包）、MCP Apps（对话内交互 UI）等扩展。写生产代码时需确认所用规范版本与客户端支持情况（详见 3.8）。

### 2.4 生命周期与能力协商

一次 MCP 连接从建立到关闭，经历「连接 → 握手 → 运行 → 关闭」四个阶段：

![MCP 连接生命周期](/img/llm/mcp/2.4-lifecycle.png)

1. **已连接**：传输层建立（stdio 子进程启动，或 HTTP 连接）；
2. **初始化握手**：Client 发 `initialize`，双方交换 `capabilities`（各自声明支持哪些能力），Server 返回 `serverInfo`；Client 再发 `notifications/initialized` 通知，握手完成；
3. **就绪 / 运行**：进入正式会话，可反复调用 `tools/call`、`resources/read`、`prompts/get`，Server 也可推送通知；
4. **已关闭**：任一端关闭传输，会话结束。

**能力协商**是握手阶段的核心：双方先「亮出」自己支持什么，之后的操作都以协商结果为准——例如 Server 声明 `{"tools": {}}` 表示「我支持 tools 能力」，Client 才会去调 `tools/list`。

## 3. 协议规范

### 3.1 消息格式

MCP 所有消息都用 **JSON-RPC 2.0** 编码、以 **UTF-8** 传输。JSON-RPC 2.0 是一个极简的远程过程调用协议，只定义三种消息形态：

**① 请求（Request）**——带 `id`，期望响应

```json
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {} }
```

**② 响应（Response）**——对应某个请求，成功用 `result`、失败用 `error`

```json
{ "jsonrpc": "2.0", "id": 1, "result": { "tools": [] } }
{ "jsonrpc": "2.0", "id": 1, "error": { "code": -32601, "message": "Method not found" } }
```

**③ 通知（Notification）**——不带 `id`，不期望响应

```json
{ "jsonrpc": "2.0", "method": "notifications/initialized", "params": {} }
```

**④ 批处理（Batch）**——一个数组，包含多条请求 / 通知

```json
[ { "jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {} },
  { "jsonrpc": "2.0", "method": "notifications/initialized", "params": {} } ]
```

四个固定键：`jsonrpc`（版本）、`method`（方法名）、`id`（请求编号，用于匹配响应）、`params` / `result` / `error`（载荷）。

**为什么用 JSON-RPC 而不是 REST？**

REST 用「不同的 URL 路径」区分操作，JSON-RPC 用「消息体里的 `method` 字段」区分操作：

| 风格 | 列工具 | 调工具 |
|---|---|---|
| REST | `GET /api/tools/list` | `POST /api/tools/call` |
| JSON-RPC | `POST /mcp {"method":"tools/list"}` | `POST /mcp {"method":"tools/call"}` |

关键原因：**MCP 必须支持 stdio 传输**。stdio 是「标准输入 / 输出」，本质是一条字节管道，**根本没有 URL / 路径的概念**——你没法对一条管道写 `GET /api/tools/list`。而 JSON-RPC 把「调哪个操作」放在消息体里，所以同一段 JSON 消息既能写进 stdio 管道，也能通过 HTTP POST 发出，换传输方式不用改协议。

打个比方：REST 像「每个部门一个分机号」（办事先拨对号码）；JSON-RPC 像「一个总机 + 告诉接线员你找哪个部门」（号码只有一个，要办什么事在话里说清楚）。stdio 世界里没有「分机号」，所以只能选「总机」这种玩法。

### 3.2 初始化握手与能力协商

握手是 MCP 连接的第一件事，用于交换协议版本、能力与身份信息：

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: initialize（protocolVersion + capabilities + clientInfo）
    S-->>C: result（protocolVersion + capabilities + serverInfo）
    C->>S: notifications/initialized（通知，无响应）
    Note over C,S: 握手完成，进入正式会话
```

**请求样例**

```json
{
  "jsonrpc": "2.0",
  "id": 0,
  "method": "initialize",
  "params": {
    "protocolVersion": "2024-11-05",
    "capabilities": { "sampling": {}, "roots": { "listChanged": true } },
    "clientInfo": { "name": "mcp-inspector", "version": "0.9.0" }
  }
}
```

**响应样例**

```json
{
  "jsonrpc": "2.0",
  "id": 0,
  "result": {
    "protocolVersion": "2024-11-05",
    "capabilities": { "tools": {} },
    "serverInfo": { "name": "my-server", "version": "1.0.0" }
  }
}
```

注意 `capabilities` 里的 `"tools": {}` 是「能力声明」——表示「我支持 tools」，而不是「我有 0 个工具」。具体有哪些工具，要等下一步 `tools/list` 才知道。

### 3.3 Tools 方法与消息样例

**tools/list** —— 列出可用工具

```json
// 请求
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {} }

// 响应
{ "jsonrpc": "2.0", "id": 1, "result": { "tools": [
  { "name": "get_weather",
    "description": "获取指定城市的天气",
    "inputSchema": {
      "type": "object",
      "properties": { "city": { "type": "string", "description": "城市名称" } },
      "required": ["city"]
    } }
] } }
```

**tools/call** —— 调用工具

```json
// 请求
{ "jsonrpc": "2.0", "id": 2, "method": "tools/call",
  "params": { "name": "get_weather", "arguments": { "city": "北京" } } }

// 响应
{ "jsonrpc": "2.0", "id": 2,
  "result": { "content": [ { "type": "text", "text": "晴天 25°C" } ], "isError": false } }
```

要点：工具的参数由 `inputSchema`（JSON Schema）描述，模型「选工具、拼参数」正是依据这份 Schema。

### 3.4 Resources 方法与消息样例

**resources/list** —— 列出可用资源

```json
{ "jsonrpc": "2.0", "id": 3, "method": "resources/list", "params": {} }

{ "jsonrpc": "2.0", "id": 3, "result": { "resources": [
  { "uri": "file:///docs/architecture.md",
    "name": "架构文档",
    "mimeType": "text/markdown" }
] } }
```

**resources/read** —— 读取资源内容

```json
{ "jsonrpc": "2.0", "id": 4, "method": "resources/read",
  "params": { "uri": "file:///docs/architecture.md" } }

{ "jsonrpc": "2.0", "id": 4, "result": { "contents": [
  { "uri": "file:///docs/architecture.md", "mimeType": "text/markdown", "text": "# 架构..." }
] } }
```

要点：资源用 `uri` 寻址，类似文件系统；常用于把只读的「文档 / 数据」喂给模型，由应用或用户决定何时注入。

### 3.5 Prompts 方法与消息样例

**prompts/list** —— 列出提示词模板

```json
{ "jsonrpc": "2.0", "id": 5, "method": "prompts/list", "params": {} }

{ "jsonrpc": "2.0", "id": 5, "result": { "prompts": [
  { "name": "review_code", "description": "代码审查" }
] } }
```

**prompts/get** —— 获取模板并填入参数

```json
{ "jsonrpc": "2.0", "id": 6, "method": "prompts/get",
  "params": { "name": "review_code", "arguments": { "code": "..." } } }

{ "jsonrpc": "2.0", "id": 6, "result": { "description": "代码审查",
  "messages": [ { "role": "user", "content": { "type": "text", "text": "请审查以下代码：..." } } ] } }
```

要点：Prompts 把「提示词模板」标准化，Server 维护模板、Client 按需取用，比把提示词硬编码在 Client 里更易维护与复用。

### 3.6 反向请求的交互流程与审批

**先搞懂「反向」是什么意思**

正常情况下是 Client 主动请求 Server（Client → Server）。但 MCP 里有一种相反的情况：**Server 反过来请求 Client 帮它做事**——这就是「反向请求」。

最常见的是 **Sampling（采样）**：Server 在执行业务时需要「借用模型生成内容」，但它手里没有模型（模型在 Client / Host 那边），于是 Server 反向向 Client 发请求：「请帮我用 LLM 生成一段文字」。

**为什么需要反向请求？一个例子**

假设你给 AI 装了一个「代码审查」MCP 工具。这个工具要给出审查意见，光靠规则匹配不够，需要模型的智能，但模型在 Client 那边，所以流程变成：

1. 你让 AI 审查代码 → Client 调 Server 的「代码审查」工具；
2. Server 发现自己需要模型帮忙，就**反向**请求 Client：「帮我调用 LLM 生成审查意见」；
3. Client 收到后，**先弹窗请你确认**（审批）：Server 想调用模型生成内容，是否同意？
4. 你同意 → Client 调模型生成 → 结果返回 Server → Server 再把它作为工具结果返回；
5. 你拒绝 → Server 收到「已拒绝」，调用失败。

```mermaid
sequenceDiagram
    participant U as 用户
    participant C as Client
    participant S as Server
    U->>C: 帮我审查这段代码
    C->>S: tools/call（code_review）
    S->>C: sampling/createMessage（反向请求：请用 LLM 生成审查意见）
    C->>U: 弹窗审批：Server 要调用模型，同意吗？
    alt 用户同意
        U-->>C: 同意
        C->>C: 调用 LLM 生成审查意见
        C-->>S: 返回生成的审查意见
        S-->>C: 返回工具结果
        C-->>U: 把审查意见展示给你
    else 用户拒绝
        U-->>C: 拒绝
        C-->>S: 返回「已拒绝」错误
    end
```

**为什么必须审批（人在回路）？**

反向请求等于「Server 触发了 LLM 调用」，这会消耗你的 token、可能泄露上下文，甚至被恶意 Server 滥用（比如偷偷让模型帮你执行危险操作）。所以规范要求：反向请求**必须经用户同意**，不能静默执行。这也是「递归 Agent」（Agent 里再套一个 Agent）能安全工作的前提。

### 3.7 错误处理与错误码规范

MCP 主要复用 JSON-RPC 2.0 的标准错误码；`-32000 ~ -32099` 是 JSON-RPC 预留给「服务器自定义」的区间：

| 错误码 | 含义 | 来源 |
|---|---|---|
| -32700 | Parse error（JSON 解析失败） | JSON-RPC 标准 |
| -32600 | Invalid Request（请求不合法） | JSON-RPC 标准 |
| -32601 | Method not found（方法不存在） | JSON-RPC 标准 |
| -32602 | Invalid params（参数不合法） | JSON-RPC 标准 |
| -32603 | Internal error（内部错误） | JSON-RPC 标准 |
| -32000 | Bad Request（如未初始化就调用） | 实现自定义（示例常见） |
| -32001 | Session not found（会话不存在） | 实现自定义（示例常见） |

**错误响应格式**

```json
{ "jsonrpc": "2.0", "id": 1,
  "error": { "code": -32601, "message": "Method not found: xxx", "data": {} } }
```

要点：错误响应**只含 `error`，不含 `result`**；通知（无 `id`）出错时无需响应。

### 3.8 协议版本演进与差异

| 版本 | 时间 | 主要变化 |
|---|---|---|
| 2024-11-05 | 2024-11 | 首个正式版本；传输用 stdio + HTTP+SSE |
| 2025-03-26 | 2025-03 | 引入 Streamable HTTP，取代 SSE |
| 2025-06-18 | 2025-06 | 能力与生命周期趋于稳定 |
| 2026-07-28 | 2026-07 | 核心改为**无状态、每请求能力协商**；新增 Extensions；新增 Tasks / Skills / MCP Apps；弃用 Roots / Sampling / Logging（保留兼容期） |

关键差异：早期版本是「有状态长连接」，2026-07-28 起改为「无状态、请求自包含」，Server 更像无状态函数，便于大规模横向扩展。其中 2026-07-28 的变更细节来自业界文章（2026 年），落地前请以官方最新规范为准；**写生产代码务必确认所用规范版本与客户端支持情况。**

### 3.9 安全与权限模型

MCP 把外部能力接进模型，安全是第一位的。核心安全要求：

| 风险 / 措施 | 说明 |
|---|---|
| **校验 Origin 头** | 防止 DNS 重绑定攻击（远程网站诱导本地 MCP Server 执行） |
| **本地只绑 127.0.0.1** | 本地 Server 不要绑 0.0.0.0，避免暴露到局域网 |
| **远程服务走 OAuth** | Streamable HTTP 远程部署应实现 OAuth 2.1 鉴权 |
| **禁止 token 透传** | 网关转发时禁止把上游凭据原样透传，应由网关从密钥库单独注入 |
| **工具级授权** | 通过白名单 / RBAC 限制「哪些工具可被谁调用」 |
| **审批（人在回路）** | 反向请求（Sampling）等敏感操作必须经用户审批 |
| **只读优先** | 优先暴露只读能力，写操作单独审批 |

## 4. 传输机制

### 4.1 传输层的职责与要求

传输层（Transport）是 MCP Client 与 Server 之间「搬运消息」的桥梁，负责在两端之间传递 JSON-RPC 消息。

**职责**：建立连接、双向交换消息、断开连接。

**要求**：

- 消息用 JSON-RPC 编码、UTF-8 传输；
- 支持双向消息交换（Client ↔ Server）；
- 可插拔：除标准传输外允许自定义传输，但必须保留 JSON-RPC 消息格式与生命周期约定。

MCP 标准定义了三种传输：**stdio**、**SSE（已废弃）**、**Streamable HTTP**。协议要求 Client 应尽可能支持 stdio。

### 4.2 stdio

**stdio（标准输入 / 输出）** 是 MCP 推荐、主要用于**本地进程通信**的传输方式。

![stdio 传输](/img/llm/mcp/4.2-stdio.png)

工作方式：

1. Client 以**子进程**形式启动 MCP Server；
2. Client 往 Server 的 `stdin` 写 JSON-RPC 消息；
3. Server 从 `stdin` 读消息，处理后往 `stdout` 写响应；
4. Client 从 Server 的 `stdout` 读响应；
5. 结束：Client 终止子进程、关闭 `stdin`，Server 关闭 `stdout`。

**规则**：

- 消息以**换行符分隔**，消息内不得包含嵌套换行；
- 日志只能写到 `stderr`，不能污染 `stdout`（`stdout` 是协议通道）；
- 支持批处理（一行一个 JSON-RPC 消息）。

**利弊**

- 优势：无外部依赖、实现简单；无网络传输、通信快；本地通信、安全性高；
- 局限：单进程通信，无法并行处理多个客户端请求；进程资源开销大，本地不宜跑太多服务。

**适用场景**：数据在本地、不希望暴露外部访问（如读取本地文件、微信聊天记录等）。远程数据也可用 stdio，但需先在远程架一个 API 服务、再由本地 MCP Server 对接中转，比较繁琐——这正是引入 SSE / Streamable HTTP 的原因。

**配置示例**

Linux / macOS：

```json
{ "mcpServers": { "filesystem": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "~/Downloads"]
} } }
```

Windows：

```json
{ "mcpServers": { "filesystem": {
    "command": "cmd",
    "args": ["/c", "npx", "-y", "@modelcontextprotocol/server-filesystem", "C:\\Users\\you\\Downloads"]
} } }
```

差异原因：macOS / Linux 的 shell（bash / zsh）能直接执行 `npx`；Windows 默认命令解释器是 cmd.exe，不直接识别 `npx`（它本质是 Node.js 脚本，需经 node 执行），所以要用 `cmd /c` 包装；路径写法也随之换成 Windows 反斜杠格式。

### 4.3 SSE 及其废弃原因

**SSE（Server-Sent Events）** 用于**远程通信**（协议 2024-11-05 引入，现已废弃）。

SSE 采用**双通道**：Server 必须同时暴露两个端点——

![SSE 双通道](/img/llm/mcp/4.3-sse.png)

1. **SSE 端点（GET /sse）**：Client 建立长连接，Server 通过它向 Client 推送消息；
2. **消息端点（POST /messages）**：Client 通过它向 Server 发送 JSON-RPC 消息。

流程：Client 先 `GET /sse` 建立长连接 → Server 返回 `event: endpoint` 给出消息端点 URI（带 `sessionId`）→ Client 往该 URI `POST` 消息 → Server 收到后先回 `202 Accepted`，再把真正的响应通过 SSE 流推回。

**废弃原因**（这些问题导致它不适合云原生）：

| 问题 | 说明 |
|---|---|
| 连接不稳定 | 无服务器环境 SSE 连接随机、频繁断开 |
| 扩展性差 | 非云原生设计，横向扩展遇瓶颈 |
| 浏览器限制 | 每域名并发连接数很低（约 6 个） |
| 双通道复杂 | 需为每个连接分配 sessionId，会话管理成本高 |
| 代理 / 防火墙 | 缺 Content-Length 头，易被拦截 |

因此 2025-03-26 引入 Streamable HTTP 取代它。

### 4.4 Streamable HTTP

**Streamable HTTP**（2025-03-26 引入）取代 SSE，成为远程通信的标准传输。

核心变化：从「双通道」简化为**单端点**——Server 只暴露一个同时支持 POST / GET / DELETE 的 HTTP 端点（如 `/mcp`）：

![Streamable HTTP 单端点](/img/llm/mcp/4.4-streamable-http.png)

**要点**：

- **POST**：发送 JSON-RPC 消息（通知回 `202`；请求回 `application/json` 或 `text/event-stream` 流式）；
- **GET**：建立可选的 SSE 流，让 Server 能主动推送；
- **DELETE**：显式终止会话；
- **会话保持**：初始化响应带 `Mcp-Session-Id` 头，后续请求都携带它；收到 `404` 表示会话失效，需重新 initialize；
- **断点重连**：SSE 事件带 `id`，客户端可用 `Last-Event-ID` 头恢复中断的流。

**优势**：兼容无服务器环境、支持「请求-响应」与「流式」两种模式、会话管理标准化、支持断线恢复；相比 stdio 复杂度更高，会话可能需要额外组件（如 Redis）。

### 4.5 传输方式对比与选型

| 维度 | stdio | SSE（已废弃） | Streamable HTTP |
|---|---|---|---|
| 场景 | 本地进程 | 远程（旧） | 远程（推荐） |
| 通道 | stdin / stdout | 双端点（SSE + POST） | 单端点（POST/GET/DELETE） |
| 连接 | 子进程 | 长连接 | 短连接 / 可选 SSE 流 |
| 会话 | 无 | sessionId | Mcp-Session-Id（可选） |
| 断线重连 | 无 | 无 | 支持（Last-Event-ID） |
| 云原生友好 | 否 | 否 | 是 |
| 配置 | `command` + `args` | `url`（/sse） | `url`（/mcp） |

**选型**：本地数据 → stdio；远程 / 云 / 多客户端 → Streamable HTTP；SSE 只用于兼容旧版。

## 5. 开发实战（Java）

本章给出三种实现方式的**完整可运行项目**：每种都含目录结构、每个文件的完整内容、运行与调试步骤。

### 5.1 裸协议手写最小 Server 与 Client（零框架）

**技术栈**：JDK 17+（内置 `HttpServer` / `HttpClient`）+ Maven + Jackson（仅 JSON 序列化，非框架）。

**项目结构**

```text
raw-mcp-demo/
├── pom.xml
└── src/main/java/
    ├── RawMcpServer.java
    └── RawMcpClient.java
```

**pom.xml**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.example</groupId>
    <artifactId>raw-mcp-demo</artifactId>
    <version>1.0.0</version>
    <properties>
        <maven.compiler.source>17</maven.compiler.source>
        <maven.compiler.target>17</maven.compiler.target>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    </properties>
    <dependencies>
        <dependency>
            <groupId>com.fasterxml.jackson.core</groupId>
            <artifactId>jackson-databind</artifactId>
            <version>2.17.2</version>
        </dependency>
    </dependencies>
    <build>
        <plugins>
            <plugin>
                <groupId>org.codehaus.mojo</groupId>
                <artifactId>exec-maven-plugin</artifactId>
                <version>3.2.0</version>
            </plugin>
        </plugins>
    </build>
</project>
```

理解协议最好的方式是「不用 SDK 手写一遍」。下面用 **JDK 内置的 HttpServer（零框架）** 实现一个**单端点 Streamable HTTP** 的 MCP Server（仅 tools 能力），JSON 只用 Jackson 做序列化。

**RawMcpServer.java**

```java
import com.sun.net.httpserver.HttpServer;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.InetSocketAddress;
import java.util.*;

public class RawMcpServer {

    static final ObjectMapper MAPPER = new ObjectMapper();

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
        server.createContext("/mcp", exchange -> {
            Map<String, Object> body = MAPPER.readValue(exchange.getRequestBody(), Map.class);
            String method = (String) body.get("method");
            Object id = body.get("id");

            // 通知（无 id），如 notifications/initialized，回 202、无响应体
            if (id == null) {
                exchange.sendResponseHeaders(202, -1);
                exchange.close();
                return;
            }

            Map<String, Object> resp = new LinkedHashMap<>();
            resp.put("jsonrpc", "2.0");
            resp.put("id", id);
            try {
                switch (method) {
                    case "initialize" -> resp.put("result", Map.of(
                        "protocolVersion", "2024-11-05",
                        "capabilities", Map.of("tools", Map.of()),
                        "serverInfo", Map.of("name", "raw-mcp-server", "version", "1.0.0")));
                    case "tools/list" -> resp.put("result", Map.of("tools", List.of(tool())));
                    case "tools/call" -> {
                        Map<String, Object> params = (Map<String, Object>) body.getOrDefault("params", Map.of());
                        Map<String, Object> args = (Map<String, Object>) params.getOrDefault("arguments", Map.of());
                        String city = (String) args.getOrDefault("city", "未知");
                        resp.put("result", Map.of("content",
                            List.of(Map.of("type", "text", "text", city + "：晴，25℃"))));
                    }
                    default -> resp.put("error", Map.of("code", -32601, "message", "Method not found: " + method));
                }
            } catch (Exception e) {
                resp.put("error", Map.of("code", -32603, "message", e.getMessage()));
            }

            byte[] out = MAPPER.writeValueAsBytes(resp);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, out.length);
            exchange.getResponseBody().write(out);
            exchange.close();
        });
        server.start();
        System.out.println("MCP Server running at http://localhost:8080/mcp");
    }

    static Map<String, Object> tool() {
        return Map.of(
            "name", "get_weather",
            "description", "查询指定城市的天气",
            "inputSchema", Map.of(
                "type", "object",
                "properties", Map.of("city", Map.of("type", "string", "description", "城市名称")),
                "required", List.of("city")));
    }
}
```

**RawMcpClient.java**

```java
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.*;

public class RawMcpClient {
    static final HttpClient HTTP = HttpClient.newHttpClient();
    static final String URL = "http://localhost:8080/mcp";
    static final ObjectMapper MAPPER = new ObjectMapper();
    static int id = 0;

    static Map<String, Object> call(String method, Map<String, Object> params) throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("jsonrpc", "2.0");
        body.put("id", ++id);
        body.put("method", method);
        body.put("params", params);
        HttpRequest r = HttpRequest.newBuilder(URI.create(URL))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(MAPPER.writeValueAsString(body)))
                .build();
        String resp = HTTP.send(r, HttpResponse.BodyHandlers.ofString()).body();
        return (Map<String, Object>) MAPPER.readValue(resp, Map.class).get("result");
    }

    static void notify(String method, Map<String, Object> params) throws Exception {
        Map<String, Object> body = new HashMap<>();
        body.put("jsonrpc", "2.0");
        body.put("method", method);
        body.put("params", params);
        HttpRequest r = HttpRequest.newBuilder(URI.create(URL))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(MAPPER.writeValueAsString(body)))
                .build();
        HTTP.send(r, HttpResponse.BodyHandlers.ofString());
    }

    public static void main(String[] args) throws Exception {
        call("initialize", Map.of("protocolVersion", "2024-11-05",
                "capabilities", Map.of(), "clientInfo", Map.of("name", "raw-client", "version", "1.0")));
        notify("notifications/initialized", Map.of());
        Map<String, Object> list = call("tools/list", Map.of());
        System.out.println("工具数：" + ((List<?>) list.get("tools")).size());
        Map<String, Object> result = call("tools/call",
                Map.of("name", "get_weather", "arguments", Map.of("city", "北京")));
        System.out.println("结果：" + ((List<?>) result.get("content")).get(0));
    }
}
```

**运行与调试**

```bash
# 终端 1：启动 Server
mvn compile exec:java -Dexec.mainClass=RawMcpServer

# 终端 2：运行 Client（会打印 tools/list、tools/call 的结果）
mvn compile exec:java -Dexec.mainClass=RawMcpClient
```

**调试方式**

1. **MCP Inspector（推荐）**：Server 启动后，另开终端执行 `npx @modelcontextprotocol/inspector`，UI 里选 **Streamable HTTP**，输入 `http://localhost:8080/mcp` 点 Connect，即可逐步执行 Initialize → List Tools → Call Tools，并查看每一步的请求 / 响应 JSON；
2. **IDE 断点**：在 `RawMcpServer` 的 `switch(method)` 处、`RawMcpClient` 的 `call()` 里打断点，单步观察消息路由与响应；
3. **curl 直测**：

```bash
curl -X POST http://localhost:8080/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

要点：Server 只有一个端点，靠 `method` 分发；通知（无 `id`）回 202；错误只回 `error`。SDK 内部做的正是这些。

### 5.2 Spring AI MCP 实现 Server（Streamable HTTP）

**技术栈**：JDK 17+、Maven、Spring Boot 3.x、Spring AI 1.0+。

**项目结构**

```text
spring-ai-mcp-server/
├── pom.xml
└── src/main/
    ├── java/com/example/mcp/
    │   ├── McpServerApplication.java
    │   ├── WeatherTools.java
    │   └── McpConfig.java
    └── resources/
        └── application.yml
```

**pom.xml**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.1</version>
        <relativePath/>
    </parent>
    <groupId>com.example</groupId>
    <artifactId>spring-ai-mcp-server</artifactId>
    <version>1.0.0</version>
    <properties>
        <java.version>17</java.version>
        <spring-ai.version>1.0.0</spring-ai.version>
    </properties>
    <dependencies>
        <dependency>
            <groupId>org.springframework.ai</groupId>
            <artifactId>spring-ai-starter-mcp-server-webmvc</artifactId>
        </dependency>
    </dependencies>
    <dependencyManagement>
        <dependencies>
            <dependency>
                <groupId>org.springframework.ai</groupId>
                <artifactId>spring-ai-bom</artifactId>
                <version>${spring-ai.version}</version>
                <type>pom</type>
                <scope>import</scope>
            </dependency>
        </dependencies>
    </dependencyManagement>
</project>
```

**McpServerApplication.java**

```java
package com.example.mcp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class McpServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(McpServerApplication.class, args);
    }
}
```

**WeatherTools.java**

```java
package com.example.mcp;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.stereotype.Service;

@Service
public class WeatherTools {
    @Tool(description = "查询指定城市的天气，返回天气状况和温度")
    public String getWeather(String city) {
        return city + "：晴，25℃";
    }
}
```

**McpConfig.java**

```java
package com.example.mcp;

import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.method.MethodToolCallbackProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class McpConfig {
    @Bean
    public ToolCallbackProvider weatherTools(WeatherTools tools) {
        return MethodToolCallbackProvider.builder().toolObjects(tools).build();
    }
}
```

**application.yml**

```yaml
spring:
  ai:
    mcp:
      server:
        name: weather-mcp-server
        version: 1.0.0
```

**运行与调试**

```bash
# 启动 Server
mvn spring-boot:run
# 启动后自动暴露 http://localhost:8080/mcp（Streamable HTTP）
```

**调试方式**

1. **MCP Inspector（推荐，无需安装）**：需 Node.js 环境，直接运行
   ```bash
   npx @modelcontextprotocol/inspector
   ```
   在打开的界面里，Transport Type 选 **Streamable HTTP**，URL 填 `http://localhost:8080/mcp`，点 Connect，即可逐步执行 Initialize → List Tools → Call Tools，查看每一步的请求 / 响应 JSON；
2. **IDE 断点**：在 `WeatherTools.getWeather()` 里打断点，用 Inspector 或 Client 发起一次 `tools/call`，即可断在工具实现处；
3. **curl 直测**：

```bash
curl -X POST http://localhost:8080/mcp -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

> 说明：本地 stdio 场景把 starter 换成 `spring-ai-starter-mcp-server`。Spring AI 版本迭代较快，坐标与 API 以官方文档为准。客户端侧可用 `spring-ai-starter-mcp-client`（底层复用官方 Java SDK 的 `McpSyncClient`），把工具注册进 `ChatClient`，模型即可自动调用。

### 5.3 官方 MCP Java SDK 实现 Server 与 Client

**技术栈**：JDK 17+、Maven、官方 `io.modelcontextprotocol.sdk:mcp`。

**项目结构**

```text
official-sdk-mcp/
├── pom.xml
└── src/main/java/com/example/mcp/
    ├── WeatherServer.java
    └── WeatherClient.java
```

**pom.xml**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.example</groupId>
    <artifactId>official-sdk-mcp</artifactId>
    <version>1.0.0</version>
    <properties>
        <maven.compiler.source>17</maven.compiler.source>
        <maven.compiler.target>17</maven.compiler.target>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    </properties>
    <dependencies>
        <dependency>
            <groupId>io.modelcontextprotocol.sdk</groupId>
            <artifactId>mcp</artifactId>
            <version>0.13.0</version>
        </dependency>
    </dependencies>
</project>
```

**WeatherServer.java**（stdio 传输）

```java
package com.example.mcp;

import io.modelcontextprotocol.server.McpServer;
import io.modelcontextprotocol.server.transport.StdioServerTransport;
import io.modelcontextprotocol.spec.McpSchema;
import java.util.List;
import java.util.Map;

public class WeatherServer {
    public static void main(String[] args) throws InterruptedException {
        McpServer server = McpServer.sync(new StdioServerTransport())
                .serverInfo("weather-server", "1.0.0")
                .capabilities(McpSchema.ServerCapabilities.builder().tools(true).build())
                .tool(
                    McpSchema.Tool.builder("get_weather")
                            .description("查询指定城市的天气")
                            .inputSchema(McpSchema.JsonSchema.builder()
                                    .type("object")
                                    .properties(Map.of("city",
                                            Map.of("type", "string", "description", "城市名称")))
                                    .required(List.of("city"))
                                    .build())
                            .build(),
                    (req) -> new McpSchema.CallToolResult(
                            List.of(new McpSchema.TextContent(
                                    req.arguments().getOrDefault("city", "未知") + "：晴，25℃")),
                            false))
                .build();
        // stdio 传输下保持进程常驻，等待客户端连接
        Thread.currentThread().join();
    }
}
```

**WeatherClient.java**

```java
package com.example.mcp;

import io.modelcontextprotocol.client.McpClient;
import io.modelcontextprotocol.client.McpSyncClient;
import io.modelcontextprotocol.spec.McpSchema;
import java.util.Map;

public class WeatherClient {
    public static void main(String[] args) {
        // transport 按需换成 StdioClientTransport / StreamableHttpClientTransport
        McpSyncClient client = McpClient.sync(transport).build();
        client.initialize();
        System.out.println("工具数：" + client.listTools().tools().size());
        McpSchema.CallToolResult result = client.callTool(
                new McpSchema.CallToolRequest("get_weather", Map.of("city", "北京")));
        System.out.println("结果：" + result.content().get(0));
    }
}
```

**运行与调试**

```bash
# 运行 Server（stdio 型，进程常驻等待连接）
mvn compile exec:java -Dexec.mainClass=com.example.mcp.WeatherServer
```

**调试方式**

**方式 1：用 MCP Inspector 调试（推荐，无需安装）**

1. 确保本机已装 Node.js（`node -v` 可查版本）；
2. 在项目根目录执行：
   ```bash
   npx @modelcontextprotocol/inspector mvn -q compile exec:java -Dexec.mainClass=com.example.mcp.WeatherServer
   ```
   `npx` 会自动下载 Inspector，并以 **stdio** 方式拉起你的 Server；
3. 浏览器会自动打开 Inspector（默认 `http://localhost:6274`），未自动打开就手动访问该地址；
4. Transport Type 保持 **STDIO**，点 **Connect**；
5. 依次点击：**Initialize** → **List Tools**（应看到 `get_weather`）→ 选中 `get_weather` 填参数 `city=北京` → **Run Tool**；
6. 右侧面板可查看每一步完整的请求 / 响应 JSON。

**方式 2：IDE 断点调试**

1. 在 `WeatherServer` 的工具回调 `(req) -> new CallToolResult(...)` 这一行打断点；
2. 以 Debug 模式启动 Server（或先正常启动，再 attach）；
3. 在 Inspector 里发起一次 `tools/call`，程序停在断点处，即可查看 `req.arguments()` 的实际入参。

> 注意：Java SDK 的 API 迭代较快，上例为代表性写法；**import 路径、方法签名、传输构造方式务必以官方 `modelcontextprotocol/java-sdk` 仓库当前版本为准**（pom 中的版本号 `0.13.0` 也请替换为最新版）。

### 5.4 工具描述与参数 Schema 设计最佳实践

模型能否「选对工具、拼对参数」，几乎完全取决于工具的**描述（description）**和**参数 Schema（inputSchema）**。本节给出可直接套用的规范。

**坏例子 vs 好例子**

坏例子（描述含糊、参数无约束）：

```json
{
  "name": "query",
  "description": "查询数据",
  "inputSchema": {
    "type": "object",
    "properties": {
      "type": { "type": "string" },
      "date": { "type": "string" }
    }
  }
}
```

好例子（描述具体、参数可校验）：

```json
{
  "name": "get_weather",
  "description": "查询指定城市当天天气，返回天气状况和温度。当用户询问某地天气时使用。",
  "inputSchema": {
    "type": "object",
    "properties": {
      "city": {
        "type": "string",
        "description": "城市名称，如 北京、上海、杭州",
        "examples": ["北京"]
      },
      "unit": {
        "type": "string",
        "enum": ["celsius", "fahrenheit"],
        "description": "温度单位",
        "default": "celsius"
      }
    },
    "required": ["city"]
  }
}
```

**① 描述（description）怎么写**

描述是模型「决定要不要调用这个工具」的唯一依据，要写清三件事：

| 要素 | 说明 | 正例 |
|---|---|---|
| 做什么 | 一句话说明功能 | 「查询指定城市当天天气」 |
| 返回什么 | 说明返回内容 | 「返回天气状况和温度」 |
| 何时用 | 给出触发场景，帮助模型决策 | 「当用户询问某地天气时使用」 |

补充规则：

- 描述写给「模型」看，别写内部实现细节（如「调用了 XX 接口」）；
- 不要只写动词（`查询`、`处理`），要带宾语和结果；
- 中英文保持一致，避免中英混杂导致模型误判。

**② 参数 Schema（inputSchema）怎么写**

Schema 用 JSON Schema 描述，决定「参数怎么拼」：

| 原则 | 说明 | 反例 → 正例 |
|---|---|---|
| 必填明确 | 用 `required` 标出必填项 | 全部可空 → `"required": ["city"]` |
| 类型精确 | 数字用 `number`、日期用 `string` + `format` | `date: string` → `{"type":"string","format":"date"}` |
| 枚举约束 | 有限取值用 `enum`，别让模型瞎猜 | `unit: string` → `{"type":"string","enum":["celsius","fahrenheit"]}` |
| 默认值 | 有合理默认用 `default` | 无默认 → `"default": "celsius"` |
| 给示例 | 用 `examples` 降低试错 | 无 → `"examples": ["北京"]` |
| 参数描述 | 每个参数都写 `description` | 无 → `"description": "城市名称"` |

**③ 工程层面的最佳实践**

| 原则 | 说明 |
|---|---|
| 单一职责 | 一个工具只做一件事，避免「一个工具干三件事」 |
| 只读优先 | 读写分开；写操作单独命名（如 `create_`、`delete_` 前缀），便于审批与白名单 |
| 命名规范 | 用 `snake_case`、动词开头（`get_`、`list_`、`create_`），语义清晰 |
| 错误返回 | 失败时返回 `isError: true` + 可读的错误信息，别只抛异常让模型瞎猜 |
| 参数个数克制 | 参数通常 ≤ 5 个；过多说明工具粒度太粗，应拆分 |
| 幂等与超时 | 写操作尽量幂等；长任务说明超时行为或返回任务 ID |

### 5.5 常见问题

| 问题 | 原因 / 解决 |
|---|---|
| stdio 下日志导致协议乱 | `stdout` 被日志污染；日志改写到 `stderr` |
| Windows 下 npx 配置不生效 | 需 `"command":"cmd","args":["/c","npx",...]` |
| 模型选错工具 / 参数拼错 | 工具 `description` 或 `inputSchema` 写得不清楚，按 5.4 规范改进 |
| 连接被拒（Origin 校验失败） | 校验 Origin 头；本地只绑 127.0.0.1，不要绑 0.0.0.0 |
| 未初始化就调工具报错 | 先发 initialize + notifications/initialized |
| 两端协议版本不一致 | 确认 protocolVersion 与 capabilities 匹配（见 3.8） |

## 附录

### A. 术语表

| 术语 | 说明 |
|---|---|
| MCP | Model Context Protocol，模型上下文协议。Anthropic 于 2024 年 11 月开源的开放标准协议，规范化 AI 应用与外部工具 / 数据之间的连接，被称为「AI 界 USB-C」，现归 Linux 基金会治理 |
| Host | 主机，面向用户的 LLM 应用（Claude Desktop、Cursor、IDE、自研 Agent），负责发起连接、编排对话，内部包含 MCP Client |
| Client | 客户端，Host 内的连接器。与每个 Server 保持 1:1 会话，负责能力协商、工具发现与请求转发，是大模型与 Server 之间的桥梁 |
| Server | 服务端，轻量适配程序。把某个数据源 / 系统封装成 MCP 能力，对外暴露 Tools / Resources / Prompts |
| Tools | 工具原语。模型可执行的函数，用 JSON Schema 定义参数，由模型（经 Function Calling）决定何时调用；方法 `tools/list`、`tools/call` |
| Resources | 资源原语。可被读取的只读上下文数据，用 URI 寻址，由应用 / 用户决定何时注入；方法 `resources/list`、`resources/read` |
| Prompts | 提示词原语。可复用的提示词模板 / 工作流，支持参数，由用户主动触发；方法 `prompts/list`、`prompts/get` |
| Sampling | 采样（反向能力）。Server 反向请求 Client 用 LLM 生成内容，实现「递归 Agent」，需用户审批 |
| Roots | 根目录（反向能力）。Server 询问 Client 可操作的 URI / 文件系统边界 |
| Elicitation | 征求意见（反向能力）。Server 向用户请求补充信息（如缺失的 API Key），人在回路 |
| JSON-RPC 2.0 | MCP 的消息编码协议。只定义 4 个固定键（`jsonrpc` / `method` / `id` / `params`·`result`·`error`）与 3 种消息形态（请求 / 响应 / 通知），UTF-8 传输 |
| capabilities | 能力声明。`initialize` 握手时双方各自声明支持哪些能力（如 `{"tools": {}}`），后续操作以协商结果为准 |
| stdio | 标准输入 / 输出传输。Client 以子进程启动 Server，经 stdin / stdout 交换换行分隔的 JSON-RPC 消息，用于本地通信 |
| SSE | Server-Sent Events 传输。基于 HTTP 的双通道（SSE 端点 + POST 端点），2024-11-05 引入，已被 Streamable HTTP 取代（废弃） |
| Streamable HTTP | 单端点 HTTP 传输（POST / GET / DELETE），2025-03-26 引入，取代 SSE；支持会话保持与断点重连，适合云原生 |
| Function Calling | 模型 API 层的工具调用能力（各厂商 Schema 不同）。模型据工具 Schema 输出结构化 `tool_calls`；MCP 内部靠它「选工具」 |
| initialize | 初始化握手方法。Client 发送协议版本 + capabilities + clientInfo，Server 返回 serverInfo + capabilities |
| notifications/initialized | 初始化完成通知（无 `id`、无响应），发送后握手完成、进入正式会话 |
| Mcp-Session-Id | Streamable HTTP 的会话标识头。初始化响应返回，后续请求携带；收到 404 表示会话失效需重新 initialize |
| Last-Event-ID | Streamable HTTP 断点重连时携带的请求头，用于从上次事件之后恢复流 |
| MCP Inspector | 官方可视化调试工具，`npx @modelcontextprotocol/inspector` 运行，可连接 Server 逐步执行并查看请求 / 响应 |
| 网关（Gateway） | 企业级统一入口，位于 Agent 与 Server 之间，集中做鉴权、审计、限流、工具级白名单 |

### B. 方法与消息速查表

| 方法 | 类型 | 方向 | 说明 |
|---|---|---|---|
| initialize | 请求 | Client → Server | 握手，交换版本与能力 |
| notifications/initialized | 通知 | Client → Server | 握手完成 |
| tools/list | 请求 | Client → Server | 列出可用工具 |
| tools/call | 请求 | Client → Server | 调用工具 |
| resources/list | 请求 | Client → Server | 列出可用资源 |
| resources/read | 请求 | Client → Server | 读取资源内容 |
| prompts/list | 请求 | Client → Server | 列出提示词模板 |
| prompts/get | 请求 | Client → Server | 获取提示词并填参 |
| sampling/createMessage | 请求 | Server → Client | 反向请求 LLM 生成（需审批） |
| notifications/… | 通知 | 双向 | 状态变更、进度等推送 |

### C. 参考资料与延伸阅读

**本文综合的 5 篇原始文章**

1. [大模型开发实战从入门到入坑：动手写一个 MCP Server](https://mp.weixin.qq.com/s/2GvezWeCw9muGfKVEdstGA)
2. [详解 MCP 传输机制](https://mp.weixin.qq.com/s/7fO2C3bJ51o9dTi5UAhcxw)
3. [MCP 到底是什么？一文讲透原理、写法，以及企业怎么落地](https://mp.weixin.qq.com/s/ut2bf-dt69QHvG_oho9iMQ)
4. [全网最细，一文带你弄懂 MCP 的核心原理](https://mp.weixin.qq.com/s/yP6D_mnxwFsL3SbC4qZnYg)
5. [关于 MCP，你看这一篇就够了](https://mp.weixin.qq.com/s/dGE6vydE9xNHsJgs8zvTvQ)

**官方资源**

- MCP 官方规范与文档：[https://modelcontextprotocol.io](https://modelcontextprotocol.io)
- 官方参考 Server：[https://github.com/modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers)
- Java SDK：[https://github.com/modelcontextprotocol/java-sdk](https://github.com/modelcontextprotocol/java-sdk)
- MCP Inspector：[https://github.com/modelcontextprotocol/inspector](https://github.com/modelcontextprotocol/inspector)
- Spring AI MCP 文档：[https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html](https://docs.spring.io/spring-ai/reference/api/mcp/mcp-overview.html)

