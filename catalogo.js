const filters = document.getElementById('filters');
const controls = Array.from(filters.elements).filter(control => control.name);
const count = document.getElementById('count');
const clearTopic = document.getElementById('clear-topic');
const topicSelect = filters.elements.tema;

function normalize(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

// [equivalências em pt/es/en, ID interno, rótulo, ID canônico usado no parâmetro tema]
const topics = [
    ['recomendacao|recomendadores?|sistemas? recomendadores?|sistemas? de recomendacao|sistemas? de recomendacion|recomendacion|recommenders?|recommender systems?|recommendation systems?|recommendation', 'topic_recsys', 'Sistemas de recomendação', 'sistemas-de-recomendacao'],
    ['series temporais|series temporales|time series', 'topic_timeseries', 'Séries temporais', 'series-temporais'],
    ['mineracao de processos|mineria de procesos|process mining', 'topic_processmining', 'Mineração de processos', 'mineracao-de-processos'],
    ['robotica|robotics', 'topic_robotics', 'Robótica', 'robotica'],
    ['geoinformatica|geoinformatics', 'topic_geoinformatics', 'Geoinformática', 'geoinformatica'],
    ['interpretabilidade|interpretabilidad|interpretable machine learning|interpretability|ia explicavel|ia explicable|explainable ai', 'topic_iml', 'Interpretabilidade', 'interpretabilidade'],
    ['equidade algoritmica|equidad algoritmica|algorithmic fairness|fairness in machine learning|fairness|fairlearn', 'topic_fairness', 'Equidade algorítmica', 'equidade-algoritmica'],
    ['mlops|ml ops|machine learning operations|aprendizado de maquina em producao|aprendizagem de maquina em producao|machine learning em producao|machine learning in production|aprendizaje automatico en produccion|operaciones de aprendizaje automatico', 'topic_mlops', 'MLOps', 'mlops'],
    ['aprendizado de maquina|aprendizagem de maquina|aprendizaje automatico|machine learning', 'topic_ml', 'Aprendizado de máquina', 'aprendizado-de-maquina'],
    ['aprendizado profundo|aprendizagem profunda|aprendizaje profundo|deep learning', 'topic_dl', 'Aprendizado profundo', 'aprendizado-profundo'],
    ['aprendizado por reforco|aprendizagem por reforco|aprendizaje por refuerzo|reinforcement learning', 'topic_rl', 'Aprendizado por reforço', 'aprendizado-por-reforco'],
    ['visao computacional|vision artificial|vision por computador|vision computacional|computer vision', 'topic_cv', 'Visão computacional', 'visao-computacional'],
    ['processamento de linguagem natural|procesamiento del lenguaje natural|natural language processing|pln|nlp', 'topic_nlp', 'Processamento de linguagem natural', 'processamento-de-linguagem-natural'],
    ['busca heuristica|busca em largura|busqueda heuristica|heuristic search|breadth first search|algoritmos de busca|search algorithms', 'topic_search', 'Busca heurística', 'busca-heuristica'],
    ['inferencia causal|causal inference', 'topic_causal', 'Inferência causal', 'inferencia-causal'],
    ['recuperacao de informacao|recuperacion de informacion|information retrieval', 'topic_ir', 'Recuperação de informação', 'recuperacao-de-informacao'],
    ['modelagem de incerteza|modelado de incertidumbre|uncertainty modell?ing', 'topic_uncertainty', 'Modelagem de incerteza', 'modelagem-de-incerteza'],
    ['reconhecimento (automatico )?de fala|reconhecimento (automatico )?de voz|reconocimiento (automatico )?de voz|reconocimiento (automatico )?de habla|reconocimiento (automatico )?del habla|automatic speech recognition|speech recognition|asr', 'topic_asr', 'Reconhecimento de fala', 'reconhecimento-de-fala'],
    ['otimizacao inteira|programacao (linear )?inteira|optimizacion entera|programacion (lineal )?entera|integer optimi[sz]ation|integer (linear )?programming|mixed[ -]integer (linear )?programming', 'topic_integer', 'Otimização inteira', 'otimizacao-inteira'],
].map(([alternatives, topic, label, slug]) => ({
    pattern: new RegExp('\\b(?:' + alternatives.split('|').sort((a, b) => b.length - a.length).join('|') + ')\\b', 'g'),
    topic, label, slug
}));
const topicBySlug = new Map(topics.map(entry => [entry.slug, entry]));
const topicById = new Map(topics.map(entry => [entry.topic, entry]));

function normalizeTopics(text) {
    return topics.reduce((value, { pattern, topic }) => value.replace(pattern, topic), text.replace(/\s+/g, ' '));
}

// Aceita o ID canônico, o ID interno ou um texto que corresponda inteiro a um único tema
// (rótulo ou equivalência em português, espanhol ou inglês). Devolve null se não houver tema.
function topicFromText(value) {
    let text = normalize(value || '');
    if (!text) return null;
    const direct = topicBySlug.get(text) || topicById.get(text);
    if (direct) return direct;
    text = text.replace(/[-_+]+/g, ' ');
    const terms = normalizeTopics(text).split(' ').filter(Boolean);
    return terms.length === 1 ? topicById.get(terms[0]) || null : null;
}

// Allowlist fixa de perfis de origem. Nenhum outro valor gera link de retorno.
const profiles = new Map([
    ['usuario-de-ia', ['Usuário de IA']],
    ['desenvolvedor-com-ia', ['Desenvolvedor com IA']],
    ['expert-em-ia', ['Expert em IA']],
    ['ia-for-business', ['IA for Business', 'en']]
]);

for (const { slug, label } of topics) topicSelect.add(new Option(label, slug));

const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const resources = Array.from(document.querySelectorAll('#results > li'), node => {
    const text = normalize(Array.from(node.children)
        .filter(child => !child.classList.contains('reference'))
        .map(child => child.textContent).join(' ')).replace(/\s+/g, ' ');
    const resourceTopics = new Set(topics.filter(({ pattern }) =>
        new RegExp(pattern.source).test(text)).map(({ topic }) => topic));
    for (const topic of (node.dataset.topics || '').split(/\s+/).filter(Boolean)) resourceTopics.add(topic);
    const edition = node.dataset.edition || (node.dataset.editionEnd && today > node.dataset.editionEnd ? 'encerrada' : '');
    if (edition === 'encerrada') node.querySelector('.meta').append(' · Edição encerrada');
    return {
        node, text, resourceTopics, edition,
        languages: node.querySelector('.language').textContent.split(', '),
        level: node.querySelector('.level').textContent,
        access: node.querySelector('.access').textContent
    };
});

let profile = '';
let notice = '';
const topicButtons = [];

function updateResults() {
    const query = normalize(filters.elements.q.value);
    const topicTerms = normalizeTopics(query).split(/\s+/).filter(Boolean);
    const topic = topicBySlug.get(topicSelect.value);
    const { idioma, nivel, acesso, edicao } = filters.elements;
    const googleCourse = document.getElementById('google-ml');
    const locale = { Espanhol: 'es-419', Inglês: 'en' }[idioma.value] || 'pt-BR';
    googleCourse.querySelector('h2 a').href = googleCourse.querySelector('[hreflang="' + locale + '"]').href;
    const selection = new URLSearchParams();
    for (const control of controls) {
        if (control.value) selection.set(control.name, control.value);
    }
    if (profile) selection.set('perfil', profile);
    let visible = 0;
    for (const resource of resources) {
        const matchesQuery = topicTerms.every(term => term.startsWith('topic_')
            ? resource.resourceTopics.has(term)
            : resource.text.includes(term));
        const matches = matchesQuery
            && (!topic || resource.resourceTopics.has(topic.topic))
            && (!idioma.value || resource.languages.includes(idioma.value))
            && (!nivel.value || resource.level === nivel.value)
            && (!acesso.value || resource.access === acesso.value)
            && (!edicao.value || resource.edition === edicao.value);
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
    const queryTopics = topics.filter(entry => entry !== topic && topicTerms.includes(entry.topic))
        .map(({ label }) => label);
    const resultCount = visible === 0 ? 'Nenhum resultado'
        : visible === 1 ? '1 recurso encontrado' : visible + ' recursos encontrados';
    const topicStatus = (topic ? ' · Tema: ' + topic.label : '')
        + (queryTopics.length ? ' · Busca: ' + queryTopics.join(', ') : '');
    const emptyHint = visible === 0 ? '. Remova um filtro ou tente outro termo.' : '.';
    count.textContent = resultCount + topicStatus + emptyHint + notice;
    clearTopic.hidden = !topic;
    for (const button of topicButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.topic === topicSelect.value));
    }
}

