// "Por onde começar?": quatro respostas indicam um percurso e o primeiro passo.
// Os textos e os links estão no HTML. Aqui só se escolhe o que mostrar. Nada é salvo.
(() => {
    const guide = document.getElementById('por-onde-comecar');
    const form = document.getElementById('start-form');
    const result = document.getElementById('start-result');
    if (!guide || !form || !result) return;
    const tracks = ['usuario-de-ia', 'desenvolvedor-com-ia', 'expert-em-ia', 'ia-for-business'];
    // O primeiro percurso não pede código nem experiência. Estes dois pedem noções de Python na primeira prática.
    const [open, developer, expert] = tracks;
    const coding = [developer, expert];
    const card = id => document.getElementById(id);
    // Sem os cartões de percurso não há o que sugerir, e as perguntas continuam ocultas.
    if (!tracks.every(id => card(id) && card(id + '-primeira-pratica'))) return;
    const part = name => result.querySelector('[data-start="' + name + '"]');

    // O cartão do percurso é a fonte do nome e do endereço. O número de ordem fica de fora.
    function pointTo(anchor, track) {
        const copy = card(track).cloneNode(true);
        copy.querySelector('.number')?.remove();
        anchor.href = card(track).href;
        anchor.replaceChildren(...copy.childNodes);
    }

    function suggest(answers) {
        const beginner = answers.programa === 'nao';
        const work = answers.trabalho;
        // O objetivo decide. Sem ele vale o dia a dia, desde que não exija código de quem não programa.
        const track = answers.objetivo || (work && !(beginner && coding.includes(work)) ? work : open);
        const second = work !== track ? work : '';
        const practice = card(track + '-primeira-pratica');
        pointTo(part('track'), track);
        const goal = document.getElementById('goal');
        if (goal) {
            goal.value = card(track).pathname.split('/').filter(Boolean).pop();
            goal.dispatchEvent(new Event('change', {bubbles:true}));
        }
        const first=document.getElementById('first30');
        const needsPython=beginner&&coding.includes(track);
        first.href=needsPython?part('python').querySelector('a').href:practice.href;
        first.textContent=needsPython?'Começar pelo básico de Python →':'Abrir a primeira prática →';
        part('practice').href = practice.href;
        part('practice').textContent = practice.textContent.trim();
        // No catálogo, "percurso" filtra as fichas e "perfil" mantém o link de volta.
        const catalog = new URL('catalogo.html', location.href);
        catalog.searchParams.set('perfil', track);
        catalog.searchParams.set('percurso', track);
        if (answers.idioma === 'pt') catalog.searchParams.set('idioma', 'Português');
        part('catalog').href = catalog.href;
        part('by-goal').hidden = !answers.objetivo;
        part('by-work').hidden = !!answers.objetivo || track !== work;
        part('by-default').hidden = !!answers.objetivo || track === work;
        part('python').hidden = !(beginner && coding.includes(track));
        part('english').hidden = answers.idioma === 'pt';
        part('git').hidden = track !== developer;
        part('spanish').hidden = !(track === expert && answers.idioma === 'pt');
        part('code-free').hidden = !(beginner && !coding.includes(track));
        part('second').hidden = !second;
        part('second-python').hidden = !(beginner && coding.includes(second));
        if (second) pointTo(part('second').querySelector('a'), second);
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        suggest(Object.fromEntries(new FormData(form)));
        result.hidden = false;
        result.focus();
    });
    // Uma sugestão que não corresponde mais às respostas sai da tela.
    form.addEventListener('change', () => { result.hidden = true; });
    guide.hidden = false;
})();
