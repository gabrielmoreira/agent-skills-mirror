# tooling/ios/companion-voice

iOS 伙伴配音（`MethodChannel('dsh/companion_voice')`，最低 iOS 15）原生实现边界与测试说明。沿用 Dart 默认关闭、声音源选择与系统朗读回退合同，不新增麦克风权限声明。

## 通道合同（`dsh/companion_voice`）

| 方法 | 参数 | 行为与约束 |
|---|---|---|
| `ready` | `{language: "zh-CN"}` | 只查询系统可用 voice，不配置音频会话也不播放；返回 `bool`，失败保留旧选择 |
| `speak` | `{id, text, flush?, pitch?, rate?}` | 需先 `ready`；排入 TTS 队列，`flush=true` 仅清 TTS 域，参数拒绝不清旧队列 |
| `play` | `{id, path}` | 后台读取/解码并核时长，实际 `AVAudioPlayer.play()` 成功返回 `true`；替换旧 clip，保留 TTS 域 |
| `stop` | 无 | 结清 TTS 与 clip 两个输出域及待加载请求，返回 `null` |

## 音频会话与本地边界

- **双输出域隔离**：保留与 Android 一致的 TTS / clip 独立域，两者互不清空对方队列。
- **音频会话交接**：与宠物 PiP（见 [../pet-overlay-tests/README.md](../pet-overlay-tests/README.md)）共享同一音频协调器，各自持有独立成员 token，离开前由协调器按当前活跃成员交接会话，不以过期快照覆盖另一方。
- **隐私与文件边界**：仅读取约定缓存目录内的临时音频文件，不向日志回显文本或路径。
