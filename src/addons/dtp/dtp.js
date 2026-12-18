import './dtp.scss';

const MONTHS_FULL = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

const MONTHS_SHORT = [
    'Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн',
    'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'
];

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

// Базовые фиксированные государственные праздники РФ (ММ-ДД)
const FIXED_RU_HOLIDAYS = new Set([
    '01-01', '01-02', '01-03', '01-04', '01-05', '01-06', '01-07', '01-08',
    '02-23', '03-08', '05-01', '05-09', '06-12', '11-04'
]);

// Перенесённые выходные на текущий и следующий год (производственный календарь РФ)
const EXTRA_HOLIDAYS = new Set([
    // 2026 год
    '2026-01-09', '2026-03-09', '2026-05-11', '2026-12-31',
    // 2027 год
    '2027-02-22', '2027-05-10', '2027-12-31'
]);

// Перенесённые рабочие субботы (если суббота объявлена рабочей, она не подсвечивается красным)
const WORKDAYS = new Set([
    // 2026: рабочих суббот нет
    // 2027 год:
    '2027-02-20', '2027-11-13'
]);

const pad = (n) => String(n).padStart(2, '0');

function toIsoDate(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toRuDate(d) {
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

function parseIsoValue(val, mode) {
    if (!val) return null;
    val = val.trim();

    if (mode === 'time') {
        const m = val.match(/^(\d{1,2}):(\d{1,2})/);
        if (!m) return null;
        const d = new Date();
        d.setHours(Math.min(23, +m[1]), Math.min(59, +m[2]), 0, 0);
        return { start: d, end: null };
    }

    if (mode === 'range') {
        const parts = val.split('/');
        const d1 = parseIsoSingleDate(parts[0]);
        const d2 = parts[1] ? parseIsoSingleDate(parts[1]) : null;
        return d1 ? { start: d1, end: d2 } : null;
    }

    const d = parseIsoSingleDate(val);
    return d ? { start: d, end: null } : null;
}

function parseIsoSingleDate(str) {
    if (!str) return null;
    const m = str.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0, 0, 0);
    return isNaN(d.getTime()) ? null : d;
}

function parseRuInput(str, mode) {
    if (!str) return null;
    str = str.trim();

    if (mode === 'time') {
        const m = str.match(/^(\d{1,2}):(\d{1,2})$/);
        if (!m || +m[1] > 23 || +m[2] > 59) return null;
        const d = new Date();
        d.setHours(+m[1], +m[2], 0, 0);
        return d;
    }

    if (mode === 'datetime') {
        const m = str.match(/^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{1,2}):(\d{1,2})$/);
        if (!m) return null;
        const d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], 0, 0);
        if (d.getFullYear() !== +m[3] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1]) return null;
        if (+m[4] > 23 || +m[5] > 59) return null;
        return d;
    }

    const m = str.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (!m) return null;
    const d = new Date(+m[3], +m[2] - 1, +m[1], 0, 0, 0, 0);
    if (d.getFullYear() !== +m[3] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1]) return null;
    return d;
}

// Мягкая маска при вводе цифр с клавиатуры (не мешает Backspace/Delete)
function applyInputMask(input, mode) {
    const digits = input.value.replace(/\D/g, '');
    let res = '';

    if (mode === 'time') {
        if (digits.length > 0) res += digits.slice(0, 2);
        if (digits.length > 2) res += ':' + digits.slice(2, 4);
    } else if (mode === 'datetime') {
        if (digits.length > 0) res += digits.slice(0, 2);
        if (digits.length > 2) res += '.' + digits.slice(2, 4);
        if (digits.length > 4) res += '.' + digits.slice(4, 8);
        if (digits.length > 8) res += ' ' + digits.slice(8, 10);
        if (digits.length > 10) res += ':' + digits.slice(10, 12);
    } else {
        if (digits.length > 0) res += digits.slice(0, 2);
        if (digits.length > 2) res += '.' + digits.slice(2, 4);
        if (digits.length > 4) res += '.' + digits.slice(4, 8);
    }

    input.value = res;
}

