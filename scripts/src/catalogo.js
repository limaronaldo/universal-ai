const filters = document.getElementById('filters');
const controls = Array.from(filters.elements).filter(control => control.name);
const count = document.getElementById('count');
const clearTopic = document.getElementById('clear-topic');
const showCard = document.getElementById('show-card');
const topicSelect = filters.elements.tema;

function normalize(value) {
    return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

// [equivalências em pt/es/en, ID interno, rótulo, ID canônico usado no parâmetro tema]
const topics = [
    ['orquestracao sequencial|sequential orchestration|orquestacion secuencial', 'topic_sequential_orchestration', 'Orquestração sequencial', 'orquestracao-sequencial'],
    ['incendio florestal|incendios florestais|incendio forestal|incendios forestales|wildfires?|forest fires?', 'topic_wildfires', 'Incêndios florestais', 'incendios-florestais'],
    ['recomendacao|recomendadores?|sistemas? recomendadores?|sistemas? de recomendacao|sistemas? de recomendacion|recomendacion|recommenders?|recommender systems?|recommendation systems?|recommendation', 'topic_recsys', 'Sistemas de recomendação', 'sistemas-de-recomendacao'],
    ['series temporais|series temporales|time series', 'topic_timeseries', 'Séries temporais', 'series-temporais'],
    ['mineracao de processos|mineria de procesos|process mining', 'topic_processmining', 'Mineração de processos', 'mineracao-de-processos'],
    ['refatoracao( de codigo)?|refatorar( codigo)?|refactor(ing)?( code)?|code refactoring|refactorizacion( de codigo)?|refactorizar( codigo)?', 'topic_refactoring', 'Refatoração', 'refatoracao'],
    ['automacao de fluxos( de trabalho)?|automacao de workflows?|fluxos? de trabalho|fluxos? automatizados?|workflow automation|automated workflows?|automating workflows?|workflows?|automatizacion de flujos( de trabajo)?|flujos? de trabajo|flujos? automatizados?', 'topic_workflow', 'Automação de fluxos', 'automacao-de-fluxos'],
    ['quantizacao( de modelos)?|cuantizacion( de modelos)?|quanti[sz]ation|model quanti[sz]ation', 'topic_quantization', 'Quantização', 'quantizacao'],
    ['arquivos? de prompts?|ficheiros? de prompts?|archivos? de prompts?|ficheros? de prompts?|prompt files?|prompt[.]md', 'topic_prompt_files', 'Arquivos de prompt', 'arquivos-de-prompt'],
    ['calibracao de probabilidades?|calibracao probabilistica|calibracion de probabilidades?|calibracion probabilistica|probability calibration|probabilistic calibration', 'topic_probability_calibration', 'Calibração de probabilidades', 'calibracao-de-probabilidades'],
    ['governanca de agentes( de ia)?|governanca de ia agentica|gobernanza de agentes( de ia)?|gobernanza de ia agentica|ai agent governance|agent governance|agentic ai governance|governance of ai agents', 'topic_agent_governance', 'Governança de agentes', 'governanca-de-agentes'],
    ['destilacao de conhecimento|destilacion de conocimiento|knowledge distillation', 'topic_distillation', 'Destilação de conhecimento', 'destilacao-de-conhecimento'],
    ['testes? antes da implantacao|testes? pre[ -]implantacao|pruebas? previas? al despliegue|pruebas? antes del despliegue|pruebas? pre[ -]despliegue|pre[ -]?deployment tests?|pre[ -]?deployment testing|testing before deployment', 'topic_predeployment_testing', 'Testes antes da implantação', 'testes-antes-da-implantacao'],
    ['diferenciacao automatica|diferenciacion automatica|derivacao automatica|derivacion automatica|automatic differentiation|auto[ -]?diff', 'topic_autodiff', 'Diferenciação automática', 'diferenciacao-automatica'],
    ['vetorizacao( em lote)?|vectorizacion( por lotes)?|vectori[sz]ation|vmap', 'topic_vectorization', 'Vetorização', 'vetorizacao'],
    ['deteccao de falhas|deteccao de falhas em tempo real|detectar falhas|deteccion de fallos|deteccion de fallas|failure detection|real[ -]time failure detection', 'topic_failure_detection', 'Detecção de falhas', 'deteccao-de-falhas'],
    ['portabilidade de modelos?|portabilidad de modelos?|model portability|portability of models|exportacao de modelos?|exportacion de modelos?|model export|onnx', 'topic_model_portability', 'Portabilidade de modelos', 'portabilidade-de-modelos'],
    ['restricoes? monotonicas?|restricoes? de monotonicidade|restricciones? monotonicas?|restricciones? monotonas?|restricciones? de monotonicidad|monotonic constraints?|monotonicity constraints?', 'topic_monotonic_constraints', 'Restrições monotônicas', 'restricoes-monotonicas'],
    ['processos? gaussianos?|procesos? gaussianos?|gaussian processes|gaussian process|regressao por processos gaussianos|regresion por procesos gaussianos|gaussian process regression', 'topic_gaussian_processes', 'Processos gaussianos', 'processos-gaussianos'],
    ['avaliacao de impacto algoritmico|avaliacoes de impacto algoritmico|avaliacao de impacto de algoritmos|evaluacion de impacto algoritmico|evaluaciones de impacto algoritmico|evaluacion de impacto de algoritmos|algorithmic impact assessments?|algorithm impact assessments?|evaluation d[’\' ]impact algorithmique', 'topic_algorithmic_impact', 'Avaliação de impacto algorítmico', 'avaliacao-de-impacto-algoritmico'],
    ['avaliacao de impactos?|avaliacoes de impactos?|evaluacion de impactos?|evaluaciones de impactos?|impact assessments?|ai impact assessments?|avaliacao de impacto de ia|evaluacion de impacto de ia', 'topic_impact_assessment', 'Avaliação de impacto', 'avaliacao-de-impacto'],
    ['gradientes? integrados?|integrated gradients?', 'topic_integrated_gradients', 'Gradientes integrados', 'gradientes-integrados'],
    ['poda de modelos?( neurais)?|poda de modelos?( neuronales)?|poda de redes neurais|poda de redes neuronales|model pruning|neural network pruning|pruning|poda', 'topic_model_pruning', 'Poda de modelos', 'poda-de-modelos'],
    ['interacao humano[ -–—]+ia|interacao entre humanos e ia|interaccion humano[ -–—]+ia|interaccion entre humanos e ia|interaccion entre humanos y la ia|human[ -–—]+ai interaction', 'topic_human_ai_interaction', 'Interação humano–IA', 'interacao-humano-ia'],
    ['vazamento de dados|fuga de dados|fuga de datos|filtracion de datos|data leakage|data leak(age)? in machine learning|train[ -]test leakage|target leakage', 'topic_data_leakage', 'Vazamento de dados', 'vazamento-de-dados'],
    ['transparencia algoritmica|transparencia de algoritmos|algorithmic transparency|algorithm transparency|transparency of algorithms|algorithmic transparency recording standard|atrs', 'topic_algorithmic_transparency', 'Transparência algorítmica', 'transparencia-algoritmica'],
    ['modelos? ocultos? de markov|modelos? de markov ocultos?|hidden markov models?|hmms?|viterbi', 'topic_hidden_markov_models', 'Modelos ocultos de Markov', 'modelos-ocultos-de-markov'],
    ['contratacao de ia|contratacao de inteligencia artificial|aquisicao de ia|compras? de ia|contratacion de ia|contratacion de inteligencia artificial|adquisicion de ia|compras? de inteligencia artificial|ai procurement|procurement of ai|artificial intelligence procurement', 'topic_ai_procurement', 'Contratação de IA', 'contratacao-de-ia'],
    ['textos? alternativos? de imagens?|textos? alternativos? de imagenes|textos? alternativos?|alt[ -]text|alternative text|image descriptions? for screen readers', 'topic_alt_text', 'Texto alternativo', 'texto-alternativo'],
    ['deteccao de anomalias?|deteccao de valores atipicos|deteccion de anomalias?|deteccion de valores atipicos|anomaly detection|outlier detection|novelty detection', 'topic_anomaly_detection', 'Detecção de anomalias', 'deteccao-de-anomalias'],
    ['testes? de mutacao|pruebas? de mutacion|mutation testing|mutation tests?', 'topic_mutation_testing', 'Testes de mutação', 'testes-de-mutacao'],
    ['reducao de dimensionalidade|reducao de dimensao|reduccion de dimensionalidad|reduccion de dimensiones|dimensionality reduction|dimension reduction', 'topic_dimensionality_reduction', 'Redução de dimensionalidade', 'reducao-de-dimensionalidade'],
    ['modelos? de misturas? gaussianas?|modelos? de mistura de gaussianas?|misturas? gaussianas?|misturas? de gaussianas?|modelos? de mezclas? gaussianas?|mezclas? gaussianas?|mezclas? de gaussianas?|gaussian mixture models?|gaussian mixtures?|gmms?', 'topic_gaussian_mixtures', 'Misturas gaussianas', 'misturas-gaussianas'],
    ['otimizacao bayesiana|optimizacion bayesiana|bayesian optimi[sz]ation', 'topic_bayesian_optimization', 'Otimização bayesiana', 'otimizacao-bayesiana'],
    ['calibracao de confianca|calibracao da confianca|calibracion de confianza|calibracion de la confianza|confidence calibration', 'topic_confidence_calibration', 'Calibração de confiança', 'calibracao-de-confianca'],
    ['avaliacao de prompts?|evaluacion de prompts?|prompt evaluations?|evaluating prompts?|evaluation of prompts?', 'topic_prompt_evaluation', 'Avaliação de prompts', 'avaliacao-de-prompts'],
    ['ia agentica|inteligencia artificial agentica|agentic ai|agentic artificial intelligence', 'topic_agentic_ai', 'IA agêntica', 'ia-agentica'],
    ['saidas? estruturadas?|salidas? estructuradas?|structured outputs?', 'topic_structured_outputs', 'Saídas estruturadas', 'saidas-estruturadas'],
    ['avaliacao de fornecedores|avaliacao de fornecedor|evaluacion de proveedores|evaluacion de proveedor|vendor assessments?|supplier assessments?|vendor evaluations?|supplier evaluations?', 'topic_vendor_assessment', 'Avaliação de fornecedores', 'avaliacao-de-fornecedores'],
    ['importancia por permutacao|importancia por permutacion|permutation importance|permutation feature importance', 'topic_permutation_importance', 'Importância por permutação', 'importancia-por-permutacao'],
    ['geracao de documentacao|gerar documentacao|generacion de documentacion|generar documentacion|documentation generation|generate documentation|generating documentation', 'topic_documentation_generation', 'Geração de documentação', 'geracao-de-documentacao'],
    ['verificacao de fontes?|verificar fontes?|checagem de fontes?|source verification|verifying sources?|verify sources?|verificacion de fuentes?|verificar fuentes?', 'topic_source_verification', 'Verificação de fontes', 'verificacao-de-fontes'],
    ['revisao de codigo|revisar codigo|code reviews?|reviewing code|revision de codigo', 'topic_code_review', 'Revisão de código', 'revisao-de-codigo'],
    ['testes? unitarios?|testes? de unidade|unit tests?|unit testing|pruebas? unitarias?|pruebas? de unidad', 'topic_unit_testing', 'Testes unitários', 'testes-unitarios'],
    ['retorno sobre (o )?investimento|retorno do investimento|return on investment|retorno de (la )?inversion|retorno sobre (la )?inversion|roi', 'topic_roi', 'Retorno sobre o investimento (ROI)', 'retorno-sobre-o-investimento'],
    ['engenharia de prompts?|prompt engineering|ingenieria de prompts?', 'topic_prompt_engineering', 'Engenharia de prompts', 'engenharia-de-prompts'],
    ['manutencao preditiva|predictive maintenance|mantenimiento predictivo', 'topic_predictive_maintenance', 'Manutenção preditiva', 'manutencao-preditiva'],
    ['maquinas? de vetores de suporte|maquinas? de vetor de suporte|support vector machines?|maquinas? de vectores de soporte|maquinas? de soporte vectorial|svms?', 'topic_svm', 'Máquinas de vetores de suporte (SVM)', 'maquinas-de-vetores-de-suporte'],
    ['previsao de demanda|previsao da demanda|demand forecasting|demand forecasts?|prevision de (la )?demanda|pronostico de (la )?demanda', 'topic_demand_forecasting', 'Previsão de demanda', 'previsao-de-demanda'],
    ['codificadores automaticos|codificador automatico|autoencoders?|auto-encoders?|autocodificadores|autocodificador', 'topic_autoencoders', 'Autoencoders', 'autoencoders'],
    ['governanca de ia|governanca da ia|governanca de inteligencia artificial|ai governance|artificial intelligence governance|governance of ai|gobernanza de ia|gobernanza de la ia|gobernanza de inteligencia artificial', 'topic_ai_governance', 'Governança de IA', 'governanca-de-ia'],
    ['depuracao de codigo|depurar codigo|code debugging|debugging code|debug code|depuracion de codigo', 'topic_code_debugging', 'Depuração de código', 'depuracao-de-codigo'],
    ['taxas? de aprendizado|taxas? de aprendizagem|learning rates?|tasas? de aprendizaje', 'topic_learning_rate', 'Taxa de aprendizado', 'taxa-de-aprendizado'],
    ['ia na agricultura|ia en (la )?agricultura|ai in agriculture|ai for agriculture|agricultura|agriculture|cultivos?|crops?', 'topic_agriculture', 'IA na agricultura', 'ia-na-agricultura'],
    ['pequenas e medias empresas|pequenas empresas|pequenos? negocios?|pmes?|small and medium[ -]sized enterprises|small and medium enterprises|small business(es)?|smes?|pequenas y medianas empresas|pymes?', 'topic_sme', 'Pequenas e médias empresas (PMEs)', 'pequenas-e-medias-empresas'],
    ['otimizacao de desempenho|otimizacao do desempenho|otimizacao de performance|performance optimi[sz]ation|optimizacion del rendimiento|optimizacion de rendimiento', 'topic_performance_optimization', 'Otimização de desempenho', 'otimizacao-de-desempenho'],
    ['produtividade com ia|produtividade com inteligencia artificial|ai productivity|productivity with ai|productividad con ia|productividad con inteligencia artificial', 'topic_ai_productivity', 'Produtividade com IA', 'produtividade-com-ia'],
    ['desativacao de sistemas? de ia|desativacao de ia|desligamento de sistemas? de ia|desactivacion de sistemas? de ia|desactivacion de ia|retirada de sistemas? de ia|ai decommissioning|ai system decommissioning|decommissioning ai systems?|decommissioning of ai systems?', 'topic_ai_decommissioning', 'Desativação de IA', 'desativacao-de-ia'],
    ['robotica|robotics', 'topic_robotics', 'Robótica', 'robotica'],
    ['geoinformatica|geoinformatics', 'topic_geoinformatics', 'Geoinformática', 'geoinformatica'],
    ['interpretabilidade mecanicista|interpretabilidad mecanicista|mechanistic interpretability', 'topic_mech_interp', 'Interpretabilidade mecanicista', 'interpretabilidade-mecanicista'],
    ['supervisao humana|revisao humana|aprovacao humana|supervision humana|revision humana|aprobacion humana|human oversight|human review|human approval|human[ -]in[ -]the[ -]loop', 'topic_human_oversight', 'Supervisão humana', 'supervisao-humana'],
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
    return topics.reduce((value, { pattern, topic }) => value.replace(pattern, topic), text.replace(/\s+/g, ' '))
        .replace(/\b(topic_\w+) \(\1\)/g, '$1');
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
    ['usuario-de-ia', ['Usuário de IA', 'ia-para-iniciantes']],
    ['desenvolvedor-com-ia', ['Desenvolvedor com IA', 'programacao-com-ia']],
    ['expert-em-ia', ['Expert em IA', 'especialista-em-ia']],
    ['ia-for-business', ['IA for Business', 'ia-para-negocios', 'en']]
]);

