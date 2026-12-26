# dsh-siri-aura · 流光冲击波

> 为 **DeepSeek Harness（DSH）** 前端打造的类 Apple Intelligence / Siri 彩色光晕扩散、四周柔光跑马灯与声纹联动特效插件。
> Apple Intelligence-inspired luminous aura shockwave, ambient edge marquee, and voice-reactive glow for DeepSeek Harness.

![从发送按钮扩散至窗口边缘并凝结为柔和彩色跑马灯的效果预览](docs/preview.svg)

---

## 中文

### 特性

| 能力 | 说明 |
| --- | --- |
| **同步发送冲击波** | 点击发送或按回车提交消息时，整团柔和的彩色光晕从**发送按钮**位置涌出。由于按钮靠近窗口底部，**窗口底边最先被点亮**，光带沿左右两侧边缘快速攀升，并在**距离按钮最远的角点**与内部扩散同步汇聚。 |
| **满屏彩色光晕扩散（v2）** | 扩散阶段（0 → 72%）不是一圈细线，而是**整团液态彩色光雾铺满波前以内的全部界面区域**；完整铺满并汇聚到最远点后（72 → 100%），内部光晕才从中心向四周优雅消散，仅保留四周的柔和边缘跑马灯。 |
| **四周环境跑马灯** | 任务执行期间，窗口四边保留一条低饱和、优雅的彩色光带（支持顺时针旋转或完全静止的单色）。 |
| **语音模式联动** | 启用 DSH 内置语音输入时，特效改为从**语音按钮**启动，并额外叠加一层**随实时语音振幅起伏**的内侧跑马灯（直接读取语音波形，无需任何额外麦克风权限）。 |
| **内置触发音效** | 音频已通过 base64 **内联打包进插件本体**，安装后即可发声，不依赖任何外部文件路径。 |
| **倒放回收** | 任务执行或语音听写期间保持激活；结束后整段动画沿同一条缓动曲线**精确倒放**，收缩回发送按钮（任务结束）或语音按钮（语音结束）。 |
| **60–120fps 流畅度** | WebGL 片元着色器 + 像素预算降采样（≈64 万像素上限，硬件双线性插值放大）；动画循环内零 DOM 回流；音效空闲预解码；首帧防跳帧钳制。 |
| **可访问性与降级** | 覆盖层 `pointer-events: none`，不遮挡任何交互；WebGL 不可用或上下文丢失时自动切换到 Canvas 2D 渲染器（等效果）。 |

### 设置页

打开 **设置 → 流光冲击波**（侧边栏位置：*Antigravity ACP* 与 *侧边卡片* 之间），所有配置即时生效并持久化保存在本地：

| 设置项 | 说明 |
| --- | --- |
| 开启触发音效 | 发送消息或启动语音输入时是否播放内置提示音 |
| 发送消息时启动动效 | 独立控制发送触发 |
| 语音输入时启动动效 | 独立控制语音触发 |
| 四周跑马灯光宽与发光强度 | `30%` – `240%` 滑块，调节边缘光带羽化宽度与亮度 |
| 跑马灯顺时针旋转速度 | `0` = 颜色完全静止不变；`> 0` 时按设定速度平滑**顺时针**旋转（积分相位，调速无跳变） |
| 动效颜色 | **混色（彩虹）** 或 **单色**（颜色选择器 + 常用色预设），四周跑马灯与内部扩散光晕**颜色完全同步** |
| 预览扩散效果 / 恢复默认 | 一键演示完整「扩散 → 停留 → 倒放」流程，或还原全部默认值 |

### 安装

前置要求：DSH `0.3.0-rc.5` 或更高（`engines.dsh`）。

**方式一：通过插件管理器（推荐）**

在本机已安装的 DSH 中，让插件管理器安装本仓库的本地目录，即可自动登记到当前 Profile：

```bash
# 将仓库克隆到本地
git clone https://github.com/Mr-Poole3/dsh-siri-aura.git ~/dsh-siri-aura
```

随后在 DSH 的「插件」页面安装该目录，或直接在该 Profile 的 `package.json` 中登记：

```json
{
  "dependencies": {
    "dsh-siri-aura": "link:/Users/<you>/dsh-siri-aura"
  }
}
```

**方式二：直接修改 Profile**

编辑 `~/.dsh/profiles/<profile>/cordis.patch.yml`，加入：

```yaml
- insert:
    - id: dsh-siri-aura
      name: dsh-siri-aura
      config: {}
```

然后在该 Profile 目录执行包管理器安装并重启 DSH。

### 兼容性

- 可与 `dsh-claude-style` 共存：发送按钮与语音按钮通过语义选择器（`button[aria-busy]`、`[data-voice-activity]`）定位，不依赖具体排列顺序。
- 覆盖层挂载在 `shell.overlay`（帧级浮层），状态探针挂载在 `conversation.input.overlay`，不替换任何内置 UI。
- 关闭插件后特效与音效立即移除，不影响任何对话内容。

