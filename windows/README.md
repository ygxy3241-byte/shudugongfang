# 数独 Windows 测试版

从 [GitHub 发行版](https://github.com/ygxy3241-byte/shudugongfang/releases/tag/v1.0.7) 下载 `Sudoku-1.0.7-Windows-Test.zip`，解压后双击 `Sudoku-Workshop-Windows-Test.exe`，无需安装本软件或管理员权限。适用 Windows 10/11 x64（64 位 Intel/AMD）；需要系统已安装 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。Windows 11 通常已经具备。若系统缺少运行时，请使用微软官方安装程序安装后再启动。本软件本身已包含 .NET 运行时，不需要另装 .NET；启动时会自动展开组件到本机临时目录。

- 10,068 道题，78 项技巧和 223 道讲解例题。1.0.7 增加一题四阶混沌边界和 28 项进阶阅读。练习和随堂题可离线使用，点击在线参考链接时会打开系统浏览器。
- 进度保存在当前 Windows 用户的 `%LOCALAPPDATA%\SudokuWorkshop\WindowsTest\Profile`，与原 Web 版及 Android 版存档分开。不要删除该目录。换设备前在游戏内导出 JSON 进度，之后导入；拷贝一个 EXE 不包含存档。
- 本测试 EXE 未进行 Authenticode 签名，Windows 可能提示未知发布者。请核对 GitHub 发布者与随附 SHA256 校验值。不要关闭系统安全防护。
- 题面来源与授权见 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)，应用内也提供署名。程序源代码遵循 [MIT](../LICENSE)，第三方题库许可另列。微软 .NET 与 WebView2 组件各自遵循其发布许可。
- 开发构建：使用 .NET 10 SDK，从仓库根目录运行 `node build.js` 和 `dotnet publish windows/SudokuWorkshop.csproj -c Release -o publish/windows`。CI 运行此 EXE 的实际 WebView2 页面，验证打开、填数、重新加载保持进度及撤销。

微软运行时、Windows 更新及用户主动打开的第三方链接不属于数独离线内容。测试版与正式发行版应使用独立存档和签名策略。
