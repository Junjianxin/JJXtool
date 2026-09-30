#!/usr/bin/env node
/**
 * 生成 Tauri updater 读取的 release/latest.json。
 *
 * 用法：
 *   node scripts/make-latest-json.mjs [--notes-file <path>] [--base-url <url>] [--out <path>]
 *                                     [--version <x.y.z>] [--dir <sig 所在目录>]
 *
 * - version 取自 package.json
 * - signature 取自 release/JJXtool_<ver>_x64-setup.exe.sig
 * - notes 取自 --notes-file（和 GitHub Release 共用同一份说明）；只保留「## 下载」之前的内容，
 *   开头的「## 更新内容」标题会去掉。不传时写入「JJXtool v<ver>」
 * - url 默认指向 GitHub Release 的 NSIS 安装包；本地测试时用 --base-url 换成本地地址
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'Junjianxin/JJXtool';

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function fail(msg) {
  console.error(`[ERROR] ${msg}`);
  process.exit(1);
}

function readNotes(file) {
  const path = resolve(file);
  if (!existsSync(path)) fail(`找不到更新说明文件 ${path}`);
  const lines = readFileSync(path, 'utf8').split(/\r?\n/);
  const end = lines.findIndex((l) => /^##\s*下载/.test(l.trim()));
  return (end >= 0 ? lines.slice(0, end) : lines)
    .filter((l, i) => !(i === 0 && /^##\s*更新内容/.test(l.trim())))
    .join('\n')
    .trim();
}

const version = argValue('--version') ?? JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version;
if (!version) fail('package.json 缺少 version');

const releaseDir = resolve(argValue('--dir') ?? resolve(root, 'release'));
const setupName = `JJXtool_${version}_x64-setup.exe`;
const sigPath = resolve(releaseDir, `${setupName}.sig`);
if (!existsSync(sigPath)) fail(`找不到签名文件 ${sigPath}`);
const signature = readFileSync(sigPath, 'utf8').trim();

const notesFile = argValue('--notes-file');
if (!notesFile) console.warn('[WARN] 未指定 --notes-file，更新提示里只会显示版本号');
const notes = (notesFile && readNotes(notesFile)) || `JJXtool v${version}`;

const baseUrl = (argValue('--base-url') ?? `https://github.com/${REPO}/releases/download/v${version}`).replace(/\/+$/, '');

const manifest = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    'windows-x86_64': {
      signature,
      url: `${baseUrl}/${setupName}`,
    },
  },
};

const out = resolve(argValue('--out') ?? resolve(releaseDir, 'latest.json'));
writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`[OK] 已生成 ${out}（v${version}）`);
