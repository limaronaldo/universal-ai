// O guia e o catálogo compartilham a preferência sem exigir conta ou cookies.
(() => {
    const root = document.documentElement;
    const key = 'universal-ai-tema';
    const dark = matchMedia('(prefers-color-scheme: dark)');
    let choice;
    try { choice = localStorage.getItem(key); } catch { /* Armazenamento desativado. */ }

    function apply() {
        root.dataset.theme = choice || (dark.matches ? 'dark' : 'light');
        const button = document.querySelector('.theme-switch');
        if (button) {
            button.title = root.dataset.theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro';
            button.setAttribute('aria-label', button.title);
            button.hidden = false;
        }
    }
    apply();
    dark.addEventListener('change', apply);
    addEventListener('pageshow', () => {
        try { choice = localStorage.getItem(key); } catch { /* Mantém a escolha nesta página. */ }
        apply();
    });
    document.addEventListener('DOMContentLoaded', () => {
        apply();
        document.querySelector('.theme-switch').addEventListener('click', () => {
            choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
            try { localStorage.setItem(key, choice); } catch { /* Mantém a escolha nesta página. */ }
            apply();
        });
    });
})();