const topicsByName = [...topics].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
for (const { slug, label } of topicsByName) topicSelect.add(new Option(label, slug));
for (const [slug, [label]] of profiles) filters.elements.percurso.add(new Option(label, slug));

// Algumas fontes aparecem em fichas com a sigla ou o nome de uma unidade.
const institutions = new Map();
function institutionKey(name) {
    let label = name.split(' · ')[0];
    if (/^Massachusetts Institute of Technology$/.test(label)) label = 'MIT';
    if (/^University of Oxford\b/.test(label)) label = 'Oxford';
    if (/^Carnegie Mellon\b/.test(label)) label = 'Carnegie Mellon';
    const slug = normalize(label).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (slug) institutions.set(slug, label);
    return slug;
}

// As trilhas reúnem leituras de apoio além das seleções breves de cada guia.
const readingLists = {
    'machine-learning': new Set([
        'enap-ml', 'sklearn-vazamento-dados', 'sklearn-calibracao-multiclasse', 'sklearn-restricoes-monotonicas',
        'sklearn-importancia-permutacao', 'icmc-usp-svm', 'google-teachable-machine'
    ]),
    'modelos-de-linguagem': new Set([
        'enap-pln', 'usp-pln', 'brasileiras-pln-semantica', 'cs224n', 'seminario-cs224u', 'seminario-cs25',
        'cs336', 'cmu-11711', 'india-nptel', 'huggingface-transformers', 'arena-transformerlens',
        'avaliar-llms', 'cwi-fluxos-agentes', 'd2l-nadaraya-watson'
    ]),
    'agentes-de-ia': new Set([
        'anthropic-agentes-eficazes', 'berkeley-agents-2024', 'cal-cs294', 'openai-avaliacao-fluxos',
        'imda-governanca-agentes', 'pai-deteccao-falhas-agentes', 'cwi-fluxos-agentes', 'canada-ia-agentica',
        'vscode-depuracao-agentes', 'microsoft-ollama', 'microsoft-orquestracao-sequencial', 'microsoft-priorizar-agentes'
    ]),
    'automacao-com-ia': new Set([
        'google-pair-planilhas', 'governo-digital-matriz-raci', 'openai-avaliacao-fluxos',
        'anthropic-agentes-eficazes', 'cwi-fluxos-agentes', 'microsoft-orquestracao-sequencial',
        'ibm-cliente-zero', 'microsoft-priorizar-agentes', 'imda-governanca-agentes', 'github-copilot-cli-programatico'
    ])
};

