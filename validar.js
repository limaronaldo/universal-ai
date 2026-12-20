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
    panel.id='avaliar';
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
    if(location.hash==='#avaliar'){
        panel.open=true;
        const query=new URLSearchParams(location.search);
        const scenario=courseCases[Number(query.get('caso'))],pick=query.get('escolha');
        let completed=false;
        try{
            const data=JSON.parse(localStorage.getItem('universal-ai.revisao.v1'));
            const last=data?.records?.['caso-'+query.get('caso')]?.attempts?.at(-1);
            completed=last?.mode==='simulacao'&&last.ok;
        }catch{}
        if(completed&&scenario?.[10]===slug&&pick===String(scenario[7])&&query.has('caso')&&query.get('etapa')==='concluida'&&!current){
            fields[0].note.value=scenario[4];
            fields[1].note.value=scenario[5+Number(pick)];
            fields[3].note.value=scenario[9];
        }
        panel.scrollIntoView();
    }
    const result=add(panel,'p','');
    const values=()=>fields.map(({level,note})=>[level.selectedIndex,note.value.trim()]);
    function review(){
        const scores=evidenceRules.scores(values());
        fields.forEach(({note,level},i)=>note.setAttribute('aria-invalid',String(level.selectedIndex>0&&!scores[i])));
        const todo=scores.findIndex(n=>n<2);
        result.textContent=scores.reduce((a,b)=>a+b,0)+'/10 · '+(todo<0?'Revise o relato antes de compartilhar.':'Próximo ajuste · '+criteria[todo][1])+' Use justificativas diferentes, com pelo menos 24 caracteres e quatro palavras distintas. A nota é declarada por você e não verifica a veracidade das evidências.';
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
    const transfer=add(panel,'button','Adicionar ao meu portfólio');
    transfer.onclick=()=>{
        const rows=values();
        if(!evidenceRules.scores(rows).some(Boolean)){
            status.textContent='Explique pelo menos um critério com um exemplo antes de transferir.';
            return;
        }
        try {
            const archiveKey='universal-ai.colecao.v1';
            const archive=JSON.parse(localStorage.getItem(archiveKey))||{version:1,projects:[]};
            if(archive.version!==1||!Array.isArray(archive.projects)) throw Error();
            let item=archive.projects.find(p=>p.source===slug);
            if(item&&!confirm('Adicionar uma versão ao projeto salvo?')) return;
            if(!item){
                if(archive.projects.length>=100) throw Error();
                const skill={'ia-para-iniciantes':2,'ia-para-negocios':4,'especialista-em-ia':5,'programacao-com-ia':3}[root.dataset.track];
                item={source:slug,name:document.querySelector('h1').textContent.trim().slice(0,100),skill,history:[]};
                archive.projects.push(item);
            }
            if(item.history.length>=100) throw Error();
            const [problem,solution,evidence,risk,steps]=rows.map(r=>r[1]);
            const draft={version:1,language:'pt-BR',values:[problem,solution,steps,evidence,risk,location.href.split(/[?#]/)[0]],generated:[]};
            item.history.push({at:new Date().toISOString(),draft,ratings:[0,1,4,2,3].map(i=>rows[i][0])});
            const raw=JSON.stringify(archive);
            if(new Blob([raw]).size>4000000) throw Error();
            localStorage.setItem(archiveKey,raw);
            save.click();
            status.textContent='Versão adicionada à coleção deste navegador. ';
            add(status,'a','Abrir portfólio →').href='../../portfolio.html?projeto='+encodeURIComponent(slug)+'#collection';
        }catch{status.textContent='Não foi possível adicionar à coleção. Baixe o relato e confira espaço e limites de versões.';}
    };
    review();
})();

(()=>{
    const root=document.getElementById('roteiro');
    if(!root)return;
    const slug=location.pathname.split('/').filter(s=>s&&s!=='index.html').pop();
    const text=selector=>root.querySelector(selector).textContent.trim();
    const models={
        'verificar-afirmacoes-da-ia':['80 pessoas melhoraram.','O relatório registra 80 participantes. Sem uma medida anterior e outra posterior, não posso afirmar melhora.','Distingue participação de resultado.','Localize no original o indicador que falta.'],
        'testes-de-mutacao':['Rodei 10 testes com sucesso.','O teste aceita exatamente 10 itens. Ao trocar ≤ por <, esse teste falha. Com a regra original, volta a passar.','Demonstra que o teste detecta a mudança.','Registre a saída antes e depois da mutação.'],
        'erros-de-classificacao':['A regra A cometeu só quatro erros.','A custa 23 pontos e B custa 17. Escolho B porque um falso negativo custa 7 pontos e um falso positivo custa 2.','Pondera a consequência de cada erro.','Refaça a escolha se o custo dos erros mudar.'],
        'avaliar-fluxo-de-triagem':['A confiança foi de 99%, então aprovei.','O reembolso de R$ 650 supera o limite de R$ 500. Encaminhei para revisão e registrei a exceção.','Aplica a política mesmo com confiança alta.','Teste também um pedido de exatamente R$ 500.']
    }[slug];
    if(models){
        const lesson=document.createElement('details');
        lesson.className='calibration';
        const summary=document.createElement('summary');summary.textContent='Treinar a avaliação com dois exemplos';lesson.append(summary);
        for(const [i,example] of models.slice(0,2).entries()){
            const label=document.createElement('label');
            label.textContent='Exemplo fictício '+(i+1)+' · '+example;
            const grade=document.createElement('select');
            for(const t of ['Escolha uma nota para a justificativa','1 · Insuficiente','2 · Parcial','3 · Bem fundamentada'])grade.add(new Option(t));
            const note=document.createElement('p');note.setAttribute('role','status');
            grade.onchange=()=>note.textContent=grade.selectedIndex?'Sua nota · '+grade.selectedIndex+'/3. Referência · '+(i?'3/3. '+models[2]:'1/3. O número isolado não justifica a decisão.')+' '+models[3]:'';
            label.append(grade);lesson.append(label,note);
        }
        root.append(lesson);
    }
    qualityReview(root,slug,[
        'Explique quem precisa da entrega “'+document.querySelector('h1').textContent.trim()+'” e qual decisão ela orienta.',
        text('[data-step="1"] p'),
        text('[data-step="2"] p'),
        text('.ready-list'),
        'Descreva um caso em que o resultado do teste acima não se aplica e uma medida de mitigação.',
        'Apresente uma recomendação, uma evidência e um próximo passo para o público do projeto.'
    ],()=>{
        const projects=JSON.parse(localStorage.getItem('universal-ai.colecao.v1'))?.projects||[];
        const saved=projects.find(p=>p.source===slug)?.history?.at(-1);
        if(!saved)return null;
        const notes=[...root.querySelectorAll('#avaliar textarea')].map(t=>t.value.trim());
        return notes.length===5&&[0,1,4,2,3].every((k,i)=>notes[k]===saved.draft.values[i])?saved.at:null;
    });
})();
