/*
 *  rev 2026-12-14
 */

import './site.scss';

//--- Точечный импорт только нужных JS-модулей Bootstrap 5.3

import Collapse from 'bootstrap/js/dist/collapse';
import Dropdown from 'bootstrap/js/dist/dropdown';
import Modal from 'bootstrap/js/dist/modal';
import Offcanvas from 'bootstrap/js/dist/offcanvas';
import Tab from 'bootstrap/js/dist/tab';

import { initAutoLoader, ensureAddon } from './loader.js';

//--- Делаем API Bootstrap и загрузчика доступным для скриптов на страницах Razor

window.bootstrap = { Collapse, Dropdown, Modal, Offcanvas, Tab };
window.guapUI = { ensureAddon };

//--- Таблица транслитерации для автоматической генерации id из русского текста

const CYRILLIC_MAP = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh',
    з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
    п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'
};

function slugify(text) {
    return text
        .toLowerCase()
        .trim()
        .split('')
        .map((char) => CYRILLIC_MAP[char] ?? char)
        .join('')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 20);
}

//--- Обработчик после загрузки страницы

document.addEventListener('DOMContentLoaded', () => {

    // Кнопка «Наверх»
    const toTopBtn = document.getElementById('totop');
    if (toTopBtn) {
        window.addEventListener(
            'scroll',
            () => {
                toTopBtn.style.display = window.scrollY > 200 ? 'flex' : 'none';
            },
            { passive: true }
        );
        toTopBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
            history.replaceState({}, '', location.pathname + location.search);
        });
    }

    // Безопасная обёртка таблиц только внутри контентной области
    document.querySelectorAll('.content table:not(.table-no-wrap)').forEach((table) => {
        if (!table.parentElement?.classList.contains('table-responsive')) {
            const wrapper = document.createElement('div');
            wrapper.className = 'table-responsive';
            table.parentNode.insertBefore(wrapper, table);
            wrapper.appendChild(table);
        }
    });

    // Автоматически делаем якорными заголовки h2–h4 внутри .content (кроме .no-anchor)
    document.querySelectorAll('.content :is(h2, h3, h4):not(.no-anchor)').forEach((heading) => {
        heading.classList.add('anchor');
    });

    // Генерация id и якорных ссылок для всех элементов с классом .anchor
    document.querySelectorAll('.anchor').forEach((el, index) => {
        if (!el.id) {
            const baseSlug = slugify(el.textContent) || `section-${index + 1}`;
            let uniqueId = baseSlug;
            let counter = 2;
            while (document.getElementById(uniqueId)) {
                uniqueId = `${baseSlug}-${counter++}`;
            }
            el.id = uniqueId;
        }
        if (!el.querySelector('.anchor-link')) {
            const link = document.createElement('a');
            link.className = 'anchor-link d-print-none';
            link.href = `#${el.id}`;
            link.setAttribute('aria-label', 'Ссылка на раздел');
            link.textContent = '#';
            el.appendChild(link);
        }
    });

    // Клик по кнопке версии для слабовидящих (подгрузит и откроет панель)
    document.addEventListener('click', (e) => {
        const toggle = e.target.closest('[data-a11y-toggle]');
        if (toggle) {
            e.preventDefault();
            localStorage.setItem('guap-a11y-active', '1');
            ensureAddon('a11y').then(() => {
                document.dispatchEvent(new CustomEvent('guap:a11y:open'));
            });
        }
    });

    // Запуск автозагрузчика остальных аддонов
    initAutoLoader();

});
