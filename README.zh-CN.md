# dsh-siri-aura · 流光冲击波

[English](README.md) · **简体中文**

为 **DeepSeek Harness（DSH）** 前端打造的类 Apple Intelligence / Siri 彩色光晕扩散、四周柔光跑马灯与声纹联动特效插件，并在 DSH 设置页侧边栏提供独立的插件设置页面。

![扩散过程中整团彩色光晕铺满 DSH 窗口](docs/images/aura-cloud.png)

> 以上均为运行中的 DSH 客户端真实截图（macOS，浅色主题），没有使用生成图或合成示意图。

---

## 特性

- **同步发送冲击波** — 点击发送或按回车提交消息时，整团柔和的彩色光晕从**发送按钮**涌出。由于按钮靠近窗口底部，**窗口底边最先被点亮**，光带沿左右两侧边缘攀升，并在**距离按钮最远的角点**与内部扩散同步汇聚。
- **满屏彩色光晕扩散** — 扩散阶段不是一圈细线，而是**整团液态彩色光雾铺满波前以内的全部界面区域**；完整铺满并汇聚到最远点之后，内部光晕才从中心向四周优雅消散，仅保留四周的柔和边缘跑马灯。
- **四周环境跑马灯** — 任务执行期间，窗口四边保留一条低饱和、优雅的彩色光带，支持顺时针旋转；设为 `0` 时颜色完全静止。
- **语音模式联动** — 启用 DSH 内置语音输入时，特效改为从**语音按钮**启动；随后一条光带按**音量大小从左右两侧向内扩散**——只有一层柔和渐变，说话越响就越往里推，没有棱线、没有第二条线（上下边缘保持干净）。它仍是同一层光，不是另画一条声纹线。波形直接读自语音 SVG，不额外申请麦克风权限。
- **任务进行中再开麦克风** — 若跑马灯已因任务运行而亮起，此时点麦克风**不会再放一次冲击波**：屏幕上这条光带直接切换为语音响应模式；全部结束时仍按原锚点倒放回发送按钮。
- **内置触发音效** — 音频以 base64 内联打包进插件本体，安装后即可发声，不依赖任何外部文件路径。
- **倒放回收** — 任务执行或语音听写期间保持激活；结束后整段动画沿同一条缓动曲线**精确倒放**，收缩回发送按钮（任务结束）或语音按钮（语音结束）。
- **流畅是架构决定的** — 整段特效在 **OffscreenCanvas Worker 独立线程**中渲染，DSH 主线程重渲染 React 树时再也不会拖慢动画（见下文）。
- **可访问性与降级** — 覆盖层 `pointer-events: none`，不遮挡任何交互；WebGL 不可用或上下文丢失时自动切换到 Canvas 2D 渲染器，视觉效果保持一致。

## 为什么现在顺滑了

旧实现把动画放在主线程——而这正是 DSH 提交消息时最忙的线程：输入框从页面中央的 hero 形态切换到停靠形态、会话正文挂载、Markdown 开始流式渲染。这些帧会阻塞 `requestAnimationFrame`，于是冲击波恰好在启动瞬间卡顿。

现在的渲染路径：

1. 覆盖层 canvas 通过 `canvas.transferControlToOffscreen()` 交给 **Web Worker**，WebGL 上下文、动画时钟与整个状态机都由 worker 持有。
2. worker 跑自己的帧循环，进度用**绝对时间戳**推导（`(now - start) / duration`），偶发掉帧不会累积成延迟，倒放回收是严格的时间反转。
3. 主线程只发送少量事件（`trigger`、`pulse`、`release`、`demo`、`voice`、`settings`、`theme`、`resize`），不再逐帧同步状态。发送/语音按钮的锚点矩形在 `pointerdown` 时（DSH 提交之前）测量并缓存，因此发送那一帧不再触发同步布局。
4. 语音振幅仍读取实时波形，按 20Hz 在主线程采样后流式传给 worker。
5. 若 `OffscreenCanvas` 或 `Worker` 不可用（或 worker 内 WebGL 失败），**同一份引擎**会通过 `AuraBridge` 在主线程内运行，并把实测帧率回报出来。

GPU 开销不再写死像素数，而是跟着实际显示走：渲染目标按 CSS 窗口面积乘以 `devicePixelRatio` 计算，并夹在 90 万～240 万像素之间，1080p 窗口直接按原生分辨率渲染。细结构在着色器里另有下限保护——四周亮线至少保持 1.25 个**缓冲区**像素——这正是高刷新率（240Hz 以上）Windows 屏幕上边缘光带不再逐帧闪烁的原因（此前固定的 64 万像素上限让 1 像素亮线远小于一个缓冲区像素）。覆盖层同时改走合成器的常规同步路径（`desynchronized: false`），在 Windows 上不会撕裂；只有当窗口像素超过上限时，合成器才做双线性放大。

