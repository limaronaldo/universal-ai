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
    const agenda=read('semana');
    const calendar=read('horarios');
    const primary=el('primary-track'),resume=el('resume-date');
    calendar.reserved??=[];
    primary.selectedIndex=calendar.primary??selected();
    resume.value=calendar.resume||'';
    primary.onchange=()=>{calendar.primary=primary.selectedIndex;render();save();};
    resume.onchange=()=>{calendar.resume=resume.value;render();save();};
    let booked=[];
    const names=Array.from(primary.options,o=>o.text);
    const release=n=>{calendar.reserved=calendar.reserved.filter(a=>a.profile!==n);};
    function book(){
        const n=selected();
        release(n);
        for(const {title,href,min,date} of events){
            calendar.reserved.push({profile:n,title,href,min,earliest:stamp(date)});
        }
        render();save();
    }
    el('book-week').onclick=book;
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
        if(!slots.flat().every(f=>f.reportValidity()))return;
        const values=slots.map(([m,t])=>[+m.value,t.value]);
        if(values.some(([m,t])=>m+60*Number(t.slice(0,2))+Number(t.slice(3))>1440)){
            message.textContent='O período deve terminar até meia-noite.';return;
        }
        calendar.slots=values;render();save();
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
        try{
            localStorage.setItem('universal-ai.jornada.v1',JSON.stringify({minutes:+time.value,profile:profile.selectedIndex}));
            localStorage.setItem('universal-ai.horarios.v1',JSON.stringify(calendar));
            localStorage.setItem('universal-ai.semana.v1',JSON.stringify(agenda));
            el('journey-state').textContent='Plano salvo neste navegador.';
        }catch{el('journey-state').textContent='Plano temporário nesta aba.';}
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
        add(check,'button','Avaliar respostas').onclick=()=>{
            if(fields.some(f=>!f.value)){el('entry-result').textContent='Responda às três perguntas.';return;}
            s.answers=fields.map((f,j)=>+f.value===courseCases[base+j][7]);
            s.shift=Math.max(0,s.answers.indexOf(false));reset();setup();
        };
        const count=s.answers.filter(Boolean).length;
        el('entry-result').textContent=s.entry==='test'&&s.answers.length?
            count+' de 3 decisões corretas. '+(count===3?'Avance aos projetos.':'Comece por '+courseCases[base+s.shift][0]+'.')+' O diagnóstico não vale como demonstração.':'';
    }
    let events=[];
    function render(){
        const {records,day,tasks}=practice.snapshot(),s=state(),n=selected();
        const monday=plus(day,-((new Date(day).getDay()+6)%7)),week=stamp(monday);
        const rollover=s.week!==week&&!!s.week;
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
        if(rollover)save();
        const capacity=new Map(),weekly=new Map([[week,spent]]);
        events=[];booked=[];
        const paused=resume.value?+new Date(resume.value+'T00:00:00'):0;
        const unavailable=calendar.slots.every(([limit])=>!limit);
        const reserved=calendar.reserved.filter(a=>a.profile!==n||plan.some(v=>v.href===a.href));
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
        const when=date=>dateLabel(date)+' · '+date.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
        const combined=el('all-slots');
        combined.replaceChildren();
        for(const a of booked.sort((a,b)=>a.date-b.date)){
            const row=add(combined,'article','');
            add(row,'small',when(a.date)+' · '+names[a.profile]+(a.profile===primary.selectedIndex?' · Principal':' · Complementar'));
            add(row,'a',a.title+' · '+a.min+' min').href=a.href;
        }
        for(const k of new Set(calendar.reserved.map(a=>a.profile))){
            add(combined,'button','Liberar horários · '+names[k]).onclick=()=>{release(k);render();save();};
        }
        if(!calendar.reserved.length)add(combined,'p','Nenhuma reserva. Escolha o perfil e use Reservar plano.');
        if(calendar.reserved.length>booked.length)add(combined,'p','Existem reservas sem vaga. Confira os dias disponíveis antes de exportar.');
        el('global-ics').disabled=!booked.length||calendar.reserved.length!==booked.length;
        el('book-week').disabled=!events.length;
        const strip=el('week-strip');strip.replaceChildren();
        const all=[...booked,...events.filter(e=>!e.earliest)].sort((a,b)=>a.date-b.date);
        for(const a of all.slice(0,7)){
            const card=add(strip,'a','');card.href=a.href;
            add(card,'small',when(a.date));
            add(card,'strong',a.title);
            add(card,'span',names[a.profile]+' · '+a.min+' min');
        }
        const next=[...events].sort((a,b)=>a.date-b.date)[0];
        el('journey-title').textContent=next?.title||'Feche a semana no diário';
        el('journey-reason').textContent=(next?when(next.date)+' · '+next.min+' min · '+next.why:'Reveja suas anotações')+' · '+spent+' de '+time.value+' min';
        const link=el('journey-start');
        link.href=next?.href||'#metas';link.textContent=next?'Abrir atividade →':'Abrir diário →';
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
            btn.onclick=()=>{act();render();save();(list.querySelector('button')||el('journey-swap')).focus();};
        }
        if(events.length<plan.length)add(list,'p',(plan.length-events.length)+' atividade(s) sem horário. Aumente a disponibilidade diária ou reduza a duração escolhida.');
        for(const [i,a] of events.entries()){
            const row=add(list,'article','');
            add(row,'small',when(a.date)+' · '+a.why);
            add(row,'a',a.min+' min · '+a.title+' →').href=a.href;
            const clear=()=>{calendar.reserved=calendar.reserved.filter(r=>r.profile!==n||r.href!==a.href);};
            control(row,'Substituir',()=>{clear();s.skip.push(a.href);});
            control(row,'Concluir',()=>{
                clear();s.done.push(a.href);
                calendar.log.push({profile:n,href:a.href,week,date:stamp(new Date(day)),min:a.min,at:Date.now()});
                calendar.log=calendar.log.slice(-1000);
            });
            control(row,'Adiar 1 dia',()=>{s.later[a.href]=plus(a.date,1).setHours(0,0,0,0);});
            if(i)control(row,'Mover para cima',()=>{
                release(n);s.order=[...s.planned];const pos=s.order.indexOf(a.href);s.order.splice(s.order.indexOf(events[i-1].href),0,...s.order.splice(pos,1));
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
        el('week-ics').disabled=!events.length;
        el('jornada').hidden=false;
    }
    function reset(){
        release(selected());const s=state();s.skip=[];s.order=[];s.later={};render();save();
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
    el('week-ics').onclick=()=>{book();download(events);};
    el('global-ics').onclick=()=>download(booked);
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
