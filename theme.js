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
        const catalog=links.querySelector('a[href$="catalogo.html"]');
        if(catalog){
            const base=new URL('.',catalog.href);
            const main=[...links.querySelectorAll(':scope > a')];
            const areas=[['Hoje','aprendizado.html#hoje'],['Aprender','catalogo.html'],['Praticar','praticar.html'],['Career Lab','praticar.html#career-lab'],['Meu perfil','portfolio.html']];
            for(const [label,path] of areas){
                const a=document.createElement('a');a.textContent=label;a.href=new URL(path,base);dock.append(a);
            }
            const practice=main.find(a=>a.href.endsWith('/praticar.html'));
            if(practice&&main.length>=5){
                const home=main[0];
                const daily=main.find(a=>a.hash==='#hoje');
                if(daily)home.remove();
                else {home.href=dock.children[0].href;home.textContent='Hoje';}
                const learn=main.find(a=>a.href.endsWith('/aprendizado.html'));
                if(learn)learn.remove();
                catalog.textContent='Aprender';
                practice.after(dock.children[3].cloneNode(true));
                main.at(-1).textContent='Meu perfil';
                function mark(){
                    for(const nav of [links,dock]){
                        const items=[...nav.querySelectorAll(':scope > a')];
                        const active=items.find(a=>a.href===location.href)||items.find(a=>a.pathname===location.pathname);
                        for(const a of items)if(a===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
                    }
                }
                mark();window.addEventListener('hashchange',mark);
            }
            document.body.append(dock);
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
