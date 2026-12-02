# 少年赛车 · 架构约定（3.2）

## 目标与约束

- Three.js 三维赛车，浏览器直接运行，原生 ES Module，单文件 Node 服务即可启动。
- 不使用外部模型、贴图、音频文件与 CDN；车辆、场景、程序纹理、音效全部运行时生成。
- 移动端优先：多点触控、安全区、横屏提示；默认按旗舰机性能取画质，弱机再由运行时降档兜底。
- 驾驶完全手动：人类玩家不接受赛道几何提供的转向指令，也没有自动回中。

## 模块边界

| 子任务 | 模块 | 职责 | 不负责 |
| --- | --- | --- | --- |
| 赛道与环境 | tracks.js, track-scenery.js, surface-textures.js, sky-environment.js, postfx.js | 赛道几何、路肩与护栏、场景 kit、程序材质、天空与环境反射、后处理 | 车辆物理、比赛判定 |
| 车辆物理与 AI | driving.js, simulation.js, drift.js, drift-score.js | 世界坐标车辆运动、抓地与漂移、AI 驾驶、比赛状态推进、漂移计分 | DOM、渲染细节 |
| 特效与音效 | effects.js, audio.js, light-show.js | 粒子与尾焰、合成引擎声与音乐、灯光秀 | 比赛结果判定 |
| 镜头与 HUD | presentation.js, renderer.js, race-hud.js, course-guidance.js | 跟车/引擎盖/广角镜头、场景渲染、HUD 与弯道提示 | 修改权威比赛状态 |
| 主循环与菜单 | game.js, controls.js, mobile.js, events.js, quality.js, items.js | 帧循环、输入、房间与菜单、移动端外壳、画质档位 | 直接改物理常量 |

## 共享配置

- tracks.js：CARS、ENGINES、TRACKS 数据表；ROAD_HALF（路面半宽）、SPEED_SCALE（全员统一降速系数）、steeringLimit（随速度收敛的转向上限）。
- quality.js：QUALITY_LEVELS 四档（流畅/均衡/高清/精细）与 deviceBudget、AdaptiveQuality 升降档策略。
- drift-score.js：档位分值、连击倍率上限、空闲重置时间。
- 端口与启动：server.js 默认 3210，PORT 可覆盖；PWA 清单 manifest.webmanifest。

## 事件与数据流

1. 输入：controls.read() 返回 steer/throttle/brake/drift/nitro 等纯值对象。
2. 物理：stepVehicle 只读输入与世界状态；driving.js 不向人类写转向。
3. 判定：simulation.stepRace 与 race-rules.js 写 race.events，形成权威事件流。
4. 表现：renderer.render 与 race-hud 只读状态；HUD 不得改写 race。
5. 跨模块通知：src/events.js 的 bus 只广播不可变事实（如 drift:tier），订阅方不得回写状态。
6. 渲染层通知：graphics-quality、graphics-lost、graphics-restored 为 DOM CustomEvent。

## 不变量

- 人类玩家永远不调用 driverInput；只有 AI 走该函数。
- 检查点必须按顺序通过，越界按 ROAD_HALF 判定并计罚时。
- 联机模式服务端拥有权威状态，客户端只做插值与渲染。
- 各模块不得跨租户读取或修改账户数据（本仓库无此逻辑）。

## 扩展点

- 新玩法：在 simulation.createRace 的 rules 分支注册，并在 race-rules.js 实现判定。
- 新赛事视觉：TRACKS 增加主题，track-scenery.js 与 sky-environment.js 按 theme 分派。
- 新触控操作：controls.js 增加 data-control 键位，index.html 增加按钮，mobile.js 负责外壳能力。
