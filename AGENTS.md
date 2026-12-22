# AGENTS.md — 《THE LAST PROTOCOL（最终协议）》工程规范

本文件为 AI 编码助手（Codex 等）的强制协作规范。在新建、修改或重构任何代码前，请先遵守以下结构、行数上限与代码约束。

## 1. 技术栈与运行原则
- **渲染引擎**：Three.js（WebGL，通过 CDN 或本地 ES Modules 引入），锁定 Z 轴构建 2.5D 横版景深视角，核心移动、跳跃与物理碰撞严格运行在 **X-Y 2D 平面**。
- **架构要求**：原生 HTML5 + CSS3 + ES Modules，无需复杂构建打包工具，浏览器打开即运行。
- **美术基调**：机械像素 + 金属废土风格（程序化 `CanvasTexture` + `NearestFilter` 保持锐利像素颗粒，配合 `FogExp2` 体积雾与冷峻光影），严禁擅自改成卡通高亮或赛博紫粉霓虹风。

## 2. 核心红线：文件行数与模块拆分规则
- **单文件行数上限**：
  - 单个 `.js` 文件**建议控制在 250 行以内，严禁超过 350 行**（不含纯注释）。
  - 如果某个文件在迭代中即将超过 350 行，**必须先按职责拆分为子模块**，再继续编写新功能。
- **单函数复杂度**：单个函数建议不超过 60 行；嵌套逻辑不超过 3 层，优先使用早返回（early return）。
- **禁止循环依赖**：依赖关系严格保持单向（`config` / `core` → `physics` / `entities` / `world` → `levels` → `main`）。

## 3. 标准目录结构
参考以下目录组织文件，禁止将所有逻辑堆入 `index.html` 或 `main.js`：

```text
the-last-protocol/
├── index.html                  # 入口页面、HUD 容器与 ES Module 启动点
├── styles.css                  # 冷峻废土风 UI/HUD 与“握手协议”终点演出样式
├── AGENTS.md                   # 本规范文件
└── src/
    ├── main.js                 # 仅负责初始化引擎、绑定主循环与状态调度（< 180 行）
    ├── config.js               # 集中配置区：物理重力、流体阈值、波形态限制、尸体上限等
    ├── core/
    │   ├── engine.js           # Three.js Scene / Camera / Renderer / Fog / 灯光初始化
    │   ├── input.js            # 键盘输入监听与防重复触发管理
    │   └── textures.js         # 程序化像素 CanvasTexture 生成器（锈铁/混凝土/波纹）
    ├── physics/
    │   ├── collision.js        # 2D AABB 碰撞检测、防卡死挤出算法（波→实体安全保护）
    │   ├── fluid.js            # 非牛顿流体力学（高速硬化击飞 / 低速黏稠穿行）
    │   └── groove.js           # 凹槽拟态检测、吸附变形与轨道随动逻辑
    ├── entities/
    │   ├── player.js           # 小机器人实体/波形态切换、动画反馈与状态机
    │   ├── corpse.js           # 死亡残骸生成、数量上限管理与物理实体交互
    │   └── enemy.js            # 巡逻机械敌人、红色扫描视野检测（零攻击玩家）
    ├── world/
    │   ├── background.js       # Z 轴多层巨构废墟背景、远景巨型齿轮与视差氛围
    │   ├── interactables.js    # 重力按钮、开关门、协议终端（Protocol Terminal）
    │   └── effects.js          # 量子坍缩粒子、波纹、火花与“握手协议”光效演出
    ├── levels/
    │   ├── index.js            # 关卡加载、切换与重置管理器
    │   ├── zone01.js           # Zone 01：外层壳体（波粒入门）
    │   ├── zone02.js           # Zone 02：流体与凹槽区（物理与躲藏）
    │   └── zone03.js           # Zone 03：前哨残骸区（死亡解谜 + 握手协议终点）
    └── ui/
        └── hud.js              # 状态提示、Zone 标题、握手协议终端文字动画