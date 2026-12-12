// O guia e o catálogo compartilham a preferência sem exigir conta ou cookies.
// Sem escolha salva, o tema acompanha o sistema; a escolha manual tem prioridade.
(() => {
    const root = document.documentElement;
    const key = 'universal-ai-tema';
    const system = matchMedia('(prefers-color-scheme: dark)');
    let choice;
    function stored() {
        try {
            const value = localStorage.getItem(key);
            return value === 'dark' || value === 'light' ? value : undefined;
        } catch { return undefined; /* Armazenamento desativado. */ }
    }
    choice = stored();

    function apply() {
        const theme = choice || (system.matches ? 'dark' : 'light');
        root.dataset.theme = theme;
        const button = document.querySelector('.theme-switch');
        if (button) {
            button.title = root.dataset.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro';
            button.setAttribute('aria-label', button.title);
            button.hidden = false;
        }
    }
    apply();
    addEventListener('pageshow', () => {
        choice = stored() || choice;
        apply();
    });
    // Sem escolha salva, mudanças no tema do sistema valem imediatamente.
    system.addEventListener('change', () => {
        if (!choice) apply();
    });
    // Escolha feita em outra aba.
    addEventListener('storage', event => {
        if (event.key === key) {
            choice = stored();
            apply();
        }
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
