// Uma família pode gerar uma evidência por dia local. A projeção não altera os backups antigos.
window.memory28=(()=>{
    const family=id=>id%10===9?id:Math.floor(id/10)*10+id%5;
    const day=t=>new Date(t).toLocaleDateString('sv-SE');
    // A escolha 1 era a orientação correta nas versões anteriores do par 13/18.
    function reconcile(x){
        if(x.rev===31||![13,16,18].includes(x.id))return x;
        if(x.choice==null)return {...x,ungraded:true};
        const choice=x.id===16?x.choice:[1,0,2][x.choice];
        const ok=x.id===16?choice!==0:choice===0;
        const days=ok&&x.confidence===3?2:1;
        const due=new Date(x.at);due.setDate(due.getDate()+days);
        return {...x,rev:31,corrected:true,originalChoice:x.choice,choice,ok,days,due:+due,misses:ok?0:1};
    }
    function project(data){
        const seen=new Set(),latest=new Map(),attempts=[];
        const rows=[...Object.values(data.last||{}),...(data.attempts||[])].sort((a,b)=>a.at-b.at);
        const archived=new Set(Object.values(data.last||{}));
        let ungraded=0;
        for(const raw of rows){
            const x=reconcile(raw);
            if(x.ungraded){if(!archived.has(raw))ungraded++;continue;}
            const group=family(x.id),k=group+'-'+day(x.at);
            if(seen.has(k))continue;
            seen.add(k);
            const request=data.advance35?.[group];
            latest.set(group,request&&request.base===x.at&&request.due<x.due?{...x,due:request.due,advanced:true}:x);
            if(!archived.has(raw))attempts.push(x);
        }
        return {...data,attempts,latest,ungraded,extra:(data.attempts||[]).length-attempts.length-ungraded};
    }
    function trend(rows){
        const recent=rows.slice(-5),before=rows.slice(-10,-5);
        const hits=a=>a.filter(x=>x.ok).length;
        const confident=recent.filter(x=>!x.ok&&x.confidence===3).length;
        const forgotten=recent.some((x,i)=>!x.ok&&x.review&&rows.slice(0,rows.length-recent.length+i).some(y=>family(x.id)===family(y.id)&&y.ok));
        const stalled=before.length===5&&recent.length===5&&hits(recent)<=hits(before)&&hits(recent)<4;
        const reason=forgotten?'Um acerto anterior virou erro na revisão. Recupere a ideia sem consultar.':
            confident>=2?'Dois ou mais erros com alta confiança. Confira a fonte e justifique cada escolha.':
            stalled?'Sem avanço nos dois últimos blocos. Retome os fundamentos antes de prosseguir.':
            recent.filter(x=>x.ok&&x.confidence===1).length>=2?'Você acertou com dúvida mais de uma vez. Explique o raciocínio em voz alta.':'';
        return {reason,boost:forgotten?6:confident>=2?4:stalled?3:0,
            text:(before.length?hits(before)+'/'+before.length+' → ':'')+hits(recent)+'/'+recent.length+' acertos recentes. '};
    }
    const alternate=id=>id%10===9||id%10===4?id:id%10<4?id+5:id-5;
    const available=(x,today=day(Date.now()))=>!x||day(x.at)<today&&day(x.due||x.at)<=today&&(!x.advanced||Date.now()>=x.due);
    return {reconcile,family,day,project,trend,alternate,available};
})();
// O gerador fornece a mesma classificação para o guia, as fichas e o diário.
window.phase19=(()=>{
    const projects=Object.fromEntries(Object.values(guideSequence).filter(r=>r.slug&&Number.isInteger(r.skill)).map(r=>[r.slug,r]));
    const levels=['A iniciar','Conhecer','Compreender','Aplicar','Demonstrar','Consolidar'];
    const criteria=['Escolha um material.','Leitura declarada ou atividade iniciada.','Prática independente ou dois acertos seguros em conhecimentos distintos.','Aplicação prática independente.','Aplicação com projeto documentado.','Revisão posterior e transferência independente.'];
    const add=(root,tag,text='')=>{const node=document.createElement(tag);node.textContent=text;root.append(node);return node;};
    const get=id=>document.getElementById(id);
    const read=name=>{try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}};
    const day=t=>new Date(t).toLocaleDateString('sv-SE');
    function domain(tile,i,entries,projects){
        const skill=learningSkills[i];
        const studied=!!read('estudo').done?.some(id=>routes22.byId.get(id)?.skill===i);
        const correct=entries.filter(([,r])=>r.ok&&r.attempts?.length&&practice.classify(practice.basis(r))!=='apoio');
        const applied=correct.filter(([id])=>!id.startsWith('quiz-'));
        const transfer=correct.some(([id])=>/^(transferir|avancado)-/.test(id));
        const projectDate=Math.min(...projects.map(p=>Date.parse(p.item.history.at(-1).at)));
        const reviewed=applied.some(([,r])=>r.attempts.some(a=>a.ok&&a.review&&a.mode!=='assistido'&&a.at>projectDate&&
            r.attempts.some(b=>b.ok&&b.mode!=='assistido'&&b.at<=a.at-86400000)));
        const bank=memory28.project(read('questoes'));
        const questions=[...bank.latest.values()].filter(x=>x.skill===i);
        const level=!correct.length?(new Set(questions.filter(x=>x.ok&&x.confidence===3).map(x=>memory28.family(x.id))).size>=2?2:Number(studied||!!entries.length||!!questions.length)):!applied.length?2:!projects.length?3:reviewed&&transfer?5:4;
        const next=['Estude um material.','Acerte sem usar dicas.','Aplique em um desafio.','Documente uma entrega.',transfer?'Faça uma revisão espaçada sem dica.':'Transfira o aprendizado para outro contexto.','Mantenha a prática espaçada.'][level];
        if(!tile)return {level,next};
        const retained=correct.filter(([,r])=>r.attempts.some(a=>a.ok&&a.review&&a.mode!=='assistido'));
        const demos=correct.filter(([,r])=>Object.values(r.first||{}).some(a=>a.ok&&a.mode==='demonstrar'));
        const box=add(tile,'details');
        add(box,'summary','Domínio · '+levels[level]+' · '+level+'/5');
        add(box,'p',criteria[level]+' Leitura declarada · '+(studied?'sim':'não')+'. Atividades com acerto independente · '+correct.length+'. Projetos documentados · '+projects.length+'.');
        const dimensions=[['Conhecimento',correct.length?'Acerto sem dica':levels[level]],['Aplicação',applied.length?'Prática independente':'Pendente'],['Retenção',reviewed?'Confirmada':'Pendente']];
        const link=add(tile,'a',next+' →');
        link.href=!level?'catalogo.html#'+skill[4][0]:level===3?'projetos/'+skill[3]+'/':level>=4&&transfer?'#revisoes':'praticar.html#transferir-'+transferExercises.findIndex(x=>x[0]===i);
        return {level,dimensions,next,correct,retained,demos};
    }
    const validOrder=q=>Array.isArray(q)&&new Set(q).size===q.length&&q.every(id=>/^missao-([0-9]|1[01])$/.test(id));
    const validSlot=p=>p&&[5,10,15,30,60].includes(p.minutes)&&/^\d{4}-\d\d-\d\d$/.test(p.date);
    const validPlan=p=>validSlot(p)&&validOrder(p.order)&&p.order.length===p.minutes/5&&
        (p.queue===undefined||validOrder(p.queue)&&p.order.every((id,i)=>p.queue[i]===id))&&
        (p.history===undefined||Array.isArray(p.history)&&p.history.length<=8&&
            p.history.every(h=>validSlot(h)&&validOrder(h.queue)&&h.queue.length>=h.minutes/5));
    function schedule(root,profile,free){
        const pool=sessions.plan(60);
        const date=day(Date.now()),saved=read('hoje')[profile],data=read('sessoes');
        const last=data.history?.find(r=>r.daily?.profile===profile);
        const priority=pool.slice().sort((a,b)=>Number(Math.floor(+b.id.slice(7)/3)===profile)-Number(Math.floor(+a.id.slice(7)/3)===profile));
        let order=[],minutes=[60,30,15,10,5].find(m=>m<=free)||5;
        if(saved&&validPlan(saved)){
            minutes=saved.minutes;order=(saved.queue||saved.order).slice();
            if(last&&last.daily.id===saved.id){
                order=last.plan.slice(last.answers.length).map(x=>'missao-'+x.n);
                const remaining=order.length;
                order=[...new Set([...order,...(saved.queue||saved.order).slice(last.plan.length),...last.plan.slice(0,last.answers.length).map(x=>'missao-'+x.n)])];
                if(remaining){
                    minutes=[60,30,15,10,5].find(m=>m<=remaining*5);
                    add(root,'p',remaining+' blocos pendentes da sessão anterior. Comece pelos primeiros ou ajuste o tempo.');
                }
            }
            if(saved.date!==date)add(root,'small',(saved.date>date?'Plano guardado para ':'Plano retomado de ')+saved.date+'. Iniciar agora usa esta sequência hoje.');
        }
        let base=saved?.id;
        const size=add(add(root,'label','Duração da sessão planejada '),'select');size.id='session-size';
        for(const m of [5,10,15,30,60])size.add(new Option(m+' min',m));
        size.value=minutes;
        progress21.coach(root,profile,free);
        const before=root.querySelector('#painel24')||root.querySelector('#semana22');
        before.after(root.querySelector('#tutor21'),root.querySelector('#objetivos22'));
        const status=add(root,'small');status.setAttribute('role','status');
        const undo=add(root,'button','Desfazer alteração');
        const log=add(root,'details');
        const list=add(root,'div');
        let history=validPlan(saved)?[...(saved.history||[])]:[];
        let plannedDate=saved?.date>date?saved.date:date;
        function reflect(){
            undo.hidden=log.hidden=!history.length;
            log.replaceChildren();
            add(log,'summary','Histórico do plano');
            for(const h of history)add(log,'p',h.date+' · '+h.minutes+' min · '+h.queue.slice(0,h.minutes/5).map(id=>pool.find(t=>t.id===id)?.title).join(' → '));
        }
        function remember(){
            history=[{minutes,queue:order.slice(),date:plannedDate},...history].slice(0,8);
        }
        undo.onclick=()=>{
            const old=history.shift();
            minutes=old.minutes;order=old.queue;plannedDate=old.date;size.value=minutes;
            draw(true);size.focus();
        };
        function draw(commit=false){
            list.replaceChildren();
            const count=minutes/5;
            const ids=[...new Set([...order,...priority.map(t=>t.id)])];
            order=ids;reflect();
            const tasks=order.slice(0,count).map(id=>pool.find(t=>t.id===id));
            const ref={profile,id:base||crypto.randomUUID()};
            function save(planned=plannedDate){
                const all=read('hoje');
                if(all[profile]?.id!==base){status.textContent='Plano alterado em outra aba. Recarregue para continuar.';return false;}
                try{
                    plannedDate=planned;ref.id=crypto.randomUUID();all[profile]={date:planned,minutes,order:order.slice(0,count),queue:order,history,id:ref.id};
                    localStorage.setItem('universal-ai.hoje.v1',JSON.stringify(all));base=ref.id;
                    status.textContent='Plano salvo neste navegador.';return true;
                }catch{status.textContent='Sem espaço para salvar o plano.';return false;}
            }
            if(commit)save();
            add(list,'small',get('primary-track').options[profile].text+(count>3?' · inclui outros percursos':'')+(minutes>free?' · prática extra fora do plano':''));
            tasks.forEach((t,i)=>{
                const row=add(list,'article');
                add(row,'strong',(i+1)+' · '+t.title+' · 5 min');add(row,'p',t.why);
                const swap=add(row,'button',count===12?'Mudar ordem':'Trocar atividade');
                swap.setAttribute('aria-label',swap.textContent+' · '+t.title);
                swap.onclick=()=>{
                    remember();
                    const j=count===12?(i+1)%count:count;
                    [ids[i],ids[j]]=[ids[j],ids[i]];order=ids;draw(true);list.querySelectorAll('button')[i].focus();
                };
            });
            const defer=add(list,'button','Guardar sequência para amanhã');
            defer.onclick=()=>{
                remember();reflect();const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
                if(save(day(tomorrow)))status.textContent='Sequência reservada para '+tomorrow.toLocaleDateString('pt-BR')+'.';
            };
            const start=sessions.startLink(list,tasks,'Iniciar prática · '+minutes+' min →',ref);
            start.addEventListener('click',e=>{if(!save(date)){e.preventDefault();e.stopImmediatePropagation();}},true);
        }
        size.onchange=()=>{remember();minutes=+size.value;draw(true);};draw();
    }
    function lazy(id){
        const root=get(id);
        const state=add(root,'p','');state.setAttribute('role','status');
        let pending=false;
        function load(){
            if(pending||!root.open)return;
            pending=true;state.textContent='Carregando…';
            const script=document.createElement('script');
            script.dataset.target=id;
            script.src=root.dataset.module;
            script.onload=()=>state.remove();
            script.onerror=()=>{pending=false;state.textContent='Falha ao carregar. Feche e reabra para tentar novamente.';script.remove();};
            document.head.append(script);
        }
        root.addEventListener('toggle',load);load();
    }
    function summary(root){
        progress21.resume(root);
        progress21.panel(root);
        progress21.mistakes(root);
    }
    function init(){
        for(const [n,[skill,title]] of advancedTitles.entries()){
            const box=add(get('avancados'),'details');box.id='avancado-'+n;
            add(box,'summary',['Usuário','Desenvolvedor','Expert','Business'][Math.floor(n/4)]+' · '+title);
        }
        workshops.forEach((title,i)=>{
            const box=add(get('oficinas-guiadas'),'details');box.id='oficina-'+i;
            add(box,'summary',get('primary-track').options[Math.floor(i/2)].text+' · '+title);
        });
        lazy('career-lab');lazy('estudos-de-caso');lazy('oficinas-guiadas');lazy('avancados');lazy('vitrine-publica');
    }
    return {projects,levels,criteria,domain,schedule,validPlan,summary,init};
})();