### 目录结构

```
dsh-siri-aura/
├── client.js            # Web Client 模块：着色器、状态机、设置页（音频已内联 base64）
├── index.js             # Host 入口（无副作用）
├── cordis.patch.yml     # 自动插入插件的 patch
├── package.json
├── icon.svg             # 设置侧边栏图标
├── locale/{zh,en}.json  # 插件详情页文案
├── docs/
│   ├── DETAIL.md / DETAIL.zh.md
│   └── preview.svg
└── assets/chime.wav     # 音效原始素材（源码保留，不随 npm 文件发布）
```

### 音频素材来源

触发音效素材来自爱给网（aigei.com）免费音效库中的 `newemail` 提示音，原始文件为 Microsoft ADPCM 编码，已转码为 16-bit PCM WAV（22050 Hz 单声道，约 1.6 秒）以保证 Web Audio 兼容性，并内联进 `client.js`。如需替换，请修改 `assets/chime.wav` 后重新内联 base64。

---

## English

### Features

- **Synchronized send shockwave** — submitting a message (Send click or Enter) erupts a full luminous color aura from the **Send button**. Because the button sits near the bottom edge, the **bottom window border ignites first**; light bands climb both sides and converge at the **corner farthest from the button** exactly as the interior expansion arrives.
- **Full-area aura cloud (v2)** — during expansion (0 → 72%) the region inside the wavefront is **filled with a liquid colored glow**, not a thin ring. Only after the whole screen is covered and the farthest corner converges (72 → 100%) does the interior dissolve from the center outward, leaving just the perimeter marquee.
- **Ambient edge marquee** — while the task runs, a tasteful low-saturation colored band stays on all four window edges (rotating clockwise, or completely static in solid color).
- **Voice mode** — starting DSH's built-in voice input launches the effect from the **Voice button** with an extra **inner marquee rippling with live speech amplitude** (sampled from the voice waveform, so no extra microphone permission is requested).
- **Bundled chime** — the audio is **inlined as base64 inside the plugin**, so a redistributed install plays it without any external file path.
- **Reverse retraction** — stays active during task execution or dictation, then plays the whole animation **in reverse** along the same easing curve back into the Send button (after a task) or the Voice button (after voice).
- **60–120 fps** — WebGL fragment shader with a ≈640k-pixel budget and hardware bilinear upscaling, zero DOM reflow inside the rAF loop, idle-time audio pre-decode, and first-frame dt clamping.
- **Accessibility & fallback** — the overlay is `pointer-events: none` and never blocks input; if WebGL is unavailable or the context is lost, a Canvas 2D renderer takes over with matching visuals.

### Settings

**Settings → Siri aura** (sidebar slot between *Antigravity ACP* and *Better Sidebar*). Everything applies live and persists locally:

| Option | Description |
| --- | --- |
| Enable trigger sound | Toggle the bundled chime on send / voice start |
| Trigger on send | Independent control of the send trigger |
| Trigger on voice input | Independent control of the voice trigger |
| Edge glow width & intensity | `30%` – `240%` slider for feathered width and brightness |
| Clockwise rotation speed | `0` = completely static color; `> 0` rotates colors smoothly **clockwise** (integrated phase, no jump while dragging) |
| Effect color | **Multicolor (rainbow)** or **Solid color** (picker + presets); the marquee and the interior aura always share the exact same color |
| Preview effect / Reset defaults | One-click full expand → hold → reverse demo, or restore defaults |

### Install

Requires DSH `0.3.0-rc.5` or newer (`engines.dsh`).

```bash
git clone https://github.com/Mr-Poole3/dsh-siri-aura.git ~/dsh-siri-aura
```

Register the directory in your DSH profile (plugin manager, or `package.json` → `"dsh-siri-aura": "link:/Users/<you>/dsh-siri-aura"`), then add the entry to `cordis.patch.yml`:

```yaml
- insert:
    - id: dsh-siri-aura
      name: dsh-siri-aura
      config: {}
```

### Compatibility

Coexists with `dsh-claude-style`: buttons are located by semantics (`button[aria-busy]`, `[data-voice-activity]`) rather than layout order. The visual layer mounts in `shell.overlay` and the state probe in `conversation.input.overlay`; no built-in UI is replaced. Disabling the plugin removes both overlay and audio.

### Audio provenance

The chime comes from the aigei.com free sound library (`newemail`), originally Microsoft ADPCM and transcoded to 16-bit PCM WAV (22050 Hz mono, ~1.6 s) for Web Audio compatibility, then inlined as base64 into `client.js`. To swap it, replace `assets/chime.wav` and re-inline.

---

## License

[MIT](LICENSE) © 2026 Mr-Poole3
