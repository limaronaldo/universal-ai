const filters = document.getElementById('filters');
const controls = Array.from(filters.elements).filter(control => control.name);
const count = document.getElementById('count');
const clearTopic = document.getElementById('clear-topic');

function normalize(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

const topics = [
    ['recomendacao|recomendadores?|sistemas? recomendadores?|sistemas? de recomendacao|sistemas? de recomendacion|recomendacion|recommenders?|recommender systems?|recommendation systems?|recommendation', 'topic_recsys', 'Sistemas de recomendação'],
    ['series temporais|series temporales|time series', 'topic_timeseries', 'Séries temporais'],
    ['mineracao de processos|mineria de procesos|process mining', 'topic_processmining', 'Mineração de processos'],
    ['robotica|robotics', 'topic_robotics', 'Robótica'],
    ['geoinformatica|geoinformatics', 'topic_geoinformatics', 'Geoinformática'],
    ['interpretabilidade|interpretabilidad|interpretable machine learning|interpretability|ia explicavel|ia explicable|explainable ai', 'topic_iml', 'Interpretabilidade'],
    ['aprendizado de maquina|aprendizagem de maquina|aprendizaje automatico|machine learning', 'topic_ml', 'Aprendizado de máquina'],
    ['aprendizado profundo|aprendizagem profunda|aprendizaje profundo|deep learning', 'topic_dl', 'Aprendizado profundo'],
    ['aprendizado por reforco|aprendizagem por reforco|aprendizaje por refuerzo|reinforcement learning', 'topic_rl', 'Aprendizado por reforço'],
    ['visao computacional|vision por computador|vision computacional|computer vision', 'topic_cv', 'Visão computacional'],
    ['processamento de linguagem natural|procesamiento del lenguaje natural|natural language processing|pln|nlp', 'topic_nlp', 'Processamento de linguagem natural'],
    ['busca heuristica|busca em largura|busqueda heuristica|heuristic search|breadth first search|algoritmos de busca|search algorithms', 'topic_search', 'Busca heurística'],
    ['inferencia causal|causal inference', 'topic_causal', 'Inferência causal'],
].map(([alternatives, topic, label]) => [
    new RegExp('\\b(?:' + alternatives.split('|').sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g'),
    topic,
    label
]);

function normalizeTopics(text) {
    return topics.reduce((value, [pattern, topic]) => value.replace(pattern, topic), text.replace(/\s+/g, ' '));
}

const resources = Array.from(document.querySelectorAll('#results > li'), node => ({
    node,
    text: normalize(node.textContent),
    topicText: normalizeTopics(normalize(node.textContent)),
    languages: node.querySelector('.language').textContent.split(', '),
    level: node.querySelector('.level').textContent,
    access: node.querySelector('.access').textContent
}));

function updateResults() {
    const query = normalize(filters.elements.q.value);
    const terms = query.split(/\s+/);
    const topicTerms = normalizeTopics(query).split(/\s+/);
    const { idioma, nivel, acesso } = filters.elements;
    const googleCourse = document.getElementById('google-ml');
    const locale = { Espanhol: 'es-419', Inglês: 'en' }[idioma.value] || 'pt-BR';
    googleCourse.querySelector('h2 a').href = googleCourse.querySelector('[hreflang="' + locale + '"]').href;
    const selection = new URLSearchParams();
    for (const control of controls) {
        if (control.value) selection.set(control.name, control.value);
    }
    let visible = 0;
    for (const resource of resources) {
        const matchesQuery = terms.every(term => resource.text.includes(term))
            || topicTerms.every(term => resource.topicText.includes(term));
        const matches = matchesQuery
            && (!idioma.value || resource.languages.includes(idioma.value))
            && (!nivel.value || resource.level === nivel.value)
            && (!acesso.value || resource.access === acesso.value);
        const link = resource.node.querySelector('.reference a[href*="index.html"]');
        if (link) {
            const destination = new URL(link.href);
            destination.search = selection.toString();
            destination.searchParams.set('ficha', resource.node.id);
            link.href = destination.href;
        }
        resource.node.hidden = !matches;
        if (matches) visible++;
    }
    const activeTopics = topics.filter(([, topic]) => topicTerms.includes(topic))
        .map(([, , label]) => label);
    const resultCount = visible === 0 ? 'Nenhum resultado'
        : visible === 1 ? '1 recurso encontrado' : visible + ' recursos encontrados';
    const topicStatus = activeTopics.length ? ' · ' + activeTopics.join(', ') : '';
    const emptyHint = visible === 0 ? '. Remova um filtro ou tente outro termo.' : '.';
    count.textContent = resultCount + topicStatus + emptyHint;
    clearTopic.hidden = activeTopics.length === 0;
}

function syncFilters() {
    updateResults();
    const url = new URL(location.href);
    for (const control of controls) {
        if (control.value) url.searchParams.set(control.name, control.value);
        else url.searchParams.delete(control.name);
    }
    const selected = document.getElementById(url.hash.slice(1));
    if (selected?.hidden || !controls.some(control => control.value)) url.hash = '';
    if (location.protocol !== 'file:') history.replaceState(null, '', url);
}

const params = new URLSearchParams(location.search);
for (const control of controls) {
    control.value = params.get(control.name) || '';
    if (control.tagName === 'SELECT' && control.selectedIndex < 0) control.selectedIndex = 0;
}
filters.addEventListener('input', syncFilters);
filters.addEventListener('submit', event => { event.preventDefault(); syncFilters(); });
filters.addEventListener('reset', () => requestAnimationFrame(syncFilters));
clearTopic.addEventListener('click', () => {
    const query = filters.elements.q;
    query.value = '';
    query.focus();
    syncFilters();
});
const topicPanel = document.getElementById('topic-panel');
const wideScreen = matchMedia('(min-width: 48rem)');
topicPanel.open = wideScreen.matches;
wideScreen.addEventListener('change', event => { topicPanel.open = event.matches; });

const topicButtons = document.getElementById('topic-buttons');
for (const [, , label] of topics) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
        filters.elements.q.value = label;
        syncFilters();
    });
    topicButtons.append(button);
}

updateResults();
filters.closest('search').hidden = false;
