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
        const dock=document.createElement('nav');
        dock.id='dock';
        dock.setAttribute('aria-label','Atalhos de estudo');
        for(const anchor of links.querySelectorAll(':scope > a')) dock.append(anchor.cloneNode(true));
        const daily=dock.querySelector('a[href="aprendizado.html#hoje"]');
        const learning=dock.querySelector('a[href="aprendizado.html"]');
        if(daily&&learning){
            if(learning.hasAttribute('aria-current'))daily.setAttribute('aria-current','page');
            daily.setAttribute('aria-label','Hoje · Meu aprendizado');
            learning.remove();
        }
        document.body.append(dock);
        if(document.querySelector('.guide-header')&&!document.body.dataset.space){
            dock.firstElementChild.href='#conteudo';
            function highlight(){
                const hash=location.hash.slice(1);
                const target=document.getElementById(hash);
                const active=target?.closest('#portfolio')?4:target?.closest('#laboratorios')?3:
                    target?.closest('#aprendizado,#diagnostico,#meu-progresso,#revisoes')?1:0;
                [...dock.children].forEach((a,i)=>{
                    if(i===active) a.setAttribute('aria-current','location');
                    else a.removeAttribute('aria-current');
                });
            }
            highlight();
            window.addEventListener('hashchange',highlight);
        }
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
