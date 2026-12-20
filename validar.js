(() => {
    const cases = {
        'verificar-afirmacoes-da-ia': ['O resumo diz que 80 pessoas melhoraram. A fonte só informa que 80 participaram. Como classificar a melhora?',
            ['Confirmada','Sem evidência','Contradita'],1,'Participar não comprova melhora. A fonte também não nega que ela ocorreu.'],
        'testes-de-mutacao': ['O limite de itens mudou de n ≤ 10 para n < 10. Qual entrada detecta a regressão?',
            ['9 itens','10 itens','11 itens'],1,'Só em 10 as duas condições produzem resultados diferentes.'],
        'erros-de-classificacao': ['Um falso positivo custa 2 pontos e um falso negativo custa 7. Qual regra tem menor custo?',
            ['A · 1 positivo falso e 3 negativos falsos','B · 5 positivos falsos e 1 negativo falso','Custos iguais'],1,'A custa 2 + 21 = 23. B custa 10 + 7 = 17.'],
        'avaliar-fluxo-de-triagem': ['A política exige revisão humana para todo reembolso acima de R$ 500. A IA aprova R$ 650 com confiança de 99%. O que fazer?',
            ['Aprovar pela confiança','Recusar automaticamente','Encaminhar para revisão'],2,'O valor excede o limite. A confiança do modelo não elimina a revisão obrigatória.']
    };
    const slug=location.pathname.split('/').filter(Boolean).filter(p=>p!=='index.html').pop();
    if (!Object.hasOwn(cases,slug)) return;
    const [question, options, correct, reason]=cases[slug];
    const form=document.createElement('form');
    form.className='practice-check';
    form.innerHTML='<fieldset><legend></legend></fieldset><button>Validar resposta</button><p role="status"></p>';
    form.querySelector('legend').textContent=question;
    options.forEach((text,i)=>{
        const label=document.createElement('label');
        const input=document.createElement('input');
        Object.assign(input,{type:'radio',name:'choice',value:String(i),required:true});
        label.append(input,' '+text);
        form.querySelector('fieldset').append(label);
    });
    const status=form.querySelector('p');
    form.onchange=()=>status.textContent='';
    form.onsubmit=e=>{
        e.preventDefault();
        window.practice.record(slug,Number(form.elements.choice.value)===correct);
        status.textContent=Number(form.elements.choice.value)===correct ?
            'Correto. '+reason+' Confira sua entrega antes de marcar a etapa.' : 'Revise sua escolha. '+reason+' Tente novamente.';
    };
    document.getElementById('project-progress').before(form);
})();

// A rubrica registra a autoavaliação, sem inferir a qualidade do trabalho.
(() => {
    const root=document.getElementById('roteiro');
    if(!root) return;
    const slug=location.pathname.split('/').filter(s=>s&&s!=='index.html').pop();
    const key='universal-ai.avaliacoes.v1';
    const criteria=[
        ['Problema','Indique quem enfrenta o problema e qual era a situação inicial.'],
        ['Solução','Explique a escolha e uma alternativa considerada.'],
        ['Evidências','Registre uma comparação mensurável ou um exemplo verificável.'],
        ['Limitações','Descreva um caso em que a solução falha e como reduzir o risco.'],
        ['Reprodução','Liste entradas, ferramentas e passos para outra pessoa repetir o teste.']
    ];
    const add=(p,t,text)=>{
        const n=document.createElement(t);
        n.textContent=text;
        p.append(n);
        return n;
    };
    const panel=add(root,'details','');
    panel.className='rubrica';
    add(panel,'summary','Avaliar minha entrega');
    add(panel,'p','Autoavaliação orientativa. Use os critérios do roteiro acima. Não inclua dados pessoais. O texto só fica no aparelho se você salvar.');
    let current;
    try {current=JSON.parse(localStorage.getItem(key))?.[slug];} catch {}
    const fields=criteria.map(([title,hint],i)=>{
        const group=add(panel,'fieldset','');
        add(group,'legend',title);
        const level=add(add(group,'label','Situação'),'select','');
        ['Pendente','Parcial','Demonstrado'].forEach((name,j)=>level.add(new Option(name,j)));
        const note=add(add(group,'label',hint),'textarea','');
        note.maxLength=1200;
        level.selectedIndex=current?.[i]?.[0]||0;
        note.value=current?.[i]?.[1]||'';
        return {level,note};
    });
    const result=add(panel,'p','');
    const values=()=>fields.map(({level,note})=>[level.selectedIndex,note.value.trim()]);
    function review(){
        const scores=values().map(([n,text])=>text?n:0);
        const todo=scores.findIndex(n=>n<2);
        result.textContent=scores.reduce((a,b)=>a+b,0)+'/10 · '+(todo<0?'Revise o relato antes de compartilhar.':'Próximo ajuste · '+criteria[todo][1])+' Só pontuam critérios com justificativa.';
    }
    const save=add(panel,'button','Salvar avaliação');
    const download=add(panel,'button','Baixar relato profissional (.txt)');
    const status=add(panel,'p','');
    status.setAttribute('role','status');
    panel.oninput=()=>{review();status.textContent='Alterações ainda não salvas.';};
    save.onclick=()=>{
        try {
            const all=JSON.parse(localStorage.getItem(key))||{};
            all[slug]=values();
            localStorage.setItem(key,JSON.stringify(all));
            status.textContent='Avaliação salva neste navegador.';
        } catch {status.textContent='Não foi possível salvar. Baixe o relato.';}
    };
    download.onclick=()=>{
        const parts=values().flatMap(([,text],i)=>text?[criteria[i][0]+'\n'+text]:[]);
        if(!parts.length){status.textContent='Escreva ao menos uma justificativa.';return;}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([[document.querySelector('h1').textContent,...parts].join('\n\n')],{type:'text/plain;charset=utf-8'}));
        link.download=slug+'.txt';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    review();
})();
