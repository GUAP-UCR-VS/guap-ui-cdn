import TomSelect from 'tom-select';
import './select.scss';

function initSelects() {
    document.querySelectorAll('select[data-select]:not(.tomselected)').forEach((el) => {
        const isMultiple = el.multiple;

        // Разделяем плагины для одиночного и множественного выбора
        const plugins = isMultiple
            ? ['remove_button']
            : ['dropdown_input'];

        // Кнопка очистки всего поля (если явно указан data-clearable или есть пустой <option value="">)
        if (el.hasAttribute('data-clearable') || (!isMultiple && !el.required && el.querySelector('option[value=""]'))) {
            plugins.push('clear_button');
        }

        let customOptions = {};
        if (el.dataset.selectOptions) {
            try {
                customOptions = JSON.parse(el.dataset.selectOptions);
            } catch (err) {
                console.warn('[GUAP Select] Ошибка парсинга JSON в data-select-options:', el, err);
            }
        }

        new TomSelect(el, {
            plugins,
            maxOptions: null, // Показываем весь справочник (важно для длинных списков подразделений)
            create: el.hasAttribute('data-create'),
            allowEmptyOption: true,
            lockOptgroupOrder: true, // Сохраняем порядок групп <optgroup> как в разметке
            onItemAdd() {
                this.setTextboxValue('');
            },
            render: {
                no_results: () => '<div class="no-results p-2 text-secondary small">Не найдено</div>',
                option_create: (data, escape) =>
                    `<div class="create p-2">Добавить <strong>${escape(data.input)}</strong>&hellip;</div>`
            },
            ...customOptions
        });
    });
}

// Первичная инициализация
initSelects();

// Повторная инициализация при динамической подгрузке форм
document.addEventListener('guap:addon:select', initSelects);
