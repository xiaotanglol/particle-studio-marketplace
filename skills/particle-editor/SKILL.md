---
name: particle-editor
description: 使用 Particle Studio 创建、预览和调整 OKSpin 粒子效果；读取编辑器确认的配置并应用到目标 Vue 项目。适用于粒子编辑器或其配置上下文，不用于其他动画。
---

通过 `particle_open` 打开编辑器。自然语言调整前，用 `particle_read` 读取指定 document id 的配置与 revision，再按需用 `particle_catalog` 查看该效果的参数和类型。用 `particle_update` 带 revision 保存调整；已打开的面板会同步。切换 effect 时提供完整 document，避免携带上一效果的无效参数。revision 冲突时重新读取并保留用户手动修改。

参数与项目当前 `ParticleEffects` API 一致：`base` 传组件，`effect` 是 `play` 的第一个参数，`options` 是第二个参数。Canvas 与 emitter 的细节参数在 `options.baseExt`；premium 只支持 `x/y/color/intensity`，不得声称修改其未开放的数量、速度等参数。修改贴图描述不影响 premium 内置图形。

用户要求生成未开放的行为时，说明需要扩展效果源码，并在其授权范围内处理。不要用无效参数假装完成。

面板的“添加到 Codex 上下文”只追加草稿，不发送。收到用户提交的确认配置后，读取目标文件及其 AGENTS.md，再局部接入效果；不自动覆盖整个组件。遵循当前对话的执行授权规则。

`texture.data` 为可持久化单张 data URL，`texture.images` 为完整图片组；接入时全部解码保存成项目素材并将路径数组传给 `options.resource.urls`，不要只取第一张。未传图时，樱花、钞票和彩带使用内置原色素材组，自定义图片优先。其他无 data/images 的效果按 texture 描述生成素材。不要写入运行时 Image、PIXI.Texture、临时 blob URL 或本机绝对素材地址。premium 不需要资源。原始配置可用 `particle_context` 获取。

新版三种 premium 使用 `particle-studio-premium-v2`：聚集吸附后爆开、多点升空烟花、光柱晶体奖励揭晓。名称和 options 接口不变。接入项目时必须检查其效果实现版本；确认配置的上下文会附上完整模块源码，可用来同步目标项目的 premiumEffects.js。也可读取插件根目录 `src/effects/premium.js`。不得只复制颜色/强度而声称已还原新版动画。

`canvasRibbonFall` 使用图片时，先检查目标实现是否支持 `resource.urls` / `images`；旧版只画几何彩带，需要同步插件 `src/effects/canvasRibbonFall.js`，并将其依赖的 `src/builtin-textures.json` 放到目标组件根目录（保持导入相对路径）。保留已有几何彩带调用的 `resource: false` 用法，不把图片组默默降为单张。

只安装插件不代表已发布在线市场。市场发布需要可访问的仓库和发布目标，未经授权不推送或发布。
