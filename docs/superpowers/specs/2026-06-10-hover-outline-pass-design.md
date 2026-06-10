# 建筑悬浮 OutlinePass 发光设计

**日期**: 2026-06-10

## 背景

当前双胞胎场景已经支持外部建筑模型加载、建筑标题显示、鼠标悬浮拾取，以及一套基于外扩壳体与 `UnrealBloomPass` 的建筑 hover 辉光效果。

本次需求希望将悬浮发光统一收敛到 Three.js 官方后处理链路，采用：

- `EffectComposer`
- `RenderPass`
- `OutlinePass`
- `ShaderPass(FXAAShader)`

并且交互规则收紧为：

- 只允许 hover 时显示描边发光
- 不保留点击选中态
- 鼠标移出或未命中对象时立即清空发光

## 目标

- 将当前建筑 hover 高亮改为 `OutlinePass` 驱动。
- 复用现有射线拾取链路，不重做一套新的交互入口。
- 保持建筑标题、相机控制、设备动画和 HUD 渲染不回退。
- 为后续扩展“按对象或材质设置描边目标”预留清晰的组合式函数入口。

## 约束

- 保持当前 Vue 3 + Three.js 技术栈，不引入新的后处理库。
- 不修改原始 GLB 资源。
- 不保留点击锁定高亮，也不引入新的业务选中状态。
- 高亮只在命中可交互建筑时出现，空白区域和 `pointerleave` 都需要立即清空。
- 兼容当前 `CSS2DRenderer` 标签层和 `OrbitControls`。

## 方案概述

将当前的双后处理与外扩壳体方案替换为单一描边后处理方案：

1. 初始化一条统一后处理链：`EffectComposer -> RenderPass -> OutlinePass -> ShaderPass(FXAAShader)`。
2. 移除 hover 发光壳体、bloom 图层切换和 `UnrealBloomPass` 相关渲染逻辑。
3. 保留现有 `pointermove` / `pointerleave` 射线拾取入口。
4. 当鼠标命中建筑子对象时，向上解析到建筑根节点，并收集其下所有可描边 `Mesh`。
5. 将收集到的 `Mesh[]` 写入 `outlinePass.selectedObjects`。
6. 鼠标移出或命中空白区域时，将 `selectedObjects` 重置为空数组。

## 交互规则

### Hover 显示

- 鼠标移动到可交互建筑上方时，当前建筑显示描边发光。
- 同一时刻只保留一个 hover 目标。
- 若连续命中同一建筑，不重复刷新目标数组。

### Hover 清空

- 鼠标移出渲染画布时立即清空发光。
- 鼠标移动到非建筑区域时立即清空发光。
- 不存在 click 选中、锁定、切换或空白点击取消等状态机。

## 渲染架构

### 新的后处理链路

`TwinDashboardView.vue` 中的渲染主链统一为：

1. `EffectComposer`
2. `RenderPass(scene, camera)`
3. `OutlinePass(size, scene, camera)`
4. `ShaderPass(FXAAShader)`

动画循环中统一调用：

- `controls.update()`
- `effectComposer.render()`
- `labelRenderer.render(scene, camera)`

### 移除的旧实现

以下能力将从场景实现中移除：

- `UnrealBloomPass`
- bloom layer 切换
- `renderSceneWithHoverBloom()`
- hover 外扩壳体几何体及其材质更新逻辑
- hover shell 相关控制面板参数

这样 hover 高亮将只由 `OutlinePass.selectedObjects` 决定，避免几何复制、额外图层管理和双通道合成。

## 对象命中与描边目标

### 命中链路

保留当前射线拾取基础流程：

1. `pointermove` 时更新标准化鼠标坐标
2. 使用 `raycaster` 对可交互建筑执行命中检测
3. 命中子对象后，通过 `resolveInteractiveBuildingRoot()` 向上找到建筑根节点
4. 依据建筑根节点生成描边对象数组
5. 更新 `outlinePass.selectedObjects`

### 描边目标收集

为了贴合当前组合式写法，不直接照搬文章中的 `onChangeModelMeaterial(name)` class 方法，而是收敛为组合式函数，例如：

- `collectOutlineMeshes(root)`
- `setHoveredOutlineObjects(rootOrNull)`

职责划分：

