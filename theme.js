// O guia e o catálogo compartilham a preferência sem exigir conta ou cookies.
(() => {
    const root = document.documentElement;
    const key = 'universal-ai-tema';
    let choice;
    try { choice = localStorage.getItem(key); } catch { /* Armazenamento desativado. */ }

    function apply() {
        root.dataset.theme = choice === 'dark' ? 'dark' : 'light';
        const button = document.querySelector('.theme-switch');
        if (button) {
            button.title = root.dataset.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro';
            button.setAttribute('aria-label', button.title);
            button.hidden = false;
        }
    }
    apply();
    addEventListener('pageshow', () => {
        try { choice = localStorage.getItem(key); } catch { /* Mantém a escolha nesta página. */ }
        apply();
    });
    document.addEventListener('DOMContentLoaded', () => {
        apply();
        const toggle = document.querySelector('.site-toggle');
        const links = document.getElementById('site-links');
        const mobile = matchMedia('(max-width: 57rem)');
        function closeMenu() {
            toggle.setAttribute('aria-expanded', 'false');
            links.scrollTop = 0;
            const index = links.querySelector('.guide-menu');
            if (index) index.open = false;
        }
        toggle.hidden = false;
        toggle.addEventListener('click', () => {
            if (toggle.getAttribute('aria-expanded') === 'true') closeMenu();
            else toggle.setAttribute('aria-expanded', 'true');
        });
        function outside(event) {
            return !toggle.contains(event.target) && !links.contains(event.target);
        }
        document.addEventListener('click', event => {
            if (outside(event) || event.target.closest('a')) closeMenu();
        });
        document.addEventListener('focusin', event => {
            if (outside(event)) closeMenu();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
                closeMenu();
                toggle.focus();
            }
        });
        mobile.addEventListener('change', closeMenu);
        addEventListener('pageshow', closeMenu);
        document.querySelector('.theme-switch').addEventListener('click', () => {
            choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
            try { localStorage.setItem(key, choice); } catch { /* Mantém a escolha nesta página. */ }
            apply();
        });
    });
})();
