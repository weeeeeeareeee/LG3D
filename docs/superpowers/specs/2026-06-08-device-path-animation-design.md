# 设备固定路径巡航与 TubeGeometry 路线显示设计

## 目标

在现有 `5173` 三维场景中，为在线设备增加固定巡航路径与路径动画：

- 所有在线设备都沿各自固定 3D 路径持续运动
- 场景中只显示当前选中设备的巡航路线
- 巡航路线使用 `TubeGeometry` 渲染为实体管线
- `focus-frame`、HUD 信息卡与镜头关注点继续跟随设备当前实时位置
- 设备取消选中后停止路线高亮，但设备本体继续沿路径巡航

## 需求范围

本次范围只覆盖“模拟固定路径巡航”：

- 路径点先写死在设备模拟数据中
- 在线设备才参与巡航
- 设备仍保留当前列表选中、HUD 跟随、相机 `lookAt` 联动
- 不扩展场景点击反选列表
- 不接入真实后端轨迹流

## 外部依据

本方案基于 three.js 官方能力设计：

- `TubeGeometry` 可沿 3D 曲线挤出管线几何体，用于显示当前巡航路线
- `CatmullRomCurve3` 可基于一组 `Vector3` 路径点生成平滑 3D 曲线
- `Curve#getPoint()` / `Curve#getPointAt()` 可按进度获取路径位置
- `Curve#getTangent()` / `Curve#getTangentAt()` 可用于推导设备朝向
- `MeshStandardMaterial` 可配合 `emissive` 与现有 bloom 风格做发光路线表现

参考：

- https://threejs.org/docs/pages/TubeGeometry.html
- https://threejs.org/docs/pages/CatmullRomCurve3.html
- https://threejs.org/docs/pages/Curve.html
- https://threejs.org/docs/pages/MeshStandardMaterial.html

## 当前现状

- `src/components/hud/dashboardData.json` 已有每台设备的固定 `scene.position`、`rotation`、`scale`
- `TwinDashboardView.vue` 已支持：
  - 在线设备实例化
  - 设备被选中后的 HUD 屏幕跟随
  - `focus-frame` 与 HUD 卡片跟随设备模型
  - 相机只 `lookAt` 选中设备，不移动相机位置
- 当前设备模型仍是静态摆放，不会沿路径运动
- 当前没有设备路线几何体，也没有路径动画驱动模块

## 设计方案

### 1. 数据模型

在 `src/components/hud/dashboardData.json` 的每台设备 `scene` 下新增路径字段：

```json
{
  "path": {
    "points": [[x, y, z], [x, y, z], [x, y, z]],
    "closed": true,
    "speed": 0.035,
    "tubeRadius": 0.18
  }
}
```

字段定义：

- `points`：设备固定巡航路径点数组
- `closed`：路径是否闭环
- `speed`：单位时间内的巡航进度推进速度
- `tubeRadius`：当前设备路线的管线半径

设计约束：

- 路径点全部使用世界坐标
- 每台在线设备都必须有独立路径
- 无人机路径允许带明显高度变化
- 地面设备路径默认保持近地高度

### 2. 场景路径描述

新增路径运动纯函数模块，负责把路径数据转为运行时对象：

- 将 `path.points` 转为 `THREE.Vector3[]`
- 用 `THREE.CatmullRomCurve3(points, closed, "centripetal")` 生成平滑曲线
- 使用曲线实例维护位置采样、朝向采样与等距推进

路径采样规则：

- 设备位置优先使用 `curve.getPointAt(progress)`
- 设备朝向优先使用 `curve.getTangentAt(progress)` 推导
- 如设备类型需要，可在朝向应用时叠加类型级旋转修正

选择 `getPointAt` / `getTangentAt` 而不是 `getPoint` / `getTangent`，是为了让设备沿路径的移动速度尽量按弧长均匀，而不是按控制点参数均匀。

### 3. 设备巡航动画

所有在线设备都持续巡航：

- 每个设备实例维护独立 `progress`
- 动画帧中按 `progress = (progress + speed * delta) % 1` 推进
- 根据路径实时更新模型位置与朝向
- 设备暂停或离线时停止更新并从在线实例集合中移除

这意味着：

- 设备实时位置不再等于原始 `scene.position`
- `scene.position` 只作为路径初始参考或兼容兜底值
- 当前所有跟随逻辑都应依赖“实例当前世界位置”，而不是静态初始位置

### 4. 路线显示

当前选中设备才显示路线：

- 所有在线设备内部都会生成路径曲线对象
- 只有 `selectedDeviceId` 对应的设备会创建并挂载 `TubeGeometry`
- 取消选中后隐藏路线网格，但设备本体继续运动
- 切换选中设备时销毁旧路线网格，创建新选中设备的路线网格

