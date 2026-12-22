# Skills 与开发资源选择

日期：2026-10-09。依据产品任务书 V5.0，先检查已安装能力，再核对官方与可信社区资料。

| 名称 | 来源 | 用途与适用模块 | 安装与权限 | 本项目选择 |
| --- | --- | --- | --- | --- |
| Ponytail | 当前安装的 ponytail 插件 | 简化工程依赖、复用原生接口 | 已安装，文件与开发命令权限 | 采用 |
| easyinput-board-cy | 当前个人技能 | 确认 EasyInput 硬件身份、区分板级事实与业务协议 | 已安装，只读资料 | 采用 |
| find-skills | 当前个人技能 | 核对 Skills 搜索渠道与候选来源 | 已安装，网络只读 | 采用 |
| sites-building | 当前 Sites 插件技能 | 体验设计、响应式界面与预览流程 | 技能已安装，但会话没有 Sites 发布连接器 | 采用设计流程；在线发布不可用 |
| frontend-design | [Anthropic 官方仓库](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | 有辨识度的排版与视觉方向 | 未安装；已只读核对原文，无外部脚本执行 | 参考设计原则，不全局安装 |
| web-design-guidelines | [Vercel 官方仓库](https://github.com/vercel-labs/agent-skills) | 界面与无障碍评审候选 | 未安装；暂不需要新增权限 | 当前采用原生语义 HTML 与浏览器检查 |
| Three.js / Physics / Web Audio 专用技能 | [skills.sh](https://skills.sh/) 搜索范围 | 3D、物理、音画同步 | 没有验证足够可信且必要的专用技能 | 采用 Three.js 与浏览器官方 API 文档，不安装未知脚本 |

核对资料：

- [OpenAI Skills Catalog](https://github.com/openai/skills)，本次访问仍为官方目录；不把历史路径自动当作当前安装方式。
- [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html)，程序化杯体网格与法线。
- [Three.js ExtrudeGeometry](https://threejs.org/docs/pages/ExtrudeGeometry.html)，模型方案参考。
- [MDN Web Serial](https://developer.mozilla.org/en-US/docs/Web/API/SerialPort)，安全上下文、用户选取设备与浏览器支持限制。

不创建 buabui-design-system 专用 Skill：目前只有一个工程，产品规范保存在项目文档，尚没有跨工程复用需求。

字体使用 Noto Serif SC 在线字体及系统宋体回退。场景与杯体程序化建模；没有下载第三方图片、模型或音频。