function stateUrl() {
    const url = new URL(location.href);
    for (const control of controls) {
        if (control.value) url.searchParams.set(control.name, control.value);
        else url.searchParams.delete(control.name);
    }
    if (profile) url.searchParams.set('perfil', profile);
    else url.searchParams.delete('perfil');
    return url;
}

function replaceUrl(url) {
    if (location.protocol !== 'file:' && url.href !== location.href) history.replaceState(null, '', url);
}

function syncFilters() {
    notice = '';
    updateResults();
    const url = stateUrl();
    const selected = document.getElementById(url.hash.slice(1));
    if (selected?.hidden || !controls.some(control => control.value)) url.hash = '';
    replaceUrl(url);
}

const params = new URLSearchParams(location.search);
if (params.get('acesso') === 'Turma encerrada') {
    params.delete('acesso');
    if (!params.has('edicao')) params.set('edicao', 'encerrada');
}
for (const control of controls) {
    control.value = params.get(control.name) || '';
    if (control.tagName === 'SELECT' && control.selectedIndex < 0) control.selectedIndex = 0;
}

// Tema: aceita IDs canônicos e, por compatibilidade, rótulos e equivalências trilíngues.
const rawTopic = params.get('tema');
const initialTopic = topicFromText(rawTopic);
if (rawTopic && !initialTopic) notice = ' O tema indicado no link não foi reconhecido e foi ignorado.';
topicSelect.value = initialTopic ? initialTopic.slug : '';

