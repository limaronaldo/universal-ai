// Biblioteca do leitor. Somente IDs locais são usados para construir destinos.
(() => {
    const key = 'universal-ai.estudo.v1';
    const backupKey = key + '.ilegivel';
    const maxStored = 160000;
    const maxFile = 400000;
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
    const planStages = [...stages, '4', '5'];
    const stepIds = new Set([...tracks.keys()].flatMap(slug => planStages.map(n => slug + '/' + n)));
    const empty = () => ({ focus: '', projects: [], tasks: [], favorites: [], done: [], steps: [], recent: [], positions: {}, track: '', section: '' });
    // Etapa de um projeto em andamento: "projeto/1" a "projeto/3".
    const taskOf = id => typeof id === 'string' ? id.match(/^([a-z0-9_-]{1,100})\/([123])$/i) : null;
    const taskProject = id => taskOf(id)[1];

    // Com as três etapas, o projeto passa a concluído e deixa de ocupar a lista de etapas.
    function settle(projects, tasks) {
        const open = new Map();
        for (const id of new Set(tasks)) {
            const project = taskOf(id)?.[1];
            if (project && !projects.includes(project)) open.set(project, [...(open.get(project) || []), id]);
        }
        const finished = [...open].filter(([, ids]) => ids.length === stages.length).map(([project]) => project);
        return {
            projects: [...finished, ...projects].slice(0, 500),
            tasks: [...open].filter(([project]) => !finished.includes(project)).flatMap(([, ids]) => ids).slice(0, 1500)
        };
    }
    const markedSteps = (data, project) => data.projects.includes(project) ? stages :
        stages.filter(n => data.tasks.includes(project + '/' + n));
    // Só projetos que o catálogo conhece: um registro antigo ou adulterado não vira link.
    const openProjects = () => [...new Set(state.tasks.map(taskProject))].filter(id => sequence.get(id)?.slug);
    const stepsLabel = (data, project) => markedSteps(data, project).length + ' de ' + stages.length + ' etapas';
    let temporary = false;
    let unreadable = false;
    // Sem cópia do conteúdo ilegível, nada é gravado por cima dele.
    let frozen = false;
    const isRecord = value => !!value && typeof value === 'object' && !Array.isArray(value);

    // Tudo que vem de fora passa por aqui: o armazenamento local e o arquivo enviado.
    function sanitize(parsed) {
        const data = empty();
        for (const name of ['favorites', 'done']) {
            if (Array.isArray(parsed?.[name])) {
                data[name] = [...new Set(parsed[name].filter(validCard))].slice(0, 500);
            }
        }
        if (Array.isArray(parsed?.projects)) {
            data.projects = [...new Set(parsed.projects.filter(validId))].slice(0, 500);
        }
        if (isRecord(parsed?.dates)) {
            data.dates={};
            for(const group of ['projects','done']) for(const id of data[group]){
                const k=group+':'+id, at=parsed.dates[k];
                if(Number.isSafeInteger(at)&&at>0&&at<=Date.now())data.dates[k]=at;
            }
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
        for (const slug of tracks.keys()) {
            const section = parsed?.positions?.[slug];
            if (validId(section)) data.positions[slug] = section;
        }
        if (data.track && data.section) data.positions[data.track] ??= data.section;
        return { ...data, ...settle(data.projects, Array.isArray(parsed?.tasks) ? parsed.tasks : []) };
    }

    function parse(text) {
        try { return JSON.parse(text); }
        catch { return undefined; }
    }

    // Guarde à parte o que não pôde ser lido, antes que a próxima gravação o substitua.
    function setAside(raw) {
        try {
            localStorage.setItem(backupKey, raw);
            return true;
        } catch { return false; }
    }

    function read() {
        let raw;
        try {
            raw = localStorage.getItem(key);
            unreadable = localStorage.getItem(backupKey) !== null;
        } catch { temporary = true; }
        if (!raw) return empty();
        const parsed = raw.length <= maxStored ? parse(raw) : undefined;
        if (isRecord(parsed)) return sanitize(parsed);
        // Uma cópia anterior é preservada: ela guarda os dados mais antigos.
        if (unreadable) return empty();
        if (setAside(raw)) unreadable = true;
        else frozen = temporary = true;
        return empty();
    }

    function discardBackup() {
        try { localStorage.removeItem(backupKey); }
        catch { temporary = true; }
        unreadable = false;
    }

    window.normalizeLibrary=sanitize;
    let state = read();
    function save() {
        if (!frozen) {
            try {
                const old=unreadable?parse(localStorage.getItem(key)||'{}')||{}:JSON.parse(localStorage.getItem(key)||'{}');
                const dates={};
                for(const group of ['projects','done'])for(const id of state[group]){
                    const k=group+':'+id;
                    const at=state.dates?.[k]||old?.dates?.[k]||(!old?.[group]?.includes(id)?Date.now():0);
                    if(at)dates[k]=at;
                }
                if(Object.keys(dates).length)state.dates=dates;else delete state.dates;
                localStorage.setItem(key,JSON.stringify(state));
            }
            catch { temporary = true; }
        }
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
    const projectBoxes = [];
    const projectStatus = element('p');
    if (projectId) {
        for (const item of document.querySelectorAll('#roteiro li[data-step]')) {
            const n = item.dataset.step;
            if (!stages.includes(n)) continue;
            const label = element('label', '', 'step-done');
            const box = document.createElement('input');
            box.type = 'checkbox';
            label.append(box, element('span', 'Etapa ' + n + ' concluída'));
            item.append(label);
            box.addEventListener('change', () => {
                const marked = markedSteps(state, projectId).filter(step => step !== n).concat(box.checked ? [n] : []);
                // O projeto mexido por último vem primeiro, entre os concluídos ou entre os em andamento.
                state = {
                    ...state,
                    ...settle(state.projects.filter(id => id !== projectId), [
                        ...marked.map(step => projectId + '/' + step),
                        ...state.tasks.filter(id => taskProject(id) !== projectId)]),
                    focus: marked.length ? 'project' : 'material'
                };
                save();
            });
            projectBoxes.push({ n, box });
        }
        projectStatus.setAttribute('role', 'status');
        document.getElementById('project-progress').append(projectStatus);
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
        try {
            localStorage.removeItem(key);
            if (frozen) frozen = temporary = false;
        } catch { temporary = true; }
        discardBackup();
        render();
        library.querySelector('summary').focus();
        note.textContent = temporary ? 'Dados limpos nesta página. Não foi possível verificar o armazenamento.' :
            'Dados de estudo apagados deste navegador.';
    });
    const warning = element('div', '', 'study-warning');
    const dismiss = element('button', 'Descartar a cópia ilegível');
    dismiss.type = 'button';
    dismiss.addEventListener('click', () => {
        discardBackup();
        render();
        library.querySelector('summary').focus();
        note.textContent = 'Cópia ilegível descartada.';
    });
    warning.append(element('p', 'Os dados de estudo anteriores estavam ilegíveis e foram guardados à parte ' +
        'neste navegador. Se você salvou a biblioteca em arquivo, restaure-a.'), dismiss);
    library.append(element('summary', 'Favoritos, histórico e progresso'), note, warning);

    const union = (first, second) => [...new Set([...first, ...second])].slice(0, 500);
    const itemIds = data => [
        ...['projects', 'tasks', 'favorites', 'done', 'steps'].flatMap(name => data[name].map(id => name + ':' + id)),
        ...data.recent.map(item => 'recent:' + item.id),
        ...Object.keys(data.positions).map(slug => 'position:' + slug)];

    // O que já está neste navegador vem primeiro. O arquivo só acrescenta.
    function merge(current, extra) {
        const position = current.track ? current : extra;
        return {
            ...(current.dates||extra.dates?{dates:{...extra.dates,...current.dates}}:{}),
            focus: current.focus || extra.focus,
            ...settle(union(current.projects, extra.projects), [...current.tasks, ...extra.tasks]),
            favorites: union(current.favorites, extra.favorites),
            done: union(current.done, extra.done),
            steps: [...stepIds].filter(id => current.steps.includes(id) || extra.steps.includes(id)),
            recent: [...current.recent, ...extra.recent.filter(item =>
                !current.recent.some(entry => entry.id === item.id))].slice(0, 20),
            positions: { ...extra.positions, ...current.positions },
            track: position.track,
            section: position.section
        };
    }

    // Do arquivo, fique só com projetos que existem e use os títulos do próprio catálogo.
    function known(data) {
        return {
            ...data,
            projects: data.projects.filter(id => sequence.get(id)?.slug),
            tasks: data.tasks.filter(id => sequence.get(taskProject(id))?.slug),
            recent: data.recent.map(item => ({ id: item.id, title: titleOf(cards.get(item.id).closest('li')) }))
                .filter(item => item.title)
        };
    }

    const transfer = element('div', '', 'study-transfer');
    const exportButton = element('button', 'Salvar em arquivo');
    exportButton.type = 'button';
    exportButton.id = 'export-study';
    exportButton.addEventListener('click', () => {
        const now = new Date();
        const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
            .map(part => String(part).padStart(2, '0')).join('-');
        const content = JSON.stringify({ formato: key, salvoEm: now.toISOString(), dados: state }, null, 2);
        const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
        const anchor = link('', url);
        anchor.download = 'progresso-de-estudo-' + day + '.json';
        anchor.hidden = true;
        // Alguns navegadores só iniciam o download se o link estiver na página.
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        note.textContent = 'Arquivo gerado. Guarde-o para restaurar a biblioteca em outro navegador.';
    });

    const unreadableFile = 'Não foi possível ler este arquivo. Use um arquivo salvo por esta página.';
    async function restoreFrom(file) {
        if (file.size > maxFile) return unreadableFile;
        let text;
        try { text = await file.text(); }
        catch { return unreadableFile; }
        const parsed = parse(text);
        if (!isRecord(parsed) || parsed.formato !== key || !isRecord(parsed.dados)) return unreadableFile;
        if (!confirm('Juntar os dados do arquivo aos deste navegador? Nada do que já está aqui será apagado.')) {
            return 'Restauração cancelada. Nada foi alterado.';
        }
        const before = new Set(itemIds(state));
        state = merge(state, known(sanitize(parsed.dados)));
        save();
        const added = itemIds(state).filter(id => !before.has(id)).length;
        if (!added) return 'O arquivo não trouxe nada novo.';
        const total = added + (added === 1 ? ' item novo' : ' itens novos');
        if (temporary) return 'Restauração só nesta página: ' + total + '. O armazenamento está indisponível.';
        discardBackup();
        render();
        return 'Biblioteca restaurada: ' + total + '.';
    }

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = 'import-study-file';
    fileInput.accept = 'application/json,.json';
    fileInput.hidden = true;
    const importButton = element('button', 'Restaurar de arquivo');
    importButton.type = 'button';
    importButton.id = 'import-study';
    importButton.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
        const file = fileInput.files[0];
        if (!file) return;
        note.textContent = 'Lendo o arquivo…';
        const message = await restoreFrom(file);
        // Libere o campo para que o mesmo arquivo possa ser escolhido de novo.
        fileInput.value = '';
        note.textContent = message;
    });
    transfer.append(exportButton, importButton, fileInput);
    const suggestion = element('div', '', 'study-suggestion');
    suggestion.setAttribute('aria-live', 'polite');
    if (search) library.append(suggestion);
    const finishedTracks = element('p', '', 'finished-tracks');
    if (search) library.append(finishedTracks);
    const groups = new Map();
    if (search) {
        for (const [name, label] of [['favorites', 'Favoritos'], ['recent', 'Histórico'], ['done', 'Concluídos'], ['steps', 'Etapas concluídas'], ['tasks', 'Projetos em andamento'], ['projects', 'Projetos concluídos']]) {
            const group = element('details');
            const summary = element('summary');
            const list = element('ul');
            group.append(summary, list);
            library.append(group);
            groups.set(name, { label, summary, list });
        }
        library.append(transfer, clear);
        document.getElementById('biblioteca-local').before(library);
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
            const card=title.closest('li');
            const start=element('button','Estudar em blocos');
            start.type='button';
            start.onclick=async()=>{
                start.disabled=true;
                try{await (await import('./blocos.js?v=26')).openBlock(start,id);}
                catch{start.disabled=false;start.textContent='Tentar abrir o bloco novamente';}
            };
            card.append(row,start);
            if(location.hash==='#'+id && sessionStorageSafe(id))start.click();
        }
    }

    function sessionStorageSafe(id){
        try{return sessionStorage.getItem('bloco23')?.split(':')[0]===id||!!JSON.parse(localStorage.getItem('universal-ai.blocos.v1')||'{}')[id];}catch{return false;}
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
        const pending = planStages.filter(n => !state.steps.includes(slug + '/' + n));
        return { next: pending[0], label: (planStages.length - pending.length) + ' de 5 etapas concluídas' };
    }

    const plan = document.querySelector('.study-plan');
    const stepControls = [];
    const planProgress = element('p', '', 'plan-progress');
    planProgress.setAttribute('role', 'status');
    const meter = document.createElement('progress');
    meter.max = planStages.length;
    meter.setAttribute('aria-label', 'Progresso do percurso');
    if (track && plan) {
        plan.before(planProgress, meter);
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
                state.positions[track] = 'etapa-' + n;
                state.section = progressOf(track).next ? 'etapa-' + progressOf(track).next : 'conclusao';
                save();
            });
        }
    }

    function renderPlan() {
        if (!track || !plan) return;
        const { next, label } = progressOf(track);
        meter.value = planStages.filter(n => state.steps.includes(track + '/' + n)).length;
        planProgress.textContent = label + (next ? '' : ' · Percurso concluído');
        const finish = document.querySelector('.route-finish');
        finish.toggleAttribute('data-complete', !next);
        finish.querySelector('.route-status').textContent = (next
            ? 'Falta concluir a etapa ' + next + '. Revise as cinco entregas antes de compartilhar.'
            : 'Percurso concluído por autoavaliação. Guarde seu portfólio e escolha uma especialização.') +
            (temporary ? ' O progresso vale só nesta página.' : ' Progresso salvo neste navegador.');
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

    // Cada plano tem cinco etapas próprias. A leitura de uma ficha não entrega um projeto.
    function recommend() {
        if (state.focus === 'project') {
            const open = openProjects()[0];
            if (open) {
                return [sequence.get(open).projectTitle, projectUrl(sequence.get(open).slug),
                    'Projeto em andamento · ' + stepsLabel(state, open)];
            }
            const last = sequence.get(state.projects[0]);
            let cursor = last;
            const visitedProjects = new Set();
            while (cursor?.following && state.projects.includes(cursor.following) && !visitedProjects.has(cursor.following)) {
                visitedProjects.add(cursor.following);
                cursor = sequence.get(cursor.following);
            }
            const following = sequence.get(cursor?.following);
            if (following) return [following.projectTitle, projectUrl(following.slug), 'Depois de ' + last.projectTitle];
            if (cursor?.track) {
                const remaining = progressOf(cursor.track).next;
                return remaining
                    ? ['Retomar o plano', trackUrl(cursor.track, 'etapa-' + remaining), tracks.get(cursor.track)]
                    : ['Ver portfólio', trackUrl(cursor.track, 'conclusao'), 'Percurso concluído'];
            }
        }
        if (state.track && state.focus !== 'material') {
            const { next, label } = progressOf(state.track);
            if (next) {
                const title = window.guideStages?.[state.track]?.[Number(next) - 1] || 'Etapa ' + next;
                return [title, trackUrl(state.track, 'etapa-' + next),
                    tracks.get(state.track) + ' · ' + label];
            }
            return ['Ver portfólio', trackUrl(state.track, 'conclusao'), 'Percurso concluído · ' + label];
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
        const goals = document.querySelector('.goals');
        if (goals) {
            const items = [...goals.querySelectorAll('[data-goal]')];
            const first = items.find(a=>new URL(a.href).pathname.endsWith('/'+state.track+'/'));
            for (const item of items.sort((a,b)=>Number(a.dataset.goal)-Number(b.dataset.goal))) {
                item.classList.toggle('preferred',item===first);
                goals.append(item);
            }
            if (first) goals.prepend(first);
            document.querySelector('.intro .kicker').textContent = first
                ? 'Seu percurso · '+tracks.get(state.track) : 'Guia independente de estudos';
        }
        if (resume.hidden) return;
        resume.append(suggestion);
        if (state.track && state.section) {
            const url = trackUrl(state.track, state.section);
            if (url !== choice?.[1]) resume.append(link('Onde parei · ' + tracks.get(state.track), url));
        }
        if (last && catalog + '#' + last.id !== choice?.[1]) {
            resume.append(link('Último estudo · ' + last.title, catalog + '#' + last.id));
        }
        resume.append(link('Meu progresso', '#meu-progresso'));
        resume.append(link('Minha biblioteca', catalog + '#biblioteca'));
    }

    function hasActivity() {
        return !!(Object.keys(state.positions).length || state.track || state.favorites.length || state.recent.length || state.done.length ||
            state.steps.length || state.projects.length || state.tasks.length);
    }

    const dashboard = document.getElementById('progress-grid');
    function renderDashboard() {
        if (!dashboard) return;
        dashboard.closest("details").hidden = false;
        document.getElementById("manage-study").hash = "biblioteca";
        dashboard.replaceChildren();
        for (const [slug, name] of tracks) {
            const box = element('div');
            const { next, label } = progressOf(slug);
            const meter = document.createElement('progress');
            meter.max = planStages.length;
            meter.value = planStages.filter(n => state.steps.includes(slug + '/' + n)).length;
            meter.setAttribute('aria-label', name);
            box.append(element('h3', name), meter, element('small', label));
            const last = state.positions[slug];
            if (last) box.append(link('Onde parei', trackUrl(slug, last)));
            const title = window.guideStages?.[slug]?.[Number(next) - 1];
            box.append(link(next ? 'Próxima entrega · ' + title : 'Ver portfólio concluído',
                trackUrl(slug, next ? 'etapa-' + next : 'conclusao')));
            const detail = element('details');
            detail.append(element('summary', 'Ver etapas de ' + name));
            for (const n of planStages) {
                const done = state.steps.includes(slug + '/' + n);
                const stage = window.guideStages?.[slug]?.[Number(n) - 1] || 'Etapa ' + n;
                detail.append(link((done ? 'Concluída' : 'Pendente') + ' · ' + stage, trackUrl(slug, 'etapa-' + n)));
            }
            box.append(detail);
            dashboard.append(box);
        }
        const recent = document.getElementById('recent-study');
        recent.replaceChildren();
        const ongoing = openProjects().filter(id => !state.projects.includes(id));
        if (ongoing.length) recent.append(element('h3', 'Projetos em andamento'));
        for (const id of ongoing) {
            const item = sequence.get(id);
            recent.append(link(item.projectTitle, projectUrl(item.slug)));
        }
        const saved = state.favorites.filter(id=>sequence.has(id));
        if (saved.length) recent.append(element('h3','Seus favoritos'));
        for (const id of saved.slice(0,4)) recent.append(link(sequence.get(id).name,catalog+'#'+id));
        if (state.recent.length) recent.append(element('h3', 'Materiais recentes'));
        for (const item of state.recent.slice(0, 4)) recent.append(link(item.title, catalog + '#' + item.id));
        document.getElementById('dashboard-note').textContent = temporary
            ? 'O armazenamento não está disponível. O progresso só vale nesta página.'
            : 'O progresso fica neste navegador. A biblioteca permite salvar, restaurar ou apagar seus dados.';
    }

    function render() {
        window.renderCompetencies?.(state.steps);
        renderDashboard();
        renderPlan();
        renderPractices();
        if (projectId) {
            const marked = markedSteps(state, projectId);
            for (const { n, box } of projectBoxes) box.checked = marked.includes(n);
            projectStatus.textContent = (marked.length === stages.length ? 'Projeto concluído.' :
                marked.length ? 'Você concluiu ' + stepsLabel(state, projectId) + '.' : 'Marque cada etapa ao terminar.') +
                (temporary ? ' O progresso vale só nesta página.' : ' O progresso fica na biblioteca deste navegador.');
        }
        if (home || search) showSuggestion();
        if (!search) return;
        note.textContent = temporary ? 'Armazenamento indisponível. As alterações valem só nesta página.' :
            'Só neste navegador. O histórico guarda os últimos 20 materiais consultados.';
        const complete = [...tracks.keys()].filter(slug => !progressOf(slug).next);
        finishedTracks.hidden = !complete.length;
        finishedTracks.replaceChildren('Percursos concluídos');
        for (const slug of complete) {
            finishedTracks.append(' · ', link(tracks.get(slug), trackUrl(slug, 'conclusao')));
        }
        warning.hidden = !unreadable;
        exportButton.disabled = !hasActivity();
        clear.disabled = !hasActivity() && !unreadable && !frozen;
        for (const { id, name, button } of actions) {
            button.setAttribute('aria-pressed', String(state[name].includes(id)));
        }
        for (const [name, { label, summary, list }] of groups) {
            const ids = name === 'recent' ? state.recent.map(item => item.id) :
                name === 'tasks' ? openProjects() : state[name];
            summary.textContent = label + ' (' + ids.length + ')';
            list.replaceChildren();
            if (!ids.length) {
                list.append(element('li', name === 'steps' ? 'Nenhuma etapa concluída.' :
                    name === 'tasks' || name === 'projects' ? 'Nenhum projeto ainda.' : 'Nenhum material ainda.'));
            }
            for (const id of ids) {
                const item = element('li');
                if (name === 'projects' || name === 'tasks') {
                    const project = sequence.get(id);
                    if (!project?.slug) continue;
                    item.append(link(project.projectTitle, projectUrl(project.slug)),
                        name === 'tasks' ? ' · ' + stepsLabel(state, id) : '');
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
                state.positions[track] || '';
            if (state.section) state.positions[track] = state.section;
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
        if (track) state.positions[track] = state.section = card.closest('.practice-library li[id], .lesson[id]')?.id || '';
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
            state.positions[track] = state.section = section.id;
            save();
        }
        addEventListener('scroll', () => {
            clearTimeout(timer);
            timer = setTimeout(savePosition, 350);
        }, { passive: true });
        addEventListener('pagehide', () => { if (timer) savePosition(); });
    }
    addEventListener('storage', event => {
        if (!temporary && (event.key === key || event.key === backupKey || event.key === null)) {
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
    if (unreadable) library.open = true;
    render();
    visit();
})();

// O endereço de retorno sempre aponta para o catálogo deste site.
(() => {
    const params = new URLSearchParams(location.search);
    const id = params.get('origem');
    const root = document.querySelector('a.wordmark');
    if (!root) return;
    const catalog = new URL('catalogo.html', root.href);
    if (id && /^[a-z0-9_-]+$/i.test(id)) {
        params.delete('origem');
        catalog.search = params.toString();
        catalog.hash = id;
        for (const a of document.querySelectorAll('main a[href*="catalogo.html"]')) {
            if (a.hash === '#' + id) a.href = catalog.href;
        }
    }
    const list = document.getElementById('results');
    if (!list) return;
    const key = 'universal-ai.retorno';
    list.addEventListener('click', event => {
        const link = event.target.closest('a');
        const card = link?.closest('#results > li');
        if (!card || link.origin !== location.origin) return;
        const dest = new URL(location.href);
        dest.hash = card.id;
        try {
            sessionStorage.setItem(key, JSON.stringify({url: dest.href,
                offset: card.getBoundingClientRect().top, open: card.querySelector('.study-next')?.open}));
        } catch { /* A URL preserva a seleção mesmo sem armazenamento. */ }
    });
    window.addEventListener('pageshow', () => {
        let saved;
        try { saved = JSON.parse(sessionStorage.getItem(key)); } catch { return; }
        if (!saved || saved.url !== location.href) return;
        const card = document.getElementById(location.hash.slice(1));
        if (!card || card.hidden || !list.contains(card)) return;
        if (saved.open) card.querySelector('.study-next').open = true;
        requestAnimationFrame(() => {
            card.querySelector('h2 a')?.focus({preventScroll:true});
            window.scrollBy(0, card.getBoundingClientRect().top - saved.offset);
        });
        try { sessionStorage.removeItem(key); } catch {}
    });
})();
