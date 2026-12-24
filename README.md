# 跋桮 BuaBui

v0.5 可运行的网页体验，依据 [完整 V5.0 任务书](docs/requirements-v5.md)。

## 启动

### Streamlit 网页版

在仓库根目录运行 `python -m pip install -r requirements.txt` 和 `python -m streamlit run streamlit_app.py`。Streamlit Community Cloud 的入口选择 `streamlit_app.py`，分支选择 `main`。

每次修改前端后，依次运行 `npm test`、`npm run build` 和 `python scripts/build-standalone-html.py`。将更新后的 `BuaBui-standalone.html` 和源文件一起提交并推送，云端会加载这份网页。首次构建前运行 `npm ci`。

### Windows 桌面版

打包后双击 `release/BuaBui-win32-x64/BuaBui.exe`，不需要 Node.js、Edge 或本地预览服务。移动程序时保留整个 `BuaBui-win32-x64` 文件夹。重复打开会回到同一个窗口。

开发与打包：`npm run desktop`、`npm run package:windows`；运行界面验收：`npm run test:desktop`。桌面版复用原数字按键、3D 场景、声音和杯记功能，资源由安全的 `buabui://app/` 本地来源加载。文化资料链接在系统浏览器打开。

桌面版记录保存在用户目录的 `BuaBui` 应用数据中，与原浏览器记录独立；原记录不会删除，也不会自动迁移。需要备份时在原网页导出 JSON。目前项目还没有导入功能。

在 EasyInput 选择应用时，选择这个 `BuaBui.exe`，而不是旧 Edge 网页快捷方式。应用中心 KEY1—KEY7 仍对应数字 1—7，KEY8 返回首页。专属按键的窗口识别与双键按住/释放需要实板验收，打包成功不能替代该验收。第一版桌面端只验证 USB 键盘输入；浏览器串口设备选取未适配。

程序暂未代码签名；第一版是免安装文件夹，不提供安装器或自动更新。

### 网页版

安装 Node.js 24 或更新的 LTS 后，可双击 `start.cmd` 启动；或在本目录打开终端：

```powershell
npm ci
npm run dev
```

打开 http://127.0.0.1:5173/ 。关闭终端会停止预览。

```powershell
npm test
npm run build
npm run preview
```

构建文件位于 `dist`；需要 HTTP 服务，不要直接双击 HTML。端口 5173 被占用时，先关闭已有预览。

## 体验

首页进入问杯。按住数字 2、3 持起双筊，松开两键落杯；可以先后松开，只触发一次。手机可双指长按两个按钮，或使用「单手模式」先持起、再松手。持起后窗口失焦、切到后台或手指移出按钮会取消，避免误落杯。

1 点双蜡烛；4 上三炷香；5 静心；6 查看当前杯记；7 象征性添油；8 返回首页。建议先点蜡烛、再上香、再掷筊，也可直接问杯。设置中可重新映射八个功能键。旧默认配置自动升级；旧自定义配置按功能保留原键，点蜡烛使用空闲数字键，并在设置中提示核对。支持原生键盘焦点与减少动画。

同一件心事的杯序连续递增。当前杯记自动存为本地草稿；显式保存后标记为「已保存」。结束问事会开始新的 Session。心念簿支持编辑、删除、JSON 导出；分享 PNG 不包含心事、感受和笔记。记录属于当前浏览器和当前网站地址，换端口或浏览器不会共用。导出目前是可读 JSON，无导入功能。

## 当前实现与边界

