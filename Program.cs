using Microsoft.Extensions.FileProviders;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Diagnostics;
using System.Management;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;
using System.Text.RegularExpressions;

[assembly: SupportedOSPlatform("windows")]

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        using var mutex = new System.Threading.Mutex(true, @"Global\GunMuToolbox_SingleInstance_Mutex", out bool isNewInstance);
        if (!isNewInstance)
        {
            BringExistingWindowToFront("滚母工具箱");
            return;
        }

        System.Windows.Forms.Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        System.Windows.Forms.Application.ThreadException += (_, e) =>
        {
            MessageBox.Show($"界面线程异常：\n{e.Exception.Message}\n\n{e.Exception.StackTrace}", "滚母工具箱 - 启动异常", MessageBoxButtons.OK, MessageBoxIcon.Error);
        };
        AppDomain.CurrentDomain.UnhandledException += (_, e) =>
        {
            if (e.ExceptionObject is Exception ex)
            {
                MessageBox.Show($"程序发生未捕获异常：\n{ex.Message}\n\n{ex.StackTrace}", "滚母工具箱 - 致命异常", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        };

        try
        {
            StartAntiDebugGuard();

            var builder = WebApplication.CreateBuilder(args);
            builder.Services.AddCors(options =>
            {
                options.AddDefaultPolicy(policy => policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
            });

            var app = builder.Build();
            app.UseCors();

            // ================= 1. 静态文件托管 =================
            var devWwwroot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, @"..\..\..\wwwroot"));
            if (Directory.Exists(devWwwroot))
            {
                var fileProvider = new PhysicalFileProvider(devWwwroot);
                app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = fileProvider });
                app.UseStaticFiles(new StaticFileOptions { FileProvider = fileProvider });
            }
            else
            {
                IFileProvider embeddedProvider;
                try
                {
                    embeddedProvider = new ManifestEmbeddedFileProvider(Assembly.GetExecutingAssembly(), "wwwroot");
                }
                catch
                {
                    embeddedProvider = new EmbeddedFileProvider(Assembly.GetExecutingAssembly(), "HardwareAPI.wwwroot");
                }
                app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = embeddedProvider });
                app.UseStaticFiles(new StaticFileOptions { FileProvider = embeddedProvider });
            }

            // ================= 2. 硬件与外设接口 =================

            // [接口 1] 获取硬件信息 (CPU / 内存 / 显卡 / 操作系统)
            app.MapGet("/api/hardware", () =>
            {
                try
                {
                    string cpuName = "未知处理器";
                    using (var searcher = new ManagementObjectSearcher("SELECT Name FROM Win32_Processor"))
                    {
                        foreach (var obj in searcher.Get())
                        {
                            cpuName = obj["Name"]?.ToString()?.Trim() ?? cpuName;
                            break;
                        }
                    }

                    double totalMemoryGb = 0;
                    using (var searcher = new ManagementObjectSearcher("SELECT TotalPhysicalMemory FROM Win32_ComputerSystem"))
                    {
                        foreach (var obj in searcher.Get())
                        {
                            if (ulong.TryParse(obj["TotalPhysicalMemory"]?.ToString(), out ulong bytes))
                                totalMemoryGb = Math.Round(bytes / (1024.0 * 1024 * 1024), 1);
                            break;
                        }
                    }

                    var gpus = new List<string>();
                    using (var searcher = new ManagementObjectSearcher("SELECT Name FROM Win32_VideoController"))
                    {
                        foreach (var obj in searcher.Get())
                        {
                            var name = obj["Name"]?.ToString()?.Trim();
                            if (!string.IsNullOrEmpty(name)) gpus.Add(name);
                        }
                    }

                    string osName = Environment.OSVersion.VersionString;
                    using (var searcher = new ManagementObjectSearcher("SELECT Caption, BuildNumber FROM Win32_OperatingSystem"))
                    {
                        foreach (var obj in searcher.Get())
                        {
                            var caption = obj["Caption"]?.ToString()?.Trim() ?? "";
                            var build = obj["BuildNumber"]?.ToString()?.Trim() ?? "";
                            if (int.TryParse(build, out int b) && b >= 22000)
                                caption = caption.Replace("Windows 10", "Windows 11");
                            if (!string.IsNullOrEmpty(caption))
                            {
                                osName = string.IsNullOrEmpty(build) ? caption : $"{caption} (Build {build})";
                            }
                            break;
                        }
                    }

                    return Results.Ok(new
                    {
                        cpu = cpuName,
                        memory = $"{totalMemoryGb} GB",
                        gpu = gpus.Count > 0 ? string.Join(" / ", gpus) : "未知显卡",
                        os = osName
                    });
                }
                catch (Exception ex)
                {
                    return Results.Problem($"读取硬件失败: {ex.Message}");
                }
            });

            // [接口 2] 获取磁盘容量与笔记本电池状态
            app.MapGet("/api/disk-battery", () =>
            {
                try
                {
                    var disks = DriveInfo.GetDrives()
                        .Where(d => d.IsReady && d.DriveType == DriveType.Fixed)
                        .Select(d =>
                        {
                            double totalGb = Math.Round(d.TotalSize / (1024.0 * 1024 * 1024), 1);
                            double freeGb = Math.Round(d.AvailableFreeSpace / (1024.0 * 1024 * 1024), 1);
                            double usedGb = Math.Round(totalGb - freeGb, 1);
                            int percent = totalGb > 0 ? (int)Math.Round(usedGb / totalGb * 100) : 0;
                            return new
                            {
                                name = d.Name.TrimEnd('\\'),
                                label = string.IsNullOrWhiteSpace(d.VolumeLabel) ? "本地磁盘" : d.VolumeLabel,
                                totalGb,
                                freeGb,
                                usedGb,
                                percent
                            };
                        }).ToList();

                    object? battery = null;
                    using (var searcher = new ManagementObjectSearcher("SELECT EstimatedChargeRemaining, BatteryStatus FROM Win32_Battery"))
                    {
                        foreach (var obj in searcher.Get())
                        {
                            int charge = Convert.ToInt32(obj["EstimatedChargeRemaining"] ?? 0);
                            int status = Convert.ToInt32(obj["BatteryStatus"] ?? 0);
                            string statusText = status switch
                            {
                                1 => "电池放电中",
                                2 => "已接通电源",
                                3 => "已充满",
                                6 or 7 or 8 or 9 => "正在充电",
                                _ => "供电正常"
                            };
                            battery = new { hasBattery = true, charge, statusText };
                            break;
                        }
                    }

                    battery ??= new { hasBattery = false, charge = 0, statusText = "台式机或无电池设备" };
                    return Results.Ok(new { disks, battery });
                }
                catch (Exception ex)
                {
                    return Results.Problem($"读取磁盘或电池失败: {ex.Message}");
                }
            });

            // ================= 3. 开发与网络接口 =================

            // [接口 3] 一键网络诊断（对齐前端 aliDns / steam / github 扁平字段，采用 TCP 443 握手测通防禁 Ping）
            app.MapGet("/api/network", async () =>
            {
                string localIp = "未获取到内网 IP";
                try
                {
                    using var socket = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, 0);
                    socket.Connect("223.5.5.5", 65530);
                    if (socket.LocalEndPoint is IPEndPoint endPoint)
                        localIp = endPoint.Address.ToString();
                }
                catch { }

                async Task<string> PingHostAsync(string host)
                {
                    try
                    {
                        using var ping = new Ping();
                        var reply = await ping.SendPingAsync(host, 2000);
                        return reply.Status == IPStatus.Success ? $"{reply.RoundtripTime} ms" : "超时";
                    }
                    catch { return "不可达"; }
                }

                async Task<string> TcpPingAsync(string host, int port)
                {
                    try
                    {
                        var sw = Stopwatch.StartNew();
                        using var tcp = new TcpClient();
                        var connectTask = tcp.ConnectAsync(host, port);
                        if (await Task.WhenAny(connectTask, Task.Delay(2500)) != connectTask)
                            return "超时";
                        await connectTask;
                        sw.Stop();
                        return $"{sw.ElapsedMilliseconds} ms";
                    }
                    catch { return "不可达"; }
                }

                var tAli = PingHostAsync("223.5.5.5");
                var tSteam = TcpPingAsync("steamcommunity.com", 443);
                var tGithub = TcpPingAsync("github.com", 443);

                await Task.WhenAll(tAli, tSteam, tGithub);

                return Results.Ok(new
                {
                    localIp,
                    aliDns = tAli.Result,
                    steam = tSteam.Result,
                    github = tGithub.Result
                });
            });

            // [接口 4] 局域网同网段并发扫描
            app.MapGet("/api/lan-scan", async () =>
            {
                string localIp = "";
                try
                {
                    using var socket = new Socket(AddressFamily.InterNetwork, SocketType.Dgram, 0);
                    socket.Connect("223.5.5.5", 65530);
                    if (socket.LocalEndPoint is IPEndPoint ep) localIp = ep.Address.ToString();
                }
                catch { }

                if (string.IsNullOrEmpty(localIp))
                    return Results.BadRequest(new { success = false, message = "无法确定当前局域网网段" });

                var parts = localIp.Split('.');
                string subnet = $"{parts[0]}.{parts[1]}.{parts[2]}";

                var tasks = Enumerable.Range(1, 254).Select(async i =>
                {
                    string ip = $"{subnet}.{i}";
                    try
                    {
                        using var ping = new Ping();
                        var reply = await ping.SendPingAsync(ip, 300);
                        if (reply.Status == IPStatus.Success)
                        {
                            string hostName = ip == localIp ? "本机" : "在线设备";
                            if (ip != localIp)
                            {
                                try
                                {
                                    var dnsTask = Dns.GetHostEntryAsync(ip);
                                    if (await Task.WhenAny(dnsTask, Task.Delay(250)) == dnsTask)
                                        hostName = (await dnsTask).HostName;
                                }
                                catch { }
                            }
                            return new { ip, hostName, ms = reply.RoundtripTime, latency = $"{reply.RoundtripTime} ms", isSelf = ip == localIp };
                        }
                    }
                    catch { }
                    return null;
                });

                var found = (await Task.WhenAll(tasks)).Where(x => x != null).ToList();
                return Results.Ok(new { success = true, subnet = $"{subnet}.0/24", localIp, devices = found });
            });

            // [接口 5] 查询当前公网出口 IP
            app.MapGet("/api/public-ip", async () =>
            {
                var handler = new HttpClientHandler { UseProxy = false };
                using var http = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(3) };
                http.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0");

                string[] apis =
                {
                    "https://4.ipw.cn",
                    "http://ip.3322.net",
                    "https://myip.ipip.net",
                    "https://ddns.oray.com/checkip",
                    "https://api.ipify.org"
                };

                var tasks = apis.Select(async api =>
                {
                    var text = await http.GetStringAsync(api);
                    var m = Regex.Match(text, @"\b(?:\d{1,3}\.){3}\d{1,3}\b");
                    if (m.Success) return m.Value;
                    throw new Exception("No IP");
                }).ToList();

                while (tasks.Count > 0)
                {
                    var finished = await Task.WhenAny(tasks);
                    tasks.Remove(finished);
                    try
                    {
                        var ip = await finished;
                        if (!string.IsNullOrWhiteSpace(ip))
                            return Results.Ok(new { success = true, ip });
                    }
                    catch { }
                }
                return Results.Problem("公网 IP 查询超时，请检查网络连接");
            });

            // [接口 6] 查询本地端口占用进程 & 一键强杀进程
            app.MapGet("/api/port/{port:int}", (int port) =>
            {
                try
                {
                    var psi = new ProcessStartInfo("netstat", "-ano")
                    {
                        RedirectStandardOutput = true,
                        UseShellExecute = false,
                        CreateNoWindow = true
                    };
                    using var proc = Process.Start(psi);
                    string output = proc?.StandardOutput.ReadToEnd() ?? "";
                    proc?.WaitForExit();

                    var matches = new List<object>();
                    var seenPids = new HashSet<int>();
                    var regex = new Regex($@"^\s*(TCP|UDP)\s+\S+:{port}\s+\S+\s+(\S+)?\s*(\d+)\s*$", RegexOptions.Multiline);

                    foreach (Match m in regex.Matches(output))
                    {
                        if (int.TryParse(m.Groups[3].Value, out int pid) && pid > 0 && seenPids.Add(pid))
                        {
                            string procName = "未知进程";
                            try { procName = Process.GetProcessById(pid).ProcessName + ".exe"; } catch { }
                            matches.Add(new
                            {
                                protocol = m.Groups[1].Value,
                                state = string.IsNullOrWhiteSpace(m.Groups[2].Value) ? "LISTEN" : m.Groups[2].Value,
                                pid,
                                processName = procName
                            });
                        }
                    }
                    return Results.Ok(matches);
                }
                catch (Exception ex)
                {
                    return Results.Problem($"查询端口失败: {ex.Message}");
                }
            });

            app.MapPost("/api/port/kill/{pid:int}", (int pid) =>
            {
                try
                {
                    if (pid == Environment.ProcessId)
                        return Results.BadRequest(new { message = "不能结束工具箱自身进程" });

                    var proc = Process.GetProcessById(pid);
                    proc.Kill(true);
                    return Results.Ok(new { message = $"已成功结束进程 (PID: {pid})" });
                }
                catch (Exception ex)
                {
                    return Results.BadRequest(new { message = $"结束失败（可能需要管理员权限）: {ex.Message}" });
                }
            });

            // ================= 4. 日常与系统管理接口 =================

            // [接口 7] Windows 系统快捷控制台指令
            app.MapPost("/api/sys/exec/{action}", (string action) =>
            {
                try
                {
                    string sys32 = Environment.GetFolderPath(Environment.SpecialFolder.System);
                    string winDir = Environment.GetFolderPath(Environment.SpecialFolder.Windows);
                    switch (action.Trim().ToLowerInvariant())
                    {
                        case "flushdns":
                            var dnsPsi = new ProcessStartInfo(Path.Combine(sys32, "ipconfig.exe"), "/flushdns")
                            {
                                RedirectStandardOutput = true,
                                UseShellExecute = false,
                                CreateNoWindow = true
                            };
                            using (var p = Process.Start(dnsPsi)) p?.WaitForExit();
                            return Results.Ok(new { success = true, message = "已成功刷新本地 DNS 解析缓存！" });

                        case "devmgmt":
                            Process.Start(new ProcessStartInfo(Path.Combine(sys32, "mmc.exe"), Path.Combine(sys32, "devmgmt.msc")) { UseShellExecute = true });
                            return Results.Ok(new { success = true, message = "已打开设备管理器" });

                        case "services":
                            Process.Start(new ProcessStartInfo(Path.Combine(sys32, "mmc.exe"), Path.Combine(sys32, "services.msc")) { UseShellExecute = true });
                            return Results.Ok(new { success = true, message = "已打开本地服务管理器" });

                        case "ncpa":
                            Process.Start(new ProcessStartInfo(Path.Combine(sys32, "rundll32.exe"), "shell32.dll,Control_RunDLL ncpa.cpl") { UseShellExecute = true });
                            return Results.Ok(new { success = true, message = "已打开网络适配器设置" });

                        case "env":
                        case "sysdm":
                            Process.Start(new ProcessStartInfo("SystemPropertiesAdvanced.exe") { UseShellExecute = true });
                            return Results.Ok(new { success = true, message = "已打开环境变量设置面板" });

                        case "regedit":
                            Process.Start(new ProcessStartInfo(Path.Combine(winDir, "regedit.exe")) { UseShellExecute = true });
                            return Results.Ok(new { success = true, message = "已打开注册表编辑器" });

                        default:
                            return Results.BadRequest(new { success = false, message = $"未知指令: {action}" });
                    }
                }
                catch (Exception ex)
                {
                    return Results.BadRequest(new { success = false, message = $"执行失败: {ex.Message}" });
                }
            });

            // [接口 8] 内存大户进程雷达 Top 8
            app.MapGet("/api/processes", () =>
            {
                var list = Process.GetProcesses()
                    .Select(p =>
                    {
                        try
                        {
                            return new
                            {
                                pid = p.Id,
                                name = p.ProcessName + ".exe",
                                memoryMb = Math.Round(p.WorkingSet64 / (1024.0 * 1024.0), 1)
                            };
                        }
                        catch { return null; }
                    })
                    .Where(x => x != null && x.pid > 4)
                    .OrderByDescending(x => x!.memoryMb)
                    .Take(8)
                    .ToList();

                return Results.Ok(list);
            });

            // [接口 9] 内核级 6 步深度内存清理
            app.MapPost("/api/memclean", async () =>
            {
                try
                {
                    var result = await Task.Run(() => MemoryCleaner.RunAll());
                    return Results.Json(result);
                }
                catch (Exception ex)
                {
                    return Results.Json(new { ok = false, error = $"后端异常：{ex.GetType().Name} - {ex.Message}" });
                }
            });

            // [接口 10] 零闪烁双缓冲屏幕像素拾色器
            app.MapGet("/api/pick-color", async () =>
            {
                var tcs = new TaskCompletionSource<string?>();
                var thread = new Thread(() =>
                {
                    try
                    {
                        var bounds = SystemInformation.VirtualScreen;
                        int w = bounds.Width;
                        int h = bounds.Height;
                        var screenBmp = new System.Drawing.Bitmap(w, h, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
                        using (var g = System.Drawing.Graphics.FromImage(screenBmp))
                        {
                            g.CopyFromScreen(bounds.Location, System.Drawing.Point.Empty, bounds.Size);
                        }

                        int[] pixels = new int[w * h];
                        var bmpData = screenBmp.LockBits(new System.Drawing.Rectangle(0, 0, w, h), System.Drawing.Imaging.ImageLockMode.ReadOnly, System.Drawing.Imaging.PixelFormat.Format32bppArgb);
                        Marshal.Copy(bmpData.Scan0, pixels, 0, pixels.Length);
                        screenBmp.UnlockBits(bmpData);

                        using var overlay = new SmoothOverlayForm(screenBmp)
                        {
                            Location = bounds.Location,
                            Size = bounds.Size
                        };

                        var tip = new Label
                        {
                            AutoSize = true,
                            BackColor = System.Drawing.Color.FromArgb(230, 24, 24, 27),
                            ForeColor = System.Drawing.Color.White,
                            Font = new System.Drawing.Font("Consolas", 10f, System.Drawing.FontStyle.Bold),
                            Padding = new Padding(10, 6, 10, 6),
                            Text = " 移动鼠标预览 · 左键确认 · 右键/ESC取消 "
                        };
                        overlay.Controls.Add(tip);

                        overlay.MouseMove += (_, e) =>
                        {
                            int px = Math.Clamp(e.X, 0, w - 1);
                            int py = Math.Clamp(e.Y, 0, h - 1);
                            int argb = pixels[py * w + px];
                            int r = (argb >> 16) & 0xFF;
                            int gVal = (argb >> 8) & 0xFF;
                            int b = argb & 0xFF;
                            tip.Text = $" #{r:X2}{gVal:X2}{b:X2}  RGB({r},{gVal},{b})  [左键确认 / 右键取消] ";
                            int tx = e.X + 18;
                            int ty = e.Y + 18;
                            if (tx + tip.Width > w) tx = e.X - tip.Width - 12;
                            if (ty + tip.Height > h) ty = e.Y - tip.Height - 12;
                            tip.Location = new System.Drawing.Point(tx, ty);
                        };

                        overlay.MouseClick += (_, e) =>
                        {
                            if (e.Button == MouseButtons.Left)
                            {
                                int px = Math.Clamp(e.X, 0, w - 1);
                                int py = Math.Clamp(e.Y, 0, h - 1);
                                int argb = pixels[py * w + px];
                                int r = (argb >> 16) & 0xFF;
                                int gVal = (argb >> 8) & 0xFF;
                                int b = argb & 0xFF;
                                tcs.TrySetResult($"#{r:X2}{gVal:X2}{b:X2}");
                                overlay.Close();
                            }
                            else if (e.Button == MouseButtons.Right)
                            {
                                tcs.TrySetResult(null);
                                overlay.Close();
                            }
                        };

                        overlay.KeyDown += (_, e) =>
                        {
                            if (e.KeyCode == Keys.Escape)
                            {
                                tcs.TrySetResult(null);
                                overlay.Close();
                            }
                        };

                        System.Windows.Forms.Application.Run(overlay);
                        screenBmp.Dispose();
                        tcs.TrySetResult(null);
                    }
                    catch
                    {
                        tcs.TrySetResult(null);
                    }
                });
                thread.SetApartmentState(ApartmentState.STA);
                thread.Start();

                var hex = await tcs.Task;
                return hex != null
                    ? Results.Ok(new { success = true, hex })
                    : Results.Ok(new { success = false, message = "已取消取色" });
            });

            // ================= 5. 启动本地后端服务并拉起原生 WebView2 桌面窗体 =================
            int port = GetAvailablePort(5000);
            string url = $"http://127.0.0.1:{port}";

            _ = app.RunAsync(url);

            ApplicationConfiguration.Initialize();
            var mainForm = new Form
            {
                Text = "滚母工具箱",
                Width = 1200,
                Height = 800,
                StartPosition = FormStartPosition.CenterScreen
            };

            try
            {
                var asm = Assembly.GetExecutingAssembly();
                var embeddedIconName = asm.GetManifestResourceNames().FirstOrDefault(n => n.EndsWith("app.ico", StringComparison.OrdinalIgnoreCase));
                if (embeddedIconName != null)
                {
                    using var iconStream = asm.GetManifestResourceStream(embeddedIconName);
                    if (iconStream != null) mainForm.Icon = new System.Drawing.Icon(iconStream);
                }
                else if (File.Exists(Path.Combine(AppContext.BaseDirectory, "app.ico")))
                {
                    mainForm.Icon = new System.Drawing.Icon(Path.Combine(AppContext.BaseDirectory, "app.ico"));
                }
            }
            catch { }

            var webView = new WebView2 { Dock = DockStyle.Fill };
            mainForm.Controls.Add(webView);

            mainForm.Load += async (_, _) =>
            {
                try
                {
                    var userDataFolder = Path.Combine(Path.GetTempPath(), "GunMuToolbox_WebView2");
                    var env = await CoreWebView2Environment.CreateAsync(null, userDataFolder);
                    await webView.EnsureCoreWebView2Async(env);

                    if (!app.Environment.IsDevelopment())
                    {
                        webView.CoreWebView2.Settings.AreDevToolsEnabled = false;
                        webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
                        webView.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = false;
                    }

                    webView.CoreWebView2.NewWindowRequested += (_, e) =>
                    {
                        e.Handled = true;
                        Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true });
                    };

                    webView.CoreWebView2.Navigate(url);
                }
                catch (Exception ex)
                {
                    MessageBox.Show($"WebView2 内核初始化失败（请确认系统已安装 Edge WebView2 Runtime）：\n{ex.Message}", "滚母工具箱 - 界面加载失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
            };

            System.Windows.Forms.Application.Run(mainForm);
        }
        catch (Exception ex)
        {
            MessageBox.Show($"程序启动失败：\n{ex.Message}\n\n{ex.StackTrace}", "滚母工具箱 - 启动失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    // ================= 6. 辅助函数、单实例唤醒与底层反调试守护 =================

    private static void BringExistingWindowToFront(string windowTitle)
    {
        IntPtr hWnd = FindWindow(null, windowTitle);
        if (hWnd != IntPtr.Zero)
        {
            ShowWindow(hWnd, 9);
            SetForegroundWindow(hWnd);
        }
        else
        {
            MessageBox.Show("滚母工具箱已经在运行中，请勿重复打开。", "滚母工具箱", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
    }

    private static int GetAvailablePort(int startPort)
    {
        for (int p = startPort; p < startPort + 50; p++)
        {
            try
            {
                using var listener = new TcpListener(IPAddress.Loopback, p);
                listener.Start();
                listener.Stop();
                return p;
            }
            catch { }
        }
        return startPort;
    }

    private static void StartAntiDebugGuard()
    {
#if !DEBUG
        Task.Run(async () =>
        {
            while (true)
            {
                bool isRemoteDebugged = false;
                CheckRemoteDebuggerPresent(Process.GetCurrentProcess().Handle, ref isRemoteDebugged);

                if (Debugger.IsAttached || isRemoteDebugged || IsDebuggerPresent())
                {
                    Environment.FailFast(null);
                }
                await Task.Delay(1500);
            }
        });
#endif
    }

    [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern IntPtr FindWindow(string? lpClassName, string lpWindowName);

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    private static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("kernel32.dll", SetLastError = true, ExactSpelling = true)]
    private static extern bool CheckRemoteDebuggerPresent(IntPtr hProcess, ref bool isDebuggerPresent);

    [DllImport("kernel32.dll", SetLastError = true, ExactSpelling = true)]
    private static extern bool IsDebuggerPresent();
}

// ================= 7. 零闪烁双缓冲全屏取色遮罩窗体 =================
internal sealed class SmoothOverlayForm : Form
{
    private readonly System.Drawing.Bitmap _bg;

    public SmoothOverlayForm(System.Drawing.Bitmap bg)
    {
        _bg = bg;
        FormBorderStyle = FormBorderStyle.None;
        StartPosition = FormStartPosition.Manual;
        TopMost = true;
        ShowInTaskbar = false;
        Cursor = Cursors.Cross;
        SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true);
        UpdateStyles();
    }

    protected override void OnPaintBackground(PaintEventArgs e) { }

    protected override void OnPaint(PaintEventArgs e)
    {
        e.Graphics.DrawImageUnscaled(_bg, 0, 0);
    }
}

// ================= 8. 内核级 6 步深度内存清理引擎 =================
internal static class MemoryCleaner
{
    private const uint SE_PRIVILEGE_ENABLED = 0x00000002;
    private const uint TOKEN_ADJUST_PRIVILEGES = 0x0020;
    private const uint TOKEN_QUERY = 0x0008;

    private const int SystemMemoryListInformation = 80;
    private const int SystemCombinePhysicalMemoryInfo = 130;
    private const int SystemRegistryCacheInformation = 155;

    private const int MemoryEmptyWorkingSets = 2;
    private const int MemoryFlushModifiedList = 3;
    private const int MemoryPurgeStandbyList = 4;

    [StructLayout(LayoutKind.Sequential)]
    private struct LUID { public uint LowPart; public int HighPart; }

    [StructLayout(LayoutKind.Sequential)]
    private struct TOKEN_PRIVILEGES
    {
        public uint PrivilegeCount;
        public LUID Luid;
        public uint Attributes;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct MemoryCombineInformation
    {
        public IntPtr EventHandle;
        public UIntPtr PagesCombined;
        public uint Flags;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct PERFORMANCE_INFORMATION
    {
        public uint cb;
        public UIntPtr CommitTotal, CommitLimit, CommitPeak;
        public UIntPtr PhysicalTotal, PhysicalAvailable, SystemCache;
        public UIntPtr KernelTotal, KernelPaged, KernelNonpaged;
        public UIntPtr PageSize;
        public uint HandleCount, ProcessCount, ThreadCount;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct MemoryListInformation
    {
        public UIntPtr ZeroPageCount, FreePageCount, ModifiedPageCount;
        public UIntPtr ModifiedNoWritePageCount, BadPageCount;
        [MarshalAs(UnmanagedType.ByValArray, SizeConst = 8)]
        public UIntPtr[] PageCountByPriority;
        [MarshalAs(UnmanagedType.ByValArray, SizeConst = 8)]
        public UIntPtr[] RepurposedPagesByPriority;
        public UIntPtr ModifiedPageCountPageFile;
    }

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool OpenProcessToken(IntPtr ProcessHandle, uint DesiredAccess, out IntPtr TokenHandle);

    [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    private static extern bool LookupPrivilegeValue(string? lpSystemName, string lpName, out LUID lpLuid);

    [DllImport("advapi32.dll", SetLastError = true)]
    private static extern bool AdjustTokenPrivileges(IntPtr TokenHandle, bool DisableAllPrivileges,
        ref TOKEN_PRIVILEGES NewState, uint BufferLength, IntPtr PreviousState, IntPtr ReturnLength);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr hObject);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetSystemFileCacheSize(IntPtr MinimumFileCacheSize, IntPtr MaximumFileCacheSize, uint Flags);

    [DllImport("psapi.dll", SetLastError = true)]
    private static extern bool GetPerformanceInfo(out PERFORMANCE_INFORMATION pPerformanceInformation, uint cb);

    [DllImport("ntdll.dll")]
    private static extern int NtSetSystemInformation(int SystemInformationClass, IntPtr SystemInformation, int SystemInformationLength);

    [DllImport("ntdll.dll")]
    private static extern int NtQuerySystemInformation(int SystemInformationClass, IntPtr SystemInformation, int SystemInformationLength, out int ReturnLength);

    private static bool EnablePrivilege(string name)
    {
        if (!OpenProcessToken(Process.GetCurrentProcess().Handle, TOKEN_ADJUST_PRIVILEGES | TOKEN_QUERY, out IntPtr token))
            return false;
        try
        {
            if (!LookupPrivilegeValue(null, name, out LUID luid)) return false;
            var tp = new TOKEN_PRIVILEGES { PrivilegeCount = 1, Luid = luid, Attributes = SE_PRIVILEGE_ENABLED };
            return AdjustTokenPrivileges(token, false, ref tp, (uint)Marshal.SizeOf<TOKEN_PRIVILEGES>(), IntPtr.Zero, IntPtr.Zero)
                   && Marshal.GetLastWin32Error() == 0;
        }
        finally { CloseHandle(token); }
    }

    private static (ulong totalMb, ulong availMb, long standbyMb) QuerySnapshot()
    {
        var pi = new PERFORMANCE_INFORMATION { cb = (uint)Marshal.SizeOf<PERFORMANCE_INFORMATION>() };
        if (!GetPerformanceInfo(out pi, pi.cb) || pi.PageSize == UIntPtr.Zero)
            return (0, 0, -1);

        ulong page = (ulong)pi.PageSize;
        ulong totalBytes = (ulong)pi.PhysicalTotal * page;
        ulong availBytes = (ulong)pi.PhysicalAvailable * page;
        long standbyMb = -1;

        int size = Marshal.SizeOf<MemoryListInformation>();
        IntPtr ptr = Marshal.AllocHGlobal(size);
        try
        {
            if (NtQuerySystemInformation(SystemMemoryListInformation, ptr, size, out int ret) >= 0 && ret >= 13 * IntPtr.Size)
            {
                var info = Marshal.PtrToStructure<MemoryListInformation>(ptr);
                ulong pages = 0;
                foreach (var p in info.PageCountByPriority) pages += (ulong)p;
                ulong standbyBytes = pages * page;
                if (standbyBytes <= totalBytes) standbyMb = (long)(standbyBytes / 1048576ul);
            }
        }
        finally { Marshal.FreeHGlobal(ptr); }

        return (totalBytes / 1048576ul, availBytes / 1048576ul, standbyMb);
    }

    private static int SetMemoryListCommand(int command)
    {
        IntPtr ptr = Marshal.AllocHGlobal(sizeof(int));
        try
        {
            Marshal.WriteInt32(ptr, command);
            return NtSetSystemInformation(SystemMemoryListInformation, ptr, sizeof(int));
        }
        finally { Marshal.FreeHGlobal(ptr); }
    }

    public static object RunAll()
    {
        if (!EnablePrivilege("SeProfileSingleProcessPrivilege") || !EnablePrivilege("SeIncreaseQuotaPrivilege"))
            return new { ok = false, error = "特权启用失败，请确保以管理员身份运行" };

        var swTotal = Stopwatch.StartNew();
        var before = QuerySnapshot();
        var stepLogs = new List<object>();
        int succeeded = 0;

        var steps = new (string key, string name, Func<int> action)[]
        {
            ("CombinePages", "合并内存页", () => {
                int sz = Marshal.SizeOf<MemoryCombineInformation>();
                IntPtr p = Marshal.AllocHGlobal(sz);
                try {
                    Marshal.StructureToPtr(new MemoryCombineInformation(), p, false);
                    return NtSetSystemInformation(SystemCombinePhysicalMemoryInfo, p, sz);
                } finally { Marshal.FreeHGlobal(p); }
            }),
            ("WorkingSets", "清空工作集", () => SetMemoryListCommand(MemoryEmptyWorkingSets)),
            ("FileCache", "清空文件缓存", () => {
                IntPtr maxVal = new IntPtr(-1);
                if (SetSystemFileCacheSize(maxVal, maxVal, 0)) return 0;
                int err = Marshal.GetLastWin32Error();
                return err != 0 ? unchecked((int)(0x80070000u | (uint)(err & 0xFFFF))) : unchecked((int)0xC0000001);
            }),
            ("RegistryCache", "清空注册表缓存", () => NtSetSystemInformation(SystemRegistryCacheInformation, IntPtr.Zero, 0)),
            ("ModifiedPages", "刷新修改页", () => SetMemoryListCommand(MemoryFlushModifiedList)),
            ("StandbyLists", "清空待机列表", () => SetMemoryListCommand(MemoryPurgeStandbyList))
        };

        foreach (var s in steps)
        {
            var b = QuerySnapshot();
            var sw = Stopwatch.StartNew();
            int status = s.action();
            sw.Stop();

            if (s.key == "ModifiedPages") Thread.Sleep(500);

            var a = QuerySnapshot();
            if (status == 0) succeeded++;

            stepLogs.Add(new
            {
                name = s.name,
                status,
                ok = status == 0,
                elapsedMs = sw.ElapsedMilliseconds,
                availBeforeMb = b.availMb,
                availAfterMb = a.availMb
            });
        }

        Thread.Sleep(400);
        var after = QuerySnapshot();
        swTotal.Stop();

        return new
        {
            ok = succeeded == steps.Length,
            totalSteps = steps.Length,
            succeededSteps = succeeded,
            elapsedMs = swTotal.ElapsedMilliseconds,
            totalMb = after.totalMb,
            availBeforeMb = before.availMb,
            availAfterMb = after.availMb,
            availDeltaMb = (long)after.availMb - (long)before.availMb,
            standbyBeforeMb = before.standbyMb,
            standbyAfterMb = after.standbyMb,
            standbyDeltaMb = (before.standbyMb >= 0 && after.standbyMb >= 0) ? after.standbyMb - before.standbyMb : 0,
            steps = stepLogs
        };
    }
}