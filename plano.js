(() => {
    const el = id => document.getElementById(id);
    const form = el('skill-form');
    if (!form) return;
    const tracks = [
        ['ia-para-iniciantes', 'Usuário de IA', [0,1,2,2,0]],
        ['programacao-com-ia', 'Desenvolvedor com IA', [3,3,1,3,3]],
        ['especialista-em-ia', 'Expert em IA', [5,5,2,5,5]],
        ['ia-para-negocios', 'IA for Business', [4,2,4,4,4]]
    ];
    const skills = [
        ['Uso cotidiano', 'Revisar um resumo feito por IA'],
        ['Engenharia de prompts', 'Especificar objetivo, contexto e formato'],
        ['Pensamento crítico', 'Conferir uma afirmação na fonte original'],
        ['Programação', 'Testar uma correção de código sugerida pela IA'],
        ['Automação', 'Definir quando um fluxo deve chamar uma pessoa'],
        ['Fundamentos técnicos', 'Medir erros de um modelo em dados novos']
    ];
    function add(parent, tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        parent.append(node);
        return node;
    }
    const stages = tracks.flatMap(([slug, name, map]) => window.guideMinutes[slug].map((mins, i) => ({
        slug, name, mins, skill:map[i], id:slug + '/' + (i+1),
        title:window.guideStages[slug][i], href:'percursos/' + slug + '/#etapa-' + (i+1)
    })));
    for (const [slug,name] of tracks) el('goal').add(new Option(name,slug));
    const inputs = skills.map(([name, task]) => {
        const label = add(el('skill-questions'), 'label', '');
        add(label,'strong', name);
        add(label,'span', task);
        const select = add(label,'select','');
        select.required = true;
        ['Selecione…','Ainda não consigo','Com orientação','Com autonomia'].forEach((text,i) =>
            select.add(new Option(text, i ? String(i-1) : '')));
        return select;
    });
    let completed = [];
    const result = el('personal-plan');
    function plan() {
        const levels = inputs.map(input => Number(input.value));
        const rank = tracks.map(([slug,name,map]) => ({
            slug,name,score:map.reduce((sum,i) => sum + 2 - levels[i],0)
        })).sort((a,b) => b.score - a.score);
        const chosen = rank.find(t => t.slug === el('goal').value) || rank[0];
        const pace = Number(el('pace').value);
        const pending = stages.filter(stage => stage.slug === chosen.slug && !completed.includes(stage.id));
        const priorities = [...new Set(pending.map(s => s.skill))].sort((a,b) => levels[a]-levels[b]);
        result.replaceChildren();
        add(result,'h3',chosen.name);
        add(result,'p',el('goal').value ? 'Percurso escolhido por você.' :
            'Sugestão pelo número de etapas em que você indicou precisar de apoio. Em empate, seguimos a ordem dos percursos.');
        if (!pending.length) {
            add(result,'a','Etapas concluídas · documentar uma entrega →').href='#portfolio';
            return;
        }
        add(result,'p','Prioridades do percurso · ' + priorities.map(i => skills[i][0]).join(' · '));
        add(result,'h4','Três práticas para começar');
        const exercises = [
            'Resuma um aviso público em três linhas e compare com o original.',
            'Escreva um pedido e repita com um exemplo do formato esperado.',
            'Separe um fato de uma opinião e registre a fonte.',
            'Descreva a saída esperada para uma lista vazia antes de testar o código.',
            'Desenhe uma regra de triagem e um caso que exige revisão humana.',
            'Compare dois limites de alerta e conte as falhas perdidas.'
        ];
        const list = add(result,'ol','');
        const order = [...new Set([...priorities,...levels.map((_,i)=>i).sort((a,b)=>levels[a]-levels[b])])];
        for (const i of order.slice(0,3)) {
            const activity = add(list,'li', exercises[i] + ' ');
            const target = pending.find(s=>s.skill===i) || stages.find(s=>s.skill===i);
            add(activity,'a','Ver prática de ' + skills[i][0].toLowerCase()).href=target.href;
        }
        add(result,'h4','Plano das etapas pendentes');
        add(result,'p','Estimativas do guia para as etapas, sem incluir cursos completos ou o aquecimento acima. Marque cada entrega no percurso para atualizar o painel.');
        const schedule = add(result,'ol','');
        let used = 0;
        for (const stage of pending) {
            let left = stage.mins;
            while (left) {
                if (!(used % pace)) add(schedule,'li',(pace === 120 ? 'Fim de semana ' : 'Dia ') + (1+used/pace));
                const mins = Math.min(left,pace-used%pace);
                const row = add(schedule.lastChild,'div','');
                add(row,'a',stage.title + (left < stage.mins ? ' · continuação' : '')).href=stage.href;
                add(row,'span',' · ' + mins + ' min');
                used += mins;
                left -= mins;
            }
        }
        const save = add(result,'button','Baixar plano em texto');
        save.type='button';
        save.onclick=()=>{
            const link=document.createElement('a');
            link.href=URL.createObjectURL(new Blob([result.innerText.split(save.textContent)[0],
                '\n',...Array.from(result.querySelectorAll('a'),a=>a.textContent+' — '+a.href+'\n')],{type:'text/plain;charset=utf-8'}));
            link.download='universal-ai-plano.txt';
            link.click();
            setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        };
    }
    form.onchange=()=>{result.hidden=true;};
    form.onsubmit=event=>{
        event.preventDefault();
        plan();
        result.hidden=false;
        result.focus();
    };
    const guide=el('diagnostico');
    guide.hidden=false;
    el('diagnostic-link').hidden=false;
    function reveal() {
        if (location.hash === '#diagnostico') {
            guide.open=true;
            guide.scrollIntoView();
        }
    }
    window.addEventListener('hashchange',reveal);
    reveal();
    window.renderCompetencies = steps => {
        completed=steps;
        const panel=el('skill-progress');
        panel.replaceChildren();
        add(panel,'h3','Progresso por competência');
        add(panel,'p','Etapas marcadas por você nos quatro percursos. Cada etapa conta uma vez, na competência principal. A barra mede atividades concluídas, sem atribuir uma nota de domínio.');
        const grid=add(panel,'div','');
        grid.className='ua-grid';
        skills.forEach(([name],i)=>{
            const group=stages.filter(s=>s.skill===i);
            const todo=group.filter(s=>!completed.includes(s.id));
            const done=group.length-todo.length;
            window.updateOrbit?.(i,done,group.length);
            const box=add(grid,'div','');
            add(box,'strong',name+' · '+done+'/'+group.length);
            const meter=add(box,'progress','');
            meter.setAttribute('aria-label',name);
            meter.max=group.length;
            meter.value=done;
            if (todo.length) add(box,'a',todo[0].title+' →').href=todo[0].href;
            else add(box,'span','Todas as etapas concluídas');
        });
        if (!result.hidden) plan();
    };
})();
