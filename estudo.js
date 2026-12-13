// Biblioteca do leitor. Somente IDs locais são usados para construir destinos.
(() => {
    const key = 'universal-ai.estudo.v1';
    const base = document.querySelector('a.wordmark')?.href;
    if (!base) return;
    const catalog = new URL('catalogo.html', base).href;
    const tracks = new Map([
        ['ia-para-iniciantes', 'Usar IA no dia a dia'],
        ['programacao-com-ia', 'Programar com IA'],
        ['especialista-em-ia', 'Estudar modelos'],
        ['ia-para-negocios', 'Automatizar fluxos']
    ]);
    const track = [...tracks.keys()].find(slug =>
        new URL('percursos/' + slug + '/', base).pathname === location.pathname.replace(/index\.html$/, ''));
    const home = document.querySelector('.study-guide #percursos');
    const search = document.querySelector('#catalogo search');
    const cards = new Map([...document.querySelectorAll('#results > li[id]')].map(card =>
        [card.id, card.querySelector('h2 a')]));
    const validId = id => typeof id === 'string' && /^[a-z0-9_-]{1,100}$/i.test(id);
    const validCard = id => validId(id) && (!search || cards.has(id));
    // Entregas do roteiro e leitura de uma ficha são ações distintas.
    const stages = ['1', '2', '3'];
    const stepIds = new Set([...tracks.keys()].flatMap(slug => stages.map(n => slug + '/' + n)));
    const empty = () => ({ focus: '', projects: [], favorites: [], done: [], steps: [], recent: [], track: '', section: '' });
    let temporary = false;

    function read() {
        let raw;
        try { raw = localStorage.getItem(key); }
        catch { temporary = true; }
        const data = empty();
        if (!raw || raw.length > 160000) return data;
        let parsed;
        try { parsed = JSON.parse(raw); }
        catch { return data; }
        for (const name of ['favorites', 'done']) {
            if (Array.isArray(parsed?.[name])) {
                data[name] = [...new Set(parsed[name].filter(validCard))].slice(0, 500);
            }
        }
        if (Array.isArray(parsed?.projects)) {
            data.projects = [...new Set(parsed.projects.filter(validId))].slice(0, 500);
        }
        if (Array.isArray(parsed?.steps)) data.steps = [...stepIds].filter(id => parsed.steps.includes(id));
        if (Array.isArray(parsed?.recent)) {
            for (const item of parsed.recent) {
                if (validCard(item?.id) && typeof item.title === 'string' && item.title.trim() &&
                    !data.recent.some(entry => entry.id === item.id)) {
                    data.recent.push({ id: item.id, title: item.title.slice(0, 160) });
                }
                if (data.recent.length === 20) break;
            }
        }
        if (['material', 'plan', 'project'].includes(parsed?.focus)) data.focus = parsed.focus;
        if (tracks.has(parsed?.track)) {
            data.track = parsed.track;
            if (validId(parsed.section)) data.section = parsed.section;
        }
        return data;
    }

    let state = read();
    function save() {
        try { localStorage.setItem(key, JSON.stringify(state)); }
        catch { temporary = true; }
        render();
    }

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function link(text, href) {
        const node = element('a', text);
        node.href = href;
        return node;
    }

    const sequence = new Map(Object.entries(window.guideSequence || {}));
    const projectUrl = slug => new URL('projetos/' + slug + '/', base).href;
    const projectId = document.querySelector('main[data-project]')?.dataset.project;
    const projectBox = document.createElement('input');
    const projectStatus = element('p');
    if (projectId) {
        const label = element('label');
        projectBox.type = 'checkbox';
        label.append(projectBox, element('span', 'Projeto concluído'));
        projectStatus.setAttribute('role', 'status');
        document.getElementById('project-progress').append(label, projectStatus);
        projectBox.addEventListener('change', () => {
            state.projects = state.projects.filter(id => id !== projectId);
            if (projectBox.checked) state.projects.unshift(projectId);
            state.focus = projectBox.checked ? 'project' : 'material';
            save();
        });
    }

    const actions = [];
    const resume = element('nav', '', 'study-resume');
    resume.setAttribute('aria-label', 'Continuar estudando');
    resume.classList.add('shell');
    if (home) document.querySelector('.hero').before(resume);
    const library = element('details', '', 'study-library');
    library.id = 'biblioteca';
    const note = element('p');
    note.setAttribute('role', 'status');
    const clear = element('button', 'Apagar dados de estudo');
    clear.type = 'button';
    clear.addEventListener('click', () => {
        if (!confirm('Apagar favoritos, etapas, projetos, concluídos, histórico e último percurso deste navegador?')) return;
        state = empty();
        try { localStorage.removeItem(key); }
        catch { temporary = true; }
        render();
        library.querySelector('summary').focus();
        note.textContent = temporary ? 'Dados limpos nesta página. Não foi possível verificar o armazenamento.' :
            'Dados de estudo apagados deste navegador.';
    });
    library.append(element('summary', 'Minha biblioteca'), note);
    const suggestion = element('div', '', 'study-suggestion');
    suggestion.setAttribute('aria-live', 'polite');
    if (search) library.append(suggestion);
    const groups = new Map();
    if (search) {
        for (const [name, label] of [['favorites', 'Favoritos'], ['recent', 'Histórico'], ['done', 'Concluídos'], ['steps', 'Etapas concluídas'], ['projects', 'Projetos concluídos']]) {
            const group = element('details');
            const summary = element('summary');
            const list = element('ul');
            group.append(summary, list);
            library.append(group);
            groups.set(name, { label, summary, list });
        }
        library.append(clear);
        search.before(library);
        for (const [id, title] of cards) {
            const row = element('div', '', 'study-actions');
            for (const [name, label] of [['favorites', 'Favorito'], ['done', 'Concluído']]) {
                const button = element('button', label);
                button.type = 'button';
                button.setAttribute('aria-label', label + ' · ' + title.textContent.trim());
                button.addEventListener('click', () => {
                    state[name] = state[name].includes(id)
                        ? state[name].filter(value => value !== id)
                        : [id, ...state[name]].slice(0, 500);
                    if (name === 'done') state.focus = 'material';
                    save();
                });
                row.append(button);
                actions.push({ id, name, button });
            }
            title.closest('li').append(row);
        }
    }

    function titleOf(card) {
        const title = card.querySelector('h2 a, h3 a, a:not(.card-return, .practice-card-link)');
        return title?.textContent.trim().replace(/\s*↗$/, '') || '';
    }

    function trackUrl(slug, section) {
        const url = new URL('percursos/' + slug + '/', base);
        if (location.protocol === 'file:') url.pathname += 'index.html';
        url.hash = section;
        return url.href;
    }

    function progressOf(slug) {
        const pending = stages.filter(n => !state.steps.includes(slug + '/' + n));
        return { next: pending[0], label: (stages.length - pending.length) + ' de 3 etapas concluídas' };
    }

    const plan = document.querySelector('.study-plan');
    const stepControls = [];
    const planProgress = element('p', '', 'plan-progress');
    planProgress.setAttribute('role', 'status');
    if (track && plan) {
        plan.before(planProgress);
        for (const row of document.querySelectorAll('.plan-action[data-step]')) {
            const n = row.dataset.step;
            const id = track + '/' + n;
            const box = document.createElement('input');
            box.type = 'checkbox';
            const title = document.querySelector('#etapa-' + n + ' h3').textContent;
            box.setAttribute('aria-label', 'Etapa ' + n + ' concluída · ' + title);
            const label = element('label', '', 'practice-done');
            label.append(box, element('span', n === '1' ? 'Exercício concluído' : 'Etapa concluída'));
            const status = element('span', '', 'step-status');
            status.setAttribute('role', 'status');
            row.append(label, status);
            stepControls.push({ id, row, box, status });
            box.addEventListener('change', () => {
                state.steps = state.steps.filter(value => value !== id);
                if (box.checked) state.steps.push(id);
                state.track = track;
                state.focus = 'plan';
                state.section = 'etapa-' + (progressOf(track).next || '3');
                save();
            });
        }
    }

    function renderPlan() {
        if (!track || !plan) return;
        const { next, label } = progressOf(track);
        planProgress.textContent = label + (next ? '' : ' · Projeto concluído');
        for (const { id, row, box, status } of stepControls) {
            box.checked = state.steps.includes(id);
            row.closest('li, section').toggleAttribute('data-step-done', box.checked);
            // O plano já exibe sua contagem geral. Repita-a só no exercício avulso.
            const message = box.checked && !plan.contains(row) ? label : '';
            status.textContent = temporary ? 'O progresso vale só nesta página.' : message;
            status.hidden = !status.textContent;
        }
    }

    // Progresso das bibliotecas de práticas dos percursos.
    const practices = [];
    document.querySelectorAll('.practice-library').forEach(lib => {
        const items = [...lib.querySelectorAll('li[id]')].filter(li => validId(li.id));
        if (!items.length) return;
        const progress = element('div', '', 'practice-progress');
        const text = element('p', '', 'practice-progress-text');
        text.setAttribute('role', 'status');
        const bar = element('span', '', 'practice-bar');
        bar.setAttribute('aria-hidden', 'true');
        bar.append(element('span'));
        const warning = element('p', '', 'practice-progress-note');
        progress.append(text, bar, warning);
        lib.prepend(progress);
        const boxes = [];
        for (const li of items) {
            const name = titleOf(li);
            const label = element('label', '', 'practice-done');
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.setAttribute('aria-label', 'Concluída · ' + name);
            box.addEventListener('change', () => {
                state.done = box.checked
                    ? [li.id, ...state.done.filter(value => value !== li.id)].slice(0, 500)
                    : state.done.filter(value => value !== li.id);
                state.focus = 'material';
                save();
            });
            label.append(box, element('span', 'Concluída'));
            li.classList.add('practice-item');
            const controls = element('div', '', 'practice-controls');
            controls.append(li.querySelector('.practice-card-link'), label);
            li.append(controls);
            boxes.push({ li, box });
        }
        practices.push({ text, bar: bar.firstChild, warning, boxes });
    });

    function renderPractices() {
        for (const { text, bar, warning, boxes } of practices) {
            let count = 0;
            for (const { li, box } of boxes) {
                const done = state.done.includes(li.id);
                if (done) count++;
                box.checked = done;
                li.toggleAttribute('data-done', done);
            }
            const total = boxes.length;
            const label = count + ' de ' + total + ' práticas concluídas';
            if (text.textContent !== label) text.textContent = label;
            bar.style.setProperty('--value', Math.round(count / total * 100) + '%');
            warning.textContent = temporary ? 'Armazenamento indisponível. O progresso vale só nesta página.' : '';
            warning.hidden = !temporary;
        }
    }

    // Cada plano tem três etapas próprias. A leitura de uma ficha não entrega um projeto.
    function recommend() {
        if (state.focus === 'project') {
            const last = sequence.get(state.projects[0]);
            const related = sequence.get(last?.related);
            if (related && !state.projects.includes(last.related)) {
                return [related.projectTitle, projectUrl(related.slug), 'Depois de ' + last.projectTitle];
            }
        }
        if (state.track && state.focus !== 'material') {
            const { next, label } = progressOf(state.track);
            if (next) {
                const title = window.guideStages?.[state.track]?.[Number(next) - 1] || 'Etapa ' + next;
                return [title, trackUrl(state.track, 'etapa-' + next),
                    tracks.get(state.track) + ' · ' + label];
            }
            const alternatives = window.guideProjects?.[state.track] || [];
            const pending = alternatives.find(id => !state.projects.includes(id));
            const project = sequence.get(pending);
            if (project) return [project.projectTitle, projectUrl(project.slug), tracks.get(state.track) + ' · ' + label];
        }
        // Pule leituras já feitas, mesmo se a pessoa as tiver concluído fora de ordem.
        const visited = new Set();
        for (const start of [...state.done, ...state.favorites, ...state.recent.map(item => item.id)]) {
            let id = start;
            while (sequence.has(id) && !visited.has(id)) {
                visited.add(id);
                const item = sequence.get(id);
                if (item.slug && state.projects.includes(id)) break;
                if (item.slug && state.done.includes(id)) {
                    return [item.projectTitle, projectUrl(item.slug), 'Projeto para aplicar o que você estudou'];
                }
                if (!state.done.includes(id)) {
                    const reason = id !== start ? 'Depois de ' + sequence.get(start).name :
                        state.favorites.includes(id) ? 'Nos seus favoritos' : 'Continue de onde parou';
                    return [item.name, catalog + '#' + id, reason];
                }
                id = item.next;
            }
        }
        return null;
    }

    function showSuggestion() {
        const choice = recommend();
        suggestion.replaceChildren();
        suggestion.hidden = !choice;
        if (choice) {
            const [name, href, reason] = choice;
            const anchor = link(name + ' →', href);
            suggestion.append(element('span', 'Próximo passo'), anchor, element('small', reason));
        }
        if (!home) return;
        resume.replaceChildren();
        const last = state.recent[0];
        resume.hidden = !choice && !hasActivity();
        if (resume.hidden) return;
        resume.append(suggestion);
        if (state.track && state.section && (!state.section.startsWith('etapa-') || state.focus === 'material')) {
            const url = trackUrl(state.track, state.section);
            if (url !== choice?.[1]) resume.append(link('Retomar percurso', url));
        }
        if (last && catalog + '#' + last.id !== choice?.[1]) {
            resume.append(link('Último estudo · ' + last.title, catalog + '#' + last.id));
        }
        resume.append(link('Minha biblioteca', catalog + '#biblioteca'));
    }

    function hasActivity() {
        return !!(state.track || state.favorites.length || state.recent.length || state.done.length ||
            state.steps.length || state.projects.length);
    }

    function render() {
        renderPlan();
        renderPractices();
        if (projectId) {
            projectBox.checked = state.projects.includes(projectId);
            projectStatus.textContent = temporary ? 'O progresso vale só nesta página.' :
                projectBox.checked ? 'Projeto salvo na biblioteca deste navegador.' : 'Seu progresso fica neste navegador.';
        }
        if (home || search) showSuggestion();
        if (!search) return;
        note.textContent = temporary ? 'Armazenamento indisponível. As alterações valem só nesta página.' :
            'Só neste navegador. O histórico guarda os últimos 20 materiais consultados.';
        clear.disabled = !hasActivity();
        for (const { id, name, button } of actions) {
            button.setAttribute('aria-pressed', String(state[name].includes(id)));
        }
        for (const [name, { label, summary, list }] of groups) {
            const ids = name === 'recent' ? state.recent.map(item => item.id) : state[name];
            summary.textContent = label + ' (' + ids.length + ')';
            list.replaceChildren();
            if (!ids.length) list.append(element('li', name === 'steps' ? 'Nenhuma etapa concluída.' : 'Nenhum material ainda.'));
            for (const id of ids) {
                const item = element('li');
                if (name === 'projects') {
                    const project = sequence.get(id);
                    if (!project?.slug) continue;
                    item.append(link(project.projectTitle, projectUrl(project.slug)));
                } else if (name === 'steps') {
                    const [slug, n] = id.split('/');
                    item.append(link(tracks.get(slug) + ' · Etapa ' + n, trackUrl(slug, 'etapa-' + n)));
                } else {
                    const title = cards.get(id);
                    const anchor = link(title.textContent.trim(), catalog + '#' + id);
                    anchor.lang = title.lang || 'pt-BR';
                    item.append(anchor);
                }
                list.append(item);
            }
        }
    }

    const selector = '#results > li[id], [data-ficha][id], .study-resource[id], .practice-library li[id]';
    function remember(card) {
        const title = titleOf(card);
        if (!validCard(card.id) || !title) return;
        state.recent = [{ id: card.id, title: title.slice(0, 160) },
            ...state.recent.filter(item => item.id !== card.id)].slice(0, 20);
        save();
    }

    function visit() {
        let target;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
        catch { return; }
        if (target === library) library.open = true;
        if (track) {
            state.section = target?.closest('.practice-library li[id], .study-plan li[id], .lesson[id]')?.id ||
                (state.track === track ? state.section : '');
            state.track = track;
            state.focus = 'plan';
            save();
        }
        if (target?.matches(selector) && !target.hidden) remember(target);
    }

    function follow(event) {
        const anchor = event.target.closest('a[href]');
        const card = anchor?.closest(selector);
        if (!card || event.defaultPrevented || anchor.closest('.reference')) return;
        if (track) state.section = card.closest('.practice-library li[id], .lesson[id]')?.id || '';
        const external = anchor.origin !== location.origin ||
            (location.origin === 'null' && anchor.protocol !== location.protocol);
        // Link externo direto e ficha do catálogo registram o mesmo item pelo título principal.
        if (external || anchor.href.startsWith(catalog + '#') || anchor.href.startsWith(catalog + '?')) remember(card);
    }

    document.getElementById('show-card')?.addEventListener('click', visit);
    document.addEventListener('click', follow);
    document.addEventListener('auxclick', event => { if (event.button === 1) follow(event); });
    addEventListener('hashchange', visit);
    // Guarde a seção lida mesmo quando o leitor só rolou o percurso.
    if (track) {
        let timer;
        function savePosition() {
            clearTimeout(timer);
            timer = null;
            if (state.track !== track) return;
            const line = Math.min(innerHeight / 3, 220);
            const section = [...document.querySelectorAll('.lesson[id], .study-plan li[id], .practice-library details[open] li[id]')]
                .filter(item => {
                    const rect = item.getBoundingClientRect();
                    return rect.top <= line && (!item.matches('.study-plan li') || rect.bottom > line);
                }).pop();
            if (!section || state.section === section.id) return;
            state.section = section.id;
            save();
        }
        addEventListener('scroll', () => {
            clearTimeout(timer);
            timer = setTimeout(savePosition, 350);
        }, { passive: true });
        addEventListener('pagehide', () => { if (timer) savePosition(); });
    }
    addEventListener('storage', event => {
        if (!temporary && (event.key === key || event.key === null)) {
            state = read();
            render();
        }
    });
    addEventListener('pageshow', event => {
        if (event.persisted && !temporary) {
            state = read();
            render();
        }
    });
    render();
    visit();
})();
