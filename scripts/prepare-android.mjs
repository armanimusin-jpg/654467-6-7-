import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('unpacked/legal-tasks-src');
const pkgPath = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const adapter = fs.readFileSync('android-app/mobile-api.ts', 'utf8');
fs.writeFileSync(path.join(root, 'src/api.ts'), adapter, 'utf8');

// The Android app uses the same React UI, but replaces Electron's desktop bridge
// with an on-device local-storage adapter.
delete pkg.main;
pkg.scripts = { build: 'vite build' };
for (const name of ['better-sqlite3', 'nodemailer']) delete pkg.dependencies?.[name];
for (const name of ['@types/better-sqlite3', '@types/node', '@types/nodemailer', 'electron', 'electron-builder', 'typescript', 'wait-on', 'concurrently', 'cross-env']) delete pkg.devDependencies?.[name];
pkg.devDependencies = { ...(pkg.devDependencies || {}), '@capacitor/cli': '^6.2.0' };
pkg.dependencies = { ...(pkg.dependencies || {}), '@capacitor/core': '^6.2.0', '@capacitor/android': '^6.2.0' };
delete pkg.postinstall;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

const config = `import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'ru.armanimusin.legalmanagement',
  appName: 'Юридическое управление',
  webDir: 'dist',
  android: { allowMixedContent: false }
};
export default config;
`;
fs.writeFileSync(path.join(root, 'capacitor.config.ts'), config, 'utf8');

// Keep touch targets comfortable and avoid a desktop-width layout on phones.
fs.appendFileSync(path.join(root, 'src/styles.css'), `
@media (max-width: 720px) {
  .app { min-width: 0; width: 100%; }
  .main { padding: 12px; }
  .row { flex-wrap: wrap; }
  .panel { padding: 12px; }
  button, .btn, input, select, textarea { max-width: 100%; }
}
`);
console.log('Android source prepared.');
