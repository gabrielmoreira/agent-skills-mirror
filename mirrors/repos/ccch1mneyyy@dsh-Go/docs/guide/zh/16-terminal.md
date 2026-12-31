# 终端

对话的终端：和 AI 用同一个工作区跑命令。命令在主机上执行——本机引擎就在这台手机上，远程主机在你的电脑或服务器上。

终端属于当前对话，先打开一个对话。

<!-- nav: catalogAllFeatures,catalogTerminal -->
`全部功能 › 终端`

页面顶部是**终端**和当前目录，下面一排页签，再下面是终端内容，键盘上方有一行按键。

## 页签

- 打开页面时，主机上保留的终端会逐个恢复；一个都没有就新建一个。
- 每个页签是主机上的一个独立终端，常驻在主机上，不随手机界面关闭。
- 离开页面只是断开显示：命令继续在主机上跑，回到页面会重新接上。
- 关掉页签才会结束里面的进程。进程已经结束的页签停在结束状态，不会自动重开。

## 按键

键盘上方的按键行是终端常用的控制键，比如中断、退出、补全和方向键；需要组合键时先点修饰键再点按键。

点终端可重新唤起软键盘；也可以用右上角「更多」里的「唤起键盘」。长按终端文字后拖动可选择一段，点「复制」。不用先选中文字，从「更多」里点「粘贴」就能把剪贴板文字发到当前终端。

跨页复制时，点当前终端的「更多」→「选择文字」。这里显示打开时保留的输出，可滚动选字或点「全部复制」。此后到达的新输出仍在终端里，不会打断选区。

## 安装常用 Ubuntu 工具

<!-- nav: commonSettings,hubSettingsEngine,engineUbuntuTools -->
`设置 › 本机引擎 › 安装常用 Ubuntu 工具`

在 Android 上连接已启动的**本机**引擎。主机支持独立终端时，在**更多**一栏点**安装常用 Ubuntu 工具**，会在新终端里预填 `apt-get update && apt-get install curl unzip zstd jq less file`。可以先修改包名，再按回车联网安装。安装时请检查 APT 列出的包和占用空间，再确认。

## 在 Android 本机终端使用 GitHub

确认当前是**本机**，并已安装 Git 和 GitHub CLI。要在这个环境中让 Git HTTPS 复用 GitHub 登录，可依次运行以下命令，并按浏览器提示授权。

```sh
gh auth login --hostname github.com --web --git-protocol https
gh auth setup-git --hostname github.com
gh auth status --hostname github.com
```

这份登录由当前环境的 [GitHub CLI](https://cli.github.com/manual/gh_auth_login) 管理。系统凭据库不可用时，凭据可能以明文保存到配置文件。只在信任的环境登录，不要把授权码、令牌或配置文件发到对话里。参见 [Git HTTPS 凭据配置](https://cli.github.com/manual/gh_auth_setup-git) 与 [退出登录](https://cli.github.com/manual/gh_auth_logout)。

## 注意

Android 在本机引擎页打开**网络代理**，填写可信的 `http://` 或 `https://` 地址，不要包含账号密码。`127.0.0.1` 指手机本身。下次正常启动时，本机 DSH 和继承其网络设置的工具会使用这个代理。引擎回环连接保持直连。安全模式不加载这项偏好。应用市场、下载和远程连接有各自的网络路径。

需要区分 HTTP 与 HTTPS 代理时，请清空页面里的地址，再按需修改 `/root/.dsh/.env` 中的 `HTTP_PROXY` 和 `HTTPS_PROXY`，保留其他设置。`NO_PROXY` 中列出的直连地址依然有效。工作目录下的 `.env` 不能设置这些变量。保存后重启本机引擎。

- 终端里的命令以主机上的用户身份运行，能读写主机上的文件；App 不会逐条替你确认命令。
- 远程主机断开后，终端还在主机上跑；重新连上再打开页面就能接回。
- 停止或重置本机引擎后，本机终端里的进程也会结束。

相关：[本机引擎与远程主机](03-engine-hosts.md)。
