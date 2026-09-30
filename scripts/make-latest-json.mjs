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
 * - notes 默认取 README「更新记录」里 ### v<ver> 这一节，也可以用 --notes-file 指定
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

function readmeNotes(version) {
  const readme = resolve(root, 'README.md');
  if (!existsSync(readme)) return '';
  const lines = readFileSync(readme, 'utf8').split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === `### v${version}`);
  if (start < 0) return '';
  const body = [];
  for (const line of lines.slice(start + 1)) {
    if (/^#{2,3} /.test(line)) break;
    body.push(line);
  }
  return body.join('\n').trim();
}

const version = argValue('--version') ?? JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version;
if (!version) fail('package.json 缺少 version');

const releaseDir = resolve(argValue('--dir') ?? resolve(root, 'release'));
const setupName = `JJXtool_${version}_x64-setup.exe`;
const sigPath = resolve(releaseDir, `${setupName}.sig`);
if (!existsSync(sigPath)) fail(`找不到签名文件 ${sigPath}`);
const signature = readFileSync(sigPath, 'utf8').trim();

const notesFile = argValue('--notes-file');
const notes = notesFile ? readFileSync(resolve(notesFile), 'utf8').trim() : readmeNotes(version) || `JJXtool v${version}`;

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
