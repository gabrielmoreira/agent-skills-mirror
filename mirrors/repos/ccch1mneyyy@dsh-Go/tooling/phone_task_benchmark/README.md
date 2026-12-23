# task 路线的可重复基准

[English](README.en.md)

本工具把原有 25 个设备场景接到生产链：真实 MCP 派发与 task 准入 → 原生
Bridge → Dart Bridge → localhost HTTP/SSE → 原生子调用 → Sessions、Core 和
解释器。设备迁移、输入、事件、确认决定、人工接管及最终断言仍来自
`PhoneDeviceBenchmarks`。主侧为脚本决策；快档 oracle 只读实际请求 context，
看不到设备未来帧或迁移队列。

双向 JSON 行通道替代平台传输，支持原生等待最终结果时接收嵌套 Dart 回调。
Flutter codec、Android socket、真实引擎外层、真实 provider 和真机不在执行范围。

## 构建和执行

从仓库根目录执行，需要项目的 Kotlin/JVM、Dart 工具链和已解析的 Dart 包配置
（包含 `http` 和 SDK 依赖）。构建绑定本 checkout 的 `dsh_client`，Flutter 服务
桥使用测试端口；不需要 Android SDK。选择独立构建目录，每次结果目录必须是新的。

```sh
TASK_BENCH_BUILD="$PWD/../phone-task-build"
python3 tooling/phone_task_benchmark/build.py \
  --out "$TASK_BENCH_BUILD" --kotlinc /path/to/kotlinc --dart /path/to/dart \
  --packages app/.dart_tool/package_config.json --kotlin-heap-mib 256
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime > "$TASK_BENCH_BUILD/single.tsv"
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime --plans > "$TASK_BENCH_BUILD/run.tsv"
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime --time-accounting > "$TASK_BENCH_BUILD/single-time.json"
java -Xmx192m -cp "$TASK_BENCH_BUILD/benchmark.jar" \
  io.github.ccch1mneyyy.dsh_app.phone.benchmark.PhoneDeviceBenchmarksKt \
  --runtime --plans --time-accounting > "$TASK_BENCH_BUILD/run-time.json"
python3 tooling/phone_task_benchmark/run.py \
  --build "$TASK_BENCH_BUILD" --dart /path/to/dart \
  --baseline "$TASK_BENCH_BUILD/single.tsv" --out "$TASK_BENCH_BUILD/task"
python3 tooling/phone_task_benchmark/report.py \
  --single "$TASK_BENCH_BUILD/single.tsv" --run "$TASK_BENCH_BUILD/run.tsv" \
  --single-time "$TASK_BENCH_BUILD/single-time.json" --run-time "$TASK_BENCH_BUILD/run-time.json" \
  --task-dir "$TASK_BENCH_BUILD/task" --output-prefix "$TASK_BENCH_BUILD/comparison"
```

构建清单记录输入 SHA256，生产文件必须与 Git 头一致。未执行的 Android skill
服务只提供客户端令牌类型；`Reasons` 提取原文件完整叶对象。MCP、Bridge、任务
会话、Core、门禁和等待器均使用实际代码。每例保存请求、原生返回、断言和 stderr。
汇总生成逐场景 TSV、中文 Markdown 和输入哈希；三路线场景键必须完全对齐，
缺行、负控和夹具异常不能混入。输出不得与输入或另一输出互为同一文件。

## 指标边界

| 指标 | 实际记录点 |
|---|---|
| 主侧调用 | 脚本请求进入 MCP，不是物理 provider POST |
| 快档调用 | 生产 HTTP client 的每次 `send` |
| 主侧正文 | 实际收到的 `ToolOutput.text.length`，包括最终 task 正文 |
| 快档观测 | 实际 POST 中 `screens`/`collected_data` 的 UTF-16 长度，重发再次计入 |
| 内部原生正文 | 子调用返回文本，单列辅助，未送进模型的内容不算快档观测 |
| 逻辑耗时 | 单调夹具钟上的模型延时、设备迁移、捕获、等待、确认和人工耗时 |

快档观测不额外计入请求中的 system/goal/hint/步骤和 JSON；主侧按最终正文整段计，
其中的目标和步骤摘要也照计。两列不代表完整 prompt、HTTP/MCP 包装、图片或 token。
缺少 usage 保持未知。普通模型请求采用声明的 200 ms 延时；慢导航原有 500 ms
思考在对应读取边界保留。它们不是实测模型速度。生产 Dart Stopwatch/Timer 保持
真实运行；receipt duration 含消费者背压，另行保存。若模型延时与原生预启动重叠，
完整 elapsed 留空，不默认为串行或转成 0。

