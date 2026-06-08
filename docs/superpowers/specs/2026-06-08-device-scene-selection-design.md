# 设备列表与 3D 场景联动设计

## 目标

让右侧设备列表与 3D 场景中的设备实例联动：

- 设备列表只显示 `state === "run"` 的在线设备
- 点击列表中的设备时，场景中高亮对应实例
- 同类型设备复用同一个 GLB 资源，但每台在线设备都要拥有独立的 3D 实例
- 中间设备信息卡与当前选中设备保持一致

## 当前现状

- `src/components/hud/dashboardData.json` 中有 6 台设备数据
- `src/components/hud/hudState.js` 目前只暴露了一个 `devices` 响应式数组
- `src/components/hud/DeviceList.vue` 直接渲染 `devices`
- `src/components/hud/RobotInfoCard.vue` 同时渲染所有 `run` 设备的 marker 卡片
- `src/components/twin/TwinDashboardView.vue` 只按类型固定加载 3 个设备模型
- `src/components/twin/deviceSceneConfig.js` 只定义了 `robot/dog/uav` 三种模型的基准位置

## 设计方案

### 1. 共享状态

在 `hudState.js` 中新增共享选择态和派生状态：

- `onlineDevices`：只保留 `state === "run"` 的设备
- `selectedDeviceId`：当前选中设备 id
- `selectedDevice`：当前选中的在线设备对象
- `selectDevice(deviceId)`：切换当前选中设备
- `pauseDevice(deviceId)`：将设备置为 `pause`

选择态规则：

- 首次进入页面时，默认选中第一台在线设备
- 如果当前选中设备变为 `pause`，自动兜底到第一台在线设备
- 如果没有在线设备，`selectedDeviceId` 和 `selectedDevice` 都为 `null`

### 2. 列表联动

`DeviceList.vue` 改为基于 `onlineDevices` 渲染：

- 右侧列表只显示在线设备
- 点击设备卡片时调用 `selectDevice`
- 当前选中项使用明显的边框/背景高亮
- 保留暂停按钮；暂停后该设备从列表中消失，并触发选中兜底

### 3. 中央信息卡

`RobotInfoCard.vue` 改为只展示当前选中的在线设备：

- 不再同时渲染所有运行中设备的 marker
- 只渲染 `selectedDevice`
- 暂停按钮直接作用于当前选中设备

### 4. 3D 设备实例

`TwinDashboardView.vue` 不再固定加载三个类型模型，而是根据在线设备动态实例化：

- 每台在线设备对应一个独立 3D 实例
- `robot/dog/uav` 继续复用现有 GLB
- 同类型多台设备基于该类型的基准位置做稳定错位排布

实例同步规则：

- `run -> pause`：对应实例从场景移除
- `pause -> run`：重新实例化到该类型对应的排布位置
- 当前选中设备变化时，只高亮对应实例

### 5. 场景高亮

设备高亮使用轻量且稳定的选择辅助对象：

- 为每个设备实例生成一个包围盒辅助高亮对象
- 默认隐藏所有高亮对象
- 只有 `selectedDeviceId` 对应的实例显示高亮

## 文件变更

- 修改：`src/components/hud/hudState.js`
- 修改：`src/components/hud/DeviceList.vue`
- 修改：`src/components/hud/RobotInfoCard.vue`
- 修改：`src/components/twin/TwinDashboardView.vue`
- 新增：`src/components/twin/deviceSceneLayout.js`
- 新增测试：`src/components/hud/hudState.test.js`
- 新增测试：`src/components/twin/deviceSceneLayout.test.js`

## 测试策略

### 状态层测试

- 仅 `run` 设备进入 `onlineDevices`
- 默认选中第一台在线设备
- 当前选中设备下线时自动切换
- 手动选择在线设备时，`selectedDevice` 同步变化

### 场景排布测试

- 只为在线设备生成场景实例
- 同类型设备共享同一个 GLB URL
- 同类型第 2 台设备位置与第 1 台不同
- 无人机保持高于地面设备的高度基线

## 风险与约束

- `SkeletonUtils.clone` 会复用部分底层资源，因此设备实例移除时只从场景摘除，不主动释放共享几何与材质
- 初版只做“列表 -> 场景”的单向选中联动，不扩展为场景点击反选列表
- 设备位置采用稳定排布函数，不引入新的业务坐标配置
