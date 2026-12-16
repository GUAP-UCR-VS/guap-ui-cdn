// rev 2026-12-14

import './a11y.scss';

const STORAGE_KEY = 'guap-a11y-state';
const ACTIVE_KEY = 'guap-a11y-active';

const DEFAULT_STATE = {
    size: 'md',
    theme: 'white',
    images: 'on',
    font: 'sans',
    spacing: 'normal'
};

function getState() {
    try {
        return { ...DEFAULT_STATE, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
    } catch {
        return { ...DEFAULT_STATE };
    }
}

function applyState(state) {
    const html = document.documentElement;
    html.setAttribute('data-a11y-size', state.size);
    html.setAttribute('data-a11y-theme', state.theme);
    html.setAttribute('data-a11y-images', state.images);
    html.setAttribute('data-a11y-font', state.font);
    html.setAttribute('data-a11y-spacing', state.spacing);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function disableA11y() {
    const html = document.documentElement;
    ['size', 'theme', 'images', 'font', 'spacing'].forEach((attr) =>
        html.removeAttribute(`data-a11y-${attr}`)
    );
    localStorage.removeItem(ACTIVE_KEY);
    document.getElementById('guap-a11y-bar')?.remove();
}

function renderBar() {
    if (document.getElementById('guap-a11y-bar')) return;

    const state = getState();
    applyState(state);

    const bar = document.createElement('div');
    bar.id = 'guap-a11y-bar';
    bar.className = 'guap-a11y-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Панель настроек для слабовидящих');

    bar.innerHTML = `
    <div class="container d-flex flex-wrap align-items-center justify-content-between gap-3">
      <div class="d-flex flex-wrap align-items-center gap-3">
        <div>
          <span class="me-1">Шрифт:</span>
          <button type="button" class="btn-a11y" data-key="size" data-val="md">А</button>
          <button type="button" class="btn-a11y fs-5" data-key="size" data-val="lg">А</button>
          <button type="button" class="btn-a11y fs-4" data-key="size" data-val="xl">А</button>
        </div>
        <div>
          <span class="me-1">Цвет:</span>
          <button type="button" class="btn-a11y" data-key="theme" data-val="white">Ц</button>
          <button type="button" class="btn-a11y btn-a11y-theme-black" data-key="theme" data-val="black">Ц</button>
          <button type="button" class="btn-a11y btn-a11y-theme-blue" data-key="theme" data-val="blue">Ц</button>
          <button type="button" class="btn-a11y btn-a11y-theme-beige" data-key="theme" data-val="beige">Ц</button>
        </div>
        <div>
          <span class="me-1">Изображения:</span>
          <button type="button" class="btn-a11y" data-key="images" data-val="on">Вкл</button>
          <button type="button" class="btn-a11y" data-key="images" data-val="grayscale">Ч/Б</button>
          <button type="button" class="btn-a11y" data-key="images" data-val="off">Выкл</button>
        </div>
        <div>
          <span class="me-1">Гарнитура:</span>
          <button type="button" class="btn-a11y" data-key="font" data-val="sans">Без засечек</button>
          <button type="button" class="btn-a11y" data-key="font" data-val="serif">С засечками</button>
        </div>
        <div>
          <span class="me-1">Интервал:</span>
          <button type="button" class="btn-a11y" data-key="spacing" data-val="normal">1.0</button>
          <button type="button" class="btn-a11y" data-key="spacing" data-val="md">1.5</button>
          <button type="button" class="btn-a11y" data-key="spacing" data-val="lg">2.0</button>
        </div>
      </div>
      <button type="button" class="btn-a11y" id="guap-a11y-exit">Обычная версия</button>
    </div>
  `;

    document.body.prepend(bar);

    const syncButtons = (currentState) => {
        bar.querySelectorAll('[data-key]').forEach((btn) => {
            const isMatch = currentState[btn.dataset.key] === btn.dataset.val;
            btn.classList.toggle('active', isMatch);
        });
    };

    syncButtons(state);

    bar.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-key]');
        if (btn) {
            const nextState = { ...getState(), [btn.dataset.key]: btn.dataset.val };
            applyState(nextState);
            syncButtons(nextState);
        }
    });

    bar.querySelector('#guap-a11y-exit').addEventListener('click', disableA11y);
}

// Запускаем панель сразу при загрузке аддона или по событию клика
if (localStorage.getItem(ACTIVE_KEY) === '1') {
    renderBar();
}
document.addEventListener('guap:a11y:open', renderBar);
