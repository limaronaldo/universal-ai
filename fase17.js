window.phase17=(()=>{
    const key='universal-ai.decisoes.v1';
    const add=(root,tag,text='')=>{
        const el=document.createElement(tag);el.textContent=text;root.append(el);return el;
    };
    const link=(root,text,href)=>{const a=add(root,'a',text+' →');a.href=href;return a;};
    const read=()=>JSON.parse(localStorage.getItem(key))||{};
    const clean=r=>r&&typeof r.id==='string'&&Number.isFinite(r.at)&&[0,1,2].includes(r.step)&&
        Array.isArray(r.picks)&&r.picks.length<=2&&r.picks.length>=r.step&&r.picks.length<=r.step+1&&
        r.picks.every(x=>x===0||x===1)&&Array.isArray(r.notes)&&r.notes.length===2&&r.notes.every(x=>typeof x==='string'&&x.length<=800)&&
        Array.isArray(r.hints)&&r.hints.length===2&&r.hints.every(x=>typeof x==='boolean');
    const valid=data=>Object.entries(data).every(([i,v])=>/^[0-3]$/.test(i)&&clean(v)&&Array.isArray(v.past)&&v.past.length<=500&&v.past.every(clean));
    const paths=['Comunicado','Correção de código','Seleção de modelo','Reembolsos'];
    const branches=[
        [2,'O comunicado já circulou com 80 presentes. Qual correção enviar?','Manter o número e retirar os nomes','Corrigir para 52 e citar a fonte sem telefones',1,'Corrija no mesmo canal e preserve os dados pessoais.'],
        [3,'A versão em produção passou a aceitar zero. Como conter a regressão?','Reverter, testar 0, 1, 10 e 11 e só então liberar','Testar apenas o limite superior',0,'O defeito está no limite inferior. Cubra também o superior.'],
        [5,'O modelo B foi escolhido pela menor contagem de erros. Como revisar a decisão?','Repetir a contagem no treino','Separar clientes e comparar o custo ponderado em validação',1,'O custo dos falsos negativos e a sobreposição de clientes afetam a escolha.'],
        [4,'O ROI foi superestimado. Com R$ 200 adicionais de supervisão, como proceder?','Recalcular para 12,5% e manter aprovação acima de R$ 500','Ignorar o custo e liberar todos os pedidos',0,'O ganho líquido é R$ 100 sobre R$ 800. A política continua válida.']
    ];
    const hints=['Separe presença de inscrição e use o mínimo de dados.','Teste valores imediatamente dentro e fora do intervalo.','Compare custos, não apenas a quantidade de erros.','Desconte os custos antes de calcular o retorno.'];
    function simulate(box,i,title,context,steps){
        box.id='decisao-'+i;
        add(box,'p',context);
        const area=add(box,'div'),status=add(box,'p'),history=add(box,'div');
        status.setAttribute('role','status');
        const restart=add(box,'button','Reiniciar e arquivar');
        restart.hidden=true;
        restart.onclick=()=>{
            if(!confirm('Arquivar esta tentativa e começar outra?'))return;
            const {past,...entry}=row;
            const old=row;row={...blank(),past:[entry,...past]};
            if(save())show();else row=old;
        };
        const blank=()=>({id:crypto.randomUUID(),at:Date.now(),step:0,picks:[],notes:['',''],hints:[false,false],past:[]});
        let row,base;
        function load(){
            const data=read();
            if(!valid(data))throw Error();
            base=data[i]?.id;row=data[i]||blank();
        }
        try{load();}catch{status.textContent='Dados indisponíveis. Confira o armazenamento.';return;}
        function save(){
            try{
                const data=read();
                if(data[i]?.id!==base){
                    status.textContent='Outra aba alterou este desafio. Copie seu texto antes de recarregar.';
                    return false;
                }
                row.at=Date.now();row.id=crypto.randomUUID();data[i]=row;
                if(!valid(data))throw Error();
                localStorage.setItem(key,JSON.stringify(data));base=row.id;restart.hidden=false;
                status.textContent='Salvo neste navegador · '+new Date(row.at).toLocaleTimeString('pt-BR');
                return true;
            }catch{status.textContent='Não foi possível salvar. Confira o espaço e exporte o histórico antes de sair.';return false;}
        }
        const step=(r,n)=>n&&r.picks[0]!==steps[0][4]?branches[i]:steps[n];
        function explain(r,n){
            const [k,q,a,b,correct,why]=step(r,n);
            return q+' '+[a,b][r.picks[n]]+' — '+learningSkills[k][0]+' · '+(r.picks[n]===correct?'Correto':'Rever')+'. '+why+(r.hints[n]?' Com dica.':'')+' '+r.notes[n];
        }
        function show(){
            area.replaceChildren();history.replaceChildren();
            const n=row.step;
            if(n===2){
                const notes=row.picks.map((_,j)=>explain(row,j));
                link(area,'Refletir sobre esta simulação','portfolio.html?sim='+i+'#reflexao');
                notes.forEach(text=>add(area,'p',text));
                const a=link(area,'Levar ao portfólio','#portfolio');a.dataset.import='decisao';
                a.onclick=e=>{if(!window.importDemo([title,'',context,notes.join('\n'),'Simulação · revise as justificativas','Universal AI · '+title]))e.preventDefault();};
            }else{
                if(n)add(area,'p',explain(row,0));
                const [,q,a,b]=step(row,n);
                const question=add(area,'strong',(n+1)+'/2 · '+q);question.tabIndex=-1;
                const controls=add(area,'div');
                const note=add(add(area,'label','Por que você faria isso? (opcional)'),'textarea');
                note.maxLength=800;note.value=row.notes[n];
                note.oninput=()=>{
                    row.notes[n]=note.value;
                    const feedback=area.querySelector('[role=status]');
                    if(feedback)feedback.textContent=explain(row,n);
                    save();
                };
                const hint=add(area,'details');add(hint,'summary','Dica');add(hint,'p',hints[i]);
                hint.open=row.hints[n];
                hint.ontoggle=()=>{if(hint.isConnected&&hint.open&&!row.hints[n]){row.hints[n]=true;save();}};
                [a,b].forEach((text,j)=>{
                    const button=add(controls,'button',text);
                    button.disabled=row.picks[n]!==undefined;
                    button.onclick=()=>{
                        row.picks[n]=j;
                        if(save()){show();area.querySelector('.advance').focus();}else row.picks.pop();
                    };
                });
                if(row.picks[n]!==undefined){
                    add(area,'p',explain(row,n)).setAttribute('role','status');
                    const next=add(area,'button',n?'Ver síntese':'Próxima decisão');next.className='advance';
                    next.onclick=()=>{row.step++;if(save()){show();area.querySelector('strong,a')?.focus();}else row.step--;};
                }
            }
            restart.hidden=!base;
            restart.textContent=n===2?'Refazer':'Reiniciar e arquivar';
            if(row.past.length){
                const archive=add(history,'details');add(archive,'summary','Tentativas anteriores · '+row.past.length);
                for(const old of row.past){
                    add(archive,'strong',new Date(old.at).toLocaleString('pt-BR'));
                    old.picks.forEach((_,j)=>add(archive,'p',explain(old,j)));
                    if(old.notes[old.picks.length])add(archive,'p',old.notes[old.picks.length]);
                }
            }
        }
        if(base)status.textContent='Recuperado · '+new Date(row.at).toLocaleString('pt-BR');
        show();
    }
    function today(items,free,paused,profile){
        const root=document.getElementById('hoje');
        const expanded=new Set([...root.querySelectorAll('details[open][id]')].map(node=>node.id));
        root.replaceChildren();
        add(root,'p','Hoje · '+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})).className='kicker';
        add(root,'h3',paused?'Estudos em pausa':items.length?'Seu plano de hoje':free>=5?'Prática recomendada':'Estudo livre');
        const overview=add(root,'div','');overview.id='painel24';
        import('./painel.js?v=2401').then(m=>{if(overview.isConnected)m.today(overview,profile);}).catch(()=>overview.remove());
        phase19.summary(root,profile);
        if(!paused){
            for(const item of items)link(root,item.date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · '+item.title+' · '+item.min+' min',item.href);
            add(root,'p',free>=5?Math.floor(free)+' min livres além das atividades planejadas.':'Sem horário livre no plano. Se quiser, pratique fora da agenda.');
            const active=sessions.initial();
            let pending;
            try{pending=Object.entries(read()).filter(([,r])=>r.step<2&&(r.picks.length||r.notes.some(Boolean)||r.hints.some(Boolean))).sort((a,b)=>b[1].at-a[1].at)[0];}catch{}
            if(active){
                const resume=add(root,'div','');
                sessions.resume(resume,active);
                root.insertBefore(resume,root.querySelector('#semana22'));
            }
            if(pending)link(root,'Retomar simulação · '+paths[pending[0]],'praticar.html#decisao-'+pending[0]);
            if(!active){
                phase18.schedule(root,profile,free);
            }
        }
        link(root,'Ajustar agenda','#unified');
        // A atualização da agenda também ocorre depois da navegação por fragmento.
        for(const panel of root.querySelectorAll('details[id]')){
            if(expanded.has(panel.id)||location.hash==='#'+panel.id)panel.open=true;
        }
    }
    const causes=['Escolha a causa','Conceito','Interpretação','Cálculo','Restrição ignorada','Confiança na IA','Pré-requisito'];
    const tips=['','Explique o conceito com um exemplo próprio.','Reescreva o pedido em uma frase.','Refaça a conta e verifique as unidades.','Liste os limites e teste a fronteira.','Confirme a afirmação em uma fonte independente.','Revise o fundamento antes de tentar novamente.'];
    function diagnose(root,a,refresh){
        const field=add(add(root,'label','O que levou ao erro?'),'select');
        causes.forEach((v,i)=>field.add(new Option(v,i)));
        const tip=add(root,'p');tip.setAttribute('role','status');
        let prev=a.cause||0;
        field.value=prev;tip.textContent=tips[prev];
        field.onchange=async()=>{
            const value=+field.value;
            const ok=await sessions.change(d=>{
                const row=[d.active,...d.history,...(d.archive||[])].find(s=>s?.token===a.token);
                const item=row?.answers.find(x=>x.at===a.at);
                if(!item||item.ok||(item.cause||0)!==prev){tip.textContent='O registro mudou. Recarregue para conferir.';return false;}
                item.cause=value;
            },m=>tip.textContent=m);
            if(ok){prev=a.cause=value;tip.textContent=tips[value]||'Causa removida.';refresh();}
            else field.value=prev;
        };
    }
    function retention(root,all,rows){
        const ordered=[...all].reverse(),first=new Map(),prior=new Map(),groups=[[],[],[],[]];
        for(const a of ordered){
            const n=a.x.n,date=new Date(a.at),stamp=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate());
            if(first.get(n)===stamp)continue;
            first.set(n,stamp);
            const days=(stamp-prior.get(n))/86400000;
            if(a.ok&&!a.assisted&&a.value!==undefined)prior.set(n,stamp);
            else prior.delete(n);
            if(!Number.isFinite(days)||a.assisted||a.value===undefined||!rows.includes(a))continue;
            groups[days>=30?3:days>=14?2:days>=7?1:0].push(a);
        }
        add(root,'strong','Retenção por intervalo');
        add(root,'p','Primeira resposta do dia por missão, sem dica, após acerto independente. Intervalos em dias desde a tentativa anterior.');
        const rate=(label,set,test)=>add(root,'p',label+' · '+(set.length?set.filter(test).length+'/'+set.length+' ('+Math.round(100*set.filter(test).length/set.length)+'%)'+(set.length<5?' · amostra pequena':''):'sem dados'));
        groups.forEach((g,i)=>rate(['1–6 dias','7–13 dias','14–29 dias','30 dias ou mais'][i],g,a=>a.ok));
        rate('Erros com confiança alta',rows.filter(a=>a.confidence===3),a=>!a.ok);
        rate('Recaídas após recuperação',rows.filter(a=>a.previous?.recovered&&!a.previous.assisted&&!a.assisted),a=>!a.ok);
        learningSkills.forEach(([name],i)=>{
            const set=rows.filter(a=>practice.missions[a.x.n][1]===i);
            if(set.length)rate('Acertos · '+name,set,a=>a.ok);
        });
        const counts=causes.map((label,i)=>({label,i,count:rows.filter(a=>i&&a.cause===i).length})).sort((a,b)=>b.count-a.count);
        if(counts[0].count)add(root,'p','Causa mais registrada · '+counts[0].label+' ('+counts[0].count+'). '+tips[counts[0].i]);
    }
    return {simulate,valid,today,diagnose,retention};
})();

phase18.init();

phase19.init();
