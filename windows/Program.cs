using System.Diagnostics;
using System.Reflection;
using System.Text.Json;
using System.Security.Cryptography;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SudokuWorkshop.WindowsTest;

internal static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        string? smoke = args.Length == 2 && args[0] == "--smoke-test" ? Path.GetFullPath(args[1]) : null;
        using var mutex = new Mutex(true, "Local\\SudokuWorkshop.Windows.Test", out bool first);
        if (!first && smoke == null)
        {
            MessageBox.Show("数独测试版已运行。", "数独");
            return 2;
        }
        using var form = new Workshop(smoke);
        Application.Run(form);
        return form.ExitCode;
    }
}

internal sealed class Workshop : Form
{
    private const string Host = "sudoku-workshop-test.invalid";
    private static readonly Uri StartPage = new($"https://{Host}/index.html");
    private readonly WebView2 web = new() { Dock = DockStyle.Fill };
    private readonly string dataRoot;
    private readonly string? smokeReport;
    public int ExitCode { get; private set; } = 0;

    public Workshop(string? report)
    {
        smokeReport = report;
        dataRoot = report == null
            ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SudokuWorkshop", "WindowsTest")
            : Path.Combine(Path.GetTempPath(), "SudokuWorkshop-Smoke-" + Guid.NewGuid().ToString("N"));
        Text = "数独";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        MinimumSize = new Size(420, 500);
        ClientSize = new Size(1140, 820);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(web);
        Shown += async (_, _) => await InitializeAsync();
    }