class GuapDateTimePicker {
    constructor(hiddenInput) {
        this.hidden = hiddenInput;
        this.mode = (hiddenInput.dataset.dtp || 'date').toLowerCase();
        if (!['date', 'time', 'datetime', 'range'].includes(this.mode)) {
            this.mode = 'date';
        }

        this.minDate = parseIsoSingleDate(hiddenInput.getAttribute('min') || hiddenInput.dataset.minDate);
        this.maxDate = parseIsoSingleDate(hiddenInput.getAttribute('max') || hiddenInput.dataset.maxDate);

        // Собираем праздничные дни (глобальные + локальные из data-holidays)
        this.customHolidays = new Set([
            ...EXTRA_HOLIDAYS,
            ...(Array.isArray(window.guapDtpHolidays) ? window.guapDtpHolidays : [])
        ]);
        if (hiddenInput.dataset.holidays) {
            try {
                JSON.parse(hiddenInput.dataset.holidays).forEach((d) => this.customHolidays.add(d));
            } catch { /* ignore */ }
        }

        this.workdays = new Set([
            ...WORKDAYS,
            ...(Array.isArray(window.guapDtpWorkdays) ? window.guapDtpWorkdays : [])
        ]);
        if (hiddenInput.dataset.workdays) {
            try {
                JSON.parse(hiddenInput.dataset.workdays).forEach((d) => this.workdays.add(d));
            } catch { /* ignore */ }
        }

        this.createDisplayInput();

        const parsed = parseIsoValue(this.hidden.value, this.mode);
        const now = new Date();
        this.selectedStart = parsed ? parsed.start : null;
        this.selectedEnd = parsed ? parsed.end : null;

        const baseDate = this.selectedStart || now;
        this.viewYear = baseDate.getFullYear();
        this.viewMonth = baseDate.getMonth();
        this.hours = this.selectedStart ? this.selectedStart.getHours() : now.getHours();
        this.minutes = this.selectedStart ? this.selectedStart.getMinutes() : Math.floor(now.getMinutes() / 5) * 5;

        this.view = this.mode === 'time' ? 'time' : 'days';
        this.popup = null;
        this.snapshot = null;

        this.syncInputs(false);
        this.bindEvents();
    }

    createDisplayInput() {
        this.display = document.createElement('input');
        this.display.type = 'text';
        this.display.className = `${this.hidden.className || 'form-control'} guap-dtp-display`;
        if (this.hidden.placeholder) this.display.placeholder = this.hidden.placeholder;
        if (this.hidden.disabled) this.display.disabled = true;
        if (this.hidden.required) this.display.required = true;
        if (this.mode === 'range') this.display.readOnly = true;

        this.hidden.type = 'hidden';
        this.hidden.insertAdjacentElement('afterend', this.display);
    }

