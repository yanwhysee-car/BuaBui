# 跋桮 BuaBui 基线验收报告（`docs/expert-panel-sop`）

- **验收日期**：2026-12-24
- **被测分支 / 提交**：`docs/expert-panel-sop`（`c595a1e`，代码基线等同 `main` 的 `2ac9157`）
- **验收原则**：只测不改核心代码、不提交/不推送代码（待 `feat/decision-mapping` 就绪后另出正式验收报告）
- **运行环境**：Linux x86_64、Node.js `v22.23.5`、npm `12.2.2`、Python `3.12`、Playwright + Headless Chromium（软件 WebGL）
- **演示兜底视频**：[`baseline-demo-60s.mp4`](baseline-demo-60s.mp4)（1280×720，H.264，60 秒，由无头浏览器实录裁剪并重编码，无音轨；A/B 功能合入后重录正式版）

---

## 一、自动化测试与构建结果

### 1.1 依赖安装说明（发现项 #1）

直接执行 `npm ci --no-audit --no-fund` 失败，报错原文：

```text
npm error code EALLOWREMOTE
npm error Fetching packages of type "remote" have been disabled
npm error Refusing to fetch "vite@https://registry.npmmirror.com/vite/-/vite-7.3.7.tgz"
```

- **原因**：仓库 `package-lock.json` 锁定了 `registry.npmmirror.com` 镜像 tarball URL，在 npm 12 默认安全策略下被拒绝。
- **验收处理**：改用 `npm install --no-audit --no-fund --ignore-scripts --package-lock=false` 安装依赖（不修改仓库 `package-lock.json`），安装耗时 9s，共安装 82 个包。

### 1.2 `npm test`

- **结果**：**通过（13/13 pass，0 fail，0 skipped，耗时 3125ms）**
- 覆盖用例：
  1. `courtyard sounds stop, respect mute and suppress repeated strikes`
  2. `four combinations and independent Session records`
  3. `device input rejects untrusted or unsupported events`
  4. `both keys must be held; staggered releases trigger once; busy rejects input`
  5. `ritual activation is idempotent and independent of cups and oil lamp`
  6. `default and custom keyboard settings migrate without losing function bindings`
  7. `K8 migration preserves an existing Digit8 binding`
  8. `status report is temporary and idle clears the timer`
  9. `cup inner and outer side walls are visible from outside in both resting orientations`
  10. `desktop serves only its own bundled resources`
  11. `dragon jaws have a visible opening between solid upper and lower silhouettes`
  12. `remodelled courtyard has valid geometry, instance transforms and architectural bounds`
  13. `all five roofs have closed shells and tiles stay inside their eave boundaries`

> 注：未安装依赖时执行 `npm test`，仅 `tests/cup.test.ts` 与 `tests/temple.test.ts` 因缺少 `three` 包报错 `ERR_MODULE_NOT_FOUND`，其余 9/11 通过。

### 1.3 `npm run build`

- **结果**：**通过（`tsc --noEmit && vite build`，耗时 2.37s，无 TypeScript 错误）**
- **产物**：
  - `dist/index.html`：0.60 kB（gzip 0.46 kB）
  - `dist/assets/index-DzCsqtFn.css`：9.75 kB（gzip 3.04 kB）
  - `dist/assets/index-CiwSvWtU.js`：867.76 kB（gzip 245.03 kB）
- **警告原文**（非阻断）：

```text
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/#output-manualchunks
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
```

---

## 二、全流程实测与双端截图矩阵

两套视口均在 `http://127.0.0.1:5173/`（`npm run preview`）实测：**Console Error = 0、Page Error = 0、全部页面横向溢出 `overflow = false`**。

