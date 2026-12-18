import flatpickr from 'flatpickr';
import { Russian } from 'flatpickr/dist/l10n/ru.js';
import './datepicker.scss';

function getLocale() {
    const rawLang = (document.documentElement.getAttribute('lang') || 'ru').toLowerCase().trim();
    return rawLang.startsWith('ru') ? Russian : 'default';
}

function getPresetConfig(mode, isRu) {
    switch (mode) {
        case 'time':
            return {
                enableTime: true,
                noCalendar: true,
                dateFormat: 'H:i',
                altInput: false,
                time_24hr: true
            };

        case 'datetime':
            return {
                enableTime: true,
                time_24hr: true,
                dateFormat: 'Y-m-d\\TH:i', // Строгий ISO-формат для ASP.NET Core DateTime
                altInput: true,
                altFormat: isRu ? 'd.m.Y H:i' : 'Y-m-d H:i'
            };

        case 'range':
            return {
                mode: 'range',
                dateFormat: 'Y-m-d',
                altInput: true,
                altFormat: isRu ? 'd.m.Y' : 'Y-m-d'
            };

        case 'date':
        default:
            return {
                dateFormat: 'Y-m-d', // Строгий ISO-формат для ASP.NET Core DateOnly / DateTime
                altInput: true,
                altFormat: isRu ? 'd.m.Y' : 'Y-m-d'
            };
    }
}

function initDatepickers() {
    const locale = getLocale();
    const isRu = locale === Russian;

    document.querySelectorAll('input[data-datepicker]:not(.flatpickr-input)').forEach((el) => {
        const mode = (el.dataset.datepicker || 'date').toLowerCase();
        const isRange = mode === 'range';
        const preset = getPresetConfig(mode, isRu);

        // Подхватываем стандартные HTML-атрибуты min/max или data-min-date/data-max-date
        const minDate = el.getAttribute('min') || el.dataset.minDate || undefined;
        const maxDate = el.getAttribute('max') || el.dataset.maxDate || undefined;

        let customOptions = {};
        if (el.dataset.datepickerOptions) {
            try {
                customOptions = JSON.parse(el.dataset.datepickerOptions);
            } catch (err) {
                console.warn('[GUAP Datepicker] Ошибка парсинга JSON в data-datepicker-options:', el, err);
            }
        }

        flatpickr(el, {
            locale,
            allowInput: !isRange,
            disableMobile: true,
            minDate,
            maxDate,
            parseDate: (dateStr, format) => {
                const ruMatch = dateStr.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{1,2}))?$/);
                if (ruMatch) {
                    const [, day, month, year, hours = '0', minutes = '0'] = ruMatch;
                    return new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes));
                }
                return flatpickr.parseDate(dateStr, format);
            },
            ...preset,
            ...customOptions
        });
    });
}

// Первичная инициализация
initDatepickers();

// Повторная инициализация при динамической подгрузке форм
document.addEventListener('guap:addon:datepicker', initDatepickers);