function matchesGuide(resource, slug) {
    if (slug === 'cursos-de-ia-em-portugues') return resource.languages.includes('Português');
    if (slug === 'machine-learning' && resource.resourceTopics.has('topic_ml')) return true;
    return readingLists[slug]?.has(resource.node.id);
}

// Os códigos também podem vir separados por espaços, pontos ou hífens.
function words(text) {
    return text
        .replace(/\bcs[ .-]?50[ .-]?(ai|p|x)\b/g, 'cs50$1')
        .replace(/\b(cs|cpsc|cos|ai)[ .-]?(\d+[a-z]?)\b/g, '$1$2')
        .replace(/\b(6|10|11|15)[ .-](s?\d{3,4})\b/g, '$1$2')
        .replace(/\b(artificial intelligence|inteligencia artificial|ai)\b/g, 'ia')
        .replace(/\bchat gpt\b/g, 'chatgpt')
        .replace(/\b(llms?|large language models?|modelos? de (linguagem|lenguaje))\b/g, 'llm')
        .replace(/\b(neural networks?|redes neuronales|red neuronal|redes neurais|rede neural)\b/g, 'rede neural')
        .match(/[\p{L}\p{N}_]+/gu)?.map(word => {
            if (word.includes('_') || /\d/.test(word)) return word;
            if (/^(beginners?|principiantes?|iniciantes?)$/.test(word)) return 'iniciante';
            if (/^(gratis|gratuit[oa]s?|free)$/.test(word)) return 'gratuito';
            if (/^(courses?|cursos?)$/.test(word)) return 'curso';
            if (/^agente?s?$/.test(word)) return 'agente';
            if (/^(portugues|portuguese|portuguesa)$/.test(word)) return 'portugues';
            if (/^(certificados?|certificates?)$/.test(word)) return 'certificado';
            if (word === 'neurais') return 'neural';
            return word.length > 4 ? word.replace(/([aeiou])s$/, '$1') : word;
        }) || [];
}

const connectors = new Set('a o e em de da do das dos para com no na en el la los las del for the of in with'.split(' '));
// Os nomes dos percursos e os objetivos da página inicial são buscas válidas.
const objectives = new Map([
    ['programar com ia', 'desenvolvedor-com-ia'], ['programacao com ia', 'desenvolvedor-com-ia'],
    ['usar ia no dia a dia', 'usuario-de-ia'], ['ia no dia a dia', 'usuario-de-ia'],
    ['estudar modelos', 'expert-em-ia'], ['especialista em ia', 'expert-em-ia'],
    ['ia para negocios', 'ia-for-business'], ['ia nos negocios', 'ia-for-business'],
    ...[...profiles].map(([slug, [label]]) => [normalize(label), slug])
]);
const projectPattern = /\b(?:(?:projetos?|proyectos?)(?: (?:final|finais|finales|praticos?))?|(?:final )?projects?)\b/i;
function queryTerms(value) {
    const query = normalize(value).replace(/\s+/g, ' ');
    const projects = projectPattern.test(query);
    const subject = projects ? query.replace(projectPattern, '').trim().replace(/^(?:de|para) /, '') : query;
    const scope = projects ? ['projeto_final'] : [];
    if (objectives.has(subject)) return [...scope, 'percurso:' + objectives.get(subject)];
    if (['automacao com ia', 'automatizar fluxos'].includes(subject)) return [...scope, 'guia:automacao-com-ia'];
    const tokens = [...scope, ...words(normalizeTopics(subject))];
    const terms = new Set(tokens.filter(word => !connectors.has(word)));
    if (!terms.size && value.trim()) return tokens.length ? tokens : [value.trim()];
    // Em pedidos por nível ou acesso, IA é o contexto do catálogo inteiro.
    if (terms.has('certificado') && terms.has('gratuito')) {
        terms.delete('certificado');
        terms.delete('gratuito');
        terms.delete('curso');
        terms.add('certificado_gratuito');
    } else if (terms.has('curso') && terms.has('gratuito')) {
        terms.delete('curso');
        terms.delete('gratuito');
        terms.add('curso_gratuito');
    }
    if (['iniciante', 'intermediario', 'avancado', 'curso_gratuito', 'certificado_gratuito', 'gratuito', 'agente', 'portugues', 'mit', 'projeto_final'].some(term => terms.has(term))) {
        terms.delete('ia');
    }
    return [...terms];
}

const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
const resources = Array.from(document.querySelectorAll('#results > li'), node => {
    const text = normalize(Array.from(node.children)
        .filter(child => !child.matches('.reference, .study-next, .study-actions, .conditions, .practice-needs'))
        .map(child => child.textContent).join(' ')).replace(/\s+/g, ' ');
    const resourceTopics = new Set(topics.filter(({ pattern }) =>
        new RegExp(pattern.source).test(text)).map(({ topic }) => topic));
    for (const topic of (node.dataset.topics || '').split(/\s+/).filter(Boolean)) resourceTopics.add(topic);
    const edition = node.dataset.edition || (node.dataset.editionEnd && today > node.dataset.editionEnd ? 'encerrada' : '');
    if (edition === 'encerrada' && !node.querySelector('.edition-state')) node.querySelector('.meta')?.append(' · Edição encerrada');
    // Campos ausentes viram texto vazio: uma ficha incompleta não interrompe os filtros.
    const field = selector => node.querySelector(selector)?.textContent.trim() || '';
    const heading = normalize(field('h2') + ' ' + field('.institution'));
    const institution = institutionKey(field('.institution'));
    const keywords = new Set(words(text));
    const prominent = new Set([...words(heading), ...words(normalizeTopics(heading))]);
    const project = node.querySelector('.study-finish');
    const description = project ? normalize(field('.project-name') + ' ' + project.textContent) : '';
    const projectTerms = project && new Set([...words(description), ...words(normalizeTopics(description))]);
    const languages = field('.language').split(/,\s*/);
    // Uma descrição pode citar uma tradução que o próprio material não oferece.
    for (const language of ['portugues', 'ingles', 'espanhol', 'frances']) {
        if (!languages.some(name => normalize(name) === language)) {
            keywords.delete(language);
            prominent.delete(language);
        }
    }
    if (readingLists['agentes-de-ia'].has(node.id)) keywords.add('agente');
    if (readingLists['modelos-de-linguagem'].has(node.id)) keywords.add('llm');
    if (node.id === 'harvard-ai') prominent.add('cs50ai');
    if (node.id === 'harvard-python') prominent.add('cs50p');
    for (const level of ['iniciante', 'intermediario', 'avancado']) keywords.delete(level);
    keywords.add(normalize(field('.level')));
    if (field('.access') === 'Curso gratuito') keywords.add('curso_gratuito');
    if (/\bcertificado gratuito\b/.test(text)) keywords.add('certificado_gratuito');
    if (['Curso gratuito', 'Materiais abertos', 'Auditoria gratuita'].includes(field('.access'))) {
        keywords.add('gratuito');
    } else {
        keywords.delete('gratuito');
        prominent.delete('gratuito');
    }
    const flags = new Set((node.dataset.conditions || '').split(' '));
    const checks=(window.linkHistory||[]).filter(r=>r.values[node.id]);
    const latest=checks.at(-1);
    const accessible=latest&&['ok','notice'].includes(latest.values[node.id]);
    const unstable=checks.length>=2&&checks.slice(-2).every(r=>['warning','error'].includes(r.values[node.id]));
    const availability=new Set();
    if(unstable) availability.add('instavel');
    if(node.dataset.alternative) availability.add('alternativa');
    if(accessible&&Math.abs(Date.now()-Date.parse(latest.utc))<=30*86400000) availability.add('recente');
    const coverage=field('.access')==='Curso gratuito'&&node.dataset.formato.includes('Curso')&&!node.dataset.edition?'curso':
        field('.access')==='Materiais abertos'?'materiais':'';
    const content=new Set();
    if(project) content.add('projeto');
    if(/exercício/i.test(node.dataset.formato)||/exercicios? com solucoes/.test(text)) content.add('exercicio');
    if(/\bvideos?\b/.test(text)||node.querySelector('a[href*="youtube.com"]')) content.add('video');
    const history=document.createElement('details');
    history.className='source-history';
    const label=document.createElement('summary');
    label.textContent=(latest?.values[node.id]==='blocked'?'Verificação limitada':
        field('.access')==='Restrito ou seletivo'?'Acesso condicionado':
        accessible?'Fonte respondeu':unstable?'Consulta instável':'Acesso a conferir')+
        (node.dataset.alternative?' · alternativa disponível':'')+' · histórico';
    history.append(label);
    for(const check of [...checks].reverse()){
        const line=document.createElement('p');
        line.textContent=new Date(check.utc).toLocaleString('pt-BR')+' · '+({ok:'respondeu',notice:'redirecionamento',blocked:'verificação limitada',reviewed:'revisão manual',warning:'consulta inconclusiva',error:'erro'}[check.values[node.id]]||'sem confirmação');
        history.append(line);
    }
    node.append(history);
    const facts = document.createElement('p');
    facts.className = 'resource-facts';
    const practice = [
        flags.has('codigo') && 'sem programação',
        flags.has('instalacao') && 'sem instalação',
        node.dataset.execution
    ].filter(Boolean);
    facts.textContent = [
        node.dataset.formato.split('|').join(' · '),
        'Região da fonte — ' + node.dataset.regiao,
        'Acesso inicial — ' + (flags.has('conta') ? 'sem cadastro' : 'consulte a ficha e a fonte'),
        'Prática — ' + (practice.join(' · ') || 'requisitos não classificados')
    ].join(' • ');
    node.querySelector('.study-next').append(facts);
    // Sessões sugeridas são diferentes da duração declarada pela fonte.
    const sessions = new Set();
    if (node.dataset.quick) sessions.add('15min');
    if (project) sessions.add('1h');
    const duration = node.querySelector('time.workload')?.dateTime.match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/);
    const minutes = duration ? Number(duration[1] || 0) * 60 + Number(duration[2] || 0) : 0;
    if (minutes && minutes <= 360) sessions.add('fim-de-semana');
    if (minutes > 360 && minutes < 1200) sessions.add('intermediaria');
    if (minutes >= 1200 || Number(node.dataset.minHours) >= 20) sessions.add('formacao');
    if (!minutes && !node.dataset.minHours) sessions.add('sem-total');
    return {
        availability,coverage,content,sessions, node, text, keywords, prominent, resourceTopics, edition, failed: [],
        institution, tracks: (node.dataset.percursos || '').split(/\s+/),
        languages, project, projectTerms,
        level: field('.level'),
        access: field('.access')
    };
});
const resourceById = new Map(resources.filter(({ node }) => node.id).map(resource => [resource.node.id, resource]));
for (const [slug, label] of [...institutions].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))) {
    filters.elements.instituicao.add(new Option(label, slug));
}

