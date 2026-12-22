// As sugestões usam somente os recursos publicados. Não há envio de texto a serviços de IA.
(() => {
    const el = id => document.getElementById(id);
    const skills = [
        ['Uso cotidiano', 'ia-para-iniciantes', 1, 'revisar-resumo-com-fontes',
            ['openai-chatgpt-primeiros-passos','governo-digital-guia-prompt','openai-chatgpt-analise-dados'],
            /\b(resum\w*|textos?|escrev\w*|email\w*|cotidiano|chatgpt|traduz\w*|traduc\w*|summari\w*|write|usar ia|comecar|do zero|aprender ia|aprender inteligencia artificial)\b/],
        ['Engenharia de prompts','ia-para-iniciantes',2,'comparar-instrucoes-para-ia',
            ['governo-digital-guia-prompt','uft-banco-prompts','promptfoo-avaliacao-prompts'],
            /\b(prompts?|instrucoes|instrucciones|instructions|pedidos?)\b/],
        ['Pensamento crítico','ia-para-iniciantes',3,'verificar-afirmacoes-da-ia',
            ['arizona-verificar-referencias','ucdenver-calibracao-confianca','senai-etica'],
            /\b(verific\w*|chec\w*|fontes?|referencias?|fuentes?|fact.check\w*|sources?|alucinac\w*|fake news)\b/],
        ['Programação','programacao-com-ia',1,'testes-de-mutacao',
            ['harvard-python','github-copilot-testes','github-testes-unitarios'],
            /\b(program\w*|codigo|bugs?|python|depur\w*|debug\w*|code|coding|apps?|testes? unitarios?)\b/],
        ['Automação','ia-para-negocios',1,'avaliar-fluxo-de-triagem',
            ['microsoft-priorizar-agentes','anthropic-agentes-eficazes','cwi-fluxos-agentes'],
            /\b(automati\w*|automatiza\w*|automacao|automate|agentes?|agents?|fluxos?|workflows?|atendimento|triagem|negocios?|empresa\w*|chatbots?)\b/],
        ['Fundamentos técnicos','especialista-em-ia',1,'erros-de-classificacao',
            ['google-ml','cs229','sklearn-calibracao-multiclasse'],
            /\b(previs\w*|predi\w*|model\w*|machine learning|redes neuronais|redes neurais|aprendizado de maquina|classifica\w*|treinar|dados|data analysis)\b/]
    ];
    window.learningSkills=skills;
    const input = el('guide-query');
    const output = el('recommendation');
    const nodes = [...document.querySelectorAll('[data-skill]')];
    const progress = new Map();
    const create = (tag, text, url) => {
        const node = document.createElement(tag);
        node.textContent = text;
        if (url) node.href = url;
        return node;
    };
    function clear() {
        output.hidden = true;
        nodes.forEach(a => a.removeAttribute('aria-current'));
        el('orbit-tip').textContent = 'Escolha uma competência para começar.';
    }
    function show(index, query) {
        const [name,slug,step,project,ids] = skills[index];
        const stage = window.guideStages[slug][step-1];
        const minutes = window.guideMinutes[slug][step-1];
        const label = progress.get(index);
        clear();
        nodes[index].setAttribute('aria-current','true');
        el('orbit-tip').textContent = name + (label ? ' · '+label : '');
        const heading = create('h2',name);
        heading.id='match-title';
        const close = create('button','Fechar');
        close.type='button';
        close.onclick=()=>{ clear(); input.focus(); };
        const row = create('div','');
        row.append(heading,close);
        const practice = create('a',stage+' · '+minutes+' min →','percursos/'+slug+'/#etapa-'+step);
        const list = create('ul','');
        for (const id of ids) {
            const item=create('li','');
            item.append(create('a',window.guideSequence[id].name,'catalogo.html#'+id));
            list.append(item);
        }
        const links = create('nav','');
        links.setAttribute('aria-label','Próximos passos da sugestão');
        const lab=['legendas','legendas','previsao','previsao','produtividade','previsao'][index];
        links.append(create('a','Percurso','percursos/'+slug+'/'),create('a','Laboratório','#'+lab),
            create('a','Projeto','projetos/'+project+'/'));
        output.replaceChildren(row,practice,list,links);
        if (label) output.append(create('p',label+' nesta competência.'));
        output.dataset.track=slug;
        if (query) output.append(create('a','Buscar o texto original no catálogo →','catalogo.html?q='+encodeURIComponent(query)));
        output.hidden=false;
        output.focus({preventScroll:true});
        output.scrollIntoView({block:'nearest'});
    }
    window.updateOrbit = (index,done,total,level) => {
        const text = done+' de '+total+' etapas concluídas · '+level;
        progress.set(index,text);
        const node=nodes[index];
        node.setAttribute('aria-label',skills[index][0]+' · '+text);
        node.classList.toggle('started',done>0);
        node.classList.toggle('complete',done===total);
        if (node.hasAttribute('aria-current')) el('orbit-tip').textContent=skills[index][0]+' · '+text;
    };
    for (const a of document.querySelectorAll('[data-skill],[data-goal]')) {
        a.addEventListener('click',event=>{
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            input.value='';
            show(Number(a.dataset.skill ?? a.dataset.goal));
        });
    }
    el('diagnostic-link').addEventListener('click',()=>{
        const goal=el('goal');
        if (!output.hidden && goal.value !== output.dataset.track) {
            goal.value=output.dataset.track;
            goal.dispatchEvent(new Event('change',{bubbles:true}));
        }
    });
    input.addEventListener('input',clear);
    input.form.addEventListener('submit',event=>{
        const q=input.value.trim();
        const term=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
        // Para termos isolados, instituições e códigos, mantenha a busca do catálogo.
        if (!/\b(quero|preciso|como|gostaria|aprender|ajud\w*|me ensine|quiero|necesito|how|want|learn|help|automatizar|escrever|criar|corrigir|revisar|comparar|testar|verificar|fazer|melhorar|gerar|analisar)\b/.test(term)) return;
        const index=[2,1,4,3,5,0].find(i=>skills[i][5].test(term));
        if (index===undefined) return;
        event.preventDefault();
        show(index,q);
    });

    const examples=[
        ['O aviso diz “sexta às 14h”. A IA resumiu “sexta às 16h”. O que você faz?',
            ['Publico o resumo','Corrijo o horário'],1,'A fonte indica 14h. Compare datas e números antes de publicar.','usuario-de-ia'],
        ['Uma lista tem 10 itens por página. O item 11 aparece na página 1. Como testar a correção?',
            ['Testar os itens 10 e 11','Testar só o item 1'],0,'Os itens 10 e 11 ficam em lados opostos da mudança de página.','desenvolvedor-com-ia'],
        ['Reembolsos acima de R$ 500 exigem revisão humana. A IA aprovou R$ 650. Qual é o próximo passo?',
            ['Pagar automaticamente','Pedir revisão humana'],1,'A aprovação do modelo não substitui a regra de revisão.','ia-for-business'],
        ['A demanda real foi 100. O modelo A previu 96 e o B, 109. Qual teve menor erro absoluto?',
            ['Modelo A','Modelo B'],0,'O erro de A foi 4, contra 9 de B. Compare mais períodos antes de decidir.','expert-em-ia']
    ];
    const selector=el('demo-goal');
    let record;
    function resetDemo() {
        const [task,options,answer,reason,profile]=examples[selector.selectedIndex];
        el('demo-case').textContent='2 · '+task;
        el('demo-result').textContent='';
        el('demo-next').hidden=true;
        el('demo-practice').href=el(profile+'-primeira-pratica').href;
        const buttons=options.map((label,i)=>{
            const btn=create('button',label);
            btn.type='button';
            btn.onclick=()=>{
                buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
                el('demo-result').textContent='3 · '+(i===answer?'Correto. ':'Revise sua decisão. ')+reason;
                el('demo-next').hidden=false;
                record=[task,'','Demonstração · '+selector.selectedOptions[0].textContent,reason,label,location.href.split('#')[0]+'#demonstracao'];
            };
            return btn;
        });
        el('demo-actions').replaceChildren(...buttons);
    }
    el('demo-record').onclick=e=>{
        if (window.importDemo && !window.importDemo(record)) e.preventDefault();
    };
    selector.onchange=resetDemo;
    resetDemo();
    el('demo-live').hidden=false;
})();
