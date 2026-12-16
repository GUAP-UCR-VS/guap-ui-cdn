import GLightbox from 'glightbox';
import './gallery.scss';

let lightboxInstance = null;

function initGalleries() {
    let hasNewItems = false;

    document.querySelectorAll('[data-gallery]:not([data-gallery-ready])').forEach((el, index) => {
        el.setAttribute('data-gallery-ready', '1');
        hasNewItems = true;

        // Сценарий 1: атрибут навешан прямо на одиночную ссылку <a>
        if (el.tagName === 'A') {
            el.classList.add('glightbox-item');
            // Ставим уникальное имя группы, чтобы одиночные фото не листались между собой
            if (!el.dataset.gallery) {
                el.dataset.gallery = `single-${Date.now()}-${index}`;
            }
            return;
        }

        // Сценарий 2: атрибут навешан на контейнер (альбом фотографий)
        const groupName = el.dataset.gallery || `album-${Date.now()}-${index}`;
        el.querySelectorAll('a[href]').forEach((link) => {
            link.classList.add('glightbox-item');
            if (!link.dataset.gallery) {
                link.dataset.gallery = groupName;
            }
        });
    });

    // Если на странице появились новые элементы (первая загрузка или AJAX/HTMX) — пересоздаём инстанс
    if (hasNewItems) {
        if (lightboxInstance) {
            lightboxInstance.destroy();
        }

        lightboxInstance = GLightbox({
            selector: '.glightbox-item',
            touchNavigation: true,
            loop: true,
            openEffect: 'fade',
            closeEffect: 'fade'
        });
    }
}

// Первичная инициализация при загрузке аддона
initGalleries();

// Повторная инициализация, если loader.js заметил динамически добавленную галерею
document.addEventListener('guap:addon:gallery', initGalleries);