// Ficha indicada no fragmento do URL. Aceita o ID literal ou percent-encoded (#google%2Dml).
// Fragmentos malformados (#%E0%A4) ou que não são fichas (#catalogo) devolvem null e
// continuam intactos no URL.
function cardFromHash() {
    const raw = location.hash.slice(1);
    if (!raw) return null;
    if (resourceById.has(raw)) return resourceById.get(raw);
    try {
        return resourceById.get(decodeURIComponent(raw)) || null;
    } catch (error) {
        return null;
    }
}

// Só fichas com destinos explícitos por idioma mudam o link do título.
// O título preserva o idioma original e volta ao endereço padrão ao limpar o filtro.
const languageCodes = { Português: 'pt', Inglês: 'en', Espanhol: 'es', Francês: 'fr' };
const localizedTitles = [];
for (const { node } of resources) {
    const title = node.querySelector('h2 a[href]');
    const variants = [...node.querySelectorAll('p a[hreflang][href]:not([data-complemento])')];
    if (title && variants.length) localizedTitles.push({
        title, variants, href: title.getAttribute('href'), hreflang: title.getAttribute('hreflang')
    });
}

function updateCourseLinks(language) {
    for (const { title, variants, href, hreflang } of localizedTitles) {
        const variant = variants.find(link =>
            link.hreflang.toLowerCase().split('-')[0] === languageCodes[language] && link.getAttribute('href').trim());
        const locale = variant ? variant.hreflang : hreflang;
        title.setAttribute('href', variant ? variant.getAttribute('href') : href);
        if (locale) title.hreflang = locale;
        else title.removeAttribute('hreflang');
    }
}

const filterLabels = {
    instituicao: 'instituição', percurso: 'percurso', guia: 'trilha',
    atividade:'conteúdo', escopo:'cobertura', fonte:'disponibilidade', regiao: 'região', formato: 'formato', conta: 'cadastro', instalacao: 'instalação',
    codigo: 'programação', certificado: 'certificação', tempo: 'tempo disponível', q: 'busca', tema: 'tema', idioma: 'idioma', nivel: 'nível', acesso: 'tipo de acesso', edicao: 'estado da edição'
};
const listFormat = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat('pt-BR', { type: 'conjunction' }) : null;

function filterState() {
    const { q, idioma, nivel, acesso, edicao } = filters.elements;
    return {
        instituicao: filters.elements.instituicao.value,
        percurso: filters.elements.percurso.value,
        guia: filters.elements.guia.value,
        topicTerms: queryTerms(q.value),
        topic: topicBySlug.get(topicSelect.value),
        ...Object.fromEntries(['atividade','escopo','fonte','regiao','formato','conta','instalacao','codigo','certificado'].map(k => [k, filters.elements[k].value])),
        tempo: filters.elements.tempo.value, idioma: idioma.value, nivel: nivel.value, acesso: acesso.value, edicao: edicao.value
    };
}

// Nomes dos controles cujo valor atual oculta o recurso (lista vazia: o recurso aparece).
function mismatches(resource, state) {
    const failed = [];
    const matchesQuery = state.topicTerms.every(term => {
        if (term === 'projeto_final') return !!resource.project;
        if (state.topicTerms.includes('projeto_final') && resource.projectTerms?.has(term)) return true;
        if (term.startsWith('topic_')) return resource.resourceTopics.has(term);
        if (term.startsWith('percurso:')) return resource.tracks.includes(term.slice(9));
        if (term.startsWith('guia:')) return matchesGuide(resource, term.slice(5));
        return resource.prominent.has(term) || resource.keywords.has(term);
    });
    if (!matchesQuery) failed.push('q');
    if (state.topic && !resource.resourceTopics.has(state.topic.topic)) failed.push('tema');
    if (state.idioma && !resource.languages.includes(state.idioma)) failed.push('idioma');
    const data = resource.node.dataset;
    if(state.fonte&&!resource.availability.has(state.fonte)) failed.push('fonte');
    if(state.atividade&&!resource.content.has(state.atividade)) failed.push('atividade');
    if(state.escopo&&resource.coverage!==state.escopo) failed.push('escopo');
    if (state.regiao && state.regiao !== data.regiao) failed.push('regiao');
    if (state.formato && !(data.formato || '').split('|').includes(state.formato)) failed.push('formato');
    for (const key of ['conta','instalacao','codigo','certificado']) {
        if (state[key] && !(data.conditions || '').split(' ').includes(key)) failed.push(key);
    }
    if (state.tempo && !resource.sessions.has(state.tempo)) failed.push('tempo');
    if (state.nivel && resource.level !== state.nivel) failed.push('nivel');
    if (state.acesso && resource.access !== state.acesso) failed.push('acesso');
    if (state.edicao === 'ocultar-encerradas' ? resource.edition === 'encerrada'
        : state.edicao && resource.edition !== state.edicao) failed.push('edicao');
    if (state.instituicao && resource.institution !== state.instituicao) failed.push('instituicao');
    if (state.percurso && !resource.tracks.includes(state.percurso)) failed.push('percurso');
    if (state.guia && !matchesGuide(resource, state.guia)) failed.push('guia');
    return failed;
}

// Texto de status para a ficha do fragmento que ficou fora dos filtros. O título mantém o lang do original.
function hiddenCardNotice(resource) {
    const heading = resource.node.querySelector('h2');
    const title = document.createElement('span');
    title.textContent = heading?.textContent.trim() || resource.node.id;
    const lang = heading?.querySelector('[lang]')?.getAttribute('lang') || heading?.getAttribute('lang');
    if (lang) title.lang = lang;
    const names = resource.failed.map(name => filterLabels[name] || name);
    const list = listFormat ? listFormat.format(names) : names.join(', ');
    return [' A ficha “', title, '” está oculta ' + (names.length === 1 ? 'pelo filtro de ' : 'pelos filtros de ') + list + '.'];
}

let profile = '';
let notice = '';
const topicButtons = [];

const results = document.getElementById('results');
let orderedResources = resources;
function orderResults(terms) {
    // Empates preservam a ordem editorial, inclusive após outras buscas.
    const scores = new Map(resources.map(resource => [
        resource, terms.filter(term => resource.prominent.has(term)).length
    ]));
    const ordered = terms.length ? [...resources].sort((a, b) => scores.get(b) - scores.get(a)) : resources;
    if (ordered.some((resource, index) => resource !== orderedResources[index])) {
        results.append(...ordered.map(resource => resource.node));
    }
    orderedResources = ordered;
}

