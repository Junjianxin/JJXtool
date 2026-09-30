# JJXtool

**JJXtool** 是本地优先的开发者工具站：选工具 → 粘贴数据 → 立刻得到结果。

面向爬虫、JS 逆向、接口调试与日常开发，把常用编解码、加解密、格式化、转换与爬虫辅助工具集中在一个工作台里。支持 **浏览器 Web 版** 与 **Windows 桌面版（Tauri）**。

数据默认只在本机处理与存储，不上传服务器。

> 喜欢爬虫 / 逆向的朋友，欢迎给个 Star 支持一下。

---

## 特性

- **本地优先**：转换逻辑在浏览器 / 桌面 WebView 内完成，默认可离线使用
- **工具齐全**：7 个分类、**51** 个工具（编解码、加解密、格式化、转换、爬虫、生成、其他）
- **工作台体验**：分类侧栏、关键词搜索、主题切换、历史记录（搜索 / 分页 / 单条删除）
- **示例提示**：每个工具（含子模式）都有输入 / 输出示例 placeholder，切换「格式化 / 压缩」等选项时示例会跟着变
- **JS 格式化**：基于 Prettier 美化、Terser 压缩，可调缩进 / 引号 / 分号（按需加载）
- **Crontab 双向**：表达式 ↔ 中文说明，支持 5/6/7 段（含 Quartz），并计算真实下次执行时间
- **Python 字典兼容**：JSON 相关工具统一识别 `print(dict)` 风格（单引号 / `None` / `True` / `False`）
- **双端可用**：同一套前端可跑在浏览器，也可打包成 Windows 安装包 / exe
- **轻量技术栈**：Vite + 原生 TypeScript，无 Vue / React 运行时负担

> 例外：二维码生成依赖公网 API；其余工具默认可离线。

---

## 快速开始（Web）

环境要求：Node.js 18+

```bash
# 安装依赖
npm install

# 开发（默认 http://localhost:5173）
npm run dev

# 生产构建
npm run build
npm run preview

# 工具冒烟测试（建议提交前跑一遍）
npm run smoke

# 深度功能测试（多模式 / 往返 / UTF-8 等）
npm run deep-test
```

打开浏览器访问开发服务器地址即可使用。`npm run build` 会把静态资源输出到 `dist/`，可部署到任意静态站点或本地打开预览。

---

## 桌面版（Tauri）

桌面版把前端嵌入原生窗口（Windows WebView2），可生成安装包与独立可执行文件，适合不想开浏览器、想当本地应用使用的场景。

### 环境要求（Windows）