    isHoliday(date) {
        const iso = toIsoDate(date);
        if (this.customHolidays.has(iso)) return true;
        const mmdd = `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
        return FIXED_RU_HOLIDAYS.has(mmdd);
    }

    isDisabledDate(date) {
        const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        if (this.minDate) {
            const min = new Date(this.minDate.getFullYear(), this.minDate.getMonth(), this.minDate.getDate());
            if (d < min) return true;
        }
        if (this.maxDate) {
            const max = new Date(this.maxDate.getFullYear(), this.maxDate.getMonth(), this.maxDate.getDate());
            if (d > max) return true;
        }
        return false;
    }

    syncInputs(emitChange = true) {
        if (!this.selectedStart) {
            this.display.value = '';
            this.hidden.value = '';
        } else if (this.mode === 'time') {
            const t = `${pad(this.hours)}:${pad(this.minutes)}`;
            this.display.value = t;
            this.hidden.value = t;
        } else if (this.mode === 'datetime') {
            this.selectedStart.setHours(this.hours, this.minutes, 0, 0);
            this.display.value = `${toRuDate(this.selectedStart)} ${pad(this.hours)}:${pad(this.minutes)}`;
            this.hidden.value = `${toIsoDate(this.selectedStart)}T${pad(this.hours)}:${pad(this.minutes)}`;
        } else if (this.mode === 'range') {
            if (this.selectedEnd) {
                this.display.value = `${toRuDate(this.selectedStart)} — ${toRuDate(this.selectedEnd)}`;
                this.hidden.value = `${toIsoDate(this.selectedStart)}/${toIsoDate(this.selectedEnd)}`;
            } else {
                this.display.value = `${toRuDate(this.selectedStart)} — ...`;
                this.hidden.value = '';
            }
        } else {
            this.display.value = toRuDate(this.selectedStart);
            this.hidden.value = toIsoDate(this.selectedStart);
        }

        if (emitChange) {
            this.hidden.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    bindEvents() {
        this.display.addEventListener('focus', () => this.open());
        this.display.addEventListener('click', () => this.open());

        if (this.mode !== 'range') {
            this.display.addEventListener('input', (e) => {
                if (e.inputType && e.inputType.startsWith('delete')) return;
                applyInputMask(this.display, this.mode);

                const parsed = parseRuInput(this.display.value, this.mode);
                if (parsed && !this.isDisabledDate(parsed)) {
                    this.selectedStart = parsed;
                    this.viewYear = parsed.getFullYear();
                    this.viewMonth = parsed.getMonth();
                    if (this.mode === 'time' || this.mode === 'datetime') {
                        this.hours = parsed.getHours();
                        this.minutes = parsed.getMinutes();
                    }
                    this.syncInputs(true);
                    if (this.popup) this.render();
                } else if (!this.display.value.trim()) {
                    this.selectedStart = null;
                    this.hidden.value = '';
                    if (this.popup) this.render();
                }
            });

            this.display.addEventListener('blur', () => {
                // При потере фокуса восстанавливаем валидное значение, если пользователь недописал дату
                if (this.display.value.trim() && !parseRuInput(this.display.value, this.mode)) {
                    this.syncInputs(false);
                }
            });
        }
    }

    open() {
        if (this.popup || this.display.disabled) return;

        // Закрываем другие открытые календари
        document.querySelectorAll('.guap-dtp-popup').forEach((el) => el._dtpInstance?.close(false));

        this.snapshot = {
            start: this.selectedStart ? new Date(this.selectedStart) : null,
            end: this.selectedEnd ? new Date(this.selectedEnd) : null,
            hours: this.hours,
            minutes: this.minutes
        };

        this.view = this.mode === 'time' ? 'time' : 'days';
        this.popup = document.createElement('div');
        this.popup.className = `guap-dtp-popup ${this.mode === 'time' ? 'is-time-only' : ''}`;
        this.popup._dtpInstance = this;

        document.body.appendChild(this.popup);
        this.render();
        this.position();

        this._onDocClick = (e) => {
            if (this.popup && !this.popup.contains(e.target) && e.target !== this.display) {
                this.close(true);
            }
        };
        this._onKeyDown = (e) => {
            if (e.key === 'Escape') this.close(false);
        };
        this._onScrollResize = () => this.position();

        setTimeout(() => {
            document.addEventListener('mousedown', this._onDocClick);
            document.addEventListener('keydown', this._onKeyDown);
            window.addEventListener('resize', this._onScrollResize);
            window.addEventListener('scroll', this._onScrollResize, true);
        }, 0);
    }

    close(commit = true) {
        if (!this.popup) return;

        if (!commit && this.snapshot) {
            this.selectedStart = this.snapshot.start;
            this.selectedEnd = this.snapshot.end;
            this.hours = this.snapshot.hours;
            this.minutes = this.snapshot.minutes;
            this.syncInputs(false);
        } else if (commit) {
            this.syncInputs(true);
        }

        document.removeEventListener('mousedown', this._onDocClick);
        document.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('resize', this._onScrollResize);
        window.removeEventListener('scroll', this._onScrollResize, true);

        this.popup.remove();
        this.popup = null;
    }

    position() {
        if (!this.popup) return;
        const rect = this.display.getBoundingClientRect();
        const popRect = this.popup.getBoundingClientRect();
        const margin = 8;
        const gap = 4;

        const spaceBelow = window.innerHeight - rect.bottom - margin;
        const spaceAbove = rect.top - margin;

        let top;
        if (spaceBelow >= popRect.height + gap) {
            // Помещается снизу — открываем вниз
            top = rect.bottom + gap;
        } else if (spaceAbove >= popRect.height + gap) {
            // Не помещается снизу, но помещается сверху — переворачиваем вверх
            top = rect.top - popRect.height - gap;
        } else if (spaceAbove > spaceBelow) {
            // Места мало с обеих сторон, но сверху больше — прижимаем к верхнему краю
            top = margin;
        } else {
            // Снизу места больше — прижимаем к нижнему краю экрана
            top = Math.max(margin, window.innerHeight - popRect.height - margin);
        }

        let left = rect.left;
        if (left + popRect.width > window.innerWidth - margin) {
            left = Math.max(margin, window.innerWidth - popRect.width - margin);
        }

        this.popup.style.top = `${top}px`;
        this.popup.style.left = `${left}px`;
    }

    render() {
        if (!this.popup) return;

        if (this.view === 'days') this.renderDays();
        else if (this.view === 'months') this.renderMonths();
        else if (this.view === 'years') this.renderYears();
        else if (this.view === 'time') this.renderTimeOnly();
        else if (this.view === 'hours') this.renderHoursGrid();
        else if (this.view === 'minutes') this.renderMinutesGrid();

        this.position();
    }

    renderDays() {
        const today = new Date();
        const firstDay = new Date(this.viewYear, this.viewMonth, 1);
        const startOffset = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(this.viewYear, this.viewMonth + 1, 0).getDate();
        const prevMonthDays = new Date(this.viewYear, this.viewMonth, 0).getDate();

        let cellsHtml = '';
        for (let i = 0; i < 42; i++) {
            let dayNum, cellMonth = this.viewMonth, cellYear = this.viewYear, isOther = false;

            if (i < startOffset) {
                dayNum = prevMonthDays - startOffset + i + 1;
                cellMonth--;
                if (cellMonth < 0) { cellMonth = 11; cellYear--; }
                isOther = true;
            } else if (i >= startOffset + daysInMonth) {
                dayNum = i - startOffset - daysInMonth + 1;
                cellMonth++;
                if (cellMonth > 11) { cellMonth = 0; cellYear++; }
                isOther = true;
            } else {
                dayNum = i - startOffset + 1;
            }

            const cellDate = new Date(cellYear, cellMonth, dayNum);
            const iso = toIsoDate(cellDate);
            const colIndex = i % 7;
            // Если день в списке рабочих суббот — он не выходной; иначе проверяем Сб/Вс и праздники
            const isWeekend = this.workdays.has(iso)
                ? false
                : (colIndex === 5 || colIndex === 6 || this.isHoliday(cellDate));
            const isToday = toIsoDate(cellDate) === toIsoDate(today);
            const disabled = this.isDisabledDate(cellDate);

            let isSelected = false;
            let isInRange = false;

            if (this.selectedStart && toIsoDate(cellDate) === toIsoDate(this.selectedStart)) {
                isSelected = true;
            }
            if (this.mode === 'range' && this.selectedEnd) {
                if (toIsoDate(cellDate) === toIsoDate(this.selectedEnd)) isSelected = true;
                const t = cellDate.getTime();
                const t1 = new Date(this.selectedStart.getFullYear(), this.selectedStart.getMonth(), this.selectedStart.getDate()).getTime();
                const t2 = new Date(this.selectedEnd.getFullYear(), this.selectedEnd.getMonth(), this.selectedEnd.getDate()).getTime();
                if (t > t1 && t < t2) isInRange = true;
            }

            const classes = [
                'guap-dtp-popup__cell',
                isOther ? 'is-other-month' : '',
                isWeekend ? 'is-weekend' : '',
                isToday ? 'is-today' : '',
                isSelected ? 'is-selected' : '',
                isInRange ? 'is-in-range' : ''
            ].filter(Boolean).join(' ');

            cellsHtml += `<button type="button" class="${classes}" data-iso="${toIsoDate(cellDate)}" ${disabled ? 'disabled' : ''}>${dayNum}</button>`;
        }

        const weekdaysHtml = WEEKDAYS.map((w, idx) =>
            `<span class="${idx >= 5 ? 'is-weekend' : ''}">${w}</span>`
        ).join('');

        let footerHtml = '';
        if (this.mode === 'datetime') {
            footerHtml = `
        <div class="guap-dtp-popup__footer is-split">
          ${this.getTimeSpinnerHtml()}
          <div class="guap-dtp-popup__footer-actions">
            <button type="button" class="guap-dtp-popup__link-btn" data-act="now">Сейчас</button>
            <div class="guap-dtp-popup__action-row">
              <button type="button" class="guap-dtp-popup__link-btn" data-act="ok">ОК</button>
              <button type="button" class="guap-dtp-popup__link-btn" data-act="cancel">Отмена</button>
            </div>
          </div>
        </div>
      `;
        } else if (this.mode === 'range') {
            footerHtml = `
        <div class="guap-dtp-popup__footer">
          <button type="button" class="guap-dtp-popup__link-btn" data-act="clear">Очистить</button>
          <button type="button" class="guap-dtp-popup__link-btn" data-act="ok">ОК</button>
          <button type="button" class="guap-dtp-popup__link-btn" data-act="cancel">Отмена</button>
        </div>
      `;
        } else {
            footerHtml = `
        <div class="guap-dtp-popup__footer">
          <button type="button" class="guap-dtp-popup__link-btn" data-act="today">Сегодня</button>
          <button type="button" class="guap-dtp-popup__link-btn" data-act="cancel">Отмена</button>
        </div>
      `;
        }

        this.popup.innerHTML = `
      <div class="guap-dtp-popup__header">
        <button type="button" class="guap-dtp-popup__nav-btn" data-act="prev-month"><i class="bi bi-chevron-left"></i></button>
        <button type="button" class="guap-dtp-popup__title-btn" data-act="to-months">${MONTHS_FULL[this.viewMonth]} ${this.viewYear}</button>
        <button type="button" class="guap-dtp-popup__nav-btn" data-act="next-month"><i class="bi bi-chevron-right"></i></button>
      </div>
      <div class="guap-dtp-popup__weekdays">${weekdaysHtml}</div>
      <div class="guap-dtp-popup__days">${cellsHtml}</div>
      ${footerHtml}
    `;

        this.bindPopupActions();
    }

    renderMonths() {
        const cells = MONTHS_SHORT.map((name, mIdx) => {
            const isSelected = this.selectedStart && this.selectedStart.getFullYear() === this.viewYear && this.selectedStart.getMonth() === mIdx;
            return `<button type="button" class="guap-dtp-popup__cell ${isSelected ? 'is-selected' : ''}" data-month="${mIdx}">${name}</button>`;
        }).join('');

        this.popup.innerHTML = `
      <div class="guap-dtp-popup__header">
        <button type="button" class="guap-dtp-popup__nav-btn" data-act="prev-year"><i class="bi bi-chevron-left"></i></button>
        <button type="button" class="guap-dtp-popup__title-btn" data-act="to-years">${this.viewYear}</button>
        <button type="button" class="guap-dtp-popup__nav-btn" data-act="next-year"><i class="bi bi-chevron-right"></i></button>
      </div>
      <div class="guap-dtp-popup__grid-3">${cells}</div>
    `;

        this.bindPopupActions();
    }

    renderYears() {
        const startYear = Math.floor(this.viewYear / 12) * 12;
        let cells = '';
        for (let y = startYear; y < startYear + 12; y++) {
            const isSelected = this.selectedStart && this.selectedStart.getFullYear() === y;
            cells += `<button type="button" class="guap-dtp-popup__cell ${isSelected ? 'is-selected' : ''}" data-year="${y}">${y}</button>`;
        }

        this.popup.innerHTML = `
      <div class="guap-dtp-popup__header">
        <button type="button" class="guap-dtp-popup__nav-btn" data-act="prev-decade"><i class="bi bi-chevron-left"></i></button>
        <span class="fw-normal">${startYear}—${startYear + 11}</span>
        <button type="button" class="guap-dtp-popup__nav-btn" data-act="next-decade"><i class="bi bi-chevron-right"></i></button>
      </div>
      <div class="guap-dtp-popup__grid-3">${cells}</div>
    `;

        this.bindPopupActions();
    }

    getTimeSpinnerHtml() {
        return `
      <div class="guap-dtp-popup__time-box">
        <div class="guap-dtp-popup__time-col">
          <button type="button" class="guap-dtp-popup__nav-btn" data-act="hour-up"><i class="bi bi-chevron-up"></i></button>
          <button type="button" class="guap-dtp-popup__time-val" data-act="to-hours">${pad(this.hours)}</button>
          <button type="button" class="guap-dtp-popup__nav-btn" data-act="hour-down"><i class="bi bi-chevron-down"></i></button>
        </div>
        <span class="guap-dtp-popup__time-sep">:</span>
        <div class="guap-dtp-popup__time-col">
          <button type="button" class="guap-dtp-popup__nav-btn" data-act="min-up"><i class="bi bi-chevron-up"></i></button>
          <button type="button" class="guap-dtp-popup__time-val" data-act="to-minutes">${pad(this.minutes)}</button>
          <button type="button" class="guap-dtp-popup__nav-btn" data-act="min-down"><i class="bi bi-chevron-down"></i></button>
        </div>
      </div>
    `;
    }

    renderTimeOnly() {
        this.popup.innerHTML = `
      ${this.getTimeSpinnerHtml()}
      <div class="guap-dtp-popup__footer">
        <button type="button" class="guap-dtp-popup__link-btn" data-act="ok">ОК</button>
        <button type="button" class="guap-dtp-popup__link-btn" data-act="cancel">Отмена</button>
      </div>
    `;
        this.bindPopupActions();
    }

    renderHoursGrid() {
        let cells = '';
        for (let h = 0; h < 24; h++) {
            cells += `<button type="button" class="guap-dtp-popup__cell ${this.hours === h ? 'is-selected' : ''}" data-hour="${h}">${h}</button>`;
        }
        this.popup.innerHTML = `<div class="guap-dtp-popup__grid-6">${cells}</div>`;
        this.bindPopupActions();
    }

    renderMinutesGrid() {
        let cells = '';
        for (let m = 0; m < 60; m += 5) {
            cells += `<button type="button" class="guap-dtp-popup__cell ${this.minutes === m ? 'is-selected' : ''}" data-minute="${m}">${pad(m)}</button>`;
        }
        this.popup.innerHTML = `<div class="guap-dtp-popup__grid-6">${cells}</div>`;
        this.bindPopupActions();
    }

    bindPopupActions() {
        // Клик по дню
        this.popup.querySelectorAll('[data-iso]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const picked = parseIsoSingleDate(btn.dataset.iso);
                if (!picked) return;

                if (this.mode === 'range') {
                    if (!this.selectedStart || (this.selectedStart && this.selectedEnd)) {
                        this.selectedStart = picked;
                        this.selectedEnd = null;
                    } else if (picked < this.selectedStart) {
                        this.selectedEnd = this.selectedStart;
                        this.selectedStart = picked;
                    } else {
                        this.selectedEnd = picked;
                    }
                    this.syncInputs(false);
                    this.render();
                } else if (this.mode === 'datetime') {
                    this.selectedStart = picked;
                    this.syncInputs(false);
                    this.render();
                } else {
                    this.selectedStart = picked;
                    this.close(true);
                }
            });
        });

        // Выбор месяца / года / часа / минуты из сеток
        this.popup.querySelectorAll('[data-month]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.viewMonth = +btn.dataset.month;
                this.view = 'days';
                this.render();
            });
        });

        this.popup.querySelectorAll('[data-year]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.viewYear = +btn.dataset.year;
                this.view = 'months';
                this.render();
            });
        });

        this.popup.querySelectorAll('[data-hour]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.hours = +btn.dataset.hour;
                if (!this.selectedStart) this.selectedStart = new Date();
                this.syncInputs(false);
                this.view = this.mode === 'time' ? 'time' : 'days';
                this.render();
            });
        });

        this.popup.querySelectorAll('[data-minute]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.minutes = +btn.dataset.minute;
                if (!this.selectedStart) this.selectedStart = new Date();
                this.syncInputs(false);
                this.view = this.mode === 'time' ? 'time' : 'days';
                this.render();
            });
        });

        // Кнопки навигации и управления
        this.popup.querySelectorAll('[data-act]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const act = btn.dataset.act;
                if (act === 'prev-month') {
                    this.viewMonth--;
                    if (this.viewMonth < 0) { this.viewMonth = 11; this.viewYear--; }
                    this.render();
                } else if (act === 'next-month') {
                    this.viewMonth++;
                    if (this.viewMonth > 11) { this.viewMonth = 0; this.viewYear++; }
                    this.render();
                } else if (act === 'prev-year') {
                    this.viewYear--;
                    this.render();
                } else if (act === 'next-year') {
                    this.viewYear++;
                    this.render();
                } else if (act === 'prev-decade') {
                    this.viewYear -= 12;
                    this.render();
                } else if (act === 'next-decade') {
                    this.viewYear += 12;
                    this.render();
                } else if (act === 'to-months') {
                    this.view = 'months';
                    this.render();
                } else if (act === 'to-years') {
                    this.view = 'years';
                    this.render();
                } else if (act === 'to-hours') {
                    this.view = 'hours';
                    this.render();
                } else if (act === 'to-minutes') {
                    this.view = 'minutes';
                    this.render();
                } else if (act === 'hour-up') {
                    this.hours = (this.hours + 1) % 24;
                    if (!this.selectedStart) this.selectedStart = new Date();
                    this.syncInputs(false);
                    this.render();
                } else if (act === 'hour-down') {
                    this.hours = (this.hours + 23) % 24;
                    if (!this.selectedStart) this.selectedStart = new Date();
                    this.syncInputs(false);
                    this.render();
                } else if (act === 'min-up') {
                    this.minutes = (this.minutes + 1) % 60;
                    if (!this.selectedStart) this.selectedStart = new Date();
                    this.syncInputs(false);
                    this.render();
                } else if (act === 'min-down') {
                    this.minutes = (this.minutes + 59) % 60;
                    if (!this.selectedStart) this.selectedStart = new Date();
                    this.syncInputs(false);
                    this.render();
                } else if (act === 'today') {
                    const now = new Date();
                    if (!this.isDisabledDate(now)) {
                        this.selectedStart = now;
                        this.close(true);
                    }
                } else if (act === 'now') {
                    const now = new Date();
                    if (!this.isDisabledDate(now)) {
                        this.selectedStart = now;
                        this.hours = now.getHours();
                        this.minutes = now.getMinutes();
                        this.close(true);
                    }
                } else if (act === 'clear') {
                    this.selectedStart = null;
                    this.selectedEnd = null;
                    this.close(true);
                } else if (act === 'ok') {
                    this.close(true);
                } else if (act === 'cancel') {
                    this.close(false);
                }
            });
        });
    }
}

function initDtp() {
    document.querySelectorAll('input[data-dtp]:not([data-dtp-ready])').forEach((el) => {
        el.setAttribute('data-dtp-ready', '1');
        new GuapDateTimePicker(el);
    });
}

initDtp();
document.addEventListener('guap:addon:dtp', initDtp);