时间账本在每个既有 `advance` 调用记录互斥标签：主侧思考、快档思考、捕获、
派发、设备等待、确认/人工等待及未分配。事件回调不再次推进时钟；嵌套推进会失败。
标签不改变事件次序或原等待累计。汇总校验七项之和等于实际推进时间，未知完整
elapsed 不作完整差分；不按请求数乘统一延时反推。使用 `--time-accounting` 的
两份 JSON 可生成同一严格等价子集的分项差值。

基准口径与横向对比见 [docs/phone-eval/benchmark.md](../../docs/phone-eval/benchmark.md) 与 [docs/phone-eval/compare.md](../../docs/phone-eval/compare.md)。

## 后置核验和回退

每例先尝试 task，原操作顺序、返回、确认/拒绝和最终迁移断言继续执行。
`goal_verified` 仅表示这些基准断言通过。后台场景先执行真实公开 screen；人工
场景执行原生 handoff，再把实际非错误回包放进后续 task hint。计划 collect 没有
`until` 的版本明确回退到原 collect，保留五页上限和停止文本；这些主侧请求都计数。

慢导航先通过原 tap→Loading 断言。快档重复屏保护交回后，最多四次主侧恢复读取。
仅此场景、此阶段、成功纯读取、完整当前 Loading 可作不推进最终断言的辅助观察；
真实 Search results 才能完成。错误、超时和失败条件永不被后来成功清除。额外主/快
请求、正文和每次思考延时全部计入，混合恢复不称纯 task 自行完成。

报告分别展示全部已执行的描述性总数和相同严格等价子集的三路线比较。拒绝契约
或必要人工流程不等价的行保留失败；缺少后续工作的短时长不能算收益。主侧请求
减少也不能单独证明整体提速，必须同时看新增快档请求、观测和总时间。

## 有界检查

```sh
python3 -m unittest discover -s tooling/phone_task_benchmark -p 'test_rpc.py'
/path/to/dart tooling/phone_task_benchmark/dart/oracle_test.dart
python3 tooling/phone_task_benchmark/run.py \
  --build "$TASK_BENCH_BUILD" --dart /path/to/dart \
  --scenario slow-navigation --hold-loading --out "$TASK_BENCH_BUILD/negative-loading"
```

前两项验证通道和 oracle 输入边界，不能代替实际跨端执行。最后一项让独立负控
世界始终停在 Loading，保留原 Search results 断言和生产预算，预期
`goal_verified=false`；汇总脚本不接纳它为正常 25 行数据。

## 统一模型延时与 CI 运行

统一模型延时实验固定 24 个共同目标场景，
分别真实执行 legacy 控制、A/B/C/D 统一主/快延时和持续 Loading 负控。
`delay_sensitivity.py` 保留失败与未知，不动态筛选子集；粗网格和加密点也必须实际运行。
`run.py --main-delay-ms M --fast-delay-ms F` 同时覆盖所有主侧请求与快档 HTTP 请求，
包括旧慢导航的 500 ms 特例；省略两参数保持原模式。

`--native-classpath` 接收 `ci-runtime.init.gradle` 从实际 Gradle Test 导出的 JSON。
它与独立 `benchmark.jar` 是两种明确构建入口；CI 使用本次编译的完整原生生产类，
Dart 端仍使用上述 JSON 行传输和 Flutter 服务边界替身，不宣称执行 Android/Flutter codec。

## 技能回放 B 组

`replay.py --native-classpath <本次Gradle运行时JSON> --out <新目录>` 使用同一24题，
先真实执行read-plan训练，经现有编译器编译，再以fresh设备调用`run {skill,params}`。
拒编原因、偏离、恢复请求及六段账全部保留。它要求真实Gradle classpath，不使用
standalone jar。独立手动工作流默认选择`measurement=replay`；旧57点选择`delay-matrix`。
测法与基准说明见 [docs/phone-eval/benchmark.md](../../docs/phone-eval/benchmark.md)。

导出器在项目编译前和Test导出时检查相关源码的Git状态，回放再检查一次，并核对
三个时点的head/tree。检查范围为`app/android`、`tooling/phone_task_benchmark`与
`app/pubspec.yaml`/`app/pubspec.lock`；已暂存、未暂存或未忽略的未跟踪修改须先提交
或恢复，再重新构建。缺少`source_guard`的旧运行时JSON不能复用。导出时使用
`--no-configuration-cache`；完整本地命令及检查边界见上述对照文档。
