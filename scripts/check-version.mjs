import { readFileSync } from 'node:fs';
const ref = process.env.GITHUB_REF_NAME || process.argv[2] || '';
if (!/^v\d+\.\d+\.\d+$/.test(ref)) {
  console.log(`Sin etiqueta de release: ${ref || '(local)'}`);
  process.exit(0);
}
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const expected = `v${pkg.version}`;
if (ref !== expected) {
  console.error(`La etiqueta ${ref} no coincide con package.json (${expected}).`);
  process.exit(1);
}
console.log(`Versión de release verificada: ${ref}`);
