<div align="center">

<img src="public/logo.png" alt="Fairy logo" width="88" />

# Fairy

**基于 [LobsterAI](https://github.com/netease-youdao/LobsterAI) 的主题定制版 —— 一个能真正在你电脑上干活的桌面 AI 助手。**

同一个引擎，同样的能力，不一样的脸。

<p>
  <img src="https://img.shields.io/badge/based%20on-LobsterAI-FF5A36?style=flat-square" alt="Based on LobsterAI" />
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Flame-kd/Fairy-based-on-lobsterai-public?style=flat-square" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/platform-Windows-4493F8?style=flat-square" alt="Platform: Windows" />
  <img src="https://img.shields.io/badge/electron-43-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 43" />
</p>

**简体中文** · [English](README.md)

</div>

## 这是什么

Fairy 不是一个新造的 Agent。它是 [LobsterAI](https://github.com/netease-youdao/LobsterAI) 加上一层自定义视觉身份，以及几个我在日常使用中真实遇到的问题的修复。

LobsterAI 能做的——读文件、跑工具、操作浏览器、编辑 Office 文档、定时任务、从聊天软件远程控制——Fairy 都能做。该不动的引擎我一行没动，改动集中在界面呈现和几处行为修复。

想用这个助手本身，请去 [LobsterAI](https://github.com/netease-youdao/LobsterAI)。想看一个主题化 fork 长什么样，或者你正好需要下面列出的那几个修复，那就往下读。

## 改了什么

### 眼睛

首页有一只眼睛。它不是装饰——它反映 Agent 当前在做什么。

- **`relaxed_mode`** —— 静息状态，睁眼、平和。这是默认。
- **`working_mode`** —— 你一敲键盘，眼睛收窄、聚焦。
- 两种模式切换时播放**横向撕裂过渡**，是一瞬间的色散撕裂，而不是简单的淡入淡出。
- 每 6 秒执行一次 **0.4 秒的撕裂爆发**，让它永远不会显得完全静止。
- 眼睛**可以拖动**，眼球和周围的光晕一起移动。
- **蓝色径向渐变背景**跟随眼睛位置，房间里的光跟着你走。

所有眼睛图层都围绕视口中心缩放，而不是各自的左上角，这样任何窗口尺寸下几何关系都不会歪。

### 尊重直觉的默认值

- 应用**默认打开 Fairy Agent**，而不是内置的主 Agent。
- **主 Agent 在侧边栏隐藏**。删除它会引发错误，所以它保留在数据里但不出现在列表中——列表干净了，底层数据没动。

### 修复

两个让应用难以长期使用的 bug：

**第二次对话必定失败。** DSH 在 run 结束时发出 `complete` 事件，但不发 `runTermination`，导致这次 run 永远不会结算，下一次尝试就撞在没关闭的 run 上。Fairy 直接从完成事件结算。

**删掉的对话重启后又回来了。** 清理步骤在删除事务**之后**才执行，此时行已经被删掉，负责移除 DSH 会话文件的代码找不到原生 session id，于是整段跳过。Fairy 在事务**之前**捕获这个 id，清理才真正生效。

### 启动

`Fairy-launch.vbs` 启动开发版时**完全不显示任何控制台窗口**——没有启动器窗口，也没有 Vite 窗口。启动器会轮询 Electron 是否起来，并在退出时关闭 Vite 服务，不留下任何监听中的进程。

## 环境要求

- **Windows**（启动脚本和打包流程都是 Windows 专用）
- **Node.js** 20 或更高 —— 需要真实的 Node 二进制，不是 Electron 的 shim
- **Git**

## 快速开始

```bash
git clone https://github.com/Flame-kd/Fairy-based-on-lobsterai-public.git
cd Fairy-based-on-lobsterai-public
npm install
```

然后用前台模式运行：

```bash
npm run dev
```

或者用无窗口启动器——这才是日常使用的样子：

```bat
Fairy-launch.vbs
```

双击这个 `.vbs` 就是设计中的入口。它会启动 Vite、等待就绪、拉起 Electron，并在你退出时把 Vite 一起关掉。

## 打包

打包流程沿用上游：

```bash
npm run dist:win
```

它会依次跑 TypeScript 构建、Vite 打包、Electron 主进程编译、技能构建，最后用 `scripts/electron-builder-config.cjs` 调用 `electron-builder`。产物落在配置的 `output` 目录。

在 Windows 上打包有两个坑，值得在你浪费一小时之前先知道：

- **要用真实的 Node 二进制。** 某些 Electron 应用附带的 Node 包装脚本会报告 `process.versions.electron`，让 `electron-builder` 以很奇怪的方式失败。装一个真正的 Node。
- **路径长度。** 内置的 LibreOffice kit 会把某些路径顶过 260 字符。如果打包挂在 `ENOTDIR` 或路径过长，就从构建中排除 `@deepseek-ai/libreoffice-kit`，或者启用长路径支持。

注意 Fairy 与 LobsterAI 共用 `appId`，所以打包版 Fairy 和已安装的 LobsterAI **不能同时运行**，单实例锁会挡住后启动的那个。

## 目录结构

Fairy 实际改动的位置：

| 路径 | 内容 |
| --- | --- |
| `src/renderer/components/common/FairyEye.tsx` | 眼睛组件与情绪状态 |
| `src/renderer/components/common/fairyEye.css` | 眼睛样式、撕裂过渡与撕裂动画 |
| `src/renderer/components/common/FairyBackdrop.tsx` | 跟随眼睛的径向背景 |
| `src/renderer/components/common/fairyEyeSvg.ts` | 眼睛几何形状 |
| `src/renderer/store/slices/agentSlice.ts` | 启动时选择默认 Agent |
| `src/main/remote/sessionCommandService.ts` | 从完成事件结算 run |
| `src/main/remote/sessionDeletionService.ts` | 删除前捕获原生 session id |
| `Fairy-launch.vbs` | 无窗口启动器 |

其余全部是 LobsterAI。引擎、DSH runtime、技能系统、连接器请见[上游仓库](https://github.com/netease-youdao/LobsterAI)。

## 关于提交历史

这是一个 fork，历史对它很诚实：约 5300 个提交来自上游 LobsterAI 及其贡献者，最后 15 个是 Fairy 的改动。GitHub 的贡献者列表如实反映了这一点。只想看 Fairy 改了什么：

```bash
git log --author="Flame" --oneline
```

## 许可证

MIT，继承自 LobsterAI。见 [LICENSE](LICENSE)。

Fairy 是独立 fork，与网易有道无隶属或背书关系。助手本体的所有功劳属于 [LobsterAI 贡献者](https://github.com/netease-youdao/LobsterAI/graphs/contributors)。
