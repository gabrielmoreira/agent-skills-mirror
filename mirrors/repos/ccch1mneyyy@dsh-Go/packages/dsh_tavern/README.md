# dsh_tavern

纯 Dart 的 SillyTavern 1.19 兼容角色扮演与酒馆引擎（`package:dsh_tavern/dsh_tavern.dart`）。产品设计见 [docs/design/roleplay.md](../../docs/design/roleplay.md)，SPreset / Helper 宿主接线契约见 [docs/SPRESET-HOST.md](docs/SPRESET-HOST.md)，第三方许可声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 职责与模块地图

| 路径 | 职责 |
|---|---|
| `lib/dsh_tavern.dart` | 统一公开导出入口 |
| `lib/src/engine*.dart` | 核心引擎编排：单聊/群聊（`engine_group`）、后台导演（`engine_director`）、剧情章节与结局（`engine_story`）、动态秘密（`engine_secrets`）、卡事件桥（`engine_card_events`）、MVU（`engine_mvu`）、SPreset/Helper 脚本桥（`engine_spreset` / `engine_helper_*` / `engine_scripts*` / `engine_slash_*`）、创作与推演（`engine_authoring*` / `engine_gameplay*`） |
| `lib/src/prompt/` | 预设解析与宽容读取、PromptManager 组装、DeepSeek 后处理 |
| `lib/src/worldinfo/`、`lorebook_library.dart` | 卡内与独立世界书激活、条目预览与编辑 |
| `lib/src/macros/`、`regex/`、`slash/` | 宏展开、显示/发送正则与隔离 Worker、有限 STscript 命令执行 |
| `lib/src/state/`、`spreset/`、`mvu/` | 节点状态与声明式规则（JsonLogic）、SPreset 协议、MagVarUpdate 原生变量系统 |
| `lib/src/store/`、`io/`、`backup.dart` | SQLite 聊天树/分支持久化、角色卡（PNG/JSON）/预设/JSONL/DeepSeek 导出编解码、整库备份与恢复 |
| `lib/src/llm/` | 模型请求与 SSE 流式解码客户端 |
| `assets/spreset_page_runtime.js` | 交由 App WebView 宿主挂载的 SPreset 页面运行时脚本 |
| `tool/st_differential/` | SillyTavern 1.19.0 原始请求逐字节对拍台与上游源 pin（见 [tool/st_differential/README.md](tool/st_differential/README.md)） |

## 核心不变量与兼容边界

- **上游基准**：以 SillyTavern 1.19.0（`7e8663cd`）、Helper 4.12.2（`29331c36`）、SPreset（`53bd585d`）为行为参照；所有代码均为独立 Dart/JS 实现，不打包或运行上游源码。
- **持久化与流式耐久**：分支树与节点状态以 SQLite 为唯一事实源；流式正文按 500 ms 节流落盘检查点，回合终态强制落盘；删除节点/人设与撤销删除保持树一致性。
- **脚本与宿主隔离**：`TavernScriptHost` / `TavernSPresetScriptHost` 通过 `engine.scripts.attachHost(host)` 接入；`dsh_tavern` 保持纯 Dart 无 Flutter 依赖，WebView realm 与 UI 路由由 `app/` 负责。
- **第三方许可保护**：`lib/src/slash/{FUSE,UNICODE-NAME}-LICENSE.txt`、`lib/src/state/JSONLOGIC-LICENSE.txt` 与 `THIRD_PARTY_NOTICES.md` 为移植源码必需合规文件，不可删除。

## 验证命令

```sh
(cd packages/dsh_tavern && dart pub get && dart analyze && dart test)
```
