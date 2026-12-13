# 滚母工具箱 (GunMu Toolbox)

基于 **.NET 10 (WinForms + ASP.NET Core Minimal API + WebView2)** 构建的原生轻量级 Windows 桌面硬件检测与系统运维工具箱（单文件体积仅 ~2.4 MB）。

## 核心功能
- **硬件与外设体检**：实时读取 CPU 型号、物理内存容量、独立/核显信息、固定磁盘分区占用率及笔记本电池状态。
- **网络与端口诊断**：一键获取内网/公网出口 IP、常见节点延迟测试、同网段局域网设备并发扫描、本地端口占用查询与一键强杀进程。
- **系统快捷运维**：内置刷新 DNS 缓存、快速唤起设备管理器/服务管理/注册表/环境变量面板、内存占用 Top 8 进程雷达。
- **原生桌面特性**：单文件封装、自动请求 UAC 管理员提权、全局 `Mutex` 单实例防多开唤醒、内置反调试保护。

## 环境要求与构建方式
1. 安装 [.NET 10.0 SDK](https://dotnet.microsoft.com/)（Windows x64）。
2. 克隆仓库并在项目目录执行发布命令：
```bash
dotnet publish HardwareAPI.csproj -c Release -r win-x64 --self-contained false -o ./ReleaseExe