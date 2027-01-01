import fs from 'node:fs';
import path from 'node:path';

const dir = '/home/antigravity/dragon-knight-cinematic';
const shell = fs.readFileSync(path.join(dir, '01_shell.html'), 'utf8');
const body = [
 fs.readFileSync(path.join(dir, '02_core_shaders.js'), 'utf8'),
 fs.readFileSync(path.join(dir, '03_worlds_geo.js'), 'utf8'),
 fs.readFileSync(path.join(dir, '04_dragon_flight.js'), 'utf8')
].join('\n');

const html = shell.replace('/*__SCRIPT_BODY__*/', () => body);
const outLocal = path.join(dir, 'dist.html');
fs.writeFileSync(outLocal, html, 'utf8');
console.log('Built', outLocal, (Buffer.byteLength(html) / 1024).toFixed(1), 'KB');