- `collectOutlineMeshes(root)`：遍历建筑根节点下所有可描边 `Mesh`，返回稳定数组
- `setHoveredOutlineObjects(rootOrNull)`：负责写入或清空 `outlinePass.selectedObjects`

这个抽象既能支持当前 hover 建筑，也给后续“通过对象名称选中模型局部材质”预留了同一入口。

## 参数配置

控制面板中的 hover 辉光参数将替换为更贴近 `OutlinePass` 的配置：

- `visibleEdgeColor`
- `hiddenEdgeColor`
- `edgeGlow`
- `edgeThickness`
- `edgeStrength`
- `pulsePeriod`

不再保留以下旧参数：

- `hoverShellOffsetRatio`
- `hoverShellOpacity`
- `hoverShellFeather`
- `hoverShellGlowIntensity`
- `hoverBloomStrength`
- `hoverBloomRadius`
- `hoverBloomThreshold`

`FXAA` 默认始终开启，不暴露为业务层开关。

## Resize 与降级处理

### Resize

窗口尺寸变化时，同步更新：

- `camera.aspect` 与 `camera.updateProjectionMatrix()`
- `renderer.setSize()`
- `effectComposer.setSize()`
- `outlinePass.setSize()`
- `effectFXAA.uniforms.resolution`
- `labelRenderer.setSize()`

这样可以避免窗口缩放后出现描边偏移、分辨率发虚或抗锯齿失效。

### 降级

- 若 `EffectComposer` 或 `OutlinePass` 初始化失败，则退回普通 `renderer.render(scene, camera)`，不阻断场景运行。
- 若当前 hover 建筑没有可描边 `Mesh`，则只是不显示发光，不抛出异常。
- 若建筑模型加载失败，只跳过该建筑的交互注册，不影响其他建筑。

## 文件边界

### 主要修改

- `src/components/twin/TwinDashboardView.vue`
  - 替换旧 hover 辉光渲染链
  - 初始化和销毁 `EffectComposer` / `OutlinePass` / `ShaderPass`
  - 接管 hover 命中后的描边对象设置
  - 调整 resize、动画循环和控制面板参数

### 辅助逻辑

- `src/components/twin/buildingSceneUtils.js`
  - 可能新增“收集描边 Mesh”之类的纯函数
  - 移除仅服务旧外扩壳体方案的工具函数

### 测试文件

- `src/components/twin/buildingSceneUtils.test.js`
  - 为新的描边对象收集逻辑补测试
- 如有必要，可新增更聚焦的 hover outline 纯逻辑测试文件

## 测试策略

### 自动化测试

不做 `OutlinePass` 像素级截图测试，优先补稳定的纯逻辑测试：

- 建筑根节点能正确收集其下所有可描边 `Mesh`
- 空根节点或无 `Mesh` 根节点返回空数组
- `resolveInteractiveBuildingRoot()` 仍能从子对象回溯到建筑根节点
- hover 清空逻辑在空目标时返回空描边数组

### 手工验证

1. 进入场景后，建筑标题仍正常显示。
2. 鼠标悬浮建筑时，当前建筑出现 Outline 描边发光。
3. 鼠标移开建筑或移出画布时，描边立即消失。
4. 鼠标移动到空白区域时，描边不会残留。
5. 旋转、缩放相机后，描边仍贴合建筑边缘。
6. 窗口 resize 后，描边与抗锯齿表现不明显退化。
7. HUD、退出按钮、路线记录面板、标签层仍可正常工作。
8. 设备路径动画和相机跟随不因渲染链调整而中断。

## 风险与取舍

- `OutlinePass` 的边缘表现依赖模型网格结构，视觉上会比外扩壳体更“描边化”，而不是整块泛光。
- 若建筑模型由大量子 `Mesh` 组成，hover 时需要为同一建筑维护一个 `Mesh[]`，应避免在每次鼠标移动时重复构造高成本数据。
- 本次不保留点击高亮，因此旧设计中的“hover 与 selected 优先级”逻辑将彻底删除。

## 非目标

- 不恢复或兼容 click 锁定高亮。
- 不在本次实现设备点击选中描边。
- 不保留旧 bloom 与新 outline 并存的双高亮模式。
- 不引入新的业务弹窗、详情面板或建筑信息交互。
