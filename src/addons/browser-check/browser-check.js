import './browser-check.scss';

(function () {
    var STORAGE_KEY = 'guap-browser-warned';

    if (sessionStorage.getItem(STORAGE_KEY) === '1') {
        return;
    }

    var I18N = {
        ru: {
            title: 'Ваш браузер устарел',
            closeLabel: 'Закрыть',
            text1: 'Вы используете устаревшую версию браузера, которая не соответствует современным требованиям безопасности и веб-стандартам.',
            text2: 'Некоторые разделы и сервисы сайта могут отображаться или работать некорректно. Пожалуйста, обновите браузер или обратитесь в службу технической поддержки.',
            browsers: 'Рекомендуемые актуальные браузеры: <strong>Яндекс Браузер, Google Chrome, Microsoft Edge, Mozilla Firefox, Safari</strong>.',
            button: 'Продолжить работу'
        },
        en: {
            title: 'Your browser is outdated',
            closeLabel: 'Close',
            text1: 'You are using an outdated browser version that does not meet modern security requirements and web standards.',
            text2: 'Some sections and services of the website may display or function incorrectly. Please update your browser or contact technical support.',
            browsers: 'Recommended modern browsers: <strong>Google Chrome, Microsoft Edge, Mozilla Firefox, Safari, Yandex Browser</strong>.',
            button: 'Continue anyway'
        }
    };

    function getLocale() {
        var rawLang = (document.documentElement.getAttribute('lang') || 'ru').toLowerCase().trim();
        var shortLang = rawLang.split('-')[0]; // 'en-US' -> 'en', 'ru-RU' -> 'ru'
        var baseDict = I18N[shortLang] || I18N.en;

        // Позволяем при необходимости переопределить тексты на конкретном сайте
        if (window.guapBrowserCheckI18n && typeof window.guapBrowserCheckI18n === 'object') {
            var result = {};
            for (var key in baseDict) {
                result[key] = window.guapBrowserCheckI18n[key] || baseDict[key];
            }
            return result;
        }

        return baseDict;
    }

    function showBrowserWarning() {
        if (document.getElementById('guap-browser-modal')) {
            return;
        }

        var t = getLocale();

        var backdrop = document.createElement('div');
        backdrop.id = 'guap-browser-modal';
        backdrop.className = 'guap-browser-modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-labelledby', 'guap-browser-modal-title');

        backdrop.innerHTML =
            '<div class="guap-browser-modal">' +
            '<div class="guap-browser-modal__header">' +
            '<h3 class="guap-browser-modal__title" id="guap-browser-modal-title">' +
            '<i class="bi bi-exclamation-triangle-fill guap-browser-modal__icon" aria-hidden="true"></i>' +
            '<span>' + t.title + '</span>' +
            '</h3>' +
            '<button type="button" class="guap-browser-modal__close" data-browser-close aria-label="' + t.closeLabel + '">&times;</button>' +
            '</div>' +
            '<div class="guap-browser-modal__body">' +
            '<p>' + t.text1 + '</p>' +
            '<p>' + t.text2 + '</p>' +
            '<div class="guap-browser-modal__browsers">' + t.browsers + '</div>' +
            '</div>' +
            '<div class="guap-browser-modal__footer">' +
            '<button type="button" class="guap-browser-modal__btn" data-browser-close>' + t.button + '</button>' +
            '</div>' +
            '</div>';

        document.body.appendChild(backdrop);

        function closeModal() {
            sessionStorage.setItem(STORAGE_KEY, '1');
            if (backdrop.parentNode) {
                backdrop.parentNode.removeChild(backdrop);
            }
            document.removeEventListener('keydown', onKeyDown);
        }

        function onKeyDown(e) {
            if (e.key === 'Escape' || e.keyCode === 27) {
                closeModal();
            }
        }

        var closeButtons = backdrop.querySelectorAll('[data-browser-close]');
        for (var i = 0; i < closeButtons.length; i++) {
            closeButtons[i].addEventListener('click', closeModal);
        }

        document.addEventListener('keydown', onKeyDown);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', showBrowserWarning);
    } else {
        showBrowserWarning();
    }
})();
