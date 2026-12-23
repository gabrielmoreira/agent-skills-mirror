# app

DSH Go 的 Flutter 应用：共享 Dart 界面与 Riverpod 状态（`lib/`），以及 Android（`android/` Kotlin）、iOS（`ios/` Swift/WidgetKit）、HarmonyOS（`ohos/` ArkTS）三端原生宿主。

- 全局架构与按功能找文件矩阵：[docs/architecture.md](../docs/architecture.md)
- 构建、验证与贡献契约：[README.md](../README.md)、[CONTRIBUTING.md](../CONTRIBUTING.md)
- iOS / HarmonyOS 工程说明：[ios/README.md](ios/README.md)、[ohos/README.md](ohos/README.md)

## 常用检查

```sh
(cd app && flutter pub get && flutter analyze && flutter test)
python3 app/tool/l10n_merge.py --check
python3 app/tool/guide_sync.py --check
```

## 手工串门文字评测（`tool/social_visit_eval.dart`）

不纳入普通 CI；使用真实模型生成外出名片与串门对白供人工评分（产物写入 `app/build/social-visit-eval/<UTC时间戳>.md`，比较模式另出 `-reveal.md`）：

```sh
cd app && flutter pub get
DEEPSEEK_API_KEY=... SOCIAL_VISIT_CASE=rain-tea dart tool/social_visit_eval.dart
DEEPSEEK_API_KEY=... SOCIAL_VISIT_CASE=rain-tea SOCIAL_VISIT_COMPARE=1 dart tool/social_visit_eval.dart
```

- `DEEPSEEK_API_KEY`：必需（缺省打印跳过并以 0 退出）。
- `SOCIAL_VISIT_CASE`：精确匹配 `test/companion/social/fixtures/visit_cases.json` 的 `id`（省略则全量运行）。
- `SOCIAL_VISIT_COMPARE=1`：A/B 盲评整段与逐轮生成（脚本底层调 `flutter test --no-pub tool/social_visit_eval_test.dart`）。
