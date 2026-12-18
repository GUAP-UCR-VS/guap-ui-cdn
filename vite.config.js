import { defineConfig } from 'vite';
import { resolve } from 'path';
import * as sass from 'sass-embedded';
import * as esbuild from 'esbuild';
import { writeFileSync } from 'fs';

function buildSiteJsAndUnminifiedPlugin() {
    return {
        name: 'build-site-js-and-unminified',
        async closeBundle() {
            // 1. Читаемый dist/site.css
            const cssResult = sass.compile(resolve(__dirname, 'src/themes/site/site.scss'), {
                style: 'expanded',
                loadPaths: [resolve(__dirname, 'node_modules')],
                quietDeps: true,
                silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function']
            });
            const cleanCss = cssResult.css.replace(/url\(["']?(?:\.\.\/)+.*?(?:fonts|generated)\//g, 'url("./fonts/');
            writeFileSync(resolve(__dirname, 'dist/site.css'), cleanCss, 'utf-8');

            const ignoreScss = {
                name: 'ignore-scss',
                setup(build) {
                    build.onResolve({ filter: /\.scss$/ }, () => ({ path: 'ignore', namespace: 'ignore-scss' }));
                    build.onLoad({ filter: /.*/, namespace: 'ignore-scss' }, () => ({ contents: '', loader: 'js' }));
                }
            };

            // 2. Самодостаточный классический dist/site.min.js (формат IIFE — без import на верхнем уровне!)
            // Внутри buildSiteJsAndUnminifiedPlugin -> esbuild.build:
            await esbuild.build({
                entryPoints: [resolve(__dirname, 'src/themes/site/site.js')],
                bundle: true,
                minify: true,
                sourcemap: true,
                format: 'iife',
                target: ['es2017'], // <-- Гарантия запуска в старых браузерах
                outfile: resolve(__dirname, 'dist/site.min.js'),
                plugins: [ignoreScss]
            });

            // 3. Читаемый dist/site.js (для изучения)
            await esbuild.build({
                entryPoints: [resolve(__dirname, 'src/themes/site/site.js')],
                bundle: true,
                minify: false,
                format: 'iife',
                target: ['es2017'],
                outfile: resolve(__dirname, 'dist/site.js'),
                plugins: [ignoreScss]
            });
        }
    };
}

export default defineConfig({
    base: './',
    plugins: [buildSiteJsAndUnminifiedPlugin()],
    css: {
        preprocessorOptions: {
            scss: {
                quietDeps: true,
                silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function']
            }
        }
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        cssCodeSplit: true,
        sourcemap: true,
        rollupOptions: {
            input: {
                'site-styles': resolve(__dirname, 'src/themes/site/site.scss'),
                'addons/a11y': resolve(__dirname, 'src/addons/a11y/a11y.js'),
                'addons/swiper': resolve(__dirname, 'src/addons/swiper/swiper.js'),
                'addons/gallery': resolve(__dirname, 'src/addons/gallery/gallery.js'),
                'addons/prism': resolve(__dirname, 'src/addons/prism/prism.js'),
                'addons/select': resolve(__dirname, 'src/addons/select/select.js'),
                //'addons/datepicker': resolve(__dirname, 'src/addons/datepicker/datepicker.js'),
                'addons/dtp': resolve(__dirname, 'src/addons/dtp/dtp.js'),
                'addons/browser-check': resolve(__dirname, 'src/addons/browser-check/browser-check.js'),
                'addons/cookie': resolve(__dirname, 'src/addons/cookie/cookie.js')
            },
            output: {
                entryFileNames: '[name].min.js',
                chunkFileNames: 'addons/chunks/[name]-[hash].js',
                assetFileNames: (assetInfo) => {
                    const name = assetInfo.names?.[0] ?? '';
                    if (name.endsWith('.css')) {
                        return name === 'site-styles.css' ? 'site.min.css' : 'addons/[name].min.css';
                    }
                    if (/\.(woff2?|ttf|eot|svg)$/.test(name)) {
                        return 'fonts/[name][extname]';
                    }
                    return 'assets/[name][extname]';
                }
            }
        }
    }
});
