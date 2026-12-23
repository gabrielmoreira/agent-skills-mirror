# tooling/ios/ish

构建 iOS 可选 Linux 客体内核 `DshGuest.framework`（固定上游 `OpenMinis/ish-arm64`，归属与许可文件见同目录 [LICENSE.txt](LICENSE.txt) 与 [SOURCE.txt](SOURCE.txt)，**均由构建脚本打包校验，不可删**）。N-API 桥接合同见 [../../../runtime/ios/guest/native/README.md](../../../runtime/ios/guest/native/README.md)。

## 构建命令（macOS + Xcode）

```sh
brew install meson ninja llvm lld
export PATH="$(brew --prefix llvm)/bin:$(brew --prefix lld)/bin:$PATH"

tooling/ios/build-ish.sh iphoneos app/ios/Engine/build/iphoneos/guest
tooling/ios/build-ish.sh iphonesimulator app/ios/Engine/build/iphonesimulator/guest

# 需先运行 tooling/ios/prepare-engine.sh 准备 NodeMobile 头文件
tooling/ios/build-guest-addon.sh iphoneos app/ios/Engine/build/iphoneos/guest
tooling/ios/build-guest-addon.sh iphonesimulator app/ios/Engine/build/iphonesimulator/guest
```

- `build.py` 先验证压缩包路径再解压（仅允许普通文件/目录），依次打 `build.patch` 与 `job-runtime.patch`，输出未签名 `DshGuest.framework`（含 `LICENSE.txt`、`SOURCE.txt`、`iSH-LICENSE.md`、`iSH-LICENSE.IOS` 与补丁副本）。

## 客体 DNS 准备边界

- 固定 Alpine minirootfs 含 CA 证书但无 `/etc/resolv.conf`。Apple 端 C 后端在每次串行任务启动前、挂载工作区之前，通过公开 `libresolv` API（链接 `-lresolv`）快照当前系统默认解析器的数字 IPv4/IPv6 nameserver，经 fakefs 写入 `resolv.conf`（保留数据库元数据）。
- 仅反映默认解析器，不覆盖 split-DNS/VPN 细粒度路由、scoped IPv6 或非标准端口，不硬编码公共 DNS；无可用服务器时写注释占位并允许离线任务继续运行。

## 离线回归验证

```sh
python3 tooling/ios/ish/test-build.py
python3 tooling/ios/ish/test-extract.py
python3 tooling/ios/ish/test-host-path-bounds.py
```