// Mesmas categorias para o aviso em Hoje e a transferência entre navegadores.
window.copies32=(()=>{
    const labels={dominio:'Desafio de domínio',questoes:'Questões por tema',blocos:'Blocos de estudo, agenda e notas',hoje:"Planos diários",reflexoes:"Diário reflexivo",decisoes:"Simulações e justificativas",evolucoes:"Rascunhos dos projetos",sessoes:'Sessões, resultados e sequência de treino',integradores:'Projetos integradores',rubricas:'Rubricas de qualidade',biblioteca:'Estados da biblioteca',horarios:'Disponibilidade e conclusões',semana:'Agenda semanal',exposicoes:'Questões já apresentadas',evolucao:'Evolução e confiança',diario:'Rascunho do diário',rascunhos:'Versões do diário',jornada:'Preferências da jornada',estudo:'Biblioteca, favoritos e progresso',plano:'Plano e diagnóstico',revisao:'Desafios e revisões',
        portfolio:'Rascunho salvo',colecao:'Coleção e versões',avaliacoes:'Avaliações dos projetos',metas:'Metas e reflexão semanal'};
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)labels['edicao-'+i+'-'+j]='Rascunho do integrador '+(i+1)+' · etapa '+(j+1);
    for(const [type,n] of [['oficina',8],['avancado',16]])for(let i=0;i<n;i++)
        labels['atividade.'+type+'-'+i]='Rascunho da atividade '+type+' '+(i+1);
    for(let i=0;i<4;i++)labels['tutor-'+i]='Preferências do tutor · perfil '+(i+1);
    for(const i of [0,1,2,3,4,5,6,7,...Object.values(guideSequence).filter(x=>x.slug).map(x=>x.slug)])labels['case-'+i]='Estudo de caso · '+(typeof i==='number'?'simulação '+(i+1):i);
    const names=Object.keys(labels);
    const key=name=>name==='diario'?'universal-ai.diario.rascunho':'universal-ai.'+name+'.v1';

    const read=()=>Object.fromEntries(names.map(n=>[n,localStorage.getItem(key(n))]));
    async function fingerprint(raw){
        const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    }
    async function marks(snapshot){
        const entries=Object.entries(snapshot).filter(([,v])=>v!==null);
        return Object.fromEntries(await Promise.all(entries.map(async([n,v])=>[n,await fingerprint(v)])));
    }
    async function changed(){
        const prior=JSON.parse(localStorage.getItem('universal-ai.conferido32')||'{}');
        const latest=await marks(read());
        return names.filter(n=>prior[n]!==latest[n]).map(n=>labels[n]);
    }
    return {read,marks,changed,names,key,labels,fingerprint};
})();
