// Só grava neste navegador com consentimento. Rótulos automáticos acompanham o idioma.
(() => {
    const byId = id => document.getElementById(id);
    const language = byId('portfolio-language');
    const labels = {
        'pt-BR': ['Problema', 'Hipótese', 'Experimento', 'Resultado', 'Decisão e justificativa', 'Evidências ou links'],
        es: ['Problema', 'Hipótesis', 'Experimento', 'Resultado', 'Decisión y justificación', 'Evidencias o enlaces']
    };
    const fields = labels.es.map((_, i) => {
        const field = document.createElement('textarea');
        const label = document.createElement('label');
        field.id = 'evidence-' + i;
        field.rows = 4;
        field.maxLength = 4000;
        label.append(document.createElement('span'), field);
        byId('evidence-fields').append(label);
        return field;
    });
    const spanish = () => language.value === 'es';
    const title = () => spanish() ? 'Universal AI · Mi portafolio' : 'Universal AI · Meu portfólio';
    const note = byId('export-note');
    function translate() {
        const es = spanish();
        byId('evidence-editor').lang = byId('portfolio-title').lang = language.value;
        byId('portfolio-title').textContent = es ? 'Documenta una decisión' : 'Registre uma decisão';
        fields.forEach((field, i) => field.previousElementSibling.textContent = labels[language.value][i]);
        byId('privacy').textContent = es
            ? 'Sin guardado local, descarga el JSON para reanudar. Evita datos sensibles o dispositivos compartidos.'
            : 'Sem salvamento local, baixe o JSON para continuar depois. Evite dados sensíveis ou aparelhos compartilhados.';
        byId('save-label').textContent = es ? 'Guardar automáticamente en este navegador' : 'Salvar automaticamente neste navegador';
        byId('save-json').textContent = es ? 'Guardar borrador JSON' : 'Baixar rascunho JSON';
        byId('load-json').textContent = es ? 'Abrir borrador JSON' : 'Abrir rascunho JSON';
        for (const [i, pair] of generated) fields[i].value = pair[es ? 1 : 0];
        byId('md').textContent = es ? 'Descargar Markdown' : 'Baixar Markdown';
        byId('pdf').textContent = es ? 'Imprimir o guardar como PDF' : 'Imprimir ou salvar como PDF';
        byId('transfer').textContent = es ? 'Aplicar la decisión al negocio · etapa 4 en portugués →'
            : 'Aplicar a decisão em Negócios · etapa 4 →';
        note.textContent = '';
    }
    const generated = new Map();
    const key = 'universal-ai.portfolio.v1';
    const local = byId('save-local');
    const status = byId('draft-status');
    const filled = () => fields.some(field => field.value.trim());
    const message = (pt, es) => spanish() ? es : pt;
    const snapshot = () => JSON.stringify({
        version: 1, language: language.value, values: fields.map(f => f.value), generated: [...generated]
    });
    function warn(event) {
        event.preventDefault();
        event.returnValue = true;
    }
    function dirty(value) {
        if (value) window.addEventListener('beforeunload', warn);
        else window.removeEventListener('beforeunload', warn);
    }
    function save() {
        dirty(filled());
        if (!local.checked) byId('draft-return').hidden = true;
        if (!local.checked) {
            status.textContent = message('Salvamento local desligado.', 'Guardado local desactivado.');
            return;
        }
        try {
            localStorage.setItem(key, snapshot());
            byId('draft-return').hidden = !filled();
            dirty(false);
            status.textContent = message('Rascunho salvo neste navegador.', 'Borrador guardado en este navegador.');
        } catch {
            status.textContent = message('Falha ao salvar. Baixe o JSON.', 'Error al guardar. Descarga el JSON.');
        }
    }
    function validateDraft(data) {
        const valid = value => typeof value === 'string' && value.length <= 4000;
        if (data.version !== 1 || !['pt-BR','es'].includes(data.language) ||
            !Array.isArray(data.values) || data.values.length !== fields.length || !data.values.every(valid) ||
            !Array.isArray(data.generated) || data.generated.length > fields.length ||
            !data.generated.every(entry => Array.isArray(entry) && entry.length === 2 &&
                Number.isInteger(entry[0]) && entry[0] >= 0 && entry[0] < fields.length &&
                Array.isArray(entry[1]) && entry[1].length === 2 && entry[1].every(valid) &&
                entry[1][data.language === 'es' ? 1 : 0] === data.values[entry[0]])) throw Error();
    }
    function restore(raw, automatic, approved=false) {
        const data = JSON.parse(raw);
        validateDraft(data);
        if (!automatic && !approved && (filled() || modified()) && !confirm(message('Substituir o rascunho atual?', '¿Reemplazar el borrador actual?'))) return;
        if (!automatic && !approved) detach();
        language.value = data.language;
        fields.forEach((f, i) => f.value = data.values[i]);
        generated.clear();
        for (const [i, pair] of data.generated) generated.set(i, pair);
        translate();
        if (automatic) {
            local.checked = true;
            byId('draft-return').hidden = !filled();
            status.textContent = message('Rascunho restaurado.', 'Borrador recuperado.');
        } else save();
    }
    local.addEventListener('change', () => {
        if (!local.checked) {
            if (!confirm(message('Apagar a cópia local? O texto continuará nesta página.', '¿Borrar la copia local? El texto seguirá en esta página.'))) {
                local.checked = true;
                return;
            }
            try { localStorage.removeItem(key); }
            catch {
                local.checked = true;
                status.textContent = message('Não foi possível apagar a cópia.', 'No se pudo borrar la copia.');
                return;
            }
        }
        save();
    });
    fields.forEach((field, i) => field.addEventListener('input', () => {
        generated.delete(i);
        save();
    }));
    language.addEventListener('change', () => { translate(); save(); });
    byId('save-json').addEventListener('click', () => {
        if (!entries().length) return;
        const link = document.createElement('a');
        link.download = 'universal-ai-portfolio.json';
        link.href = URL.createObjectURL(new Blob([snapshot()], {type: 'application/json'}));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        dirty(false);
    });
    byId('load-json').addEventListener('click', () => byId('draft-file').click());
    byId('draft-file').addEventListener('change', async event => {
        const file = event.target.files[0];
        if (!file) return;
        event.target.value = '';
        try {
            if (file.size > 250000) throw Error();
            restore(await file.text(), false);
            translateCollection();
        } catch {
            status.textContent = message('Rascunho inválido. Texto preservado.', 'Borrador no válido. Texto conservado.');
        }
    });
    translate();
    byId('portfolio').hidden = false;
    try {
        const raw = localStorage.getItem(key);
        if (raw) restore(raw, true);
    } catch {
        status.textContent = 'Não foi possível recuperar a cópia local. / No se pudo recuperar la copia local.';
    }

    window.importDemo = values => {
        if ((filled() || modified()) && !confirm(message('Substituir o rascunho atual pela demonstração?', '¿Reemplazar el borrador por la demostración?'))) return false;
        detach();
        generated.clear();
        fields.forEach((field,i)=>field.value=values[i]);
        save();
        identify();
        note.textContent=message('Exemplo simulado. Acrescente sua justificativa antes de salvar.', 'Ejemplo simulado en portugués. Añade tu justificación.');
        return true;
    };

    for (const action of document.querySelectorAll('[data-import]')) {
        action.hidden = false;
        action.addEventListener('click', event => {
            const es = spanish();
            if ((filled() || modified()) && !confirm(es ? '¿Reemplazar el borrador actual?' : 'Substituir o rascunho atual?')) {
                event.preventDefault();
                return;
            }
            detach();
            const alerts = action.dataset.import === 'limit';
            const source = new URL(alerts ? '#laboratorios' : '#legendas', location.href);
            const threshold = byId('limit').value + ' ms';
            const numbers = [...byId('accuracy').querySelectorAll('meter')].map(bar => bar.value);
            const base = JSON.parse(byId('limit').dataset.baseline || 'null');
            function comparison(es) {
                if (!base) return '';
                const delta = n => (n > 0 ? '+' : '') + n;
                const labels = es ? ['Referencia', 'Falsas alarmas', 'Fallos omitidos', 'Cambio', 'Actual']
                    : ['Referência', 'Alertas falsos', 'Falhas perdidas', 'Variação', 'Atual'];
                const row = (title, a, b) => title + ' · ' + labels[1] + ' ' + a + ' · ' + labels[2] + ' ' + b;
                return [row(labels[0] + ' ' + base.limit + ' ms', base.false, base.missed),
                    row(labels[3], delta(numbers[2] - base.false), delta(numbers[1] - base.missed)),
                    labels[4] + ' ' + threshold, ''].join('\n');
            }
            const manual = byId('manual-total').value;
            const assisted = byId('assisted-total').value;
            const content = es => alerts ? [
                es ? 'Elegir un umbral de alerta' : 'Escolher um limite de alerta',
                byId('hypothesis').value,
                (es ? '110 intervalos simulados. Umbral de ' : '110 intervalos simulados. Limite de ') + threshold,
                comparison(es) + numbers.map((n, i) => (es ? ['Detecciones', 'Fallos omitidos', 'Falsas alarmas']
                    : ['Detecções', 'Falhas perdidas', 'Alertas falsos'])[i] + ' — ' + n).join('\n'),
                '', source.href
            ] : [
                es ? 'Subtitular 30 vídeos' : 'Legendar 30 vídeos', '',
                es ? 'Comparar dos métodos con seis correcciones adicionales.' : 'Comparar dois métodos com seis correções extras.',
                manual && assisted ? 'Manual · ' + manual + ' min\nIA · ' + assisted + ' min' : '',
                byId('decision').value, source.href
            ];
            const pt = content(false), esValues = content(true);
            generated.clear();
            fields.forEach((field, i) => {
                if (pt[i] !== esValues[i]) generated.set(i, [pt[i], esValues[i]]);
                field.value = es ? esValues[i] : pt[i];
            });
            save();
            identify();
            note.textContent = es ? 'Revisa los datos antes de exportar.' : 'Revise os dados antes de exportar.';
        });
    }

    // A coleção só muda por ação explícita. O rascunho v1 continua independente.
    const archiveKey = 'universal-ai.colecao.v1';
    const archive = byId('collection-status');
    const picker = byId('saved-work');
    const name = byId('work-title');
    const skill = byId('work-skill');
    const suggestion=document.createElement('button');
    suggestion.hidden=true;suggestion.type='button';skill.closest('label').after(suggestion);
    suggestion.onclick=()=>{
        const item=projects[currentId];
        const recommended=window.phase19?.projects[item?.source]?.skill;
        if(recommended===undefined)return;
        skill.selectedIndex=recommended;skill.dispatchEvent(new Event('input',{bubbles:true}));
        suggestion.hidden=true;
    };
    const versions = byId('versions');
    const compare = byId('compare-work');
    let projects = [];
    let source;
    function validateArchive(raw) {
        const data = JSON.parse(raw);
        if (data.version !== 1 || !Array.isArray(data.projects) || data.projects.length > 100) throw Error();
        for (const item of data.projects) {
            if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 100 ||
                !Number.isInteger(item.skill) || item.skill < 0 || item.skill >= skill.options.length ||
                !Array.isArray(item.history) || !item.history.length || item.history.length > 100) throw Error();
            for (const entry of item.history) {
                if (typeof entry.at !== 'string' || !Number.isFinite(Date.parse(entry.at))) throw Error();
                if(entry.ratings!==undefined&&(!Array.isArray(entry.ratings)||entry.ratings.length!==5||!entry.ratings.every(n=>[0,1,2].includes(n)))) throw Error();
                if(entry.evolution!==undefined&&(typeof entry.evolution!=='string'||entry.evolution.length>1000||
                    !['Resolver','Melhorar','Demonstrar'].includes(entry.stage)))throw Error();
                validateDraft(entry.draft);
            }
        }
        return data.projects;
    }
    window.portfolioChecks={validateDraft,validateArchive,pending:()=>modified()&&
        (!local.checked||localStorage.getItem(key)!==snapshot()||!!name.value.trim())};
    let currentId='', currentVersion=-1, baseline='';
    const fingerprint=()=>JSON.stringify([name.value,skill.selectedIndex,snapshot()]);
    const modified=()=>baseline ? fingerprint()!==baseline : filled() || !!name.value.trim() || skill.selectedIndex>0;
    function identify() {
        const item=projects[currentId];
        byId('editing').textContent=(item ? message('Editando ','Editando ')+item.name+' · v'+(currentVersion+1)
            : message('Rascunho independente','Borrador independiente'))+
            (modified()?message(' · fora da coleção ou com alterações',' · sin guardar en la colección'):'');
        byId('update-work').disabled=!item || picker.value!==currentId;
    }
    function detach() {
        currentId='';
        currentVersion=-1;
        baseline='';
        name.value='';
        skill.selectedIndex=0;
        picker.value='';
        renderVersions();
        identify();
    }
    function renderVersions() {
        const current=projects[currentId];
        versions.replaceChildren();
        compare.textContent='';
        for (const id of ['open-work','duplicate-work','remove-work','versions']) byId(id).disabled=!current;
        byId('export-work').disabled=!projects.length;
        if (!current) return;
        current.history.forEach((v,i)=>versions.add(new Option('v'+(i+1)+' · '+new Date(v.at).toLocaleString(language.value),i)));
        versions.selectedIndex=currentVersion;
        const now=current.history[currentVersion].draft;
        const choose=document.createElement('select');
        choose.setAttribute('aria-label',message('Comparar com','Comparar con'));
        current.history.forEach((_,i)=>{if(i!==currentVersion)choose.add(new Option('v'+(i+1),i));});
        choose.value=String(currentVersion?currentVersion-1:1);
        function draw(){
            compare.replaceChildren();
            const prev=current.history[choose.value]?.draft;
            if(prev)compare.append(message('Comparar com ','Comparar con '),choose,' → v'+(currentVersion+1));
            if(prev){
                const open=document.createElement('button');
                open.type='button';
                open.textContent=message('Abrir v','Abrir v')+(Number(choose.value)+1)+message(' no editor',' en el editor');
                open.onclick=()=>selectWork(currentId,Number(choose.value));
                compare.append(' ',open);
            }
            for(const idx of [choose.value,currentVersion]){
                const version=current.history[idx];
                if(version?.evolution)compare.append('\n\nv'+(Number(idx)+1)+' · '+version.stage+' · '+version.evolution);
            }
            let count=0;
            now.values.forEach((value,j)=>{
                const before=prev?.values[j]||'';
                if(before===value)return;
                count++;
                const title=document.createElement('strong');
                title.textContent=labels[language.value][j];
                compare.append('\n\n',title);
                for(const [tag,label,str] of [['del',message('Antes','Antes'),before],['ins',message('Agora','Ahora'),value]]){
                    if(!str)continue;
                    const line=document.createElement(tag);
                    line.textContent=str;
                    line.style.background=tag==='ins'?'#259b6826':'#c56a4726';
                    compare.append('\n'+label+' · ',line);
                }
            });
            if(!count)compare.append(message(' Nenhum campo mudou.',' No cambió ningún campo.'));
        }
        choose.onchange=()=>{draw();choose.focus();};
        compare.style.whiteSpace='pre-wrap';compare.style.overflowWrap='anywhere';
        draw();
    }
    function allowSwitch() {
        return !modified() || confirm(message('Descartar alterações do editor e abrir outra versão?', '¿Descartar los cambios del editor y abrir otra versión?'));
    }
    function selectWork(index,version,approved=false) {
        if (!approved && !allowSwitch()) {
            picker.value=currentId;
            versions.selectedIndex=currentVersion;
            return;
        }
        currentId=String(index);
        picker.value=currentId;
        const item=projects[currentId];
        const recommended=window.phase19?.projects[item?.source]?.skill;
        suggestion.hidden=recommended===undefined||recommended===item?.skill;
        if(!suggestion.hidden)suggestion.textContent='Revisar competência · usar '+skill.options[recommended].text+' nesta edição';
        if (!item) {
            detach();
            fields.forEach(f=>f.value='');
            generated.clear();
            save();
        } else {
            currentVersion=version ?? item.history.length-1;
            name.value=item.name;
            skill.selectedIndex=item.skill;
            restore(JSON.stringify(item.history[currentVersion].draft),false,true);
            translateCollection();
            baseline=fingerprint();
            dirty(false);
            renderVersions();
        }
        identify();
    }
    function renderCollection(index='') {
        picker.replaceChildren(new Option(message('Novo projeto','Nuevo proyecto')+' ('+projects.length+')',''));
        projects.forEach((p,i)=>picker.add(new Option(p.name,i)));
        if (index!=='') selectWork(index,undefined,true);
        else {detach(); dirty(filled() && !local.checked);}
        byId('export-work').disabled=!projects.length;
        window.renderPortfolioShowcase?.(projects,skill,labels,language.value);
    }
    picker.onchange=()=>selectWork(picker.value);
    versions.onchange=()=>selectWork(currentId,versions.selectedIndex);
    for (const field of [...fields,name,skill]) field.addEventListener('input',()=>{
        identify();
        if (field===name || field===skill) dirty(modified());
    });
    byId('new-work').onclick=()=>selectWork('');
    byId('open-work').onclick=()=>selectWork(currentId,currentVersion);
    function translateCollection() {
        const panel=byId('collection');
        panel.lang=language.value;
        for (const node of panel.querySelectorAll('[data-es]')) {
            node.dataset.pt ??= node.textContent;
            node.textContent=message(node.dataset.pt,node.dataset.es);
        }
        if (picker.options.length) picker.options[0].textContent=message('Novo projeto','Nuevo proyecto')+' ('+projects.length+')';
        archive.textContent='';
        renderVersions();
        identify();
        window.renderPortfolioShowcase?.(projects,skill,labels,language.value);
    }
    language.addEventListener('change',translateCollection);
    function commit(next, index, text) {
        const raw = JSON.stringify({version:1,projects:next});
        try {
            if (source !== localStorage.getItem(archiveKey)) {
                archive.textContent = message('A coleção mudou em outra aba. Baixe o rascunho e recarregue antes de editar.','La colección cambió en otra pestaña. Descarga el borrador y recarga la página.');
                return;
            }
            validateArchive(raw);
            if (new Blob([raw]).size > 4000000) throw Error();
            localStorage.setItem(archiveKey,raw);
            queueMicrotask(()=>window.dispatchEvent(new Event('collectionchange')));
        } catch {
            archive.textContent = message('Coleção não salva. Confira o espaço e os limites de 100 projetos, 100 versões por projeto e 4 MB.','No se guardó la colección. Revisa el espacio y los límites de 100 proyectos, 100 versiones y 4 MB.');
            return;
        }
        projects = next;
        source = raw;
        renderCollection(index);
        archive.textContent = text;
    }
    try {
        source = localStorage.getItem(archiveKey);
        if (source) projects = validateArchive(source);
    } catch {
        archive.textContent = 'Coleção indisponível ou inválida. O rascunho continua separado.';
        source = undefined;
    }
    renderCollection();
    translateCollection();
    function record(update) {
        if (!name.value.trim() || !filled()) {
            archive.textContent=message('Preencha o nome e pelo menos um campo do documento.','Completa el nombre y al menos un campo del documento.');
            return;
        }
        if (update && (!projects[currentId] || picker.value!==currentId)) return;
        const index = update ? Number(currentId) : projects.length;
        const next = projects.slice();
        const history = update ? projects[index].history : [];
        if (update && !confirm(message('Salvar uma nova versão de ','¿Guardar una nueva versión de ')+projects[index].name+'?')) return;
        next[index] = {...(update&&projects[index].source?{source:projects[index].source}:{}),name:name.value.trim(),skill:skill.selectedIndex,
            history:[...history,{at:new Date().toISOString(),draft:JSON.parse(snapshot())}]};
        commit(next,index,message('Versão salva neste navegador.','Versión guardada en este navegador.'));
    }
    byId('add-work').onclick=()=>record(false);
    byId('update-work').onclick=()=>record(true);

    byId('duplicate-work').onclick=()=>{
        if (!allowSwitch()) return;
        const item=projects[picker.value];
        commit([...projects,{...item,source:undefined,name:message('Cópia · ','Copia · ')+item.name.slice(0,92)}],projects.length,message('Cópia criada com o histórico.','Copia creada con historial.'));
    };
    byId('remove-work').onclick=()=>{
        if (!confirm(message('Excluir o projeto e todas as suas versões? ','¿Eliminar el proyecto y todas sus versiones? ')+projects[currentId].name)) return;
        commit(projects.filter((_,i)=>i!==Number(picker.value)),'',message('Projeto removido. O editor foi preservado.','Proyecto eliminado. Se conserva el editor.'));
    };
    byId('export-work').onclick=()=>{
        const link=document.createElement('a');
        link.download='universal-ai-colecao.json';
        link.href=URL.createObjectURL(new Blob([source],{type:'application/json'}));
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    byId('backup-file').onchange=async event=>{
        const file=event.target.files[0];
        if (!file) return;
        event.target.value='';
        try {
            if (file.size>4000000) throw Error();
            const extra=validateArchive(await file.text());
            if (extra.length && allowSwitch() && confirm(message('Adicionar projetos à coleção? ','¿Añadir proyectos a la colección? ')+extra.length))
                commit([...projects,...extra],projects.length,message('Projetos importados.','Proyectos importados.'));
        } catch {
            archive.textContent=message('Arquivo inválido. A coleção foi preservada.','Archivo no válido. Se conserva la colección.');
        }
    };

    function entries() {
        if (!filled()) {
            note.textContent = spanish() ? 'Completa al menos un campo.' : 'Preencha pelo menos um campo.';
            fields[0].focus();
        }
        return fields.map((field, i) => [labels[language.value][i], field.value.trim()]).filter(([, value]) => value);
    }
    byId('md').addEventListener('click', () => {
        const rows = entries();
        if (!rows.length) return;
        const text = ['# ' + title(), ...rows.map(([label, value]) =>
            '## ' + label + '\n\n' + value.replace(/^/gm, '    '))].join('\n\n');
        const link = document.createElement('a');
        link.download = 'universal-ai-' + language.value + '.md';
        link.href = URL.createObjectURL(new Blob([text], {type:'text/markdown;charset=utf-8'}));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
    byId('pdf').addEventListener('click', () => {
        const rows = entries();
        if (!rows.length) return;
        const paper = document.createElement('article');
        paper.id = 'portfolio-print';
        paper.lang = language.value;
        function add(tag, value) {
            const el = document.createElement(tag);
            el.textContent = value;
            paper.append(el);
        }
        add('h1', title());
        for (const [heading, body] of rows) {
            add('h2', heading);
            add('p', body);
        }
        document.body.append(paper);
        window.addEventListener('afterprint', () => paper.remove(), {once:true});
        window.print();
    });
    const incoming=new URLSearchParams(location.search).get('projeto');
    const itemId=new URLSearchParams(location.search).get('item');
    const match=incoming?projects.findIndex(p=>p.source===incoming):itemId!==null&&projects[Number(itemId)]?Number(itemId):-1;
    if(match>=0){
        byId('collection').open=true;
        if(!modified()) selectWork(match);
        else archive.textContent='Projeto adicionado. Seu rascunho foi preservado. Escolha o projeto na coleção para abrir.';
    }
})();