| 依赖 | 说明 |
|------|------|
| Node.js 18+ | 前端构建 |
| Rust（[rustup](https://rustup.rs/)） | Tauri 原生层编译 |
| Visual Studio C++ Build Tools | 含 MSVC 与 Windows SDK |
| WebView2 | Win10/11 通常已预装 |

确认工具链：

```bash
node -v
rustc -V
cargo -V
npx tauri -V
```

### 开发调试

```bash
npm install
npm run tauri:dev
```

会先启动 Vite，再打开 JJXtool 桌面窗口；修改前端代码会热更新。

### 打包发布

在已配置好 MSVC 的终端中执行：

```bash
npm run tauri:build
```

若普通 PowerShell / CMD 报错找不到 `kernel32.lib`，请使用项目自带脚本（自动加载 VS 环境）：

```bat
scripts\tauri-build.bat
```

产物统一放在项目根目录的 `release/` 下（不会散落在仓库根目录）：

| 类型 | 路径示例 |
|------|----------|
| 可执行文件 | `release/JJXtool.exe` |
| NSIS 安装包 | `release/JJXtool_2.1.0_x64-setup.exe` |
| NSIS 安装包签名 | `release/JJXtool_2.1.0_x64-setup.exe.sig` |
| 更新清单 | `release/latest.json` |
| MSI 安装包 | `release/JJXtool_2.1.0_x64_en-US.msi` |

说明：

- 首次打包会下载并编译大量 Rust 依赖，耗时较长；之后增量构建会快很多
- 双击安装包安装，或直接运行 `JJXtool.exe` 即可使用
- 应用图标来自 `src-tauri/icons/`；源图可放在 `assets/jjxtool-icon.png`，用 `npx tauri icon <图片>` 重新生成各尺寸
- 安装包文件名中的版本号以 `src-tauri/tauri.conf.json` / `package.json` 的 `version` 为准（当前为 **2.1.0**）

### 自动更新 / 签名密钥

桌面版接入了 Tauri 官方 updater，更新源是 GitHub Release 上的 `latest.json`：

- **安装版**（NSIS / MSI 安装）：启动约 3 秒后静默检查一次；发现新版会在右上角弹出提示条，显示版本号和更新说明，点「立即更新」后在应用内下载、校验签名、静默安装并自动重启
- **免安装版**（直接运行 `JJXtool.exe`）：检测到新版时只提示，按钮改为「前往下载」，打开 Release 页面手动下载
- 顶栏的版本号按钮（如 `v2.1.0`）可随时手动检查更新；已是最新版会给出提示
- Web 版顶栏只显示当前版本号（构建时从 `package.json` 注入），不做更新检查——刷新页面就是最新前端
- v2.0.0 及更早的版本没有 updater，需要手动安装一次 v2.1.0，之后才能自动更新

更新包必须签名，公钥已写在 `src-tauri/tauri.conf.json` 的 `plugins.updater.pubkey`，私钥**不进仓库**：

1. 只需做一次：生成密钥对（默认无密码）

   ```bat
   npx tauri signer generate -w "%USERPROFILE%\.tauri\jjxtool.key"
   ```

   把生成的 `.key.pub` 内容填到 `pubkey`。
2. 打包：`scripts\tauri-build.bat` 会读取环境变量 `TAURI_SIGNING_PRIVATE_KEY`（私钥内容或私钥文件路径），没设置时自动使用 `%USERPROFILE%\.tauri\jjxtool.key`，两者都没有就报错退出。私钥设了密码时再设置 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
3. 脚本会复制 `.sig`，并调用 `scripts/make-latest-json.mjs` 生成 `release/latest.json`。更新说明默认取本 README「更新记录」里对应版本的 `### vX.Y.Z` 小节，也可以用 `--notes-file` 指定
4. 发 Release 时，除了 exe / setup / msi，还要上传 `latest.json` 和 `JJXtool_<版本>_x64-setup.exe.sig`（tag 必须是 `v<版本>`，`latest.json` 里的下载地址按这个规则生成）

> 私钥一旦丢失，已安装的用户就收不到后续更新（新公钥需要用户再手动装一次）。请把 `%USERPROFILE%\.tauri\jjxtool.key` 备份到安全的地方。

本地验证更新流程：用 `node scripts/make-latest-json.mjs --version <更高版本> --dir <sig 目录> --base-url http://127.0.0.1:<端口>` 生成本地清单并起一个静态服务，再用 `npx tauri build --ci --config <覆盖 endpoints 的 json>` 打一个指向本地地址的包（本地 http 需要在覆盖配置里加 `"dangerousInsecureTransportProtocol": true`），不用改仓库里的正式地址。

---

## 使用说明

### 基本流程

1. 左侧选择分类，或顶部搜索框输入关键词（如 `aes`、`curl`、`jwt`、`ua`）
2. 选择具体工具
3. 在输入区粘贴数据，按需调整上方子选项（如「格式化 / 压缩」「编码 / 解码」）
4. 点击转换，或使用快捷键执行
5. 结果出现在输出区，可一键复制 / 下载

输入、输出框的灰色提示文字是**示例**，会随工具与子模式切换；真正转换时不会把 placeholder 当成输入。

### Logo

点击左上角 Logo / 标题，会回到 **Base64 编解码**（默认首页工具）。Logo 使用按钮而非超链接，避免桌面版右键「复制链接」得到外部浏览器无法打开的地址。

### 历史记录

- 每次成功转换会写入本地历史（浏览器 / 桌面 WebView 的 `localStorage`，键名 `devtoolsHistory`）
- 支持按关键词搜索、分页浏览
- 点击某条历史可恢复当时的工具、输入与输出
- 每条右侧垃圾桶可删除单条；顶部「清空」删除全部
- 切换工具时会清空当前输入输出；从历史恢复时不会误清空

### 主题

顶部工具栏可切换浅色 / 深色主题，偏好保存在本机。启动遮罩会按上次保存的主题取色，深色用户启动时不会白屏闪一下。

---

## 快捷键

| 快捷键 | 作用 |
|--------|------|
| `Ctrl + Enter` | 执行转换 |
| `Ctrl + K` | 聚焦工具搜索 |
| `Ctrl + Shift + C` | 复制结果 |
| `Ctrl + Shift + X` | 交换输入与输出 |

---

## 工具一览

当前共 **7** 个分类、**51** 个工具（以 `src/catalog/tools.ts` 为准）。

### 编解码

| 工具 | 说明 |
|------|------|
| Base64 编解码 | 文本 Base64 编码与解码（默认首页） |
| URL 编解码 | URL encode / decode |
| Unicode 转义 | `\uXXXX`、URL 百分号与明文互转 |
| Hex 编解码 | 十六进制与文本互转（UTF-8） |
| JWT 解码 | 解析 JWT header / payload（支持中文 payload） |
| HTML 编码 | HTML 实体编码与解码 |
| Gzip 编解码 | Gzip 压缩 / 解压（Base64 等） |
| Punycode | 国际化域名 IDN 转换 |

### 加解密

| 工具 | 说明 |
|------|------|
| MD5 加密 | MD5 摘要（32/16 位大小写） |
| SHA / HMAC | SHA 系列与 HMAC |
| AES / DES 加密 | AES / DES / RC4 对称加解密 |
| RSA 非对称 | 公钥加密、私钥解密、生成密钥对 |
| SM2 / SM3 / SM4 | 国密算法 |
| Bcrypt | 密码哈希与校验 |

### 格式化

| 工具 | 说明 |
|------|------|
| JSON 格式化 | JSON 美化 / 压缩；兼容 Python 字典（单引号 / None / True / False），可转回 Python |
| HTML 格式化 | HTML 美化 / 压缩 |
| XML 格式化 | XML 美化 / 压缩 |
| SQL 格式化 | SQL 美化 |
| JS 格式化 | JavaScript 美化（Prettier）/ 压缩（Terser），可调缩进、引号、分号 |

### 转换

| 工具 | 说明 |
|------|------|
| 时间戳转换 | Unix 时间戳 ↔ 日期时间 / 当前时间 |
| 进制转换 | 二 / 八 / 十 / 十六进制等 |
| CSV 转 JSON | CSV 与 JSON 互转辅助 |
| ASCII 转换 | ASCII 码与字符 |
| 变量名转换 | camelCase / snake_case 等 |
| 序列化转换 | JSON / YAML / XML 等（JSON 源支持 Python 字典） |
| SQL 参数填充 | `?` 占位符参数填充（参数支持 Python 列表） |
| 原码/反码/补码 | 二进制码制换算 |
| 汉字转拼音 | 中文转拼音 |
| 单位换算 | 长度、重量等单位 |

### 爬虫工具

| 工具 | 说明 |
|------|------|
| Cookie 解析 | Cookie 解析 / 生成（生成侧支持 Python 字典） |
| Headers 解析 | HTTP 头解析 / 生成 / 转 cURL（JSON 侧支持 Python 字典） |
| User-Agent | 常见 UA 生成 / 解析 |
| 表单 / Query 转换 | form-urlencoded、Query 与 JSON 互转（JSON 侧支持 Python 字典） |
| 乱码修复 | Latin-1 / GBK / UTF-8 常见乱码还原 |
| HTML 提取 | 提取链接、图片、表单、Meta，支持 CSS 选择器 |
| 正则测试 | 正则匹配与调试 |
| JSON Path | JSONPath 查询（输入支持 Python 字典） |
| 代码反混淆 | 常见混淆代码辅助还原 |
| HTML 渲染 | HTML 预览渲染 |
| URL 解析 | URL 结构与 query 解析 |
| HTTP / cURL 转代码 | cURL / HTTP 片段转多语言请求代码（支持 `--url`，查询参数拆为 `params`） |

### 生成工具

| 工具 | 说明 |
|------|------|
| UUID 生成 | 生成 UUID |
| 随机字符串 | 自定义字符集随机串 |
| 二维码生成 | 文本生成二维码（需网络） |
| Base64 转图片 | Data URL / Base64 预览与下载 |
| IP 网络计算 | CIDR / 子网计算 |
| 颜色转换 | HEX / RGB / HSL 等互转 |

### 其他

| 工具 | 说明 |
|------|------|
| 文本比对 | 用 `===分隔符===` 分隔两段文本做 diff |
| Crontab 解析 | Cron ↔ 中文说明（支持 5/6/7 段），并计算真实下次执行时间 |
| 文本处理 | 大小写、去重、排序、统计等 |
| 校验码 | CRC / BCC / LRC 等 |

---

## 项目结构

```text
JJXtool/
├── index.html                 # HTML 入口（顶栏、侧栏、舞台、历史抽屉）
├── package.json               # npm 脚本与依赖
├── package-lock.json
├── tsconfig.json              # TypeScript 配置
├── vite.config.ts             # Vite（含 Tauri 开发适配、路径别名 @）
├── README.md
├── assets/
│   └── jjxtool-icon.png       # 桌面应用图标源图
├── public/                    # 静态资源（原样拷贝到 dist）
│   ├── favicon.ico
│   ├── favicon-32.png
│   ├── logo.png
│   └── boot-theme.js          # 首帧前按保存的主题给启动遮罩上色
├── scripts/
│   ├── tauri-build.bat        # Windows 下一键打包（自动加载 MSVC、签名、生成 latest.json）
│   ├── make-latest-json.mjs   # 生成自动更新清单 release/latest.json
│   ├── smoke-tools.ts         # 全部工具冒烟测试（happy-dom）
│   ├── deep-test.ts           # 多模式 / 往返深度测试
│   └── stress-test.ts         # 多场景压测
├── release/                   # 打包产物输出目录（本地生成，一般不入库）
├── dist/                      # Web 生产构建输出（本地生成）
├── src/
│   ├── main.ts                # 注册工具 + 创建外壳 + 揭开启动遮罩
│   ├── vite-env.d.ts
│   ├── app/
│   │   ├── shell.ts           # 工作台外壳：导航、转换、历史、主题、快捷键
│   │   └── router.ts          # hash 路由 #/tool/<id>
│   ├── catalog/
│   │   ├── categories.ts      # 分类定义
│   │   ├── tools.ts           # 工具元数据目录（侧栏唯一事实来源）
│   │   └── placeholders.ts    # 各工具 / 子模式的输入输出示例提示
│   ├── core/
│   │   ├── types.ts           # ToolModule / ToolContext 类型
│   │   ├── flexibleJson.ts    # JSON / Python 字典统一解析与互转
│   │   ├── registry.ts        # 工具注册表
│   │   ├── history.ts         # 历史读写 / 增删 / 清空
│   │   ├── theme.ts           # 主题偏好
│   │   ├── clipboard.ts       # 复制与下载
│   │   ├── stats.ts           # 字符 / 行数统计
│   │   ├── toast.ts           # 轻提示
│   │   └── updater.ts         # 桌面版检查更新、下载安装、重启
│   ├── ui/
│   │   ├── tokens.css         # 设计变量（颜色、字体、间距）
│   │   ├── layout.css         # 布局与页面结构样式
│   │   ├── components.css     # 按钮、图标等组件样式
│   │   └── options.ts         # 选项 UI：toggle / select / 示例同步
│   ├── lib/                   # 类型补充等
│   └── tools/                 # 各工具实现（一工具一目录）
│       ├── index.ts           # 汇总导出 allTools
│       ├── json/
│       ├── base64/
│       ├── cookie/
│       ├── httpsnippet/
│       └── ...                # 其余工具同理
└── src-tauri/                 # Tauri 桌面壳
    ├── tauri.conf.json        # 窗口、打包目标、CSP、图标、updater 公钥与更新地址
    ├── Cargo.toml             # Rust 依赖（含 updater / process / opener 插件）
    ├── build.rs
    ├── capabilities/          # 前端可调用的插件权限
    ├── icons/                 # 各尺寸图标
    └── src/                   # Rust 入口（注册插件、is_portable 命令）
```

### 新增工具步骤

1. 在 `src/tools/<id>/index.ts` 实现 `ToolModule`（`renderOptions` / `convert`）
2. 在 `src/tools/index.ts` 导入并加入 `allTools`
3. 在 `src/catalog/tools.ts` 注册元数据（标题、分类、关键词）
4. 在 `src/catalog/placeholders.ts` 补充示例（有子模式时按 mode 分别写）
5. 若有子选项，用 `toggleGroup` / `selectControl` 的 `{ ctx, toolId }` 绑定，切换时自动换示例
6. 跑 `npm run smoke` 确认不回归

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 构建 | Vite 6 |
| 语言 | TypeScript |
| UI | 原生 DOM + CSS（无前端框架） |
| 加密 / 工具库 | crypto-js、jsencrypt、sm-crypto、bcryptjs、js-yaml、pinyin-pro |
| JS 格式化 | Prettier（美化，按需加载）、Terser（压缩，按需加载） |
| 桌面 | Tauri 2（Rust + WebView2） |
| 冒烟测试 | happy-dom + vite-node |

---

## 常用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动 Web 开发服务器 |
| `npm run build` | 构建 Web 静态资源到 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run smoke` | 跑全部工具冒烟测试 |
| `npm run deep-test` | 跑多模式 / 往返深度测试 |
| `npm run stress` | 跑多场景压测（curl / Python 字典 / 编解码往返等） |
| `npm run tauri:dev` | 桌面开发模式（Vite + 原生窗口） |
| `npm run tauri:build` | 构建桌面 exe 与安装包 |
| `scripts\tauri-build.bat` | Windows 下带 MSVC 环境的打包脚本（签名并生成 `latest.json`） |
| `node scripts/make-latest-json.mjs` | 单独生成 / 重新生成 `release/latest.json` |
| `npx tauri icon <png>` | 根据源图重新生成桌面图标集 |

---

## 常见问题

**Q: Web 版和桌面版数据互通吗？**  
A: 不自动互通。各自使用本机存储（浏览器 localStorage / 桌面 WebView 存储）。功能一致，数据各自独立。

**Q: 打包时报 `kernel32.lib` / 链接失败？**  
A: 说明当前终端没有加载 Visual Studio C++ / Windows SDK 环境。请安装 Build Tools，或改用 `scripts\tauri-build.bat`。

**Q: 如何更换桌面应用图标？**  
A: 准备一张正方形 PNG（建议 ≥ 1024×1024），执行：

```bash
npx tauri icon path/to/your-icon.png
npm run tauri:build
```

**Q: 为什么切换工具后输入被清空了？**  
A: 这是有意设计，避免上一个工具的数据污染下一个工具。需要保留结果时，可先复制，或从历史记录恢复。

**Q: 哪些能力依赖网络？**  
A: 目前主要是二维码生成。其余编解码 / 加解密 / 格式化 / 爬虫辅助等均可离线。

**Q: RSA 冒烟测试为什么是 WARN？**  
A: RSA 加解密需要先粘贴 PEM 密钥（或先生成密钥对），空密钥时会提示输入，属于预期行为。

**Q: 打包卡在签名这一步不动？**  
A: 私钥没有密码时，Tauri CLI 默认会等待输入密码。`scripts\tauri-build.bat` 已经带了 `--ci` 跳过；自己手动执行时用 `npm run tauri:build -- --ci`。

**Q: 打包报 Tauri npm 包和 Rust crate 版本不匹配？**  
A: Tauri 要求 `@tauri-apps/*` 与对应 crate 的主 / 次版本一致。升级插件时两边一起升，例如 `cargo update` 之后再把 `package.json` 里的 `~2.x` 调到同一次版本。

---

## 后续可优化清单

以下是规划中的方向，尚未实现，欢迎挑选或提 PR：

**性能 / 工程**

- 主包约 670KB：各工具改成 `import()` 懒加载
- Google Fonts 在离线桌面环境会退回系统字体：改用 `@fontsource` 本地打包
- 用 GitHub Actions 自动测试、打包、签名、发布并上传 `latest.json`，取代手动跑 bat
- 历史记录加条数和体积上限，避免大段输入持续写入 localStorage

**功能**

- 工具收藏和最近使用，置顶显示在侧栏
- 每个工具单独保存上次输入，切换回来不丢
- 输出区：JSON 语法高亮、可折叠树形视图；文本比对改成左右高亮
- HTTP / cURL 转代码：增加 Go、Node axios、Java OkHttp、PHP；支持从 Python requests 反向转 curl
- 爬虫 / 逆向：JWT 签名与校验、Protobuf / MsgPack 解码、文件哈希（拖入文件）、正则 flags 选项
- 设置页：字号、自动换行、输入时自动转换、主题跟随系统

**扩展**

- 快捷键帮助面板（`?` 打开）
- 中英文界面
- 插件式工具注册，方便社区贡献新工具

---

## 更新记录

### v2.1.0

- **桌面版自动更新**：安装版发现新版后可在应用内下载、校验签名、静默安装并自动重启；免安装版提示前往下载；顶栏显示版本号，点击可手动检查更新（v2.0.0 及更早版本需手动安装一次本版）
- **Web 版**：顶栏显示当前版本号，不做更新检查
- **样式**：深色改为中性灰黑，面板和背景层次更清楚；浅色边框加深、面板改纯白；主按钮和提示在深色下对比度更好；编辑区、占位符、侧栏选中项重新配色
- MD5 / JWT / Base64 转图片等无选项工具不再留一块空白卡片；启动时跟随上次的主题，深色不再白屏闪一下
- MD5 示例输入改为 `123456`
- **打包**：`tauri-build.bat` 校验签名私钥、复制 `.sig`，并用 `scripts/make-latest-json.mjs` 生成 `latest.json`

### v2.0.0

- **HTTP / cURL 转代码**：修复 `curl --url '...'` 被误解析为 `url = "--url"`；查询参数拆成独立 `params`（requests / httpx / aiohttp）
- Cookie 值中的双引号正确转义；支持 `--url=` 写法
- 新增 `npm run stress` 多场景压测（101+ 用例）；深度测试同步覆盖 `--url` + `params`
- TypeScript：移除弃用的 `baseUrl`，路径别名改为 `"@/*": ["./src/*"]`

### v1.7.0

- **Python 字典兼容**：统一解析 `print(dict)` 风格（单引号 / `None` / `True` / `False`）
- **JSON 格式化**：新增「转 Python」；格式化 / 压缩可直接粘贴 Python 字典
- **同步接入**：Cookie / Headers / 表单·Query / JSON Path / 序列化 / SQL 参数填充 / HTTP·cURL 转代码
- 公共模块：`src/core/flexibleJson.ts`；深度测试覆盖 Python 输入场景

### v1.6.0

- **默认首页**：Logo / 默认路由改为 Base64；JSON 归入「格式化」分类
- **Crontab**：表达式 ↔ 中文说明，支持 5/6/7 段与真实下次执行时间；修复六段秒级表达式误判
- **编解码修复**：Hex / JWT 正确处理 UTF-8；ASCII 连续十六进制按字节拆分；CSV 支持 `""` 转义
- **爬虫辅助**：Cookie 解析跳过 Path/HttpOnly 等属性；Headers→cURL 正确转义单引号；表单嵌套对象明确报错
- **加解密 / 时间戳**：RSA / SM2 生成密钥对支持空输入；时间戳「秒/毫秒」状态不再串台
- **稳定性**：异步转换期间切换工具不再污染当前输出；新增 `npm run deep-test`

---

## License

MIT
