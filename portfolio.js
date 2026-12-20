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
    function restore(raw, automatic) {
        const data = JSON.parse(raw);
        const valid = value => typeof value === 'string' && value.length <= 4000;
        if (data.version !== 1 || !['pt-BR','es'].includes(data.language) ||
            !Array.isArray(data.values) || data.values.length !== fields.length || !data.values.every(valid) ||
            !Array.isArray(data.generated) || data.generated.length > fields.length ||
            !data.generated.every(entry => Array.isArray(entry) && entry.length === 2 &&
                Number.isInteger(entry[0]) && entry[0] >= 0 && entry[0] < fields.length &&
                Array.isArray(entry[1]) && entry[1].length === 2 && entry[1].every(valid) &&
                entry[1][data.language === 'es' ? 1 : 0] === data.values[entry[0]])) throw Error();
        if (!automatic && filled() && !confirm(message('Substituir o rascunho atual?', '¿Reemplazar el borrador actual?'))) return;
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

    for (const action of document.querySelectorAll('[data-import]')) {
        action.hidden = false;
        action.addEventListener('click', event => {
            const es = spanish();
            if (filled() && !confirm(es ? '¿Reemplazar el borrador actual?' : 'Substituir o rascunho atual?')) {
                event.preventDefault();
                return;
            }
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
            note.textContent = es ? 'Revisa los datos antes de exportar.' : 'Revise os dados antes de exportar.';
        });
    }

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
})();
