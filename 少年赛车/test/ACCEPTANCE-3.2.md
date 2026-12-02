# 3.2 验收清单

对照需求逐条给出验证方式；命令均在 少年赛车/ 目录执行。

| 需求 | 实现 | 验证 |
| --- | --- | --- |
| 浏览器直接运行、原生 ESM、单文件服务 | server.js 与 index.html 的 type=module | npm start 后访问 / 返回 200 |
| 无外部模型/贴图/音频 | 全程序化生成，无 CDN 引用 | 检索 src/ 无资源 URL |
| 架构文档 | ARCHITECTURE.md | 人工核对模块边界与不变量 |
| 5 个子任务边界 | 见 ARCHITECTURE 模块表 | 目录结构与表一致 |
| 完全手动驾驶 | stepVehicle 只读输入；人类不走 driverInput | npm test 中 hands-off 用例 |
| 检查点/圈数/罚时/最佳单圈 | race-rules.js、race-hud.js | test/race-rules.test.js、test/race-hud.test.js |
| 竞速 + 计时挑战 | rules: circuit / timeattack（另含 arcade） | test/v3-integration.test.js |
| 多点触控摇杆 + 踏板 | controls.js 与 data-control 按钮 | test/driver-controls.test.js |
| 安全区适配 | env(safe-area-inset-*) | 真机或刘海模拟 |
| 横屏提示 | .rotate-hint 仅竖屏显示 | 手机竖屏进入比赛可见 |
| 画质档位 | quality.js 四档 + 自动升降 | test/quality.test.js |
| 工程验证 | npm run check、npm test | 均需 0 失败 |
