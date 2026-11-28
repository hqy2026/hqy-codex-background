# HQY Codex 背景管理器

基于 [xxloocee / Codex Dream Skin Manager v3.1.1](https://github.com/xxloocee/Dream-Skin/releases/tag/v3.1.1) 修改的 Windows x64 个人版。本仓库记录 HQY 1.0.0 的 `cached-idle-fix-1` 源码。这是非官方定制项目，与 OpenAI 无隶属关系。

- 个人主题库支持图片、动画图片及 MP4，Windows 个人版关闭社区服务和上游自动更新。
- 输入框、工具面板和消息气泡可独立调节不透明度。普通输入框透出壁纸，正文在输入框上方避让。
- 菜单和提问卡采用壁纸缓存磨砂，面板共用位置更新，视频继续按素材的帧率播放。
- 示例视频是程序生成的纯色 H.264 MP4，分辨率 2560×1440、60 帧。安装后的壁纸和启动动画可在管理器里自行选择。

## Windows 构建

需要 Windows x64、Node.js 22.22.2 至 22.x（`node.exe` 旁保留原始 `LICENSE`）、.NET SDK 8。运行管理器还需 .NET Framework 4.8 与 WebView2 Evergreen Runtime。

1. 将 Windows x64 .NET SDK 解压至仓库的 `.build-tools/dotnet/`，该目录应包含 `dotnet.exe`。
2. 进入 `vendor-source/Codex-Dream-Skin-Manager-3.1.1/` 执行 `npm ci`，然后返回仓库根目录。
3. 执行 `.\build-personal.ps1 -NodeExecutable 'C:\path\to\node.exe' -CheckOnly` 验证前提，再去掉 `-CheckOnly` 执行构建。
4. 完成后打开命令输出目录中的 `HQYCodexBackground.exe` 管理主题，或双击同目录的 `启动我的Codex.vbs`。

渲染器规范源位于 `vendor-source/Codex-Dream-Skin-Manager-3.1.1/runtime/`，选择器契约位于同目录树下的 `tools/selectors.json`。修改后使用 `node tools/sync-runtime-assets.mjs` 生成相应平台的镜像。当前发布内容为源码快照。

## 许可证与来源

保留原项目版权声明及 [MIT License](LICENSE)。运行时还源于 [Fei-Away / Codex Dream Skin](https://github.com/Fei-Away/Codex-Dream-Skin)，随源码保留其许可及素材说明。各组件的授权范围见 [第三方声明](THIRD_PARTY_NOTICES.md)。