| 流程节点 | 桌面端（1440×900） | 手机端（390×844） | 断言结果 |
| --- | --- | --- | --- |
| 进入网站（首页） | [01-home.png](screenshots/desktop/01-home.png) | [01-home.png](screenshots/mobile/01-home.png) | 3D 庭院正常渲染，「开始问杯」可见 |
| 进入问杯初始态 | [02-ritual-initial.png](screenshots/desktop/02-ritual-initial.png) | [02-ritual-initial.png](screenshots/mobile/02-ritual-initial.png) | 镜头平滑推进至庭院前 |
| 点蜡烛 / 上三炷香 / 静心 | [03-ceremony-active.png](screenshots/desktop/03-ceremony-active.png) | [03-ceremony-active.png](screenshots/mobile/03-ceremony-active.png) | `aria-pressed="true"`，显示「静心时刻」 |
| 双键持筊（键盘 `2`/`3`） | [04-hold-both-keys.png](screenshots/desktop/04-hold-both-keys.png) | [04-hold-both-keys.png](screenshots/mobile/04-hold-both-keys.png) | 双筊悬空，提示「准备好了，松开双筊。」 |
| 先后松开与落杯结果 | [05-cast-result.png](screenshots/desktop/05-cast-result.png) | [05-cast-result.png](screenshots/mobile/05-cast-result.png) | 松 `2` 等待 400ms 未提前落杯；松 `3` 后仅触发 1 次（桌面实测「圣筊」，手机实测「笑筊」） |
| 感受记录（杯落之后） | [06-feeling-panel.png](screenshots/desktop/06-feeling-panel.png) | [06-feeling-panel.png](screenshots/mobile/06-feeling-panel.png) | 感受选择「安心」、输入问题与笔记并保存成功 |
| 杯记 | [07-cast-log.png](screenshots/desktop/07-cast-log.png) | [07-cast-log.png](screenshots/mobile/07-cast-log.png) | 按杯序展示，含导出/保存/分享入口 |
| 分享 PNG（隐私核对） | [08-share-card.png](screenshots/desktop/08-share-card.png) | [08-share-card.png](screenshots/mobile/08-share-card.png) | **通过**：仅含标题、日期、杯序与结果，不含问题/感受/笔记 |
| 心念簿 | [09-mind-book.png](screenshots/desktop/09-mind-book.png) | [09-mind-book.png](screenshots/mobile/09-mind-book.png) | 正确展示「已保存 · 1 杯」、所念、感受与笔记 |
| 设置页 | [10-settings.png](screenshots/desktop/10-settings.png) | [10-settings.png](screenshots/mobile/10-settings.png) | 展示声音/减少动画/轻量场景/8 键映射（含 `8 返回首页`）/EasyInput V2.0 |

### 附加交互验证（桌面 & 手机均通过）
- **单手模式**：点击「单手模式：持起双筊」→「松手掷杯」成功完成第 2 杯（计数变为 `已落 2 杯`）。
- **K8 返回首页**：按 `Digit8` 成功返回首页，「开始问杯」按钮重新可见。

> 注：本轮为基线版本（`c595a1e`），**尚未包含** `DECISIONS.md` D2 规划的「A/B 选项与映射锁定、笑杯缩问引导、最终选择分栏」。

---

## 三、`BuaBui-standalone.html` 同步性与文档一致性核对（只报告，不修改）

### 3.1 `BuaBui-standalone.html` 与当前源码是否同步

使用 `python3 scripts/build-standalone-html.py /tmp/BuaBui-standalone-check.html` 在临时路径重新构建并与仓库内 `BuaBui-standalone.html` 逐行比对：

- 文件大小：两者均为 **878,361 字节**（4,152 行，874,398 字符），**差异 0 字节**。
- 关键业务词频（`心誠則靈`、`Digit8`、`wheel`、`volume`、`返回首页`、`问杯`、`感受`、`安心`、`失落`、`犹豫`、`释然`、`仍想再等等`）**完全一致**。
- 仅有的 2 行文本差异（第 3 行、第 11 行）均为内联的 `react` / `react-dom` 版本号字符串差异：仓库版为 `19.3.0`（来自 `package-lock.json`），本次 `--package-lock=false` 解析安装为 `19.3.1`。
- **结论**：**当前仓库的 `BuaBui-standalone.html` 与 `src/` 源码逻辑完全同步**。

### 3.2 `README.md` 与 `EVIDENCE.md` 不一致清单

| # | 位置 | `README.md` 现状 | `EVIDENCE.md` / `DECISIONS.md` 口径 | 建议（待后续分支统一） |
| --- | --- | --- | --- | --- |
| 1 | `README.md` L9、L11、L96 vs L60 | L9/L11/L96 提供 Streamlit Community Cloud 部署说明并称「云端会加载这份网页」「提交并推送到 main」；而 L60 写「线上托管本次不可用，当前预览仅在本机访问。」 | `EVIDENCE.md` L19：公网长期托管未确认；可演示基线为本地/桌面/指定演示环境，确认前不承诺扫码即开。 | 统一部署表述，明确当前是本地/指定演示环境还是已有公网托管。 |
| 2 | `README.md` L61 | 直接链接 `[验收与阶段](docs/acceptance.md)`，未标注历史版本。 | `EVIDENCE.md` L58：`docs/acceptance.md` 为历史版本，按键映射已过时，更新前引用须标注。 | 在 `README.md` 中标注为历史归档或更新 `docs/acceptance.md`。 |
| 3 | `README.md` L27 | 写明「安装 Node.js 24 或更新的 LTS」。 | 本次在 Node `v22.23.5` 下 `npm test` 与 `npm run build` 均通过。 | 非阻断；建议核对最低兼容版本表述（Node 22/24）。 |

---

## 四、发现的 Bug 与 UI 问题清单

