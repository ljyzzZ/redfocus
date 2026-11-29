import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const files = [
  'manifest.json',
  'core.js',
  'history.js',
  'content.js',
  'content.css',
  'popup.html',
  'popup.js',
  'popup.css',
  'icons/icon16.png',
  'icons/icon48.png',
  'icons/icon128.png',
];

const contents = await Promise.all(files.map(file => readFile(new URL(file, root))));
const { version } = JSON.parse(contents[0]);
if (typeof version !== 'string' || !/^\d+(?:\.\d+){0,3}$/.test(version)) {
  throw new Error('manifest.json 中的 version 无效');
}

// ZIP32、Deflate、固定时间戳。文件名仅含 ASCII，且包内无需目录条目。
const zipVersion = 20;
const compressionMethod = 8;
const dosDate = 0x0021; // 1980-01-01
const localParts = [];
const centralParts = [];
let offset = 0;
let centralSize = 0;

for (const [index, file] of files.entries()) {
  const name = Buffer.from(file);
  const data = contents[index];
  const compressed = deflateRawSync(data);
  const checksum = crc32(data);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(zipVersion, 4);
  local.writeUInt16LE(compressionMethod, 8);
  local.writeUInt16LE(dosDate, 12);
  local.writeUInt32LE(checksum, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(name.length, 26);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(zipVersion, 4);
  central.writeUInt16LE(zipVersion, 6);
  central.writeUInt16LE(compressionMethod, 10);
  central.writeUInt16LE(dosDate, 14);
  central.writeUInt32LE(checksum, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(offset, 42);

  localParts.push(local, name, compressed);
  centralParts.push(central, name);
  offset += local.length + name.length + compressed.length;
  centralSize += central.length + name.length;
}

const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);
const zip = Buffer.concat([...localParts, ...centralParts, end]);

const outputDir = new URL('dist/', root);
const filename = `redfocus-v${version}.zip`;
const output = new URL(filename, outputDir);
const temporary = new URL(`.${filename}-${randomUUID()}.tmp`, outputDir);
await mkdir(outputDir, { recursive: true });
try {
  await writeFile(temporary, zip, { flag: 'wx' });
  await rename(temporary, output);
} finally {
  await rm(temporary, { force: true });
}

console.log(`${join('dist', filename)} (${zip.length} bytes)`);
console.log(files.map(file => `  ${file}`).join('\n'));
