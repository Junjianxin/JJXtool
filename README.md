# JJXtool

**JJXtool** 是本地优先的开发者工具站：选工具 → 粘贴数据 → 立刻得到结果。

面向爬虫、JS 逆向、接口调试与日常开发，把常用编解码、加解密、格式化、转换与辅助工具集中在一个工作台里。支持 **浏览器 Web 版** 与 **Windows 桌面版（Tauri）**。

数据默认只在本机处理与存储，不上传服务器。

---

## 特性

- **本地优先**：转换逻辑在浏览器 / 桌面 WebView 内完成，默认可离线使用
- **工具齐全**：覆盖编解码、加解密、格式化、转换、爬虫辅助、生成与校验等 40+ 工具
- **工作台体验**：分类侧栏、关键词搜索、主题切换、历史记录（搜索 + 分页）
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
| NSIS 安装包 | `release/JJXtool_1.3.0_x64-setup.exe` |
| MSI 安装包 | `release/JJXtool_1.3.0_x64_en-US.msi` |

说明：

- 首次打包会下载并编译大量 Rust 依赖，耗时较长；之后增量构建会快很多
- 双击安装包安装，或直接运行 `jjxtool.exe` 即可使用
- 应用图标来自 `src-tauri/icons/`；源图可放在 `assets/jjxtool-icon.png`，用 `npx tauri icon <图片>` 重新生成各尺寸

---

## 使用说明

### 基本流程

1. 左侧选择分类，或顶部搜索框输入关键词（如 `aes`、`curl`、`jwt`）
2. 选择具体工具
3. 在输入区粘贴数据，按需调整选项
4. 点击转换，或使用快捷键执行
5. 结果出现在输出区，可一键复制

### 历史记录

- 每次成功转换会写入本地历史（`localStorage`）
- 支持按关键词搜索、分页浏览
- 点击某条历史可恢复当时的工具、输入与输出
- 切换工具时会清空当前输入输出；从历史恢复时不会误清空

### 主题

顶部工具栏可切换浅色 / 深色主题，偏好保存在本机。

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

当前共 **7** 个分类、**47** 个工具（以 `src/catalog/tools.ts` 为准）。

### 编解码

| 工具 | 说明 |
|------|------|
| JSON 格式化 | JSON 美化 / 压缩 |
| Base64 编解码 | 文本 Base64 编码与解码 |
| URL 编解码 | URL encode / decode |
| Unicode 转义 | `\uXXXX` 与明文互转 |
| Hex 编解码 | 十六进制与文本互转 |
| JWT 解码 | 解析 JWT header / payload |
| HTML 编码 | HTML 实体编码与解码 |
| Gzip 编解码 | Gzip 压缩 / 解压（Base64 等） |
| Punycode | 国际化域名 IDN 转换 |

### 加解密

| 工具 | 说明 |
|------|------|
| MD5 加密 | MD5 摘要 |
| SHA / HMAC | SHA 系列与 HMAC |
| AES / DES 加密 | 对称加密（含常见模式） |
| RSA 非对称 | RSA 加密 / 解密 |
| SM2 / SM3 / SM4 | 国密算法 |
| Bcrypt | 密码哈希与校验 |

### 格式化

| 工具 | 说明 |
|------|------|
| HTML 格式化 | HTML 美化 |
| XML 格式化 | XML 美化 |
| SQL 格式化 | SQL 美化 |
| JS 压缩 | JavaScript minify |

### 转换

| 工具 | 说明 |
|------|------|
| 时间戳转换 | Unix 时间戳 ↔ 日期时间 |
| 进制转换 | 二 / 八 / 十 / 十六进制等 |
| CSV 转 JSON | CSV 与 JSON 互转辅助 |
| ASCII 转换 | ASCII 码与字符 |
| 变量名转换 | camelCase / snake_case 等 |
| 序列化转换 | JSON / YAML / XML 等 |
| SQL 参数填充 | 占位符参数填充 |
| 原码/反码/补码 | 二进制码制换算 |
| 汉字转拼音 | 中文转拼音 |
| 单位换算 | 长度、重量等单位 |

### 爬虫工具

| 工具 | 说明 |
|------|------|
| Cookie 解析 | Cookie 字符串解析 |
| Headers 解析 | HTTP 头解析 |
| 正则测试 | 正则匹配与调试 |
| JSON Path | JSONPath 查询 |
| 代码反混淆 | 常见混淆代码辅助还原 |
| HTML 渲染 | HTML 预览渲染 |
| URL 解析 | URL 结构与 query 解析 |
| HTTP / cURL 转代码 | cURL / HTTP 片段转多语言请求代码（含 Python 等） |

### 生成工具

| 工具 | 说明 |
|------|------|
| UUID 生成 | 生成 UUID |
| 随机字符串 | 自定义字符集随机串 |
| 二维码生成 | 文本生成二维码（需网络） |
| Base64 转图片 | Data URL / Base64 预览 |
| IP 网络计算 | CIDR / 子网计算 |
| 颜色转换 | HEX / RGB 等互转 |

### 其他

| 工具 | 说明 |
|------|------|
| 文本比对 | Diff 比对 |
| Crontab 解析 | Cron 表达式说明 |
| 文本处理 | 大小写、去重、排序等 |
| 校验码 | CRC / BCC / LRC 等 |

---

## 项目结构

```text
format-converter-master/
├── index.html              # 页面入口
├── package.json            # npm 脚本与依赖
├── vite.config.ts          # Vite（含 Tauri 开发适配）
├── assets/
│   └── jjxtool-icon.png    # 应用图标源图
├── scripts/
│   ├── tauri-build.bat     # Windows 下一键打包（带 MSVC 环境）
│   └── smoke-tools.ts      # 工具冒烟脚本
├── src/
│   ├── main.ts             # 前端启动
│   ├── app/                # 外壳、路由
│   ├── catalog/            # 分类与工具目录
│   ├── core/               # 历史、主题、剪贴板、注册表等
│   ├── tools/              # 各工具实现（按 id 分子目录）
│   └── ui/                 # 样式与 UI 辅助
└── src-tauri/              # Tauri 桌面壳
    ├── tauri.conf.json     # 窗口、打包、图标配置
    ├── Cargo.toml          # Rust 依赖
    ├── icons/              # 各平台图标资源
    └── src/                # Rust 入口
```

新增工具时：在 `src/tools/<id>/` 实现逻辑，并在 `src/catalog/tools.ts` 注册元数据。

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 构建 | Vite 6 |
| 语言 | TypeScript |
| UI | 原生 DOM + CSS（无前端框架） |
| 加密 / 工具库 | crypto-js、jsencrypt、sm-crypto、bcryptjs、js-yaml、pinyin-pro |
| 桌面 | Tauri 2（Rust + WebView2） |

---

## 常用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动 Web 开发服务器 |
| `npm run build` | 构建 Web 静态资源到 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run tauri:dev` | 桌面开发模式（Vite + 原生窗口） |
| `npm run tauri:build` | 构建桌面 exe 与安装包 |
| `scripts\tauri-build.bat` | Windows 下带 MSVC 环境的打包脚本 |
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
A: 目前主要是二维码生成。其余编解码 / 加解密 / 格式化等均可离线。

---

## License

MIT
