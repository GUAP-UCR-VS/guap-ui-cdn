// Инициализация Swiper 

import Swiper from 'swiper';
import { Navigation, Pagination, Autoplay, A11y } from 'swiper/modules';
import './swiper.scss';

// Типовые сценарии слайдеров для корпоративных сайтов
const PRESETS = {
    // 1. Карточки (новости, мероприятия, направления): 1 -> 2 -> 3 -> 4 в ряд
    cards: {
        slidesPerView: 1,
        spaceBetween: 16,
        breakpoints: {
            576: { slidesPerView: 2, spaceBetween: 20 },
            992: { slidesPerView: 3, spaceBetween: 24 },
            1200: { slidesPerView: 4, spaceBetween: 24 }
        }
    },

    // 2. Слайды по ширине контента (логотипы партнёров, плашки институтов, теги)
    auto: {
        slidesPerView: 'auto',
        spaceBetween: 16
    },

    // 3. Одиночный слайдер (главный баннер, фотоотчёт по одному кадру)
    single: {
        slidesPerView: 1,
        spaceBetween: 0
    }
};

function initSwipers() {
    // Ищем только ещё не инициализированные контейнеры
    const elements = document.querySelectorAll('[data-swiper]:not(.swiper-initialized)');

    elements.forEach((el) => {
        const presetKey = el.dataset.swiper || 'cards';
        const baseConfig = PRESETS[presetKey] || PRESETS.cards;

        // Если на конкретной странице нужны особые параметры (например, autoplay или loop)
        let customOptions = {};
        if (el.dataset.swiperOptions) {
            try {
                customOptions = JSON.parse(el.dataset.swiperOptions);
            } catch (err) {
                console.warn('[GUAP Swiper] Ошибка парсинга JSON в data-swiper-options:', el, err);
            }
        }

        // Привязываем стрелки и точки строго внутри текущего экземпляра слайдера
        const nextEl = el.querySelector('.swiper-button-next');
        const prevEl = el.querySelector('.swiper-button-prev');
        const paginationEl = el.querySelector('.swiper-pagination');

        new Swiper(el, {
            modules: [Navigation, Pagination, Autoplay, A11y],
            watchOverflow: true,
            ...baseConfig,
            ...(nextEl && prevEl ? { navigation: { nextEl, prevEl } } : {}),
            ...(paginationEl ? { pagination: { el: paginationEl, clickable: true } } : {}),
            ...customOptions
        });
    });
}

// Запускаем при первой загрузке скрипта
initSwipers();

// И слушаем событие от loader.js, если на страницу позже добавился новый слайдер
document.addEventListener('guap:addon:swiper', initSwipers);
