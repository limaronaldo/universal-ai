// A agenda armazena apenas referências. Títulos e destinos vêm do catálogo local.
(()=>{
    const el=id=>document.getElementById(id);
    const profile=el('journey-profile'),time=el('journey-time'),list=el('journey-list');
    const mode=el('entry-mode'),skill=el('entry-skill'),check=el('entry-check');
    const tracks=['ia-para-iniciantes','programacao-com-ia','especialista-em-ia','ia-para-negocios'];
    function read(key){
        try{return JSON.parse(localStorage.getItem('universal-ai.'+key+'.v1'))||{};}catch{return {};}
    }
    function add(parent,tag,text){
        const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
    }
    const prefs=read('jornada');
    if(prefs.minutes)time.value=String(prefs.minutes);
    profile.selectedIndex=prefs.profile||0;
    const selected=()=>profile.selectedIndex?profile.selectedIndex-1:Math.max(0,tracks.indexOf(read('plano').track));
    let agenda=read('semana');
    let calendar=read('horarios');
    const primary=el('primary-track'),resume=el('resume-date');
    calendar.reserved??=[];
    primary.selectedIndex=calendar.primary??selected();
    resume.value=calendar.resume||'';
    primary.onchange=()=>{calendar.primary=primary.selectedIndex;render();save();};
    resume.onchange=()=>{calendar.resume=resume.value;render();save();};
    let booked=[];
    const names=Array.from(primary.options,o=>o.text);
    const release=n=>{calendar.reserved=calendar.reserved.filter(a=>a.profile!==n);};
    let undo=null;
    const notice=el('journey-state');
    // O Web Lock cobre a releitura, o cálculo dos horários e a gravação.
    // Mantemos as chaves v1 para permitir a restauração dos backups anteriores.
    let version=calendar.version;
    let slotsDirty=false,slotsConflict=false;
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    el('day-slots').addEventListener('input',()=>slotsDirty=true);
    function refresh(){
        const current=read('horarios');
        if(current.version===version&&current.slots&&same(current,calendar))return false;
        if(!current.slots){
            if(!version)return false;
            // A outra aba restaurou uma cópia sem agenda.
            current.slots=Array.from({length:7},()=>[30,'19:00']);
            current.log=[];
        }
        current.reserved??=[];
        if(slotsDirty&&!same(current.slots,calendar.slots))slotsConflict=true;
        calendar=current;
        version=current.version;
        agenda=read('semana');
        undo=null;
        if(!slotsDirty)slots.forEach(([m,t],i)=>{[m.value,t.value]=calendar.slots[i];});
        primary.selectedIndex=calendar.primary??selected();
        resume.value=calendar.resume||'';
        const minutes=read('jornada').minutes;
        if(minutes)time.value=String(minutes);
        setup();render();
        notice.textContent='Agenda atualizada em outra aba. Confira os horários.';
        return true;
    }
    function change(action,repeatable=false){
        return ()=>{
            const seen=version,who=selected();
            const commit=()=>{
                refresh();
                if(who!==selected()||(!repeatable&&seen!==version)){
                    notice.textContent='A agenda mudou. Confira o plano atualizado e tente novamente.';
                    return;
                }
                action();
            };
            if(navigator.locks)return navigator.locks.request('universal-ai-agenda',commit);
            commit();
        };
    }
    function book(first=false){
        render();
        if(!events.length||el('week-ics').disabled)return false;
        const n=selected();
        for(const {title,href,min,date,earliest} of first?events.slice(0,1):events){
            if(earliest)continue;
            undo=null;
            calendar.reserved.push({profile:n,title,href,min,earliest:stamp(date)});
        }
        render();
        const saved=save();
        if(saved)notice.textContent='Horários reservados neste navegador.';
        return saved;
    }
    let requested=null;
    window.reviewSlot=(href,commit=false)=>{
        requested=href;
        render();
        const reserved=booked.find(a=>a.href===href);
        if(reserved){requested=null;render();}
        if(reserved)return 'Já reservado · '+reserved.date.toLocaleString('pt-BR');
        const candidate=events.find(a=>a.href===href);
        requested=null;
        render();
        if(!candidate||resume.value>new Date().toLocaleDateString('sv-SE')||el('week-ics').disabled)return null;
        if(commit)change(()=>{
            requested=href;render();requested=null;
            const fresh=events.find(a=>a.href===href);
            if(!fresh||fresh.earliest||+fresh.date!==+candidate.date||calendar.reserved.some(a=>a.href===href))return;
            calendar.reserved.push({profile:selected(),title:fresh.title,href,min:fresh.min,earliest:stamp(fresh.date)});
            render();save();el('weekly-report-box').dispatchEvent(new Event('toggle'));
        })();
        return candidate.date.toLocaleString('pt-BR')+' · '+candidate.min+' min';
    };
    el('book-week').onclick=change(()=>book(),true);
    el('first-slot').onclick=change(()=>book(true),true);
    calendar.slots??=Array.from({length:7},()=>[30,'19:00']);
    calendar.log??=[];
    const slots=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'].map((name,i)=>{
        const row=add(el('day-slots'),'div','');
        const minutes=add(add(row,'label',name+' · min'),'input','');
        minutes.type='number';minutes.min=0;minutes.max=240;minutes.required=true;
        const start=add(add(row,'label','Início'),'input','');start.type='time';start.required=true;
        [minutes.value,start.value]=calendar.slots[i];
        return [minutes,start];
    });
    el('save-slots').onclick=()=>{
        const message=el('slot-message');
        if(slotsConflict){
            slotsConflict=false;
            message.textContent='Outra aba mudou a disponibilidade. Confira os campos e aplique novamente para substituir os horários.';
            return;
        }
        if(!slots.flat().every(f=>f.reportValidity()))return;
        const values=slots.map(([m,t])=>[+m.value,t.value]);
        if(values.some(([m,t])=>m+60*Number(t.slice(0,2))+Number(t.slice(3))>1440)){
            message.textContent='O período deve terminar até meia-noite.';return;
        }
        slotsDirty=false;calendar.slots=values;render();save();
        message.textContent=values.some(([m])=>m)?'Agenda recalculada.':'Semana de descanso. Escolha um dia para voltar a estudar.';
    };
    const stamp=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
    const plus=(d,n)=>{const date=new Date(d);date.setDate(date.getDate()+n);return date;};
    const dateLabel=d=>d.toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short'});
    function state(){
        const n=selected();
        return agenda[n]??={entry:'start',shift:0,answers:[],order:[],skip:[],done:[],later:{},week:'',planned:[]};
    }
    function save(){
        const before=[];
        try{
            for(const name of ['jornada','semana','horarios']){
                const key='universal-ai.'+name+'.v1';
                before.push([key,localStorage.getItem(key)]);
            }
            calendar.version=crypto.randomUUID?.()||Date.now()+'-'+Math.random();
            localStorage.setItem('universal-ai.jornada.v1',JSON.stringify({minutes:+time.value,profile:profile.selectedIndex}));
            localStorage.setItem('universal-ai.semana.v1',JSON.stringify(agenda));
            localStorage.setItem('universal-ai.horarios.v1',JSON.stringify(calendar));
            version=calendar.version;
            notice.textContent='Plano salvo neste navegador.';
            return true;
        }catch{
            for(const [key,old] of before){
                try{if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);}catch{}
            }
            notice.textContent='Não foi possível salvar a agenda. Confira o espaço disponível antes de exportar.';
            return false;
        }
    }
    function setup(){
        const s=state(),base=3*selected();
        mode.value=s.entry;
        el('entry-choice').hidden=s.entry!=='pick';
        skill.replaceChildren();check.replaceChildren();check.hidden=s.entry!=='test';
        const fields=[];
        for(let j=0;j<3;j++){
            const c=courseCases[base+j];
            skill.add(new Option(c[0],j));
            const input=add(add(check,'label',c[4]),'select','');
            input.add(new Option('Escolha uma decisão',''));
            input.add(new Option(c[5],'0'));input.add(new Option(c[6],'1'));
            fields.push(input);
        }
        skill.selectedIndex=s.shift;
        add(check,'button','Avaliar respostas').onclick=change(()=>{
            if(fields.some(f=>!f.value)){el('entry-result').textContent='Responda às três perguntas.';return;}
            s.answers=fields.map((f,j)=>+f.value===courseCases[base+j][7]);
            s.shift=Math.max(0,s.answers.indexOf(false));reset();setup();
        });
        const count=s.answers.filter(Boolean).length;
        el('entry-result').textContent=s.entry==='test'&&s.answers.length?
            count+' de 3 decisões corretas. '+(count===3?'Avance aos projetos.':'Comece por '+courseCases[base+s.shift][0]+'.')+' O diagnóstico não vale como demonstração.':'';
    }
    let events=[];
    function render(){
        const {records,day,tasks}=practice.snapshot(),s=state(),n=selected();
        const monday=plus(day,-((new Date(day).getDay()+6)%7)),week=stamp(monday);

        if(s.week!==week){
            s.order=s.planned.filter(id=>!s.done.includes(id));
            s.done=[];s.skip=[];s.week=week;
        }
        const diary=read('metas');
        const used=week===diary.week?Number(diary.values[5]):0;
        const urgent=r=>!r.ok&&r.attempts?.at(-1)?.confidence===3;
        const due=Object.entries(records).filter(([,v])=>v.due<=day).sort((a,b)=>Number(urgent(b[1]))-Number(urgent(a[1]))||a[1].due-b[1].due);
        const projects=evidenceRules.assess(read('colecao').projects||[]).filter(p=>p.counts);
        const metrics=el('journey-metrics');metrics.replaceChildren();
        for(const [value,label] of [[courseCases.filter((_,i)=>records['caso-'+i]?.ok).length+'/12','Casos resolvidos'],[projects.length,'Projetos documentados'],[due.length,'Revisões pendentes']]){
            const box=add(metrics,'div','');add(box,'strong',value);add(box,'span',label);
        }
        const candidates=[];
        function step(min,title,href,why){
            if(!s.skip.includes(href)&&!candidates.some(a=>a.href===href))candidates.push({min,title,href,why});
        }
        if(requested&&/^praticar\.html#missao-\d+$/.test(requested)){
            const t=tasks.get(requested.split('#')[1]);
            if(t)step(10,'Revisar · '+t.title,requested,'Reflexão semanal');
        }
        for(const [id] of due.slice(0,2)){
            const t=tasks.get(id),url=t.href||'aprendizado.html#'+id;
            step(10,'Revisar · '+t.title,url.startsWith('#')?'praticar.html'+url:url,'Revisão pendente');
        }
        for(let j=0;j<3;j++){
            const k=(j+s.shift)%3,i=3*n+k,c=courseCases[i],row=records['caso-'+i];
            const why=row&&!row.ok?'Retome a decisão que precisa de correção':profile.options[n+1].text;
            const ready=s.entry==='test'&&s.answers[k];
            if((!ready&&!row?.ok)||s.done.includes('praticar.html#caso-'+i)||s.done.includes('competencias/'+c[2]+'/')){
                if(s.entry!=='mid')step(row?15:10,'Estudar · '+c[0],'competencias/'+c[2]+'/',why);
                step(15,c[3],'praticar.html#caso-'+i,why);
            }
            step(30,'Projeto · '+c[0],'projetos/'+c[10]+'/',ready?'Base demonstrada no diagnóstico':'Aplique o que praticou');
        }
        step(15,'Registrar evidências','portfolio.html','Documente decisões e resultados');
        const rank=a=>s.order.includes(a.href)?s.order.indexOf(a.href):100;
        candidates.sort((a,b)=>rank(a)-rank(b));
        const completed=candidates.filter(a=>s.done.includes(a.href));
        // Compatibilidade com planos concluídos antes do registro de horas.
        const duration=h=>h.startsWith('projetos/')?30:h.startsWith('competencias/')?10:15;
        const logged=calendar.log.filter(a=>a.week===week);
        const total=Object.entries(agenda).reduce((sum,[profile,item])=>sum+(item.week===week?item.done.reduce((acc,href)=>acc+(logged.find(a=>a.profile===+profile&&a.href===href)?.min??duration(href)),0):0),0);
        const spent=Math.max(used,total);
        let budget=Math.max(0,+time.value-spent);
        const plan=[];
        for(const a of candidates){
            if(a.min>budget||s.done.includes(a.href))continue;
            plan.push(a);budget-=a.min;
        }
        s.planned=plan.map(a=>a.href);

        const capacity=new Map(),weekly=new Map([[week,spent]]);
        events=[];booked=[];
        const paused=resume.value?+new Date(resume.value+'T00:00:00'):0;
        const unavailable=calendar.slots.every(([limit])=>!limit);
        const reserved=calendar.reserved;
        const pending=plan.filter(a=>!reserved.some(r=>r.profile===n&&r.href===a.href)).map(a=>({...a,profile:n}));
        for(const a of [...reserved,...pending]){
            const mine=a.profile===n;
            const earliest=a.earliest?+new Date(a.earliest.split('-').map(v=>v.padStart(2,'0')).join('-')+'T00:00:00'):0;
            for(let d=0;d<56;d++){
                const date=plus(day,d),weekday=(date.getDay()+6)%7;
                if(+date<Math.max(paused,earliest,agenda[a.profile]?.later?.[a.href]||0))continue;
                const [limit,start]=calendar.slots[weekday];
                const key=stamp(date),wk=stamp(plus(date,-weekday));
                const taken=capacity.get(key)??logged.filter(x=>x.date===key).reduce((v,x)=>v+x.min,0);
                const [hour,minute]=start.split(':').map(Number);
                const begin=hour*60+minute;
                const now=new Date();
                const offset=d===0?Math.max(taken,now.getHours()*60+now.getMinutes()+1-begin):taken;
                if(offset+a.min>limit||(weekly.get(wk)||0)+a.min>+time.value)continue;
                date.setHours(hour,minute+offset,0,0);
                const event={...a,date,why:a.earliest?'Reservado · '+names[a.profile]:a.why};
                if(mine)events.push(event);
                if(a.earliest)booked.push(event);
                capacity.set(key,offset+a.min);weekly.set(wk,(weekly.get(wk)||0)+a.min);
                break;
            }
        }
        const today=[...new Set([...events,...booked])].filter(e=>e.date.toDateString()===new Date(day).toDateString()).sort((a,b)=>a.date-b.date);
        const [limit,begin]=calendar.slots[(new Date(day).getDay()+6)%7];
        const [hour,minute]=begin.split(':').map(Number);
        const now=new Date();
        const elapsed=Math.max(0,now.getHours()*60+now.getMinutes()+1-hour*60-minute);
        const usedToday=capacity.get(stamp(new Date(day)))??logged.filter(a=>a.date===stamp(new Date(day))).reduce((sum,a)=>sum+a.min,0);
        const free=Math.max(0,Math.min(limit-Math.max(elapsed,usedToday),+time.value-(weekly.get(week)||0)));
        phase17.today(today,free,paused>day,n);
        const when=date=>dateLabel(date)+' · '+date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
        const combined=el('all-slots');
        combined.replaceChildren();
        try{
            const reminders=Object.entries(JSON.parse(localStorage.getItem('universal-ai.blocos.v1')||'{}'))
                .filter(([id,b])=>guideSequence[id]&&b.date&&!b.done).sort((a,b)=>a[1].date.localeCompare(b[1].date));
            if(reminders.length)add(combined,'strong','Blocos para retomar · lembretes sem horário reservado');
            for(const [id,b] of reminders)add(combined,'a',b.date.split('-').reverse().join('/')+' · '+guideSequence[id].name+' · '+b.time+' min').href='catalogo.html#'+id;
        }catch{}
        for(const a of booked.sort((a,b)=>a.date-b.date)){
            const row=add(combined,'article','');
            add(row,'small',when(a.date)+' · '+names[a.profile]+(a.profile===primary.selectedIndex?' · Principal':' · Complementar'));
            const open=add(row,'a',a.title+' · '+a.min+' min');open.href=a.href;
            open.onclick=()=>mark(a.href);
        }
        for(const k of new Set(calendar.reserved.map(a=>a.profile))){
            add(combined,'button','Liberar horários · '+names[k]).onclick=change(()=>{
                undo=calendar.reserved;
                release(k);render();save();
            });
        }
        if(undo)add(combined,'button','Desfazer liberação').onclick=change(()=>{
            calendar.reserved=undo;undo=null;render();save();
        });
        if(!calendar.reserved.length&&events.length){
            const first=events[0];
            add(combined,'p',first.title+' · '+first.min+' min · '+when(first.date));
            const reserve=add(combined,'button','Reservar primeiro horário');
            reserve.onclick=change(()=>book(true),true);
            reserve.disabled=plan.length>events.length;
        }
        el('global-ics').hidden=!calendar.reserved.length;
        if(calendar.reserved.length>booked.length)add(combined,'p','Existem reservas sem vaga. Confira os dias disponíveis antes de exportar.');
        el('global-ics').disabled=!booked.length||calendar.reserved.length!==booked.length;
        const missing=plan.filter(a=>!events.some(e=>e.href===a.href)).length;
        const incomplete=missing>0||calendar.reserved.length>booked.length;
        el('book-week').disabled=!events.length||incomplete;
        el('first-slot').hidden=!!booked.length||!events.length||incomplete||paused>day;
        const strip=el('week-strip');strip.replaceChildren();
        const all=[...booked,...events.filter(e=>!e.earliest)].sort((a,b)=>a.date-b.date);
        for(const a of all.slice(0,7)){
            const card=add(strip,'a','');card.href=a.href;
            add(card,'small',when(a.date));
            add(card,'strong',a.title);
            add(card,'span',(a.earliest?'Reserva':'Sugestão')+' · '+names[a.profile]+' · '+a.min+' min');
        }
        const suggestion=events.find(e=>!e.earliest);
        const next=booked[0]||suggestion;
        if(suggestion&&booked.length){
            const preview=add(combined,'details','');
            add(preview,'summary','Prévia do plano · '+names[n]);
            for(const item of events.filter(e=>!e.earliest))add(preview,'p',when(item.date)+' · '+item.title);
            if(!incomplete)add(preview,'button','Confirmar novos horários').onclick=change(()=>book());
        }
        const heading=el('jornada').querySelector('.next-session .kicker');
        heading.textContent=booked.length?'Próxima reserva · '+names[next.profile]:'Sugestão para '+names[n];
        const started=read('iniciadas');
        el('week-strip').onclick=e=>{
            const a=e.target.closest('a');
            if(a)mark(a.getAttribute('href'));
        };
        function mark(href){
            if(!href||href.startsWith('#'))return;
            try{localStorage.setItem('universal-ai.iniciadas.v1',JSON.stringify({...read('iniciadas'),[href]:Date.now()}));}catch{}
        }

        el('journey-title').textContent=next?.title||'Feche a semana no diário';
        el('journey-reason').textContent=(next?when(next.date)+' · '+next.min+' min · '+next.why:'Reveja suas anotações')+' · '+spent+' de '+time.value+' min';
        const link=el('journey-start');
        link.onclick=()=>mark(link.getAttribute('href'));
        link.href=next?.href||'#metas';link.textContent=next?(started[next.href]?'Retomar →':'Começar →'):'Abrir diário →';
        if(paused>day||unavailable){
            el('journey-title').textContent='Estudos em pausa';
            el('journey-reason').textContent=unavailable?'Defina os dias disponíveis para voltar.':'Retorno em '+new Date(paused).toLocaleDateString('pt-BR');
            link.href=unavailable?'#availability':'#unified';link.textContent='Ajustar retorno →';
        }
        list.replaceChildren();
        add(list,'p',profile.options[n+1].text+' · '+used+' min declarados · '+completed.length+(completed.length===1?' atividade concluída.':' atividades concluídas.'));
        if(completed.length)add(list,'small','Usamos o maior valor entre minutos declarados e tempo estimado das conclusões.');
        function control(row,label,act){
            const btn=add(row,'button',label);
            btn.onclick=change(()=>{undo=null;act();render();save();(list.querySelector('button')||el('journey-swap')).focus();});
        }
        if(missing)add(list,'p',missing+' atividade(s) sem horário. Aumente a disponibilidade diária ou reduza a duração escolhida.');
        for(const [i,a] of events.entries()){
            const row=add(list,'article','');
            add(row,'small',when(a.date)+' · '+a.why);
            const visit=add(row,'a',a.min+' min · '+a.title+' →');visit.href=a.href;
            visit.onclick=()=>mark(a.href);
            const clear=()=>{calendar.reserved=calendar.reserved.filter(r=>r.profile!==n||r.href!==a.href);};
            control(row,'Substituir',()=>{clear();s.skip.push(a.href);});
            control(row,'Concluir',()=>{
                clear();s.done.push(a.href);
                calendar.log.push({profile:n,href:a.href,week,date:stamp(new Date(day)),min:a.min,at:Date.now()});
                calendar.log=calendar.log.slice(-1000);
            });
            control(row,'Adiar 1 dia',()=>{s.later[a.href]=plus(a.date,1).setHours(0,0,0,0);});
            if(i)control(row,'Mover para cima',()=>{
                s.order=events.map(e=>e.href);const pos=s.order.indexOf(a.href);s.order.splice(s.order.indexOf(events[i-1].href),0,...s.order.splice(pos,1));
                const mine=calendar.reserved.filter(r=>r.profile===n).sort((a,b)=>s.order.indexOf(a.href)-s.order.indexOf(b.href));
                calendar.reserved=calendar.reserved.map(r=>r.profile===n?mine.shift():r);
                delete s.later[a.href];
            });
        }
        for(const a of completed){
            const row=add(list,'div','✓ '+a.title);
            control(row,'Desfazer',()=>{
                s.done=s.done.filter(id=>id!==a.href);
                calendar.log=calendar.log.filter(x=>x.week!==week||x.profile!==n||x.href!==a.href);
            });
        }
        if(!plan.length)add(list,'a','Registrar a semana →').href='#metas';
        el('week-ics').disabled=!events.length||incomplete;
        el('jornada').hidden=false;
    }
    function reset(){
        const s=state();s.skip=[];s.order=[];s.later={};render();save();
    }
    profile.onchange=()=>{setup();render();save();};
    time.onchange=()=>{render();save();};
    mode.onchange=()=>{const s=state();s.entry=mode.value;s.shift=0;s.answers=[];reset();setup();};
    skill.onchange=()=>{state().shift=skill.selectedIndex;reset();};
    el('journey-swap').onclick=()=>{
        const s=state(),before=s.planned.join('|');
        for(let i=0;i<3;i++){
            s.shift=(s.shift+1)%3;reset();
            if(s.planned.join('|')!==before)break;
        }
        if(s.planned.join('|')===before)el('journey-state').textContent='Sem outra sequência para o tempo restante. Ajuste a duração ou o perfil.';
        setup();
    };
    for(const node of [primary,resume,profile,time,mode,skill])node.onchange=change(node.onchange);
    for(const id of ['save-slots','journey-swap'])el(id).onclick=change(el(id).onclick);
    el('week-ics').onclick=change(()=>{if(book())download(events);},true);
    el('global-ics').onclick=change(()=>{render();if(!el('global-ics').disabled)download(booked);},true);
    window.addEventListener('storage',e=>{
        if(e.key===null||e.key==='universal-ai.horarios.v1')refresh();
    });
    window.addEventListener('storage',e=>{
        if(e.key?.startsWith('universal-ai.case-')||e.key==='universal-ai.blocos.v1'||e.key?.startsWith('universal-ai.atividade.')||['universal-ai.estudo.v1','universal-ai.sessoes.v1','universal-ai.decisoes.v1'].includes(e.key))render();
    });
    window.addEventListener('pageshow',()=>{refresh();render();});
    function download(batch){
        const iso=d=>stamp(d).split('-').map(v=>v.padStart(2,'0')).join('');
        const local=d=>iso(d)+'T'+[d.getHours(),d.getMinutes(),0].map(n=>String(n).padStart(2,'0')).join('');
        const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Universal AI//Plano//PT'];
        for(const a of batch)lines.push('BEGIN:VEVENT','UID:'+a.profile+'-'+encodeURIComponent(a.href)+'@universal-ai',
            'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',
            'DTSTART:'+local(a.date),'DTEND:'+local(new Date(+a.date+a.min*60000)),
            'SUMMARY:'+names[a.profile]+' - '+a.min+' min - '+a.title.replace(/[,;]/g,c=>'\\'+c),'URL:'+new URL(a.href,location.href).href,'END:VEVENT');
        lines.push('END:VCALENDAR','');
        const a=document.createElement('a');a.download='minha-semana.ics';
        const folded=lines.map(line=>{
            let size=0,text='';
            for(const char of line){
                const width=new TextEncoder().encode(char).length;
                if(size+width>75){text+='\r\n ';size=1;}
                text+=char;size+=width;
            }
            return text;
        });
        a.href=URL.createObjectURL(new Blob([folded.join('\r\n')],{type:'text/calendar'}));a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    for(const event of ['evidencechange','collectionchange','weekly-saved','pageshow'])window.addEventListener(event,render);
    setup();render();
})();
