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