- React + TypeScript + Vite；Three.js 立体庭院与交互器物；Web Audio；IndexedDB；无服务器、无 AI 密钥。
- 保留首页到问杯的镜头动画，重建中央正殿、两侧廊院、弯曲瓦面、分层燕尾脊、石柱、砖石立面和植物。香炉、烛台、油灯与筊杯重新雕琢，桌面标准模式增加接触阴影。用户提供的寺庙图片用作美术参考。这是原创文化场景示意，不是具体古建筑测绘复原。
- 两枚结果由浏览器加密随机数分别决定。圣筊 50%、笑筊 25%、阴筊 25% 是软件等概率假设，不是实物概率测量。
- 确定结果后运行约 2.8 秒受控轨迹，杯面、显示释义、记录使用同一结果。每枚三次碰撞，共用动画时间线触发音效。不是物理引擎模拟。
- 木质碰撞、纸声、点蜡烛、上香和添油使用合成声音。音效可以立即静音；后续替换为授权实录并进行耳机试听。
- 可用 WebGL 则显示 3D，失败则降级为杯面文字；轻量模式降低分辨率/阴影，减少动画缩短流程。降级版目前不还原完整 3D 动画。
- AI 尚未接入；没有模仿神明的 AI 文案。没有支付、账号、微信小程序版本。已有 [Streamlit 演示入口](https://buabui.streamlit.app/)，可用性以实际部署为准。功能分支请用本地独立版。
- [Skills 研究](docs/skills-research.md)、[硬件桥接](docs/hardware.md)、[验收与阶段](docs/acceptance.md)。

## 工程导航

`src/core.ts`：双键状态机、Session/Cast、随机结果。
`src/Scene.tsx`：3D 庭院、器物、受控落杯轨迹与镜头过渡。
`src/temple.ts`：独立寺庙与院落模型。
`src/audio.ts`：集中声音开关、音量和碰撞音。
`src/storage.ts`：IndexedDB、事务完成与失败处理。
`src/device.ts`：串口选取、换行 JSON 验证与断开处理。
`src/App.tsx`：交互、记录、文化馆与设置。
`tests/core.test.ts`：结果组合、连续记录、双键防重复和设备输入边界。
`tests/temple.test.ts`：模型顶点、索引、实例矩阵和建筑尺寸检查。
`src/cupGeometry.ts` 与 `tests/cup.test.ts`：筊杯实体几何及侧面朝向检查，避免侧面透出背景。

独立寺庙模型：`public/models/buabui-temple.glb`，可导入支持 glTF 的 3D 软件继续编辑。执行 `npm run export:model` 重新生成并验证；GLB 包含建筑、庭院、植物和固定内部光源，互动器物及动画在 `Scene.tsx` 中。

字体：Noto Serif SC（Google Fonts）与系统字体回退。建筑、器物模型、材质纹理和音效为代码生成。`public/temple-courtyard.png` 为用户提供的美术参考，当前不用于渲染。


仪式交互更新与本轮验证见 [仪式更新说明](docs/ceremony-update.md)。

当前场景更新见 [寺庙与器物重建](docs/remodel-v05.md)。[3D 场景恢复](docs/3d-scene-update.md) 为 v0.4 历史记录；[固定图片方案](docs/photo-scene.md) 为 v0.3 历史记录，已停用。

# 最新场景调整

正殿供桌后新增妈祖坐像与暖光，没有添加祈愿提示文字。坐像采用原创简化木雕模型，冠冕和宽袖坐姿参考[国立历史博物馆馆藏妈祖](https://tcmb.culture.tw/zh-tw/detail?id=14000075095&indexCode=MOCCOLLECTIONS)；供桌前移，神像位于后方，原有掷筊流程保持。

正殿门楣增加深木框、浅金色立体字“心誠則靈”。字形采用楷体轮廓，四字以几何模型呈现，跨设备不依赖安装字体；目前未采用智永或赵孟頫字帖集字。

依据新参考照片，已进一步重做龙头、鳞片、龙爪，并增加绿色檐口瓦当、滴水片、弯曲椽子、门廊雕饰带及灯笼。详见 [参考照片细节修整](docs/reference-carvings.md)。

四根蟠龙柱、七棵庭院大树、四处花坛和左右钟鼓亭已加入，问杯页面可手动触发“晨钟”“暮鼓”。详见 [场景调整说明](docs/dragon-garden.md)。
# 发布网页版

安装 Node.js 和 Python 并运行 `npm ci` 后，每次修改前端只需运行 `npm run build:streamlit`。测试或构建失败时，命令会停止。成功后将源码和 `BuaBui-standalone.html` 一起提交并推送到 main。此命令不会自动上传文件。


## 掷前决策映射

仅用于可逆的日常选择，不适用于重大人生、医疗、法律或财务决定。确认 A/B 后再持筊，结果仅供反思。感受按本次问事保存，最终选择逐杯记录。笑筊可缩问另开一次，原记录保留。
