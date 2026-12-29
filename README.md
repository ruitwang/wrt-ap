# FIT-AP 瘦 AP 客户端独立安装包

> **声明 / Notice**：本项目代码由 AI 生成（AI-generated code），仅供学习与技术交流使用，部署前请自行评估与测试。

适用于 OpenWrt / ImmortalWrt / ZWRT（需使用 `ucode` 版 LuCI），配合 `wrt-ac` 控制器使用。

## 包含组件
- `etc/config/fit_ap`：Fit-AP 默认配置
- `etc/init.d/fit-ap-agent`：procd 守护进程启动脚本
- `etc/hotplug.d/net/99-fit-ap-offload`：网口热插拔硬件加速挂载
- `etc/uci-defaults/99-fit-ap`：一键转纯瘦 AP 初始化脚本（关闭防火墙/DHCP、LAN 改 DHCP 客户端等）
- `usr/libexec/fit-ap-agent`：与 AC 通信的心跳、状态上报与配置/升级执行客户端
- `usr/libexec/fit-ap-offload`：硬件转发加速控制脚本
- `usr/libexec/rpcd/luci.fit-ap`：RPCD 后端接口
- `usr/share/luci/menu.d/luci-app-fit-ap.json`、`usr/share/rpcd/acl.d/luci-app-fit-ap.json`：LuCI 菜单与权限
- `www/luci-static/resources/view/services/fit-ap.js`：LuCI 前端状态页

## 依赖要求
目标设备需已安装：
- `ucode`、`ucode-mod-fs`、`ucode-mod-ubus`、`ucode-mod-uci`
- `rpcd`、`uhttpd`

## 安装方法
将 `fit-ap.tar.gz` 上传到目标 AP 的 `/tmp` 后执行：

1. **仅安装 Fit-AP 服务（保留设备现有网络配置）**：
```sh
cd /tmp
tar -xzf fit-ap.tar.gz
cd fit-ap
sh install.sh
```

2. **安装并一键转为纯瘦 AP（会关闭防火墙/dnsmasq，并将 LAN 设为 DHCP）**：
```sh
sh install.sh --convert-ap
```

## 卸载方法
```sh
cd /tmp/fit-ap
sh uninstall.sh
```