const sessionAdvice = document.createElement('p');
sessionAdvice.className = 'session-advice';
count.closest('.result-summary').after(sessionAdvice);
const advice = {
    '15min': 'Práticas sugeridas de 15 minutos. O tempo é uma estimativa para a tarefa descrita, sem contar o curso completo.',
    '1h': 'Use a primeira hora para preparar os dados e testar uma parte da proposta em “Projeto final”. Concluir o projeto pode levar mais tempo.',
    'fim-de-semana': 'Cursos com carga total informada de até 6 horas. Confira as condições de inscrição na ficha.',
    intermediaria: 'Cursos com duração informada acima de 6 horas e abaixo de 20 horas.',
    'sem-total': 'Sem carga total ou limite mínimo registrado. Algumas fichas indicam apenas o tempo de leitura.',
    formacao: 'Cursos com pelo menos 20 horas de estudo, incluindo programas de várias semanas.'
};
const suggestions = document.createElement('div');
suggestions.id = 'search-suggestions';
count.closest('.result-summary').after(suggestions);
function suggestSearches(state, visible) {
    suggestions.hidden = true;
    suggestions.replaceChildren();
    if (visible) return;
    // Uma ficha reaparece ao retirar um único critério se só falhou nele.
    const recovered = new Map();
    for (const { failed } of resources) {
        if (failed.length === 1) recovered.set(failed[0], (recovered.get(failed[0]) || 0) + 1);
    }
    for (const [name, total] of [...recovered].sort((a, b) => b[1] - a[1])) {
        const control = filters.elements[name];
        const label = control.selectedOptions?.[0]?.textContent || control.value;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Remover ' + label + ' · ' + total + (total === 1 ? ' resultado' : ' resultados');
        button.addEventListener('click', () => {
            control.value = '';
            syncFilters();
            count.tabIndex = -1;
            count.focus();
        });
        suggestions.append(button);
    }
    const canKeepQuery = state.topicTerms.length && resources.some(r => !r.failed.includes('q'));
    if (canKeepQuery && controls.filter(c => c.name !== 'q' && c.value).length > 1) {
        const keep = document.createElement('button');
        keep.type = 'button';
        keep.textContent = 'Limpar filtros e manter a busca';
        keep.addEventListener('click', () => {
            for (const control of controls) if (control.name !== 'q') control.value = '';
            syncFilters();
            count.tabIndex = -1;
            count.focus();
        });
        suggestions.append(keep);
    }
    if (suggestions.childElementCount) {
        suggestions.hidden = false;
        return;
    }
    if (!state.topicTerms.length) return;
    const candidates = resources.filter(resource => resource.failed.every(name => name === 'q'));
    if (!candidates.length) return;
    const examples = ['Python', 'Iniciantes', 'MIT', 'Machine learning', 'Ética', 'Robótica'];
    const institution = candidates[0].node.querySelector('.institution')?.textContent.split(' · ')[0];
    if (institution) examples.push(institution);
    for (const example of new Set(examples)) {
        const alternative = { ...state, topicTerms: queryTerms(example) };
        if (!candidates.some(resource => !mismatches(resource, alternative).length)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = example;
        button.addEventListener('click', () => {
            filters.elements.q.value = example;
            syncFilters();
            filters.elements.q.focus();
        });
        suggestions.append(button);
        if (suggestions.childElementCount === 3) break;
    }
    if (suggestions.childElementCount) {
        suggestions.prepend('Tente buscar por ');
        suggestions.hidden = false;
    }
}

// O HTML completo continua legível sem JS. Um fragmento pode abrir qualquer lote.
const batchSize = 12;
const pagination = document.getElementById('pagination');
const more = document.getElementById('more-results');
const all = document.getElementById('all-results');
const refine = document.getElementById('refine');
const activeFilters = document.getElementById('active-filters');
let matches = [];
let limit = batchSize;

function showBatch(requested, moveFocus = false) {
    const firstNew = matches[limit];
    limit = Math.max(requested, matches.indexOf(cardFromHash()) + 1);
    matches.forEach(({ node }, i) => { node.hidden = i >= limit; });
    const remaining = matches.length - limit;
    pagination.hidden = remaining <= 0;
    if (remaining > 0) {
        more.textContent = 'Mostrar mais ' + Math.min(batchSize, remaining);
        all.hidden = remaining <= batchSize;
        document.getElementById('page-status').textContent = limit + ' de ' + matches.length + ' materiais';
    }
    if (moveFocus && firstNew) focusCard(firstNew);
}

function focusCard(card) {
    const title = card.node.querySelector('h2 a');
    if (!title) card.node.tabIndex = -1;
    (title || card.node).focus({ preventScroll: true });
    card.node.scrollIntoView({ block: 'start' });
}

more.addEventListener('click', () => showBatch(limit + batchSize, true));
all.addEventListener('click', () => showBatch(matches.length, true));
refine.addEventListener('click', () => {
    extraFilters.open = true;
    filters.elements.q.focus({ preventScroll: true });
    filters.closest('search').scrollIntoView({ block: 'start' });
});

function showActiveFilters() {
    activeFilters.replaceChildren();
    for (const control of controls) {
        if (!control.value || ['q', 'tema'].includes(control.name)) continue;
        const label = control.selectedOptions[0].textContent;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label + ' ×';
        button.setAttribute('aria-label', 'Remover filtro de ' + filterLabels[control.name] + ' · ' + label);
        button.addEventListener('click', () => {
            control.value = '';
            syncFilters();
            (activeFilters.firstElementChild || refine).focus();
        });
        activeFilters.append(button);
    }
    activeFilters.hidden = !activeFilters.childElementCount;
}

// Além dos atalhos de cada ficha, ofereça o guia para quem chegou pela busca.
const guideReturn = document.querySelector('.guide-return');
const guideShortcut = document.getElementById('profile-return');
const schools = new Set(['harvard', 'mit', 'oxford', 'stanford']);
const guideAliases = new Map([
    ['aprendizado de maquina', 'machine-learning'], ['llm', 'modelos-de-linguagem'],
    ['agentes', 'agentes-de-ia'], ['ia em portugues', 'cursos-de-ia-em-portugues']
]);
function showContext(state) {
    const query = normalize(filters.elements.q.value);
    const key = query.replace(/\s+/g, '-');
    const track = profile || state.percurso || objectives.get(query);
    const school = state.instituicao || key;
    const guide = state.guia || guideAliases.get(query) || key;
    const option = [...filters.elements.guia.options].find(item => item.value === guide && guide);
    let label, path;
    if (profiles.has(track)) {
        const [name, slug] = profiles.get(track);
        label = (profile ? '← Voltar ao percurso ' : 'Abrir percurso · ') + name;
        path = 'percursos/' + slug + '/';
    } else if (schools.has(school)) {
        label = 'Guia de ' + institutions.get(school) + ' →';
        path = 'universidades/' + school + '/';
    } else if (option) {
        label = 'Abrir trilha · ' + option.textContent + ' →';
        path = 'temas/' + guide + '/';
    }
    guideReturn.hidden = !path;
    document.querySelector('#results .plan-back')?.remove();
    if (!path) return;
    guideShortcut.href = path + (location.protocol === 'file:' ? 'index.html' : '');
    const origin = cardFromHash()?.node.querySelector('.reference a');
    if (planStep) {
        guideShortcut.hash = 'etapa-' + planStep;
        label = '← Voltar à etapa ' + planStep + ' · ' + profiles.get(profile)[0];
    } else if (profile && origin && new URL(origin.href).pathname === new URL(guideShortcut.href).pathname) {
        guideShortcut.hash = origin.hash;
    }
    guideShortcut.textContent = label;
    if (planStep) {
        const back = document.createElement('a');
        back.className = 'plan-back';
        back.href = guideShortcut.href;
        back.textContent = label;
        cardFromHash()?.node.append(back);
    }
}

const projectSearch = document.getElementById('project-search');
projectSearch.addEventListener('click', () => {
    const q = filters.elements.q;
    const match = projectPattern.exec(normalize(q.value));
    const text = q.value.trim();
    q.value = match ? (text.slice(0, match.index) + text.slice(match.index + match[0].length)).trim()
        : ('projetos ' + text).trim();
    syncFilters();
});

function updateResults(resetBatch = false) {
    const state = filterState();
    sessionAdvice.hidden = !state.tempo;
    sessionAdvice.textContent = advice[state.tempo] || '';
    const projectsOnly = state.topicTerms.includes('projeto_final');
    projectSearch.textContent = projectsOnly ? 'Remover filtro de projetos' : 'Ver projetos';
    results.classList.toggle('projects-only', projectsOnly);
    showContext(state);
    orderResults(state.topicTerms);
    const portuguese = state.guia === 'cursos-de-ia-em-portugues' || state.topicTerms.includes('portugues');
    updateCourseLinks(state.idioma || (portuguese ? 'Português' : ''));
    const selection = new URLSearchParams();
    for (const control of controls) {
        if (control.value) selection.set(control.name, control.value);
    }
    if (profile) selection.set('perfil', profile);
    if (planStep) selection.set('etapa', planStep);
    for (const resource of orderedResources) {
        resource.failed = mismatches(resource, state);
        resource.node.toggleAttribute('data-filtered',resource.failed.length>0);
        if (resource.project) {
            const detail = resource.project.parentElement;
            if (projectsOnly && !resource.failed.length && !detail.open) {
                detail.open = true;
                detail.dataset.expandedBySearch = '';
            } else if (!projectsOnly && detail.hasAttribute('data-expanded-by-search')) {
                detail.open = false;
                delete detail.dataset.expandedBySearch;
            }
        }
        if (resource.failed.length) {
            resource.node.hidden = true;
            continue;
        }
        for (const link of resource.node.querySelectorAll('a.project-page, h2 a[href*="metodologia/"]')) {
            const url = new URL(link.href);
            url.search = selection.toString();
            url.searchParams.set('origem', resource.node.id);
            link.href = url.href;
        }
        for (const link of resource.node.querySelectorAll('.reference a[href]')) {
            const destination = new URL(link.href);
            destination.search = selection.toString();
            // A própria âncora identifica a ficha, salvo quando duas edições dividem um destino.
            if (destination.hash !== '#' + resource.node.id) {
                destination.searchParams.set('ficha', resource.node.id);
            }
            link.href = destination.href;
        }
    }
    matches = orderedResources.filter(resource => !resource.failed.length);
    const selected=state.percurso||profile||'usuario-de-ia';
    const picks=matches.filter(r=>r.tracks.includes(selected)&&r.edition!=='encerrada').slice(0,3);
    shortlist.replaceChildren();
    shortlist.hidden=!picks.length;
    if(picks.length){
        const heading=document.createElement('strong');
        heading.textContent='Para começar · '+profiles.get(selected)[0];
        shortlist.append(heading);
        for(const r of picks){
            const a=document.createElement('a');
            a.href='#'+r.node.id;
            a.textContent=r.node.querySelector('h2').textContent.trim();
            shortlist.append(a);
        }
    }
    const visible = matches.length;
    // Uma recomendação pode sair da seleção atual. Retire somente os filtros
    // incompatíveis no destino. O botão Voltar recupera a seleção anterior.
    for (const { node, languages } of matches) {
        const next = node.querySelector('.study-next a');
        if (!next) continue;
        const target = resourceById.get(next.hash.slice(1));
        if (!target) continue;
        const compatible = new URLSearchParams(selection);
        for (const key of target.failed) compatible.delete(key);
        // Se a aula de origem só tem uma língua, abra a tradução correspondente no destino.
        if (!state.idioma && languages.length === 1 && target.languages.length > 1 &&
                target.languages[0] !== languages[0] && target.languages.includes(languages[0])) {
            compatible.set('idioma', languages[0]);
        }
        next.search = compatible.toString();
        let preview = node.querySelector('.step-preview');
        if (!preview) {
            preview = document.createElement('p');
            preview.className = 'step-preview';
            preview.id = 'next-' + node.id;
            next.setAttribute('aria-describedby', preview.id);
            next.parentElement.after(preview);
        }
        preview.textContent = [target.languages.join(', '), target.level, target.access].join(' · ');
        if (target.failed.length) {
            const names = target.failed.map(key => filterLabels[key]);
            const warning = document.createElement('strong');
            warning.textContent = 'O próximo material abre sem ' +
                (names.length === 1 ? 'o filtro de ' : 'os filtros de ') +
                (listFormat ? listFormat.format(names) : names.join(', ')) + '. Volte para recuperar a seleção.';
            preview.append(warning);
        }
    }
    showBatch(resetBatch ? batchSize : limit);
    for (const select of controls.filter(c => c.tagName === 'SELECT')) {
        const name = select.name;
        const eligible = resources.filter(r => r.failed.every(key => key === name));
        for (const option of select.options) {
            const value = option.value;
            if (!value) continue;
            const probe = name === 'tema' ? {topic: topicBySlug.get(value)} : {[name]: value};
            probe.topicTerms = [];
            const count = eligible.filter(r => !mismatches(r, probe).length).length;
            option.label = option.textContent + ' (' + count + ')';
            option.disabled = !count && !option.selected;
        }
    }
    showActiveFilters();
    suggestSearches(state, visible);
    const queryTopics = topics.filter(entry => entry !== state.topic && state.topicTerms.includes(entry.topic))
        .map(({ label }) => label);
    const resultCount = visible === 0 ? 'Nenhum resultado'
        : projectsOnly ? (visible === 1 ? '1 projeto encontrado' : visible + ' projetos encontrados')
        : visible === 1 ? '1 recurso encontrado' : visible + ' recursos encontrados';
    const topicStatus = (state.topic ? ' · Tema: ' + state.topic.label : '')
        + (queryTopics.length ? ' · Busca: ' + queryTopics.join(', ') : '');
    const emptyHint = visible === 0 ? '. Remova um filtro ou tente outro termo.' : '.';
    const card = cardFromHash();
    const hiddenCard = card && card.node.hidden ? card : null;
    refine.hidden = false;
    count.parentElement.classList.toggle('pinned', !hiddenCard && visible > 0);
    count.replaceChildren(resultCount + topicStatus + emptyHint + notice, ...(hiddenCard ? hiddenCardNotice(hiddenCard) : []));
    clearTopic.hidden = !state.topic;
    if (showCard) showCard.hidden = !hiddenCard;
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

// O fragmento (#ficha) é preservado em submit vazio, "Limpar filtros" e qualquer mudança de filtro,
// inclusive quando a ficha fica oculta: nesse caso updateResults oferece o botão para recuperá-la.
// Digitação real (inclusive IME) espera uma pausa curta. Filtros, Enter, reset, cliques e
// recuperação de ficha aplicam na hora e cancelam qualquer busca pendente, para que nenhum
// resultado antigo substitua o estado atual. filters.dataset.pending marca a espera.
const typingDelay = 180;
let typingTimer = 0;
function cancelTyping() {
    clearTimeout(typingTimer);
    typingTimer = 0;
    delete filters.dataset.pending;
}

function isTyping(event) {
    return event.target === filters.elements.q
        && /^(insertText|insertCompositionText|insertReplacementText|delete(Content|Word|Soft|Hard))/.test(event.inputType || '');
}

function syncFilters() {
    cancelTyping();
    notice = '';
    updateResults(true);
    replaceUrl(stateUrl());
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

// A prévia no disco precisa do arquivo explícito. No GitHub Pages, preserve a raiz canônica.
const guideHome = location.protocol === 'file:' ? 'index.html' : './';
if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('a[href^="percursos/"]')) {
        link.href = link.getAttribute('href').replace('/#', '/index.html#');
    }
    for (const link of document.querySelectorAll('a[href^="./"]')) {
        link.href = guideHome + link.getAttribute('href').slice(2);
    }
}
const requestedProfile = params.get('perfil');
if (profiles.has(requestedProfile)) profile = requestedProfile;
const planStep = profile && ['2', '3'].includes(params.get('etapa')) ? params.get('etapa') : '';

filters.addEventListener('input', event => {
    if (!isTyping(event)) {
        syncFilters();
        return;
    }
    clearTimeout(typingTimer);
    filters.dataset.pending = 'true';
    typingTimer = setTimeout(syncFilters, typingDelay);
});
filters.addEventListener('submit', event => { event.preventDefault(); syncFilters(); });
filters.addEventListener('reset', () => {
    // O navegador restaura os valores só depois do evento. Até lá, nenhuma busca antiga pode rodar.
    cancelTyping();
    filters.dataset.pending = 'true';
    requestAnimationFrame(syncFilters);
});
// Links e botões dos resultados usam o estado atual, mesmo com uma digitação ainda pendente.
document.addEventListener('click', event => {
    if (typingTimer && event.target !== filters.elements.q) syncFilters();
}, true);
clearTopic.addEventListener('click', () => {
    topicSelect.value = '';
    syncFilters();
    topicSelect.focus();
});
// Recupera a ficha do fragmento limpando só os filtros que a ocultam; busca/tema/filtros
// compatíveis e o perfil continuam no URL.
showCard?.addEventListener('click', () => {
    const card = cardFromHash();
    if (card) {
        for (const name of mismatches(card, filterState())) filters.elements[name].value = '';
    }
    syncFilters();
    if (!card || card.node.hidden) {
        filters.elements.q.focus();
        return;
    }
    focusCard(card);
});
// Um novo fragmento (link interno, edição manual do URL) atualiza o aviso de ficha oculta.
addEventListener('hashchange', () => {
    updateResults();
    const card = cardFromHash();
    if (card && !card.node.hidden) focusCard(card);
    if (card?.node.hidden) showCard.focus();
});
const topicPanel = document.getElementById('topic-panel');
const extraFilters = document.getElementById('extra-filters');
const primary=document.createElement('div');
primary.className='filter-options primary30';
for(const id of ['track','language','level','tempo','access'])primary.append(document.getElementById(id).parentElement);
const shortlist=document.createElement('nav');
shortlist.id='shortlist30';
shortlist.setAttribute('aria-label','Sugestões por percurso');
const compactFilters=matchMedia('(max-width: 63.999rem)');
function layoutFilters(){
    const toggle=extraFilters.querySelector('summary');
    if(compactFilters.matches){
        toggle.textContent='Filtros e sugestões por percurso';
        toggle.after(primary,shortlist);
    }else{
        toggle.textContent='Mais filtros';
        extraFilters.before(primary);
        extraFilters.after(shortlist);
    }
    extraFilters.open=Array.from(extraFilters.querySelectorAll('select')).some(s=>s.value);
}
layoutFilters();
compactFilters.addEventListener('change',layoutFilters);
const topicSummary = topicPanel.querySelector('summary');
topicSummary.textContent = 'Ver todos os temas (' + topics.length + ')';
const topicGroup = document.getElementById('topic-buttons');
for (const { label, slug } of topicsByName) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.topic = slug;
    button.addEventListener('click', () => {
        topicSelect.value = topicSelect.value === slug ? '' : slug;
        syncFilters();
        topicPanel.open = false;
        topicSummary.focus({ preventScroll: true });
        topicSummary.scrollIntoView({ block: 'nearest' });
    });
    topicButtons.push(button);
    topicGroup.append(button);
}

