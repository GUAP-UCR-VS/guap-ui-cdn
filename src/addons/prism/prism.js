import Prism from 'prismjs';

// Отключаем автозапуск до подключения всех языков и плагинов
Prism.manual = true;

// 1. Твой точный набор языков (порядок импорта важен для зависимостей!)
import 'prismjs/components/prism-markup';      // HTML, XML, SVG, MathML, SSML, Atom, RSS
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-csharp';      // C#
import 'prismjs/components/prism-json';        // JSON + Web App Manifest
import 'prismjs/components/prism-sql';         // SQL (база для PL/SQL)
import 'prismjs/components/prism-plsql';       // PL/SQL
import 'prismjs/components/prism-cshtml';      // Razor C#
import 'prismjs/components/prism-regex';       // Regex
import 'prismjs/components/prism-sass';        // Sass (индентационный синтаксис)
import 'prismjs/components/prism-scss';        // SCSS

// 2. Твои штатные плагины PrismJS (toolbar обязательно перед copy-to-clipboard)
import 'prismjs/plugins/line-numbers/prism-line-numbers';
import 'prismjs/plugins/normalize-whitespace/prism-normalize-whitespace';
import 'prismjs/plugins/toolbar/prism-toolbar';
import 'prismjs/plugins/copy-to-clipboard/prism-copy-to-clipboard';

import './prism.scss';

// Настройка плагина Normalize Whitespace (как в стандартной сборке Prism)
Prism.plugins.NormalizeWhitespace.setDefaults({
    'remove-trailing': true,
    'remove-indent': true,
    'left-trim': true,
    'right-trim': true
});

function initPrism() {
    document.querySelectorAll('pre code[class*="language-"]:not([data-prism-ready])').forEach((codeEl) => {
        codeEl.setAttribute('data-prism-ready', '1');

        const pre = codeEl.closest('pre');
        if (pre) {
            // Включаем нумерацию строк по умолчанию (отключается классом .no-line-numbers)
            if (!pre.classList.contains('no-line-numbers')) {
                pre.classList.add('line-numbers');
            }

            // Русифицируем штатный плагин Copy to Clipboard через его нативные data-атрибуты
            if (!pre.dataset.prismjsCopy) {
                pre.dataset.prismjsCopy = 'Копировать';
                pre.dataset.prismjsCopySuccess = 'Скопировано!';
                pre.dataset.prismjsCopyError = 'Нажмите Ctrl+C';
            }
        }

        Prism.highlightElement(codeEl);
    });
}

// Первичная инициализация при загрузке аддона
initPrism();

// Повторная инициализация при динамической подгрузке контента
document.addEventListener('guap:addon:prism', initPrism);