const requestedProfile = params.get('perfil');
if (profiles.has(requestedProfile)) {
    profile = requestedProfile;
    const [label, lang] = profiles.get(profile);
    const profileReturn = document.getElementById('profile-return');
    const name = document.createElement('span');
    name.textContent = label;
    if (lang) name.lang = lang;
    profileReturn.href = 'index.html#' + profile;
    profileReturn.replaceChildren('← Voltar ao percurso ', name);
}

filters.addEventListener('input', syncFilters);
filters.addEventListener('submit', event => { event.preventDefault(); syncFilters(); });
filters.addEventListener('reset', () => requestAnimationFrame(syncFilters));
clearTopic.addEventListener('click', () => {
    topicSelect.value = '';
    syncFilters();
    topicSelect.focus();
});
const topicPanel = document.getElementById('topic-panel');
const wideScreen = matchMedia('(min-width: 64rem)');
const extraFilters = document.getElementById('extra-filters');
function setPanelLayout(wide) {
    topicPanel.open = wide;
    extraFilters.open = wide || controls.some(control => !['q', 'tema'].includes(control.name) && control.value);
}
setPanelLayout(wideScreen.matches);
wideScreen.addEventListener('change', event => setPanelLayout(event.matches));

const topicGroup = document.getElementById('topic-buttons');
for (const { label, slug } of topics) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.topic = slug;
    button.addEventListener('click', () => {
        topicSelect.value = topicSelect.value === slug ? '' : slug;
        syncFilters();
    });
    topicButtons.push(button);
    topicGroup.append(button);
}

updateResults();
replaceUrl(stateUrl());
filters.closest('search').hidden = false;