updateResults();
replaceUrl(stateUrl());
filters.closest('search').inert = false;

// A seleção é independente dos filtros e fica disponível enquanto a página estiver aberta.
function setupComparison(){
    const chosen=new Map();
    const panel=document.createElement('section');
    panel.id='comparacao';
    panel.setAttribute('aria-label','Comparação de recursos');
    document.getElementById('results').before(panel);
    const controls=[];
    function add(root,tag,text){
        const n=document.createElement(tag);n.textContent=text;root.append(n);return n;
    }
    const title=add(panel,'p','');
    title.setAttribute('role','status');
    const share=add(panel,'a','Link para compartilhar esta comparação ↗');
    share.id='compare-share';
    const grid=add(panel,'div','');
    const key='universal-ai.comparacao.v1';
    const entries=new Map();
    const ids=()=>[...chosen.keys()].map(node=>node.id);
    function persist(){
        try{localStorage.setItem(key,JSON.stringify(ids()));}catch{}
        const url=new URL(location.href);
        if(url.searchParams.has('comparar')){
            if(chosen.size)url.searchParams.set('comparar',ids().join(','));
            else url.searchParams.delete('comparar');
            replaceUrl(url);
        }
        draw();
    }
    function draw(){
        panel.hidden=!chosen.size;
        title.textContent='Comparar recursos · '+chosen.size+' de 3'+(chosen.size===3?' · Remova um para trocar.':'');
        grid.replaceChildren();
        share.hidden=!chosen.size;
        share.href=new URL('catalogo.html',location.href).href+'?comparar='+ids().map(encodeURIComponent).join(',')+'#comparacao';
        for(const {check,jump,node} of controls){
            check.checked=chosen.has(node);
            check.disabled=!check.checked&&chosen.size===3;
            jump.hidden=!check.checked;
        }
        for(const [node,entry] of chosen){
            const article=add(grid,'article','');
            add(article,'h3',entry.name);
            entry.lines.forEach((line,i)=>{
                const different=new Set([...chosen.values()].map(e=>e.lines[i])).size>1;
                add(article,different?'strong':'p',line);
            });
            add(article,'a','Abrir ficha →').href='#'+node.id;
            const label=add(article,'label','Substituir por');
            const select=add(label,'select','');
            select.add(new Option('Escolha um recurso',''));
            const score=r=>Number(r.institution===entry.resource.institution)*2+Number(r.tracks.some(t=>entry.resource.tracks.includes(t)));
            for(const r of resources.filter(r=>!chosen.has(r.node)).sort((a,b)=>score(b)-score(a))){
                select.add(new Option(entries.get(r.node).name,r.node.id));
            }
            select.onchange=()=>{
                if(!select.value)return;
                const replacement=resourceById.get(select.value).node;
                chosen.delete(node);chosen.set(replacement,entries.get(replacement));persist();
                share.focus();
            };
            add(article,'button','Remover').onclick=()=>{
                entry.check.checked=false;chosen.delete(node);persist();
                (grid.querySelector('button')||entry.check).focus();
            };
        }
    }
    for(const {node,access,languages,level,project} of resources){
        const name=node.querySelector('h2').textContent.trim();
        const quick=node.dataset.quick?'15 min para experimentar':project?'1 h para iniciar o projeto':'tempo inicial não informado';
        const total=node.querySelector('time.workload')?.textContent||(node.dataset.minHours?'mínimo de '+node.dataset.minHours+' h':'não informada');
        const last=(window.linkHistory||[]).filter(row=>row.values[node.id]==='ok').at(-1);
        const success=last?'Última resposta confirmada em '+new Date(last.utc).toLocaleDateString('pt-BR'):'Sem resposta confirmada no histórico';
        const info=add(node,'div','');info.className='compare-entry';
        add(info,'p','Primeiro passo · '+quick+' · Duração total · '+total);
        const entryGuide={
            'governo-digital-guia-prompt':'Leia o guia em português sem cadastro. Para treinar, escolha um assistente ou revise o exemplo no papel.',
            'github-testes-unitarios':'A leitura é aberta. Para executar o exemplo com Copilot, é preciso ter acesso à ferramenta.',
            'google-ml':'Para os exercícios, revise Python, álgebra e estatística básica.',
            'governo-digital-matriz-raci':'Para começar, escolha um processo e liste os responsáveis em papel ou planilha.'
        }[node.id];
        if(entryGuide)add(info,'small',entryGuide);
        add(info,'small',success);
        if(node.dataset.alternative){
            const link=add(info,'a','Acesso alternativo →');link.href=node.dataset.alternative;
            link.target='_blank';link.rel='noopener noreferrer';
            link.className='available-route';
            node.querySelector('h2').after(link);
        }
        const label=add(info,'label',' Comparar');
        const check=document.createElement('input');check.type='checkbox';
        check.setAttribute('aria-label','Comparar '+name);label.prepend(check);
        const jump=add(info,'a','Ver comparação ↑');jump.href='#comparacao';
        controls.push({check,jump,node});
        entries.set(node,{name,check,resource:resourceById.get(node.id),lines:[languages.join(', '),level,access,quick,'Duração total · '+total,node.dataset.formato.replaceAll('|',' · '),success]});
        check.onchange=()=>{
            if(check.checked)chosen.set(node,entries.get(node));
            else chosen.delete(node);
            persist();
        };
    }
    let initial=[];
    try{initial=params.has('comparar')?params.get('comparar').split(','):JSON.parse(localStorage.getItem(key))||[];}catch{}
    if(Array.isArray(initial))for(const id of initial){
        const node=resourceById.get(id)?.node;
        if(node&&chosen.size<3)chosen.set(node,entries.get(node));
    }
    draw();
}
setupComparison();

