# 定时调用后端服务

先发布 Go 服务，确认目标服务和路径，再创建任务。先用停用状态保存，避免验证前按计划执行。立即执行会真实调用服务，需确认业务允许本次写入。所有命令都支持 `--json`。任务和服务均可用 ID 或精确名称，同名时改用 ID。

```sh
tiana cron create --name daily --schedule '0 9 * * 1-5' --timezone Asia/Shanghai --disabled --json
tiana cron list --status unbound --json
tiana cron bind daily --function reports --path /scheduled --json
tiana cron get daily --json
tiana cron trigger daily --json
tiana cron executions daily --since 24h --json
tiana cron update daily --schedule '30 9 * * 1-5' --json
tiana cron enable daily --json
```

五段依次为分、时、日、月、星期。默认 Asia/Shanghai，星期日可用 0 或 7。上例在工作日 09:00 触发，更新后为 09:30。每 15 分钟可用 `*/15 * * * *`。用 get 检查未来五次触发时间。仅启用且已绑定的任务自动执行。改动存在短暂同步窗口，在途请求可完成。

## 保护回调

安装 `github.com/tianacloud/sdk-go@v1.5.0`。普通服务授权并不限定调用来源，专用接口用 `cron.HandlerFunc` 包装。不要向用户索取签名私钥。在已有 Go 服务中注册以下路由，导入 encoding/json、log、net/http、sync 和 github.com/tianacloud/sdk-go/cron。下例只在当前进程内演示同一个执行标识只打印一次。生产业务应把去重和业务写入放在同一数据库事务内，以覆盖沙箱重启和多实例执行。

```go
var seen sync.Map
http.HandleFunc("/scheduled", cron.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
    var event struct {
        Name        string `json:"name"`
        TriggerAt   int64  `json:"trigger_at"`
        TaskID      string `json:"task_id"`
        Schedule    string `json:"schedule"`
        Timezone    string `json:"timezone"`
        ScheduledAt int64  `json:"scheduled_at"`
        RunID       string `json:"run_id"`
        Manual      bool   `json:"manual"`
    }
    if err := json.NewDecoder(r.Body).Decode(&event); err != nil {
        http.Error(w, "invalid event", http.StatusBadRequest)
        return
    }
    if _, duplicate := seen.LoadOrStore(event.RunID, true); !duplicate {
        log.Printf("task=%s run=%s", event.TaskID, event.RunID)
    }
    w.WriteHeader(http.StatusNoContent)
}))
```

POST 请求使用 JSON。`name`、`task_id`、`schedule`、`timezone` 是任务快照，`trigger_at` 和 `scheduled_at` 分别为实际发送时间与计划分钟的 Unix 秒。`manual` 表示手动执行。`run_id` 与 X-Request-Id 可用于对照日志，同一任务同一计划分钟重复派发时保持一致，每次手动调用使用新标识。将 run_id 作为业务表的唯一键，命中已完成记录时直接返回成功。验签允许时间偏差 180 秒，有效期内仍可能收到重复请求。

## 排查与清理

- 手动执行等待回执。查看 status、http_status、duration_ms、response_snippet。执行记录保留 7 天，采集延迟时稍后刷新。
- 412 INSTANCE_DISABLED 先恢复服务，412 FUNCTION_NOT_PUBLISHED 先发布版本。403 CRON_SIGNATURE_INVALID 检查签名路径及原始正文。403 QUOTA_EXCEEDED 按 `tiana` 技能的“空间算力耗尽”指引核对所属空间的用量。
- 请求开始发送后不会自动重放，故障时可能漏发或重复。超时后按 run_id 核对结果，再决定是否补跑。
- `tiana cron disable daily` 停用，`tiana cron unbind daily` 保留定义并解绑。删除后端服务会一并删除关联任务。仅在用户确认删除后执行 `tiana cron delete daily --yes`。