    private static byte[] Resource(string name)
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)
            ?? throw new InvalidOperationException($"Missing embedded file: {name}");
        using var memory = new MemoryStream();
        stream.CopyTo(memory);
        return memory.ToArray();
    }

    private async Task InitializeAsync()
    {
        try
        {
            // Content is read from this EXE, not from the network. A versioned
            // directory lets old/new builds use the same stable WebView2 origin.
            var html = Resource("Sudoku.Index");
            var hash = Convert.ToHexString(SHA256.HashData(html));
            var content = Path.Combine(dataRoot, "Content", hash);
            Directory.CreateDirectory(content);
            File.WriteAllBytes(Path.Combine(content, "index.html"), html);
            File.WriteAllBytes(Path.Combine(content, "THIRD_PARTY_NOTICES.md"), Resource("Sudoku.Notices"));
            File.WriteAllBytes(Path.Combine(content, "LICENSE.txt"), Resource("Sudoku.License"));

            var environment = await CoreWebView2Environment.CreateAsync(
                userDataFolder: Path.Combine(dataRoot, "Profile"));
            await web.EnsureCoreWebView2Async(environment);
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(Host, content, CoreWebView2HostResourceAccessKind.Deny);
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultScriptDialogsEnabled = true;
            core.Settings.IsStatusBarEnabled = false;

            core.NavigationStarting += (_, e) =>
            {
                if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out var uri) ||
                    uri.Scheme != "https" || uri.Host != Host)
                {
                    e.Cancel = true;
                    if (e.IsUserInitiated && uri?.Scheme == "https")
                    {
                        try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
                        catch (Exception) { MessageBox.Show("无法打开链接，请手动复制链接到浏览器。", "数独"); }
                    }
                }
            };
            core.NewWindowRequested += (_, e) => { e.Handled = true; };
            core.DownloadStarting += (_, e) =>
            {
                if (smokeReport != null) return;
                var deferral = e.GetDeferral();
                try
                {
                    using var dialog = new SaveFileDialog
                    {
                        FileName = Path.GetFileName(e.ResultFilePath),
                        InitialDirectory = Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),
                        Filter = "所有文件|*.*",
                        OverwritePrompt = true
                    };
                    if (dialog.ShowDialog(this) == DialogResult.OK)
                    {
                        e.ResultFilePath = dialog.FileName;
                        e.Handled = true;
                    }
                    else
                    {
                        e.Cancel = true;
                        e.Handled = true;
                    }
                }
                finally { deferral.Complete(); }
            };

            await NavigateAsync();
            if (smokeReport != null)
            {
                await SmokeAsync(environment.BrowserVersionString, hash);
                Close();
            }
        }
        catch (Exception ex)
        {
            ExitCode = 1;
            if (smokeReport != null)
                File.WriteAllText(smokeReport, "FAIL: " + ex);
            else
                MessageBox.Show("数独无法启动。请确认已安装 Microsoft Edge WebView2 Runtime，再重新打开程序。\n\n" +
                    ex.Message, "数独", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    private async Task NavigateAsync()
    {
        var completion = new TaskCompletionSource<bool>();
        EventHandler<CoreWebView2NavigationCompletedEventArgs>? done = null;
        done = (_, e) =>
        {
            web.CoreWebView2.NavigationCompleted -= done;
            if (e.IsSuccess) completion.TrySetResult(true);
            else completion.TrySetException(new InvalidOperationException("Local page failed: " + e.WebErrorStatus));
        };
        web.CoreWebView2.NavigationCompleted += done;
        web.Source = StartPage;
        await completion.Task.WaitAsync(TimeSpan.FromSeconds(45));
    }

    private async Task Require(string expression, string label)
    {
        string result = await web.CoreWebView2.ExecuteScriptAsync(expression);
        if (result != "true") throw new InvalidOperationException(label + " failed: " + result);
    }

    private async Task ClickActual(string selector)
    {
        var json = await web.CoreWebView2.ExecuteScriptAsync(
            "(() => {const r=document.querySelector(" + JsonSerializer.Serialize(selector) +
            ").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
        using var doc = JsonDocument.Parse(json);
        double x = doc.RootElement.GetProperty("x").GetDouble();
        double y = doc.RootElement.GetProperty("y").GetDouble();
        foreach (string type in new[] { "mousePressed", "mouseReleased" })
        {
            await web.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",
                JsonSerializer.Serialize(new { type, x, y, button = "left", buttons = type == "mousePressed" ? 1 : 0, clickCount = 1 }));
        }
    }

    private async Task SmokeAsync(string version, string hash)
    {
        // Exercise the actual embedded app and its stable profile, not a mock.
        const string Ready = "document.querySelectorAll('.keys .key').length === 9 && JSON.parse(localStorage.getItem('sudoku.studio.v2')).game.screen === 'fill'";
        await Require(Ready, "fresh offline app");
        await ClickActual("[data-pos=\"A1\"]");
        await Require("(() => { document.querySelector('[data-act=\"digit:5\"]').click(); return JSON.parse(localStorage.getItem('sudoku.studio.v2')).game.board[0] === 5; })()", "enter a digit");
        var completion = new TaskCompletionSource<bool>();
        EventHandler<CoreWebView2NavigationCompletedEventArgs>? done = null;
        done = (_, e) =>
        {
            web.CoreWebView2.NavigationCompleted -= done;
            if (e.IsSuccess) completion.TrySetResult(true);
            else completion.TrySetException(new InvalidOperationException("reload failed"));
        };
        web.CoreWebView2.NavigationCompleted += done;
        web.CoreWebView2.Reload();
        await completion.Task.WaitAsync(TimeSpan.FromSeconds(45));
        await Require("JSON.parse(localStorage.getItem('sudoku.studio.v2')).game.board[0] === 5 && document.querySelector('[data-pos=\"A1\"] .entered').innerText === '5'", "persist after reload");
        await Require("(() => { document.querySelector('[data-act=\"undo\"]').click(); return JSON.parse(localStorage.getItem('sudoku.studio.v2')).game.board[0] === 0; })()", "undo after reload");
        File.WriteAllText(smokeReport!, $"PASS: opened bundled puzzle, entered digit, saved & reloaded state, undo.\r\nWebView2 {version}\r\nHTML SHA-256 {hash.ToLowerInvariant()}\r\n");
    }
}