// Coleções contêm somente identificadores públicos. O progresso permanece local.
(()=>{
    const box=document.createElement('details');
    box.id='colecao-publica';
    document.querySelector('#catalog-tools h2').after(box);
    function add(parent,tag,text,href){
        const child=document.createElement(tag);child.textContent=text;
        if(href)child.href=href;
        parent.append(child);return child;
    }
    const summary=add(box,'summary','Minha seleção');
    const body=add(box,'div','');
    const key='universal-ai.selecao.v1';
    const saved=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
    const shared=params.get('colecao');
    const selected=new Set((shared!==null?shared.split(','):String(saved(key)||'').split(',')).filter(id=>resourceById.has(id)).slice(0,20));
    const controls=new Map();
    const goals=['usuario-de-ia','desenvolvedor-com-ia','expert-em-ia','ia-for-business'];
    const goal=goals[(saved('universal-ai.jornada.v1')?.profile||0)-1];
    function draw(){
        summary.textContent='Coleção compartilhável · '+selected.size+' de 20';
        body.replaceChildren();
        for(const [id,btn] of controls){
            const has=selected.has(id);
            btn.textContent=has?'Remover da coleção':'Adicionar à coleção';
            btn.disabled=!has&&selected.size>=20;
        }
        if(!selected.size){add(body,'p','Escolha os materiais nas fichas para gerar um link.');return;}
        const url=new URL('catalogo.html',location.href);
        url.searchParams.set('colecao',[...selected].join(','));url.hash=box.id;
        add(body,'a','Link público da coleção ↗',url.href);
        for(const id of selected){
            const row=add(body,'p','');
            add(row,'a',resourceById.get(id).node.querySelector('h2').textContent,'#'+id);
            add(row,'button','Remover').onclick=()=>controls.get(id).click();
        }
    }
    for(const item of resources){
        const {node,tracks,resourceTopics}=item;
        const btn=add(node.querySelector('.compare-entry'),'button','');
        controls.set(node.id,btn);
        btn.onclick=()=>{
            if(selected.has(node.id))selected.delete(node.id);else selected.add(node.id);
            draw();
            if(shared!==null){
                const url=new URL(location.href);url.searchParams.set('colecao',[...selected].join(','));replaceUrl(url);
            }else try{localStorage.setItem(key,JSON.stringify([...selected]));}catch{}
        };
        const next=node.querySelector('.study-next');
        const match=tracks.includes(goal)?goal:tracks[0];
        const position=goals.indexOf(match);
        if(position>=0){
            const line=add(next,'p',(goal===match?'Seu objetivo':'Percurso sugerido')+' · '+profiles.get(match)?.[0]+' · ');
            const project=node.querySelector('.project-page');
            add(line,'a',project?'Aplicar no projeto →':'Praticar com um caso →',project?.href||'praticar.html#integrador-'+[0,3,2,1][position]);
        }
        next.addEventListener('toggle',()=>{
            if(!next.open||next.dataset.related)return;
            next.dataset.related='true';
            const matches=resources.filter(r=>r!==item&&r.edition!=='encerrada').map(r=>{
                const common=[...resourceTopics].filter(t=>r.resourceTopics.has(t));
                const same=r.tracks.some(t=>tracks.includes(t));
                return {r,common,score:common.length*5+Number(same)*2+Number(item.level===r.level)+Number(r.institution===item.institution)};
            }).filter(m=>m.score>=3).sort((a,b)=>b.score-a.score).slice(0,2);
            for(const {r,common} of matches){
                const line=add(next,'p','Material relacionado · '+(topicById.get(common[0])?.label||'percurso ou nível semelhante')+' · ');
                add(line,'a',r.node.querySelector('h2').textContent,'#'+r.node.id);
            }
        });
        if(node.dataset.alternative){
            const direct=node.id==='cmu-15445';
            const history=window.linkHistory||[];
            const lastAlt=history.filter(r=>r.alternatives?.[node.id]==='ok').at(-1);
            const note=document.createElement('small');
            note.textContent=(direct?'Projeto oficial, sem acesso garantido às aulas.':'Complemento independente, sem equivalência de currículo ou certificado.')+
                (lastAlt?' Última resposta da alternativa · '+new Date(lastAlt.utc).toLocaleDateString('pt-BR'):' Consulte a revisão editorial.');
            node.querySelector('.available-route').after(note);
            node.querySelector('.available-route').textContent=direct?'Projeto oficial da disciplina →':'Material complementar de outra fonte →';
        }
    }
    draw();
    if(shared!==null){box.open=true;if(location.hash==='#colecao-publica')box.scrollIntoView();}
})();

