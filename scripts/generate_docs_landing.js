// Builds docs/index.html from scripts/landing.template.html.
// Themes, platform icons and the version come from the extension source, so the site cannot drift from it.
import fs from 'fs';
import path from 'path';
import ts from 'typescript';

const read = (file) => fs.readFileSync(path.resolve(file), 'utf-8');

const { outputText } = ts.transpileModule(read('src/styles/themes.ts'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { THEMES } = await import(`data:text/javascript,${encodeURIComponent(outputText)}`);
const themes = Object.values(THEMES).map((t) => [
  t.name, t.bg, t.text, t.textHighlight, t.border, t.accent, t.cardBg, t.inputBg, t.dangerText, t.dangerBg, t.dangerBorder,
]);

const iconSource = read('src/components/PlatformIcons.tsx');
const icons = ['LeetCode', 'Codeforces', 'CodeChef', 'HackerRank', 'GeeksforGeeks'].map((name) => {
  const component = iconSource.split(`export const ${name}Icon:`)[1]?.split('export const ')[0];
  const shapes = [...(component ?? '').matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]);
  if (shapes.length === 0) throw new Error(`No icon found for ${name}`);
  const fills = [...component.matchAll(/: '(#[0-9A-Fa-f]{6})'/g)].map((m) => m[1]);
  const paths = shapes.map((d, i) => `<path fill="${fills[i] ?? 'currentColor'}" d="${d}"/>`).join('');
  return `<symbol id="i-${name.toLowerCase()}" viewBox="0 0 24 24">${paths}</symbol>`;
});

const values = {
  THEMES: JSON.stringify(themes),
  THEME_COUNT: String(themes.length),
  ICONS: icons.join(''),
  VERSION: JSON.parse(read('public/manifest.json')).version,
};
const html = read('scripts/landing.template.html').replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in values)) throw new Error(`Unknown placeholder: ${key}`);
  return values[key];
});

fs.writeFileSync(path.resolve('docs', 'index.html'), html, 'utf-8');
console.log(`Generated docs/index.html (v${values.VERSION}, ${themes.length} themes)`);