路线几何建议参数：

- `tubularSegments`: 80-160，按路径长度调节
- `radius`: 取设备 `path.tubeRadius`
- `radialSegments`: 8
- `closed`: 使用设备路径配置

### 5. 路线材质表现

路线使用明亮、可被 bloom 放大的管线材质：

- 采用 `MeshStandardMaterial`
- 使用偏亮底色与 `emissive`
- 保持中低粗糙度，使其在环境光下仍有识别度

视觉目标：

- 不抢建筑主体层次
- 在当前场景中能明显表达“当前设备正在执行的路线”
- 比 `focus-frame` 更偏“路径态”，比模型本体更偏“辅助态”

### 6. HUD 与镜头联动

以下联动保持不变，但数据来源切换为实时设备实例：

- `focus-frame`
- 中央信息卡
- HUD 屏幕坐标跟随
- 相机 `lookAt`

因为设备模型位置将由路径动画驱动，所以这些逻辑继续从当前实例包围盒投影采样即可，无需再绑定静态位置。

### 7. 文件拆分

建议新增并调整如下模块：

- 新增：`src/components/twin/devicePathMotion.js`
  - 生成路径曲线
  - 推进路径进度
  - 计算设备位置与朝向
- 新增：`src/components/twin/devicePathMotion.test.js`
- 新增：`src/components/twin/devicePathTube.js`
  - 创建/更新/销毁 `TubeGeometry` 路线网格
- 新增：`src/components/twin/devicePathTube.test.js`
- 修改：`src/components/hud/dashboardData.json`
  - 增加每台设备的固定路径数据
- 修改：`src/components/twin/deviceSceneLayout.js`
  - 把路径配置映射到场景实例条目
- 修改：`src/components/twin/TwinDashboardView.vue`
  - 接入设备巡航动画与选中路线渲染

## 运行时状态设计

每个设备实例的运行时状态建议包含：

```js
{
  model,
  hudAnchorLocal,
  pathCurve,
  progress,
  speed,
  routeMesh
}
```

说明：

- `model`：设备 GLB 实例
- `hudAnchorLocal`：HUD 投影锚点
- `pathCurve`：当前设备路径曲线
- `progress`：当前路径进度
- `speed`：进度推进速度
- `routeMesh`：当前设备路线网格，仅选中设备会实际挂场景

## 边界行为

### 1. 设备取消选中

- 停止显示路线网格
- 停止 `lookAt` 跟随
- 清空 HUD 跟随卡片
- 设备继续沿路径巡航

### 2. 设备切换选中

- 隐藏旧设备路线
- 显示新设备路线
- 相机目标与 HUD 跟随切到新设备实时位置

### 3. 设备暂停

- 设备从在线设备列表中消失
- 设备实例与路径曲线从场景同步移除
- 若它正被选中，则选中态按现有逻辑清空或兜底

## 测试策略

### 数据与布局测试

- 每台在线设备都能映射出合法 `path` 配置
- 路径点数组至少包含 2 个点
- 不同设备保留各自独立路径数据

### 路径运动测试

- 固定 `progress` 可得到稳定位置
- `closed` 路径能正确回环
- `getPointAt` 推进后位置发生变化
- `getTangentAt` 可提供设备前进方向

### 路线显示测试

- 只有当前选中设备会创建路线网格
- 切换选中设备时旧路线被移除
- 取消选中后路线网格不存在

### 联动回归测试

- `focus-frame` 仍跟着设备实时位置移动
- HUD 卡片仍跟着设备移动
- 相机继续只 `lookAt` 当前选中设备
- 设备描边线框不重新引入

## 风险与注意事项

- 路径点过少时，曲线过于生硬；过多时，数据维护成本上升
- `TubeGeometry` 是实体几何体，频繁重建会有额外开销，因此应只为当前选中设备保留一路实例
- 路径若后续会动态变更，需在曲线控制点更新后调用对应刷新逻辑；当前固定路径版本无需支持热更新
- 不同 GLB 的模型正前方向可能不同，朝向修正可能需要按类型单独校准

## 成功标准

完成后应满足：

- 打开 `http://127.0.0.1:5173/` 时，所有在线设备都在各自固定路径上巡航
- 点击右侧设备列表时，场景中只显示该设备当前巡航路线
- 路线以 `TubeGeometry` 呈现为实体管线
- `focus-frame`、HUD 信息卡、镜头关注点都会随设备巡航实时更新
- 取消选中后路线隐藏，但设备仍继续运动
