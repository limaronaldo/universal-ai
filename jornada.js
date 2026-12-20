// Recomendações locais. Só os minutos declarados reduzem o orçamento semanal.
(()=>{
    const el=id=>document.getElementById(id);
    const profile=el('journey-profile'),time=el('journey-time'),list=el('journey-list');
    function read(key){
        try{return JSON.parse(localStorage.getItem('universal-ai.'+key+'.v1'))||{};}catch{return {};}
    }
    const prefs=read('jornada');
    if(prefs.minutes)time.value=String(prefs.minutes);
    profile.selectedIndex=prefs.profile||0;
    const tracks=['ia-para-iniciantes','programacao-com-ia','especialista-em-ia','ia-para-negocios'];
    let shift=0;
    const skipped=new Set();
    function add(parent,tag,text){
        const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
    }
    function render(){
        const {records,day,tasks}=practice.snapshot();
        const selected=profile.selectedIndex?profile.selectedIndex-1:Math.max(0,tracks.indexOf(read('plano').track));
        const monday=new Date(day);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
        const week=[monday.getFullYear(),monday.getMonth()+1,monday.getDate()].join('-');
        const diary=read('metas');
        const used=week===diary.week?Number(diary.values[5]):0;
        const due=Object.entries(records).filter(([,v])=>v.due<=day).sort((a,b)=>a[1].due-b[1].due);
        const projects=evidenceRules.assess(read('colecao').projects||[]).filter(p=>p.counts);
        const metrics=el('journey-metrics');metrics.replaceChildren();
        for(const [value,label] of [[courseCases.filter((_,i)=>records['caso-'+i]?.ok).length+'/12','Casos resolvidos'],[projects.length,'Projetos documentados'],[due.length,'Revisões pendentes']]){
            const box=add(metrics,'div','');add(box,'strong',value);add(box,'span',label);
        }
        const candidates=[];
        function step(min,title,href,why){
            if(!skipped.has(href)&&!candidates.some(a=>a.href===href))candidates.push({min,title,href,why});
        }
        for(const [id] of due){
            const t=tasks.get(id);
            const url=t.href||'aprendizado.html#'+id;
            step(10,'Revisar · '+t.title,url.startsWith('#')?'praticar.html'+url:url,'Revisão agendada para hoje ou em atraso');
        }
        const indices=[0,1,2].map(n=>3*selected+(n+shift)%3);
        const visited=new Set();
        function plan(i){
            if(visited.has(i))return;
            visited.add(i);
            const c=courseCases[i],pre=c[11],row=records['caso-'+i];
            if(pre!==null&&!records['caso-'+pre]?.ok)plan(pre);
            const why=row&&!row.ok?'Retome a decisão que precisa de correção':Math.floor(i/3)!==selected?'Base para o percurso escolhido':profile.options[selected+1].text;
            if(!row?.ok){
                step(row?15:10,'Estudar · '+c[0],'competencias/'+c[2]+'/',why);
                step(15,c[3],'praticar.html#caso-'+i,why);
            }
            step(30,'Projeto · '+c[0],'projetos/'+c[10]+'/',row?.ok?'Documente a solução do caso':'Aplique o que praticou');
        }
        indices.forEach(plan);
        step(15,'Registrar evidências','portfolio.html','Documente decisões e resultados');
        let budget=Math.max(0,+time.value-used);
        const next=candidates.find(a=>a.min<=budget);

        el('journey-title').textContent=!next?'Feche a semana no diário':next.title;
        el('journey-reason').textContent=(!next?'Reveja suas anotações':next.why)+' · '+used+' de '+time.value+' minutos declarados';
        const link=el('journey-start');
        link.href=!next?'#metas':next.href;
        link.textContent=!next?'Abrir diário →':'Continuar estudando →';
        list.replaceChildren();
        add(list,'p',profile.options[selected+1].text+' · '+budget+' min disponíveis. Estimativas por atividade.');
        for(const {min,title,href,why} of candidates){
            if(min>budget)continue;
            const row=add(list,'article','');
            add(row,'a',min+' min · '+title+' →').href=href;add(row,'small',why);
            if(candidates.length>1){
                const swap=add(row,'button','Substituir');
                swap.setAttribute('aria-label','Substituir '+title);
                swap.onclick=()=>{
                    skipped.add(href);render();
                    (list.querySelector('button')||el('journey-swap')).focus();
                };
            }
            budget-=min;
        }
        if(!list.querySelector('article'))add(list,'a','Registrar a semana →').href='#metas';
        el('jornada').hidden=false;
    }
    profile.onchange=time.onchange=()=>{
        skipped.clear();shift=0;
        try{
            localStorage.setItem('universal-ai.jornada.v1',JSON.stringify({minutes:+time.value,profile:profile.selectedIndex}));
            el('journey-state').textContent='Preferências salvas neste navegador.';
        }catch{el('journey-state').textContent='Preferências temporárias nesta aba.';}
        render();
    };
    el('journey-swap').onclick=()=>{skipped.clear();shift=(shift+1)%3;render();};
    for(const event of ['evidencechange','collectionchange','weekly-saved','pageshow'])window.addEventListener(event,render);
    render();
})();
