// A inicial mantém um índice dos endereços que antes pertenciam ao mesmo documento.
(() => {
    const guide = new URL(document.querySelector('.wordmark').href);
    const params = new URLSearchParams(location.search);
    const menu = document.querySelector('.guide-menu');
    const nav = document.getElementById('guia-nav');

    function hashTarget(hash) {
        const id = hash.slice(1);
        if (!id) return null;
        try { return document.getElementById(decodeURIComponent(id)); }
        catch { return null; }
    }

    function linkBack(target) {
        const original = target.querySelector('a[href*="catalogo.html"][href$="#' + target.id + '"]');
        const requested = params.get('ficha');
        // Duas edições do curso de Berkeley compartilham o mesmo contexto.
        const id = target.id === 'cal-cs294' && requested === 'berkeley-agents-2024'
            ? requested : target.id;
        const url = new URL('catalogo.html', guide);
        for (const name of ['q', 'atividade', 'escopo', 'fonte', 'tema', 'idioma', 'nivel', 'acesso', 'tempo', 'regiao', 'formato', 'conta', 'instalacao', 'codigo', 'certificado', 'edicao', 'perfil', 'etapa', 'instituicao', 'percurso', 'guia']) {
            if (params.get(name)) url.searchParams.set(name, params.get(name));
        }
        if (original && !url.searchParams.has('perfil')) {
            const profile = new URL(original.href).searchParams.get('perfil');
            if (profile) url.searchParams.set('perfil', profile);
        }
        url.hash = id;
        if (original) {
            original.href = url.href;
            return;
        }
        const back = document.createElement('a');
        back.className = 'card-return';
        back.textContent = 'Voltar à ficha no catálogo';
        back.href = url.href;
        if (target.matches('a')) target.after(back);
        else target.append(back);
    }

    function reveal(move) {
        const target = hashTarget(location.hash);
        document.querySelector('.card-return')?.remove();
        if (!target) return;
        if (menu) {
            const legacy = target.matches('.journey-option-link, .journey-option-practice, .practice-index a')
                ? target : target.querySelector(':scope > .journey-option-link');
            if (legacy) {
                const destination = new URL(legacy.href);
                destination.search = location.search;
                location.replace(destination);
                return;
            }
        }
        if (target.matches('[data-ficha], .practice-library li[id], .study-resource')) linkBack(target);
        for (let el = target; el; el = el.parentElement) {
            if (el.matches('details')) el.open = true;
        }
        if (move) {
            const focus = target.matches('details') ? target.querySelector('summary') : target;
            if (!focus.matches('summary, a, button, input, select, [tabindex]')) focus.tabIndex = -1;
            focus.focus({ preventScroll: true });
            target.scrollIntoView({ block: 'start' });
        }
    }
    reveal(false);
    addEventListener('hashchange', () => reveal(true));
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (link && link.hash === location.hash && !event.defaultPrevented &&
            !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) reveal(true);
    });

    if (!menu) return;
    // Sem script, os quatro grupos e seus links permanecem no HTML.
    const picker = document.getElementById('project-profile');
    const groups = [...document.querySelectorAll('#project-list article')];
    if (picker) {
        for (const group of groups) {
            const count = group.querySelectorAll('a').length;
            picker.add(new Option(group.querySelector('h3').textContent + ' (' + count + ')', group.dataset.profile));
        }
        picker.parentElement.hidden = false;
        function filterProjects() {
            for (const group of groups) {
                group.hidden = !!picker.value && picker.value !== group.dataset.profile;
                if (!group.hidden) group.querySelector('details').open = !!picker.value;
            }
        }
        picker.addEventListener('change', filterProjects);
        addEventListener('pageshow', event => {
            if (!event.persisted && picker.value) filterProjects();
        });
    }

    const toggle = document.getElementById('mobile-menu');
    function close() {
        menu.open = false;
        nav.scrollTop = 0;
    }
    document.addEventListener('click', event => {
        if (!menu.contains(event.target) || event.target.closest('a')) close();
    });
    document.addEventListener('focusin', event => {
        if (!menu.contains(event.target)) close();
    });
    menu.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.open) {
            close();
            toggle.focus();
        }
    });
    const schoolMenu = nav.querySelector('.school-menu');
    const narrowMenu = matchMedia('(max-width: 980px)');
    schoolMenu.open = !narrowMenu.matches;
    narrowMenu.addEventListener('change', () => { schoolMenu.open = !narrowMenu.matches; });
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const entries = links.map(link => ({ link, target: document.getElementById(link.hash.slice(1)) }))
        .filter(entry => entry.target);
    let current;
    function highlight(link, reveal = false) {
        current?.removeAttribute('aria-current');
        current = link;
        current?.setAttribute('aria-current', 'location');
        const group = current?.closest('.course-nav');
        if (reveal && current?.closest('.school-menu')) current.closest('.school-menu').open = true;
        if (group && reveal) group.open = true;
    }
    function updateCurrent() {
        const aliases = { '#outros-caminhos': '#harvard', '#pos-mundial': '#cmu' };
        const hash = aliases[location.hash] || location.hash;
        const target = hashTarget(hash);
        const section = target?.closest('section[id], .guide-chapter');
        highlight(links.find(link => link.hash === hash) || links.find(link => section && link.hash.slice(1) === section.id), true);
    }
    let scheduled = false;
    function syncScroll() {
        scheduled = false;
        const line = Math.min(innerHeight * .25, 160);
        const active = entries.filter(({ target, link }) => {
            if (link.closest('.course-nav:not([open])')) return false;
            const rect = target.getBoundingClientRect();
            return rect.top <= line && rect.bottom > line;
        }).pop();
        const visible = active?.link;
        if (visible !== current) highlight(visible);
    }
    addEventListener('scroll', () => {
        if (!scheduled) requestAnimationFrame(syncScroll);
        scheduled = true;
    }, { passive: true });
    nav.querySelectorAll('.course-nav').forEach(group => {
        group.addEventListener('toggle', () => {
            if (group.open) nav.querySelectorAll('.course-nav').forEach(other => { if (other !== group) other.open = false; });
        });
    });
    addEventListener('hashchange', updateCurrent);
    updateCurrent();
})();
