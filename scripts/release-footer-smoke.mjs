import { readFileSync } from 'node:fs';
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const settings = readFileSync('src/pages/SettingsPage.tsx', 'utf8');
if (!settings.includes('VITE_APP_VERSION') || !settings.includes('Squedify')) {
  console.error('No se encontró el footer de versión en Ajustes.');
  process.exit(1);
}
console.log(`Footer de versión listo para v${pkg.version}`);
