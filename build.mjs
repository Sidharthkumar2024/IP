import { cp, mkdir, rm, access } from 'node:fs/promises';
const required = ['index.html', 'styles.css', 'app.js', 'public/assets/ethnic-lavender.webp', 'public/assets/catalog.json', 'public/assets/ethnic-individual-range.webp', 'public/moments-fashion-selected-work.pdf'];
await Promise.all(required.map(path => access(path)));
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js']) await cp(file, `dist/${file}`);
await cp('public', 'dist', { recursive: true });
console.log('Built Moments Fashion → dist/');
