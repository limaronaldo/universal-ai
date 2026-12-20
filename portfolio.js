// Rascunho apenas nesta página. A troca de idioma preserva o texto escrito.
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
            ? 'El borrador se pierde al salir. Descárgalo antes de continuar. El idioma cambia los títulos y conserva tus respuestas.'
            : 'O rascunho se perde ao sair. Baixe antes de continuar. O idioma muda os títulos e preserva suas respostas.';
        byId('md').textContent = es ? 'Descargar Markdown' : 'Baixar Markdown';
        byId('pdf').textContent = es ? 'Imprimir o guardar como PDF' : 'Imprimir ou salvar como PDF';
        byId('transfer').textContent = es ? 'Aplicar la decisión al negocio · etapa 4 en portugués →'
            : 'Aplicar a decisão em Negócios · etapa 4 →';
        note.textContent = '';
    }
    language.addEventListener('change', translate);
    translate();
    byId('portfolio').hidden = false;

    const filled = () => fields.some(field => field.value.trim());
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
            const manual = byId('manual-total').value;
            const assisted = byId('assisted-total').value;
            const content = alerts ? [
                es ? 'Elegir un umbral de alerta' : 'Escolher um limite de alerta',
                byId('hypothesis').value,
                (es ? '110 intervalos simulados. Umbral de ' : '110 intervalos simulados. Limite de ') + threshold,
                numbers.map((n, i) => (es ? ['Detecciones', 'Fallos omitidos', 'Falsas alarmas']
                    : ['Detecções', 'Falhas perdidas', 'Alertas falsos'])[i] + ' — ' + n).join('\n'),
                '', source.href
            ] : [
                es ? 'Subtitular 30 vídeos' : 'Legendar 30 vídeos', '',
                es ? 'Comparar dos métodos con seis correcciones adicionales.' : 'Comparar dois métodos com seis correções extras.',
                manual && assisted ? 'Manual · ' + manual + ' min\nIA · ' + assisted + ' min' : '',
                byId('decision').value, source.href
            ];
            fields.forEach((field, i) => field.value = content[i]);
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
