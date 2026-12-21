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
    add(panel,'p','Autoavaliação orientativa. Use os critérios do roteiro acima. Não inclua dados pessoais. O rascunho é salvo automaticamente neste navegador.');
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
    save.onclick=()=>{
        try {
            const all=JSON.parse(localStorage.getItem(key))||{};
            if(!persist())return;
            all[slug]=values();
            current=all[slug];
            localStorage.setItem(key,JSON.stringify(all));
            status.textContent='Avaliação salva neste navegador.';
        } catch {status.textContent='Não foi possível salvar. Baixe o relato.';}
    };
    download.onclick=()=>{
        const parts=values().flatMap(([,text],i)=>text?[criteria[i][0]+'\n'+text]:[]);
        if(!parts.length&&!reason.value){status.textContent='Escreva ao menos uma justificativa.';return;}
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([[document.querySelector('h1').textContent,...parts,reason.value].join('\n\n')],{type:'text/plain;charset=utf-8'}));
        link.download=slug+'.txt';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    const guide=document.getElementById('version-guide');
    const phase=add(panel,'div','');
    const stages=['Resolver','Melhorar','Demonstrar'];
    const prompts=['Qual foi o resultado inicial?','O que mudou, por quê e qual evidência mostra a diferença?','Qual condição mudou e como você verificou a decisão no novo cenário?'];
    const reason=add(add(phase,'label','Registro da evolução '),'textarea','');
    reason.maxLength=1000;
    const drafts='universal-ai.evolucoes.v1';
    const notice=add(phase,'p','');
    notice.setAttribute('role','status');
    const discard=add(phase,'button','Descartar rascunho e voltar à avaliação salva');
    let base;
    function persist(clear=false){
        try{
            const all=JSON.parse(localStorage.getItem(drafts))||{};
            if(all[slug]?.id!==base||JSON.stringify(JSON.parse(localStorage.getItem(key))?.[slug])!==JSON.stringify(current)){
                notice.textContent='Outra aba alterou a avaliação. Baixe seu relato antes de recarregar.';
                return false;
            }
            if(clear)delete all[slug];
            else all[slug]={id:crypto.randomUUID(),at:Date.now(),text:reason.value,rows:fields.map(f=>[f.level.selectedIndex,f.note.value])};
            localStorage.setItem(drafts,JSON.stringify(all));
            base=all[slug]?.id;
            notice.textContent=clear?'Rascunho removido.':'Rascunho salvo às '+new Date().toLocaleTimeString('pt-BR');
            return true;
        }catch{notice.textContent='Falha ao salvar rascunho. Baixe seu relato.';return false;}
    }
    function restore(row){
        fields.forEach(({level,note},i)=>{
            level.selectedIndex=row?.rows[i][0]??current?.[i]?.[0]??0;
            note.value=row?.rows[i][1]??current?.[i]?.[1]??'';
        });
        reason.value=row?.text||'';
        base=row?.id;
        review();
    }
    try{
        const row=JSON.parse(localStorage.getItem(drafts))?.[slug];
        if(row){restore(row);notice.textContent='Rascunho recuperado de '+new Date(row.at).toLocaleString('pt-BR');}
    }catch{notice.textContent='Rascunho indisponível.';}
    panel.oninput=()=>{review();status.textContent='';persist();};
    discard.onclick=()=>{if(confirm('Descartar as alterações deste rascunho?')&&persist(true))restore();};
    const heading=add(phase,'p','');
    function refreshStage(){
        try{
            const saved=JSON.parse(localStorage.getItem('universal-ai.colecao.v1'))?.projects?.find(p=>p.source===slug);
            const step=Math.min(2,saved?.history?.filter(v=>v.evolution).length||0);
            heading.textContent=guide.textContent='Etapa sugerida · '+stages[step]+' · '+prompts[step];
            if(saved) add(guide,'a',' Comparar versões →').href='../../portfolio.html?projeto='+encodeURIComponent(slug)+'#collection';
        }catch{heading.textContent='Histórico indisponível.';}
    }
    refreshStage();
    const reflection=add(panel,'a','Escrever reflexão sobre este projeto →');status.before(reflection);reflection.href='../../portfolio.html?origem='+encodeURIComponent(slug)+'#reflexao';
    const transfer=add(panel,'button','Adicionar ao meu portfólio');
    transfer.onclick=()=>{
        if(!persist())return;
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
            const evolution=reason.value.trim();
            const stage=stages[Math.min(2,item.history.filter(v=>v.evolution).length)];
            if(evolution&&item.history.some(v=>v.evolution===evolution)){
                status.textContent='Descreva uma mudança diferente da versão anterior.';return;
            }
            if(evolution&&item.history.length&&item.history.at(-1).draft.values.slice(0,5).every((v,i)=>v===draft.values[i])){
                status.textContent='Atualize também a solução ou as evidências antes de registrar outra etapa.';return;
            }
            item.history.push({...(evolution?{evolution,stage}:{}),at:new Date().toISOString(),draft,ratings:[0,1,4,2,3].map(i=>rows[i][0])});
            const raw=JSON.stringify(archive);
            if(new Blob([raw]).size>4000000) throw Error();
            localStorage.setItem(archiveKey,raw);
            save.click();reason.value="";persist(true);refreshStage();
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
    "revisar-resumo-com-fontes": [
        "A reunião é quinta às 15h.",
        "O aviso confirma quinta.",
        "Retirei 15h porque o aviso só confirma quinta. Pedi ao organizador que confirme o horário."
    ],
    "documentar-ia-nos-estudos": [
        "Usei IA no trabalho.",
        "Usei IA para organizar o índice.",
        "Registrei o pedido e o índice gerado. Removi uma seção sem fonte e conferi as demais com a bibliografia."
    ],
    "revisar-decisao-automatizada": [
        "O sistema negou, então acabou.",
        "Solicitei revisão da negativa.",
        "A renda usada estava desatualizada. Anexei o comprovante corrigido e pedi revisão humana antes do prazo."
    ],
    "verificar-afirmacoes-da-ia": [
        "80 pessoas melhoraram.",
        "O relatório registra 80 participantes.",
        "Há 80 participantes. Sem medir o desempenho antes e depois, só posso afirmar participação."
    ],
    "declarar-uso-de-ia": [
        "Tudo foi escrito por mim.",
        "Um assistente revisou o texto.",
        "Declarei a revisão de estilo na introdução e mantive o original. Rejeitei uma mudança que alterava o resultado."
    ],
    "teste-de-regressao": [
        "A correção funcionou.",
        "O caso vazio agora retorna zero.",
        "O teste vazio falhava antes e agora retorna zero. Também conferi que uma lista com 2 e 3 continua somando 5."
    ],
    "testes-de-mutacao": [
        "Rodei dez testes.",
        "Incluí um teste com dez itens.",
        "Com dez itens, trocar ≤ por < faz o teste falhar. Restaurei a regra e confirmei que voltou a passar."
    ],
    "testar-api-de-previsao": [
        "A API responde.",
        "O pedido válido devolveu 200.",
        "Conferi a probabilidade entre 0 e 1 e o tipo numérico. Sem o campo obrigatório a API rejeitou o pedido com 422."
    ],
    "classificacao-de-texto": [
        "O texto parece positivo.",
        "Classifiquei “gostei” como positivo.",
        "“Gostei” foi positivo, mas “não gostei” também. Separei casos de negação para revisar antes de usar o modelo."
    ],
    "validar-exportacao-onnx": [
        "O arquivo abriu.",
        "A previsão exportada foi 0,81.",
        "No mesmo lote, o maior desvio foi 0,0002, abaixo da tolerância de 0,001. Ainda falta testar outra plataforma."
    ],
    "comparar-previsoes-em-python": [
        "O modelo B é melhor.",
        "O erro médio de B foi 3.",
        "No mesmo conjunto reservado, o erro absoluto médio caiu de 5 para 3. Verificarei se o ganho se mantém em outra semana."
    ],
    "erros-de-classificacao": [
        "A regra A só errou quatro vezes.",
        "B custa 17 pontos e A custa 23.",
        "Escolhi B pelo custo de 17 contra 23, com peso 7 para falso negativo e 2 para falso positivo. Reavalio se os pesos mudarem."
    ],
    "classificacao-por-satelite": [
        "Acertou quase tudo.",
        "Separei imagens por região.",
        "Reservei uma região inteira para teste para evitar vizinhos no treino. A queda de 90% para 74% limita o uso em regiões novas."
    ],
    "efeito-causal-e-associacao": [
        "A campanha causou o aumento.",
        "As vendas cresceram durante a campanha.",
        "As vendas subiram 8%, mas houve desconto simultâneo. Compararei lojas semelhantes sem campanha antes de atribuir o efeito."
    ],
    "alertas-de-anomalias": [
        "Todos os alertas são falhas.",
        "O limite gerou dez alertas.",
        "Dos dez alertas, quatro eram falhas. Antes de subir o limite, vou medir quantas falhas deixariam de ser detectadas."
    ],
    "importancia-por-permutacao": [
        "A idade causa o resultado.",
        "Permutar idade reduziu a precisão.",
        "A precisão caiu de 84% para 79% no teste após permutar idade. Vou repetir a permutação e verificar variáveis correlacionadas."
    ],
    "calibrar-probabilidades": [
        "A previsão de 80% está certa.",
        "Comparei previsões de 80% com os resultados.",
        "Em cem previsões próximas de 80%, só 62 se confirmaram. Há excesso de confiança nessa faixa. Vou conferir outra amostra."
    ],
    "anomalias-com-autoencoder": [
        "Erro alto prova fraude.",
        "Marquei erros de reconstrução acima de 0,1.",
        "Fixei 0,1 na validação e encontrei três falsos alarmes no teste. Vou revisar esses casos antes de bloquear operações."
    ],
    "interpretar-classificacao-de-imagem": [
        "A área vermelha explica tudo.",
        "O mapa destaca o fundo da imagem.",
        "Ao ocultar o fundo, a pontuação caiu de 0,9 para 0,4. Vou variar o cenário para investigar dependência do fundo."
    ],
    "triagem-com-revisao-humana": [
        "A IA decide tudo.",
        "Encaminhei pedidos sem documento.",
        "Faltou o comprovante. Suspendi a decisão, registrei o motivo e encaminhei ao analista com prazo de um dia útil."
    ],
    "escolher-piloto-de-automacao": [
        "Vamos automatizar tudo.",
        "Escolhi a triagem de dúvidas.",
        "Escolhi 60 dúvidas repetitivas e excluí cobranças. Compararei tempo e retrabalho com o processo manual durante uma semana."
    ],
    "estimar-ganho-com-ia": [
        "Economizamos muito.",
        "Dez tarefas de seis minutos liberam uma hora.",
        "Dos 60 minutos brutos descontei 20 de revisão. Restam 40 minutos antes dos custos de implantação."
    ],
    "desativacao-de-sistema-de-ia": [
        "Desliguei o modelo.",
        "Voltei ao processo manual.",
        "Pausei a fila, reconciliei os pedidos em aberto e confirmei a retomada manual. A reativação exige nova aprovação."
    ],
    "avaliar-fluxo-de-triagem": [
        "Confiança de 99%, então aprovei.",
        "O pedido excede o limite.",
        "R$ 650 supera a alçada de R$ 500. Mesmo com confiança alta, registrei a exceção e solicitei revisão humana."
    ],
    "simular-falhas-de-agentes": [
        "O agente tentou de novo.",
        "Simulei uma interrupção no pagamento.",
        "Após a interrupção consultei o recibo antes de repetir. Usei o mesmo identificador e confirmei uma única cobrança."
    ],
    "comparar-instrucoes-para-ia": [
        "O segundo pedido é melhor.",
        "O segundo pedido devolveu a tabela.",
        "Com os mesmos cinco textos, o segundo pedido respeitou o formato em quatro casos contra dois. Ainda preciso conferir os fatos."
    ]
}[slug];
    if(models){
        const lesson=document.createElement('details');
        lesson.className='calibration';
        const summary=document.createElement('summary');summary.textContent='Treinar a avaliação com três exemplos';lesson.append(summary);
        for(const [i,example] of [1,2,0].map(k=>models[k]).entries()){
            const label=document.createElement('label');
            label.textContent='Exemplo fictício '+(i+1)+' · '+example;
            const grade=document.createElement('select');
            for(const t of ['Avalie a justificativa','1 · Insuficiente','2 · Adequado','3 · Excelente'])grade.add(new Option(t));
            const note=document.createElement('p');note.setAttribute('role','status');
            const expected=[2,3,1][i];
            const reason=['A conclusão não apresenta evidência suficiente.','Há uma ação ou observação concreta. Falta explicar o critério ou o limite.','A justificativa liga evidência, decisão e uma verificação ou ressalva.'][expected-1];
            grade.onchange=()=>note.textContent=grade.selectedIndex?'Sua nota · '+grade.selectedIndex+'/3. Referência · '+expected+'/3. '+reason+' Compare com o critério do projeto · '+text('.ready-list'):'';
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
