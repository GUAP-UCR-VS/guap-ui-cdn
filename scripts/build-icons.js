import svgtofont from 'svgtofont';
import { resolve } from 'path';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'fs';

const srcDir = resolve('src/icons');
const distDir = resolve('src/core/generated');

mkdirSync(srcDir, { recursive: true });
mkdirSync(distDir, { recursive: true });

svgtofont({
    src: srcDir,
    dist: distDir,
    fontName: 'guap-icons',
    classNamePrefix: 'gi',
    css: {
        fontSize: '1em'
    },
    outSVGReact: false,
    outSVGPath: false,
    svgicons2svgfont: {
        fontHeight: 1000,
        normalize: true
    },
    website: {
        title: 'GUAP Icons',
        description: 'Иконочный шрифт ГУАП'
    }
})
    .then(() => {
        const scssPath = resolve(distDir, 'guap-icons.scss');
        const rawScss = readFileSync(scssPath, 'utf-8');

        // Вырезаем только список глифов (.gi-name:before { content: "..."; })
        const glyphsMatch = rawScss.match(/\.gi-[\s\S]*$/);
        const glyphs = glyphsMatch ? glyphsMatch[0] : '';

        // Формируем шапку 1-в-1 по стандарту bootstrap-icons
        const unifiedScss = `@font-face {
  font-display: block;
  font-family: "guap-icons";
  src: url("../../core/generated/guap-icons.woff2") format("woff2");
}

.gi::before,
[class^="gi-"]::before,
[class*=" gi-"]::before {
  display: inline-block;
  font-family: "guap-icons" !important;
  font-style: normal;
  font-weight: normal !important;
  font-variant: normal;
  text-transform: none;
  line-height: 1;
  vertical-align: -0.125em;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

${glyphs}`;

        writeFileSync(scssPath, unifiedScss, 'utf-8');

        // Удаляем неиспользуемые легаси-форматы, чтобы Vite не копировал их в dist/fonts/
        ['eot', 'ttf', 'woff', 'svg', 'symbol.svg'].forEach((ext) => {
            rmSync(resolve(distDir, `guap-icons.${ext}`), { force: true });
        });

        console.log('Шрифт guap-icons приведён к единому стандарту и сгенерирован!');
    })
    .catch((err) => {
        console.error('Ошибка генерации иконок:', err);
        process.exit(1);
    });
