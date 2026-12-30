# 桌面版一次性签名虚拟机

日常使用见[桌面版发布](../../apps/desktop/RELEASING.zh-CN.md#隔离的签名-mac)。
以下步骤供发布维护者使用。公开 PR 仍由 GitHub 托管机器执行。

1. 在 Apple 芯片 Mac 上创建私有目录 `~/.open-artifacts-release/runner`，权限为 0700。
   把已验证签名的 [Lume](https://cua.ai/docs/lume/quickstart) 放入 `bin/lume.app`，
   将审查过的 `arm.mjs` 复制到私有目录。启动器需要 Node、GitHub CLI、SSH 以及管理本仓库 Runner
   和变量的权限。GitHub 登录仅保留在宿主机，禁止从工作流任务启动此脚本。
2. 在 `vms` 下用 Apple 原版恢复镜像创建 `oa-sign-base`。已验证的配置使用 Lume 0.11.20、
   macOS 27.3.1、10 个虚拟 CPU、20 GiB 内存、80 GiB 稀疏磁盘和 1920×1080 分辨率。
   采用 NAT，禁用目录共享、音频、剪贴板、VNC 和桥接网络。在虚拟机内安装 Apple 命令行工具，
   包括 Git、clang、notarytool 和 stapler。
3. 替换所有默认凭据。创建普通用户 `signer`，开机进入该用户桌面并运行 Finder，完成设置助理，
   关闭屏幕休眠。维护账户的主目录保持私有。SSH 仅允许公钥登录，关闭转发和 root 登录。
   专用私钥 `signer-key` 只保留在宿主机，公钥授权加上 `restrict`。核验虚拟机 SSH 主机公钥，
   用别名 `oa-sign-base` 写入 `known_hosts`。模板里不保存个人 Apple 账户或证书。
4. 下载官方 [GitHub Actions Runner](https://github.com/actions/runner/releases) 的 macOS arm64 包，
   与仓库 Runner 下载接口给出的 SHA-256 比对后，解压到 `/Users/signer/actions-runner`，保持未注册状态。
   将 `oa-sign-listen`、`oa-sign-preflight`、`oa-sign-network` 和 `check-job.sh`（改名为 `oa-check-job.sh`）
   安装在虚拟机的 `/usr/local/bin` 下，属主为 root，权限为 0755。
5. **只在虚拟机内**配置 root LaunchDaemon，用 `RunAtLoad` 运行 `/usr/local/bin/oa-sign-network`。
   它启用虚拟机防火墙，允许 NAT 网关发起 SSH、DNS、DHCP、公共 HTTP(S)、NTP 和回环通信，
   并卸载 Lume 的空共享卷。重启后核实无法访问私网，虚拟机没有签名身份，签名用户能通过 `oa-sign-preflight`。
6. 关闭模板，每次由宿主机从关机磁盘克隆新副本。首次配置或更新后依次运行 `--probe`、`mode=validate`
   和 `mode=package`，核实 GitHub 注册和副本在结束后都已删除。出错后从干净模板重建，不能把用过的副本当成模板。
