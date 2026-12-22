// Sessões locais. O endereço identifica a sequência, sem respostas ou notas.
window.sessions=(()=>{
    const key='universal-ai.sessoes.v1';
    const query=new URLSearchParams(location.search);
    const token=query.get('rodada');
    const idOf=n=>'missao-'+n;
    const title=n=>practice.missions[n][0];
    const el=id=>document.getElementById(id);
    const add=(parent,tag,text)=>{
        const node=document.createElement(tag);
        node.textContent=text;parent.append(node);return node;
    };
    const validInput=a=>typeof a.value==='string'&&a.value.length<=100&&[0,1,2,3].includes(a.confidence);
    const validRow=s=>s&&typeof s.token==='string'&&/^[a-z0-9-]{5,64}$/.test(s.token)&&
        (!s.mode||['recover','retain','explore'].includes(s.mode))&&
        (!s.draft||(validInput(s.draft)&&Number.isFinite(s.draft.at)&&typeof s.draft.rev==='string'))&&
        Number.isFinite(s.started)&&Array.isArray(s.plan)&&s.plan.length>=1&&s.plan.length<=12&&
        s.plan.every(x=>x&&Number.isInteger(x.n)&&x.n>=0&&x.n<12&&Number.isInteger(x.seed)&&x.seed>=0&&x.seed<10000000&&typeof x.hard==='boolean')&&
        new Set(s.plan.map(x=>x.n)).size===s.plan.length&&Array.isArray(s.answers)&&s.answers.length<=s.plan.length&&
        s.answers.every(a=>a&&typeof a.ok==='boolean'&&typeof a.recovered==='boolean'&&Number.isFinite(a.at)&&(a.cause===undefined||[0,1,2,3,4,5,6].includes(a.cause))&&(a.value===undefined||validInput(a)));
    const valid=v=>v&&(!v.preferences||([5,10,15,20,30,60].includes(v.preferences.minutes)&&['recover','retain','explore'].includes(v.preferences.mode)))&&(!v.active||(validRow(v.active)&&v.active.answers.length<v.active.plan.length))&&Array.isArray(v.history)&&v.history.length<=365&&
        (!v.versions||(Array.isArray(v.versions)&&v.versions.length<=3000&&v.versions.every(validRow)))&&
        (!v.archive||(Array.isArray(v.archive)&&v.archive.length<=3000))&&
        [...v.history,...(v.archive||[])].every(s=>validRow(s)&&Number.isFinite(s.end))&&Array.isArray(v.counters)&&v.counters.length===12&&
        v.counters.every(n=>Number.isInteger(n)&&n>=0&&n<10000000);
    function read(){
        const data=JSON.parse(localStorage.getItem(key));
        if(data&&!valid(data))throw Error();
        return data||{history:[],counters:Array(12).fill(0)};
    }
    function change(fn,fail){
        const save=()=>{
            const data=read();
            if(fn(data)===false)return false;
            if(!valid(data))throw Error();
            localStorage.setItem(key,JSON.stringify(data));
            return true;
        };
        return (navigator.locks?navigator.locks.request('universal-ai-agenda',save):Promise.resolve().then(save))
            .catch(()=>{fail('Não foi possível salvar a sessão neste navegador. Confira o espaço disponível.');return false;});
    }
    function url(s,pos=s.answers.length){
        return 'praticar.html?sessao='+s.plan.map(x=>x.n).join(',')+'&rodada='+s.token+'&etapa='+pos+'#'+idOf(s.plan[pos].n);
    }
    function plan(minutes,mode='recover'){
        const {tasks,records,day}=practice.snapshot();
        const ordered=[...tasks].filter(([id])=>id.startsWith('missao-')).map(([id,t])=>{
            const r=records[id],a=r?.attempts||[],last=a.at(-1);
            const rank=!r?4:!r.ok?(last?.confidence===3?0:1):r.due<=day?2:last?.confidence===1?3:5;
            const why=['Você errou com confiança alta. Confira a premissa antes de calcular.',
                'A última resposta precisa de revisão. Teste outra situação.',
                'A revisão está prevista para hoje ou já venceu. Tente sem dicas.',
                'Você acertou com confiança baixa. Confirme o raciocínio em outro contexto.',
                'Experimente uma missão nova.','Aplique o que acertou em outro cenário.'][rank];
            const advanced=a.slice(-2).filter(x=>x.ok&&x.mode!=='assistido').length===2;
            const order=mode==='explore'?[4,0,1,2,3,5]:mode==='retain'?[2,3,0,1,5,4]:[0,1,2,3,4,5];
            return {id,...t,rank,priority:order.indexOf(rank),why,advanced,at:r?.due||0,errors:a.slice(-5).filter(x=>!x.ok).length};
        }).sort((a,b)=>a.priority-b.priority||b.errors-a.errors||a.at-b.at);
        const result=[];
        while(result.length<minutes/5&&ordered.length){
            const other=ordered.findIndex(x=>x.priority===ordered[0].priority&&x.skill!==result.at(-1)?.skill);
            result.push(ordered.splice(Math.max(0,other),1)[0]);
        }
        return result;
    }
    // Sequência de treino independente da janela de 30 tentativas e das demonstrações.
    function reserve(data,n,hard){
        const past=practice.snapshot().records[idOf(n)]?.first||{};
        while(past[500000000+data.counters[n]])data.counters[n]++;
        const seed=data.counters[n]++;
        return {n,seed,hard};
    }
    function question(x){
        // Blocos pares para treino e ímpares para demonstração após os 64 iniciais.
        const problem=missionProblem(x.n,64+x.seed+8*Math.floor(x.seed/8),x.hard).slice();
        problem[0]='Prática '+(x.seed+1)+' · '+problem[0];
        return problem;
    }
    function startLink(parent,items,label,daily){
        const link=add(parent,'a',label);
        link.className='session-start';
        link.href='aprendizado.html#sessao';
        link.onclick=async e=>{
            e.preventDefault();
            let target;
            const fail=text=>add(parent,'p',text);
            await change(data=>{
                if(data.active){target=url(data.active);return false;}
                const active={token:crypto.randomUUID?.()||Date.now().toString(36),mode:el('quick-mode').value,started:Date.now(),answers:[],
                    plan:items.map(t=>reserve(data,Number(t.id.slice(7)),t.advanced))};
                if(daily)active.daily=daily;
                data.active=active;
                target=url(active);
            },fail);
            if(target)location.assign(target);
        };
        return link;
    }
    const initial=()=>{try{return read().active;}catch{return null;}};
    const current=initial();
    const pos=current?.answers.length;
    const step=token&&current?.token===token?current.plan[pos]:null;
    function finish(data){
        delete data.active.draft;
        if(data.active.answers.length)data.history.unshift({...data.active,end:Date.now()});
        if(data.history.length>365)(data.archive??=[]).unshift(data.history.pop());
        delete data.active;
    }
    function resume(parent,s){
        add(parent,'strong','Continue sua sessão · '+s.answers.length+' de '+s.plan.length+' concluídas');
        const progress=add(parent,'progress','');
        progress.setAttribute('aria-label','Missões concluídas');
        progress.max=s.plan.length;progress.value=s.answers.length;
        add(parent,'p',title(s.plan[s.answers.length].n)+' · cerca de '+5*(s.plan.length-s.answers.length)+' min restantes');
        const resumeLink=add(parent,'a','Continuar sessão →');
        resumeLink.className='session-start';
        resumeLink.href=url(s);
        add(parent,'a','Ver resultados parciais →').href='aprendizado.html#sessao';
    }
    function report(parent,s){
        const answers=s.answers;
        const correct=answers.filter(a=>a.ok).length;
        add(parent,'strong',s.end?(answers.length===s.plan.length?'Sessão concluída':'Sessão encerrada'):'Resultados parciais');
        add(parent,'p',correct+' de '+answers.length+' respostas corretas · '+answers.filter(a=>a.recovered).length+' erros recuperados');
        if(s.end&&answers.length){
            const skills=[...new Set(s.plan.slice(0,answers.length).map(x=>learningSkills[practice.missions[x.n][1]][0]))];
            add(parent,'p','Competências praticadas · '+skills.join(', ')+'. '+(correct===answers.length?'Aplique em outro contexto.':'Revise a primeira dificuldade no caderno.'));
            add(parent,'a','Aplicar em outro contexto →').href='praticar.html#transferencia';
        }
        const list=add(parent,'ul','');
        answers.forEach((a,i)=>add(list,'li',title(s.plan[i].n)+' · '+(a.recovered?'erro recuperado':a.ok?'acerto':'rever')));
        add(parent,'a','Ver evidências →').href='aprendizado.html#passaporte';
    }
    function preview(){
        const panel=el('quick-review');
        if(!panel)return;
        panel.replaceChildren();
        let data;
        try{data=read();}catch{add(panel,'p','Sessões locais indisponíveis.');return;}
        const s=data.active;
        if(s){
            el('quick-minutes').value=s.plan.length*5;
            el('quick-mode').value=s.mode||'recover';
        }
        sessionCenter(data,startLink);
        for(const id of ['quick-minutes','quick-mode'])el(id).disabled=!!s;
        if(s){
            resume(panel,s);
            if(s.answers.length)report(panel,s);
            if(s.draft)add(panel,'p','Resposta em rascunho · '+new Date(s.draft.at).toLocaleString('pt-BR'));
            add(panel,'button',s.answers.length?'Encerrar sessão':'Cancelar sessão').onclick=async()=>{
                if(!confirm('Descartar a resposta em edição e encerrar? Apenas respostas enviadas ficam no histórico.'))return;
                await change(d=>{
                    if(d.active?.token!==s.token||d.active.answers.length!==s.answers.length||d.active.draft?.rev!==s.draft?.rev){alert('A sessão mudou em outra aba.');return false;}
                    finish(d);
                },m=>alert(m));
                preview();
            };
        }else{
            const items=plan(+el('quick-minutes').value,el('quick-mode').value);
            const list=add(panel,'ol','');
            for(const t of items)add(add(list,'li',t.title+' · '+(t.advanced?'Avançado':'Prática guiada')),'p',t.why);
            startLink(panel,items,'Começar sessão →');
        }
        const last=data.history.find(r=>r.answers.length);
        if(!last)return;
        const box=add(panel,'div','');box.id='session-report';
        report(box,last);
        const prior=data.history.find(s=>s!==last&&s.answers.length);
        if(prior)add(box,'p','Sessão anterior · '+prior.answers.filter(a=>a.ok).length+' acertos em '+prior.answers.length+' respostas.');
        if(!last.answers.length)return;
        const wrong=last.answers.findIndex(a=>!a.ok);
        const next=wrong<0?last.plan[0]:last.plan[wrong];
        const href='praticar.html#'+idOf(next.n);
        const slot=window.reviewSlot?.(href);
        add(box,'p','Rever · '+title(next.n)+' · '+(slot||'consulte a disponibilidade'));
        if(slot&&!slot.startsWith('Já'))add(box,'button','Reservar revisão da sessão').onclick=()=>{
            el('weekly-report-box').addEventListener('toggle',preview,{once:true});
            window.reviewSlot(href,true);
        };
        else add(box,'a','Abrir agenda →').href='#unified';
        const week=Date.now()-7*86400000;
        const sum=rows=>rows.flatMap(r=>r.answers).filter(a=>a.ok).length;
        add(box,'p','Acertos em sessões nos últimos 7 dias · '+sum(data.history.filter(r=>r.end>=week))+
            ' · 7 dias anteriores · '+sum(data.history.filter(r=>r.end<week&&r.end>=week-7*86400000)));
    }
    function attach(){
        try{
            const pref=read().preferences;
            if(pref){
                el('quick-minutes').value=pref.minutes;
                el('quick-mode').value=pref.mode;
            }
        }catch{}
        el('quick-minutes').onchange=el('quick-mode').onchange=()=>{
            const preferences={minutes:+el('quick-minutes').value,mode:el('quick-mode').value};
            preview();
            change(d=>{if(d.active)return false;d.preferences=preferences;},m=>add(el('quick-review'),'p',m));
        };
        for(const event of ['pageshow','evidencechange'])window.addEventListener(event,preview);
        window.addEventListener('storage',e=>{if(e.key===key)preview();});
        preview();
        if(!token)return;
        const group=el(location.hash.slice(1));
        if(!group||!group.id.startsWith('missao-'))return;
        if(!step||idOf(step.n)!==group.id){
            group.querySelector('form').onsubmit=e=>e.preventDefault();
            group.querySelector('form button').disabled=true;
            add(group,'a','Esta etapa mudou. Consultar sessão →').href='aprendizado.html#sessao';
            return;
        }
        const form=group.querySelector('form');
        const line=add(group,'p','Sessão · '+(pos+1)+' de '+current.plan.length+' · cerca de 5 min');
        group.querySelector('summary').after(line);
        // A questão reservada permanece a mesma quando a sessão é retomada.
        group.querySelector('label select').disabled=true;
        form.querySelector('button[type=button]').hidden=true;
        const input=el(group.id+'-valor'),confidence=el(group.id+'-confidence');
        const status=add(group,'p','');
        status.setAttribute('role','status');
        const discard=add(group,'button','Descartar resposta em rascunho');
        discard.type='button';
        let revision=current.draft?.rev;
        const fail=m=>{status.textContent=m;};
        line.textContent+=' · '+learningSkills[practice.missions[step.n][1]][0];
        if(current.draft){
            input.value=current.draft.value;confidence.value=current.draft.confidence;
            fail('Resposta recuperada · '+new Date(current.draft.at).toLocaleString('pt-BR'));
        }
        function stale(s){
            if(s?.token===token&&s.answers.length===pos&&s.draft?.rev===revision)return false;
            fail('A sessão mudou em outra aba. Copie sua resposta antes de recarregar.');
            return true;
        }
        function draft(clear=false){
            const row={value:input.value,confidence:+confidence.value,at:Date.now(),rev:crypto.randomUUID()};
            change(d=>{
                if(stale(d.active))return false;
                if(clear)delete d.active.draft;
                else d.active.draft=row;
            },fail).then(ok=>{
                if(!ok)return;
                revision=clear?undefined:row.rev;
                if(clear){input.value='';confidence.value=0;}
                fail(clear?'Resposta descartada.':'Resposta salva às '+new Date(row.at).toLocaleTimeString('pt-BR'));
            });
        }
        input.oninput=confidence.onchange=()=>draft();
        discard.onclick=()=>{if(confirm('Descartar apenas esta resposta?'))draft(true);};
        const submit=form.onsubmit;
        let busy=false;
        form.onsubmit=async e=>{
            e.preventDefault();
            if(busy)return;
            busy=true;

            const saved=await change(d=>{
                const s=d.active;
                if(stale(s))return false;
                const before=practice.snapshot().records[group.id];
                submit(e);
                const after=practice.snapshot().records[group.id];
                if(!after||before===after)return false;
                delete s.draft;
                const attempt=after.attempts.at(-1);
                s.answers.push({at:attempt.at,value:input.value,confidence:+confidence.value,review:attempt.review,assisted:attempt.mode==='assistido',ok:after.ok,recovered:!!before&&!before.ok&&after.ok});
                if(s.answers.length===s.plan.length)finish(d);
            },fail);
            if(!saved){busy=false;return;}
            const data=read();
            discard.hidden=true;
            fail('Resposta registrada · Confiança '+confidence.selectedOptions[0].textContent+' · Esperado '+question(step)[1]);
            for(const input of group.querySelectorAll('input,button:not(.focus-action),select'))input.disabled=true;
            if(data.active){
                const next=add(group,'a','Próxima missão →');
                next.href=url(data.active);
                if(group.classList.contains('focused'))next.href=next.href.replace('#','&foco=1#');
                next.focus();
            }
            else{
                report(group,data.history[0]);
                const link=add(group,'a','Relatório e próxima revisão →');
                link.href='aprendizado.html#session-report';link.focus();
            }
        };
    }
    return {url,change,plan,step,question,attach,valid,resume,initial,startLink};
})();
