# ST 1.19 请求对拍台与上游源 Pin

用于录制固定 SillyTavern 1.19.0 原始 HTTP 请求体并与 `packages/dsh_tavern` Dart 引擎逐字节比对（字段顺序、数字格式、空白均须一致；不向仓库提交或伪造 golden）。

## 固定上游来源（原始字节，禁改行尾/BOM）

| 组件 | 固定仓库与 Commit | 关键原始文件 |
|---|---|---|
| SillyTavern 1.19.0 | `SillyTavern/SillyTavern` `@ 7e8663cd9c184a550b37238218bdd32c6efc68e9` | `openai.js` 等 6 个 oracle 输入（原始 Git raw bytes，不可追加尾 LF） |
| SPreset | `starowo/starowo.github.io` `@ 53bd585da14248ba10baaede7fc7ed0cebe1eeeb` | `regex_bind/inject.js`（290,243 B，SHA-256 `4858bcb57530e3ff6ef68f0c94a4d291e2914c766c274f888e9a2fdf8d0efb59`，Git blob `efb49a4c8e7a713ada65116f8959183f7d1dd7a5`） |
| Helper 4.12.2 | `N0VI028/JS-Slash-Runner` `@ 29331c36fb9b2e880d4d488ff919317e1bc95684` | 完整源清单见 [../../docs/HELPER-GENERATION-SOURCES.json](../../docs/HELPER-GENERATION-SOURCES.json) |

## 本机录制与比对步骤

1. 启动固定提交的干净本地 ST 实例（关闭第三方扩展与自动加载上次聊天），打开新页面且保持未选中角色状态。
2. 在 `packages/dsh_tavern` 启动本地录制器（仅监听 `127.0.0.1:19091`，每次使用新输出目录，不外发真实模型请求）：
   ```sh
   node tool/st_differential/recorder.mjs --out st-recordings-run1
   ```
3. 在 ST 连接页选 Chat Completion / DeepSeek，将反向代理设为 `http://127.0.0.1:19091` 并连接（无需真实 Key）。
4. 在 ST 页面控制台加载浏览器驱动运行主夹具（`test/fixtures/st-differential.json`，20 组合成用例）：
   ```js
   var dshDiff = await import('http://127.0.0.1:19091/browser-driver.mjs');
   console.log(dshDiff.guardStatus());
   ```
5. 使用目录内比较脚本将录制目录与 Dart 捕获逐字节比对。