设置页会显示当前渲染通道与最近一次动画的实测帧率（图中所见为真实截图：MacBook Pro 13" M1 的 60Hz 屏上 `60 fps（最低 57）`）。

## 任务运行期间的四周跑马灯

![任务运行期间 DSH 窗口四周的柔和彩虹边缘跑马灯](docs/images/marquee.png)

## 设置页

打开 **设置 → 流光冲击波**（位于左侧导航的 *Antigravity ACP* 与 *侧边卡片* 之间），所有配置即时生效并持久化保存在本地。

![流光冲击波设置页：触发开关、四周光宽强度与顺时针旋转速度](docs/images/settings.png)

![动效颜色：混色（彩虹）或单色，四周跑马灯与扩散光晕颜色一致](docs/images/settings-color.png)

| 设置项 | 说明 |
| --- | --- |
| 开启触发音效 | 发送消息或启动语音输入时是否播放内置提示音 |
| 发送消息时启动动效 | 独立控制发送触发 |
| 语音输入时启动动效 | 独立控制语音触发 |
| 四周跑马灯光宽与发光强度 | `30%` – `240%` 滑块，调节边缘光带羽化宽度与亮度 |
| 跑马灯顺时针旋转速度 | `0` = 颜色完全静止不变；`> 0` 时按设定速度平滑**顺时针**旋转（积分相位，调速无跳变） |
| 动效颜色 | **混色（彩虹）** 或 **单色**（颜色选择器 + 常用色预设），跑马灯与内部扩散光晕**颜色完全同步** |
| 预览扩散效果 / 恢复默认 | 一键演示完整「扩散 → 停留 → 倒放」流程，或还原全部默认值 |
| 渲染通道状态 | 显示当前渲染通道（离屏 Worker / 主线程）与最近一次动画的实测帧率 |

## 安装

前置要求：DSH `0.4.0-rc.1` 或更高（`engines.dsh: ^0.4.0-rc.1`）。已在 DSH 0.4.0-rc.1 上核对：插件注册的四个槽位名（`conversation.input.overlay`、`shell.overlay`、`settings.section`、`settings.section.icon`）均未变化，v0.3.0-rc.4 与 v0.4.0-alpha.1–3 的升级指引没有任何一项涉及本插件使用的接口。

```bash
git clone https://github.com/Mr-Poole3/dsh-siri-aura.git ~/dsh-siri-aura
```

把该目录登记到你的 DSH Profile（通过插件管理器，或直接在该 Profile 的 `package.json` 中）：

```json
{
  "dependencies": {
    "dsh-siri-aura": "link:/Users/<you>/dsh-siri-aura"
  }
}
```

并在该 Profile 的 `cordis.patch.yml` 中加入：

```yaml
- insert:
    - id: dsh-siri-aura
      name: dsh-siri-aura
      config: {}
```

重启 DSH（或刷新客户端）后即可看到覆盖层与设置页面。

## 兼容性

可与 `dsh-claude-style` 共存：发送按钮与语音按钮通过语义选择器（`button[aria-busy]`、`[data-voice-activity]`）定位，不依赖具体排列顺序。视觉层挂在 `shell.overlay`，状态探针挂在 `conversation.input.overlay`，设置页挂在 `settings.section` + `settings.section.icon`，不替换任何内置 UI。关闭插件后特效与音效立即移除。

## 不依赖 DSH 也能验证引擎

动画状态机可以离线测试：



它会从 `client.js` 中提取 `createAuraEngine`，用虚拟时钟跑完整消息协议（扩散、叠加脉冲、回收、回收中途再次触发、演示自动倒放、预览自动淡出、语音、缩放、销毁），并按 worker blob 的方式重新实例化引擎——任何意外的外部变量都会直接测试失败。

## 目录结构

```
dsh-siri-aura/
├── client.js            # Web Client 模块：着色器、状态机、设置页（音频已内联）
├── index.js             # Host 入口（无副作用）
├── cordis.patch.yml     # 自动插入插件的 patch
├── package.json
├── icon.svg             # 设置侧边栏图标
├── locale/{zh,en}.json  # 插件详情页文案
├── docs/
│   ├── DETAIL.md, DETAIL.zh.md
│   └── images/          # 真实客户端截图
├── tests/engine-smoke.mjs  # 离线引擎协议测试
└── assets/chime.wav     # 音效原始素材（保留溯源，不随 npm 文件发布）
```

## 音频素材来源

触发音效素材来自爱给网（aigei.com）免费音效库中的 `newemail` 提示音，原始文件为 Microsoft ADPCM 编码，已转码为 16-bit PCM WAV（22050 Hz 单声道，约 1.6 秒）以保证 Web Audio 兼容性，并内联进 `client.js`。如需替换，请修改 `assets/chime.wav` 后重新内联 base64。

## License

[MIT](LICENSE) © 2026 Mr-Poole3