### BUG-01（中 · 视觉重叠）：桌面端问杯页引导文字直接叠压在 3D「心誠則靈」牌匾上
- **严重度**：Medium（影响首屏视觉质感与文案可读性）
- **复现步骤**：
  1. 桌面端 `1440×900` 打开网站，点击「开始问杯」。
  2. 依次点击「点蜡烛」「上三炷香」。
  3. 掷杯一次待镜头落定后观察画面上方中央区域。
- **预期结果**：顶部标题区文字（「问杯」「请在心中默念所问之事」「点蜡烛 → 上三炷香 → 掷筊 · 也可直接问杯」）与 3D 寺庙屋脊及「心誠則靈」牌匾互不遮挡，均有足够对比度。
- **实际结果**：见 [`desktop/05-cast-result.png`](screenshots/desktop/05-cast-result.png)，`.ceremony-guide`（「点蜡烛 → 上三炷香 → 掷筊 · 也可直接问杯」）直接叠压在正殿金色「心誠則靈」牌匾上，两者均难以辨认；上方眉题和主标题也叠在红瓦屋顶纹理上且无半透明衬底。

### BUG-02（低 · 对比度）：桌面端首页右上角导航在亮灰天空背景上对比度偏低
- **严重度**：Low（可访问性/清晰度）
- **复现步骤**：桌面端 `1440×900` 打开首页，查看右上角「文化馆 / 心念簿 / 设置 / 声音开」。
- **预期结果**：文字与背景之间有清晰对比度（建议加深顶部渐变遮罩或提高文字对比）。
- **实际结果**：见 [`desktop/01-home.png`](screenshots/desktop/01-home.png)，浅白文字叠加在右上角较亮的天空渐变上，视觉偏弱。

### BUG-03（低 · 体验细节）：弹窗内复用全局 5 秒 `notice` 提示，短时间内切换弹窗会残留旧提示
- **严重度**：Low（文案状态轻微混淆）
- **复现步骤**：
  1. 在「杯落之后」点击「保存这份心念」，触发提示「已保存到心念簿」。
  2. 5 秒内关闭该弹窗，依次打开「杯记」「心念簿」「设置」。
- **预期结果**：切换打开与「保存」无关的新弹窗（如「设置」「杯记」）时，不再显示上一弹窗的「已保存到心念簿」横幅。
- **实际结果**：见 [`desktop/07-cast-log.png`](screenshots/desktop/07-cast-log.png)、[`desktop/09-mind-book.png`](screenshots/desktop/09-mind-book.png)、[`desktop/10-settings.png`](screenshots/desktop/10-settings.png) 与 [`mobile/10-settings.png`](screenshots/mobile/10-settings.png)，绿色提示横幅「已保存到心念簿」在多个后续弹窗中持续残留，直到 5 秒计时器结束。

### BUG-04（低 · 手机端排版）：390×844 首页页脚出现孤字换行，笑筊卡片文案轻微孤字换行
- **严重度**：Low（排版精致度）
- **复现步骤**：手机端 `390×844` 打开首页，以及掷出「笑筊」查看结果卡片。
- **预期结果**：页脚「红砖 / 燕尾脊 / 出砖入石」保持完整不拆词，结果卡片文案收尾自然。
- **实际结果**：
  - 见 [`mobile/01-home.png`](screenshots/mobile/01-home.png)，右下角页脚「红砖 / 燕尾脊 / 出砖入石」将单字「石」折到第二行。
  - 见 [`mobile/05-cast-result.png`](screenshots/mobile/05-cast-result.png)，「笑筊」说明文在第二行仅剩「事。」孤字；且半透明结果卡覆盖了正殿「心誠則靈」牌匾位置。

### ENV-01（环境/工程）：`package-lock.json` 硬编码 `npmmirror` 地址导致 npm 12 下 `npm ci` 失败
- **严重度**：Medium（影响 CI 与跨环境复现）
- **复现步骤**：在默认配置的 npm 12 环境中执行 `npm ci`。
- **预期结果**：正常按锁文件安装依赖。
- **实际结果**：报 `EALLOWREMOTE`，拒绝拉取 `https://registry.npmmirror.com/vite/-/vite-7.3.7.tgz`。

---

## 五、总结与下一步

- **当前基线健康度**：核心功能、双键状态机（含先后松开防重复）、单手模式、K8 返回首页、本地存储、分享卡隐私边界、3D 场景渲染与桌面/手机双端无溢出均**全部通过**；`BuaBui-standalone.html` 与源码逻辑一致。
- **待 `feat/decision-mapping` 就绪后重点验收**：
  1. A/B 填写三模板、必填校验与映射锁定（掷杯界面持续显示）
  2. 圣/阴/笑三分支（尤其阴杯中性表述与笑杯缩问重问引导）
  3. 第一反应与最终选择分栏及 Session/Cast 关联
  4. 旧版 IndexedDB 杯记兼容（无丢失、无报错）
  5. 硬件连接状态提示与回归检查本报告记录的 BUG-01 ~ BUG-04
  6. 重录正式版演示视频