// A leitura da fonte e a decisão pessoal de estudo são independentes.
(()=>{
    const key='universal-ai.biblioteca.v1';
    const states=['Sem classificação','Quero estudar','Estudando','Concluído','Revisar posteriormente','Substituído','Arquivado'];
    let saved={};
    try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
    const library=document.getElementById('biblioteca-local');library.hidden=false;
    document.getElementById('colecao-publica').before(library);
    function add(parent,tag,text){
        const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
    }
    const title=add(library,'summary','Minha biblioteca');
    const view=add(add(library,'label','Mostrar'),'select','');
    view.add(new Option('Todos os estados','0'));
    states.slice(1).forEach((name,i)=>view.add(new Option(name,i+1)));
    const status=add(library,'p','');status.setAttribute('role','status');
    const list=add(library,'ul','');
    const institutionsPanel=add(library,'details','');
    add(institutionsPanel,'summary','Histórico de fontes por instituição');
    const institution=add(add(institutionsPanel,'label','Instituição'),'select','');
    for(const [id,label] of [...institutions].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')))institution.add(new Option(label,id));
    const report=add(institutionsPanel,'div','');
    institution.onchange=()=>{
        report.replaceChildren();
        const nodes=resources.filter(r=>r.institution===institution.value).map(r=>r.node.id);
        for(const row of [...(window.linkHistory||[])].reverse()){
            const data=nodes.map(id=>row.values[id]).filter(Boolean);
            if(data.length)add(report,'p',new Date(row.utc).toLocaleDateString('pt-BR')+' · '+data.filter(v=>v==='ok').length+' de '+data.length+' respostas diretas confirmadas');
        }
        if(!report.childNodes.length)add(report,'p','Sem histórico disponível.');
    };
    institution.onchange();
    function draw(){
        list.replaceChildren();
        const rows=resources.filter(({node})=>saved[node.id]&&(!+view.value||saved[node.id]===+view.value));
        title.textContent='Minha biblioteca · '+resources.filter(r=>saved[r.node.id]).length;
        status.textContent=rows.length?'Seleção salva apenas neste navegador.':'Classifique os materiais nas fichas para encontrá-los aqui.';
        for(const {node} of rows){
            const li=add(list,'li',states[saved[node.id]]+' · ');
            add(li,'a',node.querySelector('h2').textContent).href='#'+node.id;
        }
    }
    view.onchange=draw;
    for(const {node,edition} of resources){
        const state=add(add(node.querySelector('.compare-entry'),'label','Biblioteca'),'select','');
        states.forEach((v,i)=>state.add(new Option(v,i)));
        state.selectedIndex=saved[node.id]||0;
        state.onchange=()=>{
            if(+state.value)saved[node.id]=+state.value;else delete saved[node.id];
            draw();
            try{localStorage.setItem(key,JSON.stringify(saved));}
            catch{status.textContent='Alterações temporárias. Armazenamento indisponível.';}
        };
        const checks=(window.linkHistory||[]).filter(r=>r.values[node.id]);
        const last=checks.slice(-2),original=node.dataset.original,alt=node.querySelector('.available-route');
        if(original){
            const confirmed=checks.filter(r=>r.values[node.id]==='ok').at(-1);
            const status=document.createElement('small');
            status.textContent=confirmed?'Última resposta da fonte original · '+new Date(confirmed.utc).toLocaleDateString('pt-BR'):'Sem sucesso registrado para a fonte original. A falha pode ser temporária.';
            node.querySelector('.conditions').after(status);
        }
        const signatures=checks.map(r=>r.titles?.[node.id]).filter(Boolean);
        const meta=node.querySelector('.meta');
        const pending=checks.at(-1)?.review?.[node.id];
        if(pending?.length)meta.after(Object.assign(document.createElement('p'),{
            textContent:'Conferência manual pendente · '+pending.join(', ')+'. Confirme as condições na fonte antes de se inscrever.'+
                (checks.at(-1).alternatives?.[node.id]==='ok'?' O link alternativo respondeu à última consulta.':'')
        }));
        if(signatures.length>=2&&signatures.at(-1)!==signatures.at(-2))meta.after(Object.assign(document.createElement('p'),{textContent:'O título da fonte mudou. Confira o conteúdo e a edição antes de começar.'}));
        if(edition==='encerrada'){
            node.classList.add('past-edition');
            meta.after(Object.assign(document.createElement('small'),{textContent:'Edição anterior · confirme a disponibilidade dos materiais. Dados de matrícula podem ter mudado.'}));
        }
        if(!original||!alt||last.length!==2)continue;
        if(last.every(r=>r.values[node.id]==='ok')){
            node.querySelector('h2 a').href=original;
            alt.before(Object.assign(document.createElement('p'),{textContent:'Fonte original recuperada em duas verificações.'}));
        }else if(last.every(r=>['warning','error'].includes(r.values[node.id]))&&last[1].alternatives?.[node.id]==='ok'){
            alt.classList.add('recommended-source');
            alt.before(Object.assign(document.createElement('p'),{textContent:'Duas consultas sem confirmação. Comece pela alternativa verificada.'}));
        }
    }
    draw();
    if(location.hash==='#biblioteca-local'){library.open=true;library.scrollIntoView();}
})();

// As leituras complementares não entram na contagem das fichas.
(()=>{
    const panel=document.getElementById('leituras24');
    if(!panel)return;
    if(location.hash==='#leituras24')panel.open=true;
    panel.ontoggle=async()=>{
        if(!panel.open||panel.querySelector('ul'))return;
        const list=document.createElement('ul');
        panel.append(list);
        try{
            const rows=await (await fetch('dados/apoios.json')).json();
            const note=document.createElement('p');
            note.textContent='Leitura aberta. O uso de produtos ou ambientes de nuvem pode exigir cadastro ou pagamento. Datas indicam a verificação dos links.';
            list.before(note);
            for(const row of rows){
                const item=document.createElement('li'),a=document.createElement('a');
                a.href=row.url;a.textContent=row.title;
                item.append(a,' · '+[row.topic,row.lang,row.level,row.checked].join(' · '));list.append(item);
            }
        }catch{list.remove();panel.querySelector('summary').textContent='Erro ao consultar leituras. Feche e abra para tentar de novo.';}
    };
})();
