(() => {
    const el=id=>document.getElementById(id);
    function add(parent,tag,text){
        const element=document.createElement(tag);
        element.textContent=text;
        parent.append(element);
        return element;
    }
    const profiles=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
    // Cada variante preserva a competência e muda os dados ou a decisão correta.
    const cases=[
        [['O relatório registrou 80 inscrições e 52 presenças. Quantas pessoas participaram?',52],['O resumo diz que 45 terminaram. A fonte registra 45 inscritos e 31 conclusões. Quantas conclusões publicar?',31],'A contagem deve corresponder ao evento descrito na fonte.'],
        [['Um texto contém nome, CPF e uma opinião. Quantos identificadores diretos remover antes de resumir?',2],['O texto contém telefone, e-mail e CPF. Quantos desses campos são identificadores?',3],'Remova identificadores e verifique também pistas indiretas antes de enviar o texto.'],
        [['A custa R$ 200 mais R$ 30 de frete. B custa R$ 245 com entrega. Quanto economiza escolhendo a mais barata?',15],['A custa R$ 300 mais R$ 50 de frete. B custa R$ 325 com entrega. Qual a economia?',25],'Compare o custo total incluindo frete.'],
        [['O requisito aceita até 12 itens, mas a correção aceita apenas n < 12. Que valor revela a regressão?',12],['O contrato exige n > 8 e o programa usa n >= 8. Qual entrada falha?',8],'Teste o valor na fronteira entre aceitação e rejeição.'],
        [['A API retorna 25 itens por página. Para 76 itens, quantas páginas solicitar?',4],['O lote aceita 40 itens. Para 81, quantas chamadas são necessárias?',3],'Arredonde para cima e trate a última página parcial.'],
        [['O valor válido vai de 1 a 10. Quantos casos entre 0, 1, 9, 10 e 11 devem ser rejeitados?',2],['O intervalo válido vai de 2 a 4. Quantos casos entre 1, 2, 3, 5 e 6 devem ser rejeitados?',3],'Cubra valores aceitos e os imediatamente externos.'],
        [['Há 100 pessoas no treino. Das 20 no teste, 4 também aparecem no treino. Quantas manter no teste independente?',16],['De 60 amostras de teste, 9 são duplicatas do treino. Quantas restam após a remoção?',51],'Separe por entidade e elimine sobreposição antes da avaliação.'],
        [['Um falso positivo custa 2 e um falso negativo custa 8. Qual o custo de 3 positivos falsos e 2 negativos falsos?',22],['Cada alarme falso custa 3 e cada falha perdida custa 9. Quanto custam 4 alarmes falsos e 1 falha perdida?',21],'Compare os modelos pela soma dos custos ponderados pelos erros.'],
        [['A participação de textos em espanhol subiu de 12% para 27%. Qual a variação em pontos percentuais?',15],['O tráfego móvel caiu de 70% para 48%. Qual a queda em pontos percentuais?',22],'Uma mudança de distribuição exige investigar o desempenho em cada grupo.'],
        [['São 120 solicitações de 5 minutos. Metade pode ser automatizada. Quantas horas mensais são liberadas?',5],['Há 90 tarefas de 8 minutos. Um quarto pode ser automatizado. Quantas horas são liberadas?',3],'Multiplique volume, duração e fração automatizada. Converta minutos em horas.'],
        [['Fornecedor A cobra R$ 100 mais R$ 2 por consulta. B cobra R$ 400 fixos. Com quantas consultas os custos se igualam?',150],['O plano variável cobra R$ 60 mais R$ 3 por uso. O fixo custa R$ 300. Em quantos usos empatam?',80],'Divida a diferença de custos fixos pelo preço de cada uso. Compare também privacidade e suporte.'],
        [['Aprovação humana acima de R$ 500. Quantos pedidos entre 100, 500, 501 e 700 exigem aprovação?',2],['Revisão humana a partir de R$ 300. Quantos pedidos entre 299, 300, 310 e 500 seguem para revisão?',3],'Documente se o valor limite está incluído e teste a regra na fronteira.']
    ];
    const missions=el('missoes');
    missions.hidden=false;
    cases.forEach((variants,i)=>{
        if(i%3===0) add(missions,'h3',profiles[i/3]);
        const id='missao-'+i;
        const group=add(missions,'details','');
        group.id=id;
        add(group,'summary',practice.missions[i][0]);
        const logBox=add(group,'p','');
        function log(){
            const past=practice.snapshot().records[id]?.first||{};
            logBox.textContent=Object.entries(past).map(([k,a])=> (k>=500000000?'Prática '+(+k-499999999):k>=100000?'Demonstração '+(k-99999):'Cenário '+(+k+1))+' · '+a.mode+' · '+(a.ok?'acerto':'erro')+' · '+new Date(a.at).toLocaleString('pt-BR')).join(' / ');
        }
        const availability=add(group,'p','');
        function nextBank(){
            const past=practice.snapshot().records[id]?.first||{};
            const until=Math.max(0,...Object.values(past).filter(a=>a.mode==='demonstrar').map(a=>a.at))+86400000;
            availability.textContent=until>Date.now()?'Próxima demonstração em '+new Date(until).toLocaleString('pt-BR')+'. Até lá, pratique.':'Demonstração disponível · escolha um cenário inédito.';
        }
        nextBank();
        log();
        let submitted=false, assisted=false;
        const mode=challengeMode(group,i,variants,m=>{
            challenge=null;index=m===0?20:0;
            show();
        });
        const hint=group.querySelector('details');
        hint.addEventListener('toggle',()=>{if(hint.open)assisted=true;});
        const form=add(group,'form','');
        const question=add(form,'label','');
        const input=add(form,'input','');
        input.required=true;
        input.type='number';
        input.id=id+'-valor';
        question.htmlFor=input.id;
        const confidence=add(group,'select','');
        confidence.setAttribute('aria-label','Confiança antes da resposta');
        for(const [n,t] of ['Não informar','Baixa','Média','Alta'].entries())confidence.add(new Option(t,n));
        const confidenceLabel=add(group,'label','Confiança antes de responder (opcional)');
        confidence.id=id+"-confidence";confidenceLabel.htmlFor=confidence.id;
        group.insertBefore(confidenceLabel,form);
        group.insertBefore(confidence,form);
        add(form,'button','Conferir');
        const variation=add(form,'button','Outro cenário');
        const transfer=add(group,'button','Aplicar em outro contexto');
        transfer.type='button';transfer.hidden=true;
        let challenge=null;
        transfer.onclick=()=>{
            hint.open=false;
            index=index===10?11:10;
            challenge=missionProblem(i,index===10?11:3,false);
            show();input.focus();
        };
        variation.type='button';
        const result=add(form,'p','');
        result.setAttribute('role','status');
        let index=(practice.snapshot().records[id]?.attempts?.length||0)%2;
        let advanced=false;
        const inSession=new URLSearchParams(location.search).get('sessao')?.split(',').includes(String(i));
        const current=()=>challenge||(mode.value==='2'?missionProblem(i,index-100000,advanced):index<2?variants[index]:scenarios(i,index-2));
        function reserve(){
            const past=practice.snapshot().records[id]?.first||{};
            let seen={};
            try{seen=JSON.parse(localStorage.getItem('universal-ai.exposicoes.v1'))||{};}catch{}
            index=Math.max(100000,seen[id]||0,index<500000000?index+1:100000);
            const nextDemo=()=>{
                if(index>=100064&&Math.floor((index-100000)/8)%2===0)index+=8;
            };
            nextDemo();
            while(past[index]){index++;nextDemo();}
            // A chave representa o texto e as opções que o estudante efetivamente vê.
            const fingerprints=seen.texts??={};
            const recent=fingerprints[id]??=[];
            const identity=()=>current()[0].normalize('NFC').replace(/\s+/g,' ').trim();
            let tries=0;
            while(recent.includes(identity())&&tries++<128){index++;nextDemo();}
            if(recent.includes(identity()))return false;
            fingerprints[id]=[...recent,identity()].slice(-100);
            seen[id]=index+1;
            try{localStorage.setItem('universal-ai.exposicoes.v1',JSON.stringify(seen));return true;}
            catch{return false;}
        }
        let reserved=false;
        let firstSession=true;
        function show(){
            submitted=false;assisted=hint.open;transfer.hidden=true;
            confidenceLabel.hidden=confidence.hidden=mode.value==='0';confidence.disabled=false;confidence.selectedIndex=0;
            advanced=(practice.snapshot().records[id]?.attempts||[]).slice(-2).filter(a=>a.ok).length===2;
            if((inSession||Object.keys(practice.snapshot().records[id]?.first||{}).length>=2)&&mode.value==='1'&&!challenge){
                const row=practice.snapshot().records[id];
                let seed=0;
                for(const key of Object.keys(row?.first||{}))if(+key>=500000000)seed=Math.max(seed,+key-499999999);
                const fixed=firstSession&&sessions.step?.n===i?sessions.step:null;
                const item=fixed||{n:i,seed:Math.max(seed,index>=500000000?index-499999999:0),
                    hard:(row?.attempts||[]).slice(-2).filter(a=>a.ok&&a.mode!=='assistido').length===2};
                index=500000000+item.seed;
                challenge=sessions.question(item);
                firstSession=false;
            }
            if(mode.value==='2')reserved=reserve();
            question.textContent=(current()[3]?current()[3]+' · ':'')+current()[0];
            question.dataset.variant=index;
            input.value='';
            result.textContent='';
        }
        variation.onclick=()=>{challenge=null;if(mode.value!=='2')index=mode.value==='0'?20+(index+1)%10:inSession||index>=500000000?index+1:(index+1)%10;show();input.focus();};
        form.onsubmit=e=>{
            e.preventDefault();
            const problem=current();
            if(problem[3]&&problem[3]!=='Cálculo'&&![1,2].includes(input.valueAsNumber)){result.textContent='Digite 1 ou 2.';return;}
            const ok=input.valueAsNumber===problem[1];
            result.textContent=(ok?'Correto. ':'Revise. ')+(problem[2]||variants[2]);
            if(mode.value==='0') return;
            if(mode.value==='2'&&!reserved){
                result.textContent+=' Só treino. Armazenamento indisponível.';return;
            }
            if(mode.value==='2'&&submitted){
                result.textContent+=' Treino livre. Escolha outro cenário para demonstrar.';
                return;
            }
            const certainty=submitted?0:+confidence.value;
            confidence.disabled=true;
            if(certainty===3&&!ok)result.textContent+=' Prioridade de revisão · erro com confiança alta.';
            if(certainty===1&&ok)result.textContent+=' Consolide com outro cenário.';
            const counted=practice.record(id,ok,true,mode.value==='2'?'demonstrar':assisted||hint.open?'assistido':'praticar',index,certainty,problem[3]||'Prática');
            if(mode.value==='1'&&(assisted||hint.open||!ok)){
                transfer.hidden=false;
                if(counted&&(assisted||hint.open))result.textContent+=' Prática com dica registrada.';
                result.textContent+=' Tente aplicar o critério em outro contexto, sem a dica.';
            }
            if(!counted) result.textContent+=' Só treino. Use uma variante inédita e aguarde 24 h entre demonstrações da mesma missão.';
            else if(mode.value==='2') result.textContent+=' Demonstração registrada.';
            nextBank();log();
            submitted=true;
        };
        show();
    });

    const key='universal-ai.metas.v1';
    const form=el('weekly');
    const fields=[...form.querySelectorAll('select,input,textarea')];
    function read(name){
        try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}
    }
    const start=new Date();
    start.setHours(0,0,0,0);
    start.setDate(start.getDate()-(start.getDay()+6)%7);
    const weekId=[start.getFullYear(),start.getMonth()+1,start.getDate()].join('-');
    const goal=read('metas');
    const preset=[[150,5,3,1],[105,4,2,0],[120,3,2,1],[150,6,4,1],[90,3,2,1],[120,5,4,0]];
    const validRow=v=>v&&Array.isArray(v.values)&&v.values.length===fields.length&&v.values.every((x,i)=>{
        if(typeof x!=='string') return false;
        if(i===0) return [...fields[0].options].some(o=>o.value===x);
        if(fields[i].type==='number') return /^\d+$/.test(x)&&Number(x)<=Number(fields[i].max);
        return x.length<=600;
    })&&typeof v.week==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(v.week)&&
        (!v.counts||Array.isArray(v.counts)&&v.counts.length===4&&v.counts.every(n=>Number.isInteger(n)&&n>=0));
    window.validGoals=v=>validRow(v)&&(!v.edits||Array.isArray(v.edits)&&v.edits.length<=52&&v.edits.every(validRow))&&(!v.history||Array.isArray(v.history)&&v.history.length<=51&&v.history.every(validRow));
    if(window.validGoals(goal)) fields.forEach((field,i)=>{
        if(i<5||goal.week===weekId) field.value=goal.values[i];
    });
    fields[0].onchange=()=>{
        preset[fields[0].selectedIndex].forEach((v,i)=>fields[i+1].value=v);
        render();
    };
    form.oninput=render;
    function drawHistory(saved){
        const rows=[...(saved.history||[]),saved].filter(window.validGoals).reverse();
        const root=el('history-body');
        root.replaceChildren();
        if(!rows.length){add(root,'p','Salve uma semana para começar seu histórico.');return;}
        const peak=Math.max(1,...rows.map(r=>+r.values[5]));
        const table=add(root,'table','');
        add(table,'caption','Semanas salvas · minutos informados e atividades registradas');
        const head=add(table,'tr','');
        for(const label of ['Semana','Minutos','Desafios','Revisões','Projetos']) add(head,'th',label).scope='col';
        for(const [i,r] of rows.entries()){
            const tr=add(table,'tr','');
            const date=r.week.split('-').reverse().join('/');
            add(tr,'th',date).scope='row';
            const cell=add(tr,'td',r.values[5]);
            const bar=add(cell,'meter','');
            bar.max=peak;bar.value=+r.values[5];bar.setAttribute('aria-label','Minutos em '+date);
            for(let k=1;k<=3;k++) add(tr,'td',r.counts?.[k]??'—');
            const details=add(root,'details','');
            add(details,'summary',date+' · '+r.values[0]);
            add(details,'p','Metas · '+r.values.slice(1,5).join(' / ')+' (minutos, desafios, revisões, projetos)');
            ['Aprendi','Dificuldade','Próximo passo'].forEach((name,j)=>add(details,'p',name+' · '+(r.values[6+j]||'—')));
            if(i===0&&rows[1]){
                const delta=+r.values[5]-Number(rows[1].values[5]);
                root.prepend(Object.assign(document.createElement('p'),{textContent:'Minutos em relação à semana salva anterior · '+(delta>0?'+':'')+delta}));
            }
        }
        add(root,'button','Baixar diário JSON').onclick=()=>{
            const link=document.createElement('a');
            link.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}));
            link.download='diario-universal-ai.json';link.click();
            setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        };
    }
    let totals;
    drawHistory(goal);
    form.onsubmit=e=>{
        e.preventDefault();
        try {
            render();
            const last=read('metas');
            const {history=[],edits,...prior}=last;
            const previous=validRow(prior)&&prior.week!==weekId?[...history,prior]:history;
            const saved={values:fields.map(f=>f.value),week:weekId,counts:totals,history:previous.slice(-51)};
            saved.edits=[...(last.edits||[]),...(last.week===weekId?[{week:weekId,values:last.values}]:[])].slice(-52);
            localStorage.setItem(key,JSON.stringify(saved));
            window.dispatchEvent(new Event('weekly-saved'));
            drawHistory(saved);
            el('weekly-msg').textContent='Metas e retrospectiva salvas neste navegador.';
        }catch{el('weekly-msg').textContent='Não foi possível salvar neste aparelho.';}
    };
    window.reviewPlan=sessions.plan;
    sessions.attach();
    const {levels,criteria}=phase19;
    const omitted=new Set();
    function include(card,key,title){
        const label=add(card,'label','');
        const input=add(label,'input','');
        input.type='checkbox';input.checked=!omitted.has(key);
        input.onchange=()=>{
            if(input.checked)omitted.delete(key);
            else omitted.add(key);
            if(card.querySelector('input')===input){
                for(const detail of card.querySelectorAll('input'))if(detail!==input)detail.disabled=!input.checked;
            }
        };
        if(card.querySelector('input')!==input)input.disabled=!card.querySelector('input').checked;
        label.append(title);
    }
    let passport=[];
    function render(){
        const {records,tasks}=practice.snapshot();
        const rows=Object.entries(records);
        const saved=read('colecao').projects||[];
        const collection=Array.isArray(saved)?saved:[];
        const assessed=evidenceRules.assess(collection);
        const week=rows.filter(([,r])=>r.attempts?.some(a=>a.at>=start));
        const counts=[fields[5].value,week.length,week.filter(([,r])=>r.attempts.some(a=>a.review&&a.at>=start)).length,
            assessed.filter(p=>p.counts&&p.item.history.some(h=>Date.parse(h.at)>=start)).length];
        totals=counts.map(Number);
        el('weekly-count').textContent=['Minutos declarados','Desafios distintos','Desafios revistos no prazo ou depois','Projetos salvos'].map((n,i)=>n+' '+counts[i]+'/'+fields[i+1].value).join(' · ');
        const board=el('competency-board');
        board.replaceChildren();
        add(board,'h3','Conhecimento, aplicação e retenção');
        add(board,'p','A autoavaliação orienta o plano. Os três indicadores abaixo usam tentativas, entregas e revisões registradas.');
        const tiles=add(board,'div','');tiles.className='ua-grid';
        const pass=el('passport-body');
        pass.replaceChildren();passport=[];
        const map=document.createElement('nav');map.className='map29';map.setAttribute('aria-label','Saltar para uma competência');
        if(pass.previousElementSibling?.classList.contains('map29'))pass.previousElementSibling.remove();
        pass.before(map);
        learningSkills.forEach(([name],i)=>{
            const entries=rows.filter(([id])=>tasks.get(id).skill===i);
            const projects=assessed.filter(p=>p.counts&&p.item.skill===i);
            const tile=add(tiles,'article','');
            add(tile,'strong',name);
            const {level,dimensions,next,correct,retained,demos}=phase18.domain(tile,i,entries,projects);
            for(const [label,value] of dimensions){
                const link=add(tile,'a',label+' · '+value);
                link.href='aprendizado.html#evidencia-'+i;
            }
            const history=entries.flatMap(([key,r])=>(r.attempts||[]).map(a=>({activity:key,variant:a.variant,assisted:practice.classify(a)==='apoio',replay:!!a.replay,review:!!a.review,assessment:a.format||'Versão não registrada',title:tasks.get(key).title,at:a.at,ok:a.ok,confidence:a.confidence,format:a.format,mode:a.replay?'Treino antecipado':a.review?(a.mode==='assistido'?'Revisão com dica':'Revisão'):a.mode==='demonstrar'?'Demonstração':a.mode==='assistido'?'Com dica':'Prática'}))).sort((a,b)=>b.at-a.at);
            const bank=memory28.project(read('questoes'));
            const attempts=(bank.attempts||[]).filter(x=>x.skill===i);
            for(const x of attempts)history.push({activity:'q'+x.id,review:!!x.review,at:x.at,title:x.title,ok:x.ok,assessment:x.format||'Questão',mode:x.review?'Revisão':'Prática',confidence:x.confidence});
            history.sort((a,b)=>b.at-a.at);
            const stage=['A iniciar','Conhecendo','Compreendendo','Aplicando','Demonstrando','Consolidado'][level];
            passport.push({skill:i,stage,name,level,dimensions,status:levels[level],criterion:criteria[level],history,projects:projects.map(p=>({index:p.index,version:p.item.history.length,name:p.item.name,date:p.item.history.at(-1).at}))});
            const card=add(pass,'article','');
            card.id='evidencia-'+i;
            const jump=add(map,'a',name+' · '+level+'/5');jump.href='#'+card.id;
            const bar=add(jump,'progress','');bar.max=5;bar.value=level;
            bar.setAttribute('aria-label',name+' · '+stage);
            add(jump,'small',next);
            add(card,'strong',name+' · '+levels[level]);
            add(card,'p',dimensions.map(d=>d.join(' · ')).join(' / '));
            add(card,'p',stage+' · '+level+'/5 · '+criteria[level]);
            if(attempts.length)add(card,'p','Questões por tema · '+attempts.filter(x=>x.ok).length+'/'+attempts.length+' acertos.');
            for(const x of [...new Map(attempts.map(x=>[x.id,x])).values()].reverse().slice(0,3))
                add(card,'a','Reabrir '+x.title).href='aprendizado.html?questao='+x.id+'#questoes26';
            add(card,'p',next);
            include(card,name,'Incluir '+name);
            if(history.length)include(card,name+'-history','Incluir histórico de '+name);
            for(const p of projects)include(card,name+'-'+p.index,'Incluir '+p.item.name+' · v'+p.item.history.length);
            const count=(n,one,many)=>n+' '+(n===1?one:many);
            add(card,'p',[count(correct.length,'desafio com último acerto','desafios com último acerto'),count(retained.length,'confirmado em revisão','confirmados em revisão'),count(projects.length,'projeto documentado','projetos documentados'),count(demos.length,'demonstração','demonstrações')].join(' · '));
            const timeline=add(card,'details');
            add(timeline,'summary','Evolução e evidências · 30, 90 e 180 dias');
            for(const days of [30,90,180]){
                const rows=history.filter(x=>x.at>=Date.now()-days*86400000);
                add(timeline,'p',days+' dias · '+(rows.length?rows.filter(x=>x.ok&&!x.assisted&&!x.replay).length+'/'+rows.length+' acertos sem ajuda':'sem tentativas detalhadas'));
            }
            const demo=history.find(x=>x.ok&&!x.assisted&&!x.replay&&!x.activity.startsWith('q')&&!x.activity.startsWith('quiz-'));
            add(timeline,'p',demo?'Última aplicação independente · '+new Date(demo.at).toLocaleDateString('pt-BR')+' · '+demo.title+(Date.now()-demo.at>90*86400000?' · revalide com um novo desafio.':''):'Ainda sem aplicação independente registrada.');
            const milestones=history.slice().reverse();
            for(const [label,test] of [['Primeira tentativa',()=>true],['Primeiro acerto independente',a=>a.ok&&!a.assisted&&!a.replay],['Primeira revisão correta',a=>a.ok&&!a.assisted&&!a.replay&&a.review]]){
                const event=milestones.find(test);
                if(event)add(timeline,'p',label+' · '+new Date(event.at).toLocaleDateString('pt-BR')+' · '+event.title);
            }
            for(const {item} of projects){
                const versions=item.history;
                add(timeline,'strong',item.name+' · '+versions.length+' versão(ões)');
                versions.forEach((v,j)=>{
                    const prior=versions[j-1];
                    const changes=prior?v.draft.values.slice(0,5).filter((value,k)=>value!==prior.draft.values[k]).length:0;
                    if(prior&&changes){
                        const comparison=add(timeline,'details');
                        add(comparison,'summary','Comparar v'+j+' e v'+(j+1));
                        ['Problema','Hipótese','Experimento','Resultado','Decisão'].forEach((label,k)=>{
                            if(prior.draft.values[k]===v.draft.values[k])return;
                            add(comparison,'strong',label);
                            add(comparison,'p','Antes · '+(prior.draft.values[k]||'Sem registro'));
                            add(comparison,'p','Agora · '+(v.draft.values[k]||'Sem registro'));
                        });
                    }
                    add(timeline,'p','v'+(j+1)+' · '+new Date(v.at).toLocaleDateString('pt-BR')+(prior?' · '+changes+' de 5 campos alterados':' · primeira entrega'));
                });
            }
            if(history.length){
                const log=add(card,'details','');
                add(log,'summary','Histórico de tentativas · '+history.length);
                for(const a of history)add(log,'p',new Date(a.at).toLocaleString('pt-BR')+' · '+a.title+' · '+a.mode+' · '+a.assessment+' · '+a.activity+' · '+(a.ok?'acerto':'rever'));
            }
            for(const [key] of correct){
                const task=tasks.get(key);
                const url=task.href||'#revisoes';
                add(card,'a',task.title).href=url==='#revisoes'?'#'+key:url.startsWith('#')?'praticar.html'+url:url;
            }
            for(const p of assessed.filter(p=>p.item.skill===i)){
                add(card,'a',p.item.name+' · '+p.status).href='portfolio.html?item='+p.index+'#collection';
            }
            add(card,'a','Praticar →').href='#ramo-'+i;
        });
        drawRadar(passport);
    }
    function selected(){
        return passport.filter(item=>!omitted.has(item.name)).map(item=>({
            ...item,
            history:omitted.has(item.name+'-history')?[]:item.history,
            projects:item.projects.filter(p=>!omitted.has(item.name+'-'+p.index))
        }));
    }
    function exportData(){
        return {version:3,rubric:'Universal AI · 2.0',issued:new Date().toISOString(),type:'Universal AI · Registro pessoal autodeclarado, sem certificação ou vínculo universitário.',
            criteria:'O nível considera todos os registros locais. O titular selecionou as evidências exibidas. Projeto documentado exige três descrições distintas válidas e seis pontos de dez.',
            passport:selected()};
    }
    function sheet(data){
        const page=document.createElement('article');
        add(page,'h1','Passaporte de aprendizagem');
        add(page,'p',data.type+' · Critérios '+data.rubric);
        add(page,'p',new Date(data.issued).toLocaleDateString('pt-BR')+' · '+data.criteria);
        for(const item of data.passport){
            add(page,'h2',item.name+' · '+item.status);
            const bar=add(page,'progress',item.level+'/5');bar.max=5;bar.value=item.level;bar.setAttribute('aria-label',item.level+'/5');
            add(page,'p',item.criterion);
            add(page,'p',item.dimensions.map(d=>d.join(' · ')).join(' / '));
            for(const project of item.projects)add(page,'p',project.name+' · v'+project.version+' · '+new Date(project.date).toLocaleDateString('pt-BR'));
            for(const a of item.history)add(page,'p',new Date(a.at).toLocaleString('pt-BR')+' · '+a.title+' · '+a.mode+' · '+a.assessment+' · '+a.activity+' · '+(a.ok?'acerto':'rever'));
        }
        return page;
    }
    function downloadPass(content,type,ext){
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([content],{type}));
        a.download='passaporte.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    el('pass-json').onclick=()=>downloadPass(JSON.stringify(exportData(),null,2),'application/json','json');
    el('pass-en').onclick=()=>{
        const page=document.createElement('main');
        add(page,'h1','Universal AI · Learning passport');
        add(page,'p','Self-reported record, not a certification. Levels include local activity. Only selected evidence is shown. Project titles remain in their original language.');
        add(page,'p',new Date().toISOString().slice(0,10));
        for(const item of selected()){
            const name=['Everyday AI','Prompting','Critical thinking','Programming','Automation','AI foundations'][item.skill];
            add(page,'h2',name+' · '+['Not started','Exploring','Understanding','Applying','Demonstrating','Consolidated'][item.level]);
            const bar=add(page,'progress',item.level+'/5');bar.max=5;bar.value=item.level;bar.setAttribute('aria-label',item.level+'/5');
            add(page,'p',['Choose a resource.','Started a learning activity.','Answered independently.','Completed an independent challenge.','Applied the skill and documented a project.','Demonstrated transfer and completed a delayed review.'][item.level]);
            for(const p of item.projects)add(page,'p',p.name+' · v'+p.version+' · '+p.date.slice(0,10));
            for(const a of item.history)add(page,'p',new Date(a.at).toISOString().slice(0,10)+' · '+a.activity+' · '+(a.ok?'Correct':'Needs review')+(a.replay?' · Early practice':a.assisted?' · Assisted':''));
        }
        downloadPass('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Learning passport</title><style>body{max-width:46rem;margin:auto;padding:5%;font:16px/1.5 system-ui;color:#102844;overflow-wrap:anywhere}</style>'+page.outerHTML+'</html>','text/html;charset=utf-8','html');
    };
    el('pass-html').onclick=()=>{
        const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Passaporte · Universal AI</title><style>body{font:1rem/1.55 system-ui;color:#0b203c;max-width:46rem;margin:auto;padding:5%;overflow-wrap:anywhere}h2{border-top:2px solid #bb914f;padding-top:1rem;break-after:avoid}</style><body>';
        downloadPass(html+sheet(exportData()).outerHTML+'</body></html>','text/html;charset=utf-8','html');
    };
    el('pass-pdf').onclick=()=>{
        const page=sheet(exportData());page.id='portfolio-print';
        document.body.append(page);
        window.addEventListener('afterprint',()=>page.remove(),{once:true});window.print();
    };
    el('pass-export').onclick=()=>downloadPass([...sheet(exportData()).children].map(el=>el.textContent).join('\n'),'text/plain;charset=utf-8','txt');
    for(const event of ['collectionchange','evidencechange','pageshow','storage','tutor26']) window.addEventListener(event,render);
    render();
})();
