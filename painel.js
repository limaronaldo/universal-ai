// Resumo de Hoje. As contagens vêm dos registros locais, sem inferir domínio por leitura.
export function today(root,profile,queueOnly=false){
    const add=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;root.append(n);return n;};
    const read=name=>{try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}};
    const {tasks,records}=practice.snapshot();
    const monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
    const week=progress21.timeline().filter(x=>!x.possible&&x.at>=+monday);

    const skills=[[0,1,2],[3],[5],[4]][profile];
    const library=Object.entries(read('blocos')).filter(([id])=>Object.hasOwn(guideSequence,id));
    const reviews=library.filter(([,b])=>b.done&&b.date).sort((a,b)=>a[1].date.localeCompare(b[1].date));
    const now=new Date().toLocaleDateString('sv-SE');
    const blocks=library.filter(([id,b])=>guideSequence[id]&&!b.done)
        .sort((a,b)=>(a[1].date||'9999').localeCompare(b[1].date||'9999')||b[1].at-a[1].at);
    if(blocks.length){
        add('strong','Continuar de onde parei');
        const more=add('details',''),summary=document.createElement('summary');
        summary.textContent='Outros blocos · '+(blocks.length-1);more.append(summary);
        more.hidden=blocks.length<2;
        blocks.forEach(([id,b],i)=>{
            const link=add('a',(b.date?b.date.split('-').reverse().join('/')+' · ':'')+guideSequence[id].name+' · '+b.time+' min');
            link.href='catalogo.html#'+id;
            if(i)more.append(link);else root.insertBefore(link,more);
        });
    }
    const elapsed=week.reduce((n,x)=>n+(Number(x.seconds)||0),0);
    const stats=add('div','');stats.className='metrics25';
    for(const [value,label] of [[week.length,'Registros'],[week.reduce((n,x)=>n+x.minutes,0)+' min','Estimativa'],[Math.floor(elapsed/60)+'m '+elapsed%60+'s','Em tela']]){
        const cell=add('div','');cell.append(add('strong',String(value)),add('small',label));stats.append(cell);
    }
    const recap=add('details','');
    recap.append(add('summary','Semana · '+week.length+' registros · '+Math.floor(elapsed/60)+' min em tela'),stats,add('small','Tempo dos blocos concluídos em primeiro plano.'));
    const practiceLink=add('a','Praticar com 230 questões →');practiceLink.href='aprendizado.html#questoes26';
    const queue=reviews.map(([id,b])=>({
        date:b.date,name:guideSequence[id].name,href:'catalogo.html#'+id,min:b.time,
        hard:b.days<=3,why:'Bloco · intervalos em dias · '+b.history.slice(-3).map(h=>h.days||'—').join(' → ')
    }));
    for(const [id,r] of Object.entries(records)){
        const t=tasks.get(id);if(!t||!r.due)continue;
        const href=t.quiz?'aprendizado.html#'+id:t.href.startsWith('#')?'praticar.html'+t.href:t.href;
        queue.push({date:new Date(r.due).toLocaleDateString('sv-SE'),name:t.title,href,
            min:id.startsWith('oficina-')?10:5,hard:!r.ok||r.recovering,why:'Desafio · '+learningSkills[t.skill][0]});
    }
    const bankData=read('questoes');
    const latest=new Map([...Object.values(bankData.last||{}),...(bankData.attempts||[])].map(x=>[x.id,x]));
    for(const x of latest.values())if(x.due||!x.ok||x.confidence===1)
        queue.push({date:new Date(x.due||x.at+86400000).toLocaleDateString('sv-SE'),name:x.title,href:'aprendizado.html?questao='+x.id+'#questoes26',min:2,hard:!x.ok,priority:!x.ok&&x.confidence===3,why:'Questão · '+(x.misses>=2?'reestude o tema antes de responder':!x.ok?x.confidence===3?'erro com alta confiança':'corrigir erro':x.confidence===1?'acerto com dúvida':'revisão espaçada')+' · intervalo de '+(x.days||1)+' dia(s)'});
    queue.sort((a,b)=>a.date.localeCompare(b.date)||Number(b.hard)-Number(a.hard)||a.min-b.min);
    const pending=queue.filter(x=>x.date<=now).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority));
    const goal=add('select','');
    for(const n of [5,10,15,30,60])goal.add(new Option(n+' minutos',n));
    goal.value=String(bankData.limit||10);
    const panel=add('details','');panel.id='memoria25';
    panel.append(add('summary','Central de revisões · '+pending.length+' até hoje · '+pending.reduce((n,x)=>n+x.min,0)+' min'));
    if(location.hash==='#memoria25')panel.open=true;
    const labelGoal=add('label','Tempo de revisão hoje');
    labelGoal.append(goal);panel.append(labelGoal);
    const quick=add('div','');panel.append(quick);
    function plan(){
        quick.replaceChildren();
        let left=+goal.value;
        for(const x of pending)if(x.min<=left){
            const link=add('a',(left===+goal.value?'Revisão rápida · ':'')+x.name+' · '+x.min+' min →');
            link.href=x.href;quick.append(link);left-=x.min;
        }
        if(left===+goal.value)quick.append(add('small',pending.length?'Aumente o tempo para incluir uma atividade.':'Nenhuma revisão pendente hoje.'));
    }
    goal.onchange=()=>{
        plan();
        try{localStorage.setItem('universal-ai.questoes.v1',JSON.stringify({attempts:[],...read('questoes'),limit:+goal.value}));}
        catch{quick.append(add('small','Meta não salva neste navegador.'));}
    };
    plan();
    for(const [title,items] of [['Em atraso',queue.filter(x=>x.date<now)],['Hoje',queue.filter(x=>x.date===now)],['Próximas',queue.filter(x=>x.date>now)]]){
        if(!items.length)continue;
        panel.append(add('strong',title+' · '+items.length));
        for(const x of items){
            const link=add('a',x.date.split('-').reverse().join('/')+' · '+x.name+' · '+x.min+' min');
            link.href=x.href;panel.append(link,add('small',x.why));
        }
    }
    const manage=add('a','Gerenciar desafios e adiamentos →');manage.href='#revisoes';panel.append(manage);

    if(queueOnly)return;
    root.insertBefore(panel,recap);
    root.insertBefore(practiceLink,panel);
    const questions=add('details','');questions.id='questoes26';
    questions.append(add('summary','Questões por tema'));
    const load=()=>{if(questions.open&&!questions.dataset.started){
        questions.dataset.started='1';
        import('./questoes.js?v=27').then(m=>m.start(questions,()=>{render();window.dispatchEvent(new Event('tutor26'));const tmp=document.createElement('div');today(tmp,profile,true);panel.replaceChildren(...tmp.querySelector('#memoria25').childNodes);})).catch(()=>{
            delete questions.dataset.started;questions.append(add('p','Falha ao carregar. Feche e tente novamente.'));
        });
    }};
    questions.ontoggle=load;
    if(location.hash==='#questoes26'){questions.open=true;load();questions.scrollIntoView();}
    practiceLink.onclick=e=>{e.preventDefault();if(!questions.dataset.started)history.replaceState(history.state,'','#questoes26');else location.hash='questoes26';questions.open=true;load();questions.scrollIntoView();};
    const possible=progress21.timeline().filter(x=>x.possible);
    if(possible.length)add('small',possible.length+' possíveis duplicatas antigas preservadas no histórico e fora dos totais semanais.');
    const detail=add('details',''),summary=document.createElement('summary');
    summary.textContent='Competências do percurso';detail.append(summary);
    for(const skill of skills){
        const entries=[...tasks].filter(([,t])=>t.skill===skill);
        const count=entries.filter(([id])=>records[id]?.attempts?.some(a=>a.ok&&a.mode!=='assistido')).length;
        detail.append(add('p',learningSkills[skill][0]+' · '+count+'/'+entries.length+' atividades com acerto independente nas tentativas recentes'));
    }
    const progress=add('details','');progress.id='evolucao26';
    progress.append(add('summary','Evolução por competência · 7, 30 e 90 dias'));
    const label=add('label','Comparar períodos de '),period=add('select','');
    label.append(period);progress.append(label);
    for(const days of [7,30,90])period.add(new Option(days+' dias',days));
    const chart=add('div','');progress.append(chart);
    function render(){
        chart.replaceChildren();
        const end=Date.now(),span=Number(period.value)*86400000;
        const attempts=Object.entries(records).flatMap(([id,r])=>(r.attempts||[]).map(a=>({...a,skill:tasks.get(id)?.skill,title:tasks.get(id)?.title})));
        const bank=read('questoes').attempts||[];
        const events=progress21.timeline();
        const archive=Object.entries(read('questoes').months||{});
        if(archive.length){
            const more=add('details','');chart.append(more);
            more.append(add('summary','Arquivo mensal · tentativas antigas'));
            for(const [id,row] of archive.sort()){
                more.append(add('p',id.slice(0,7)+' · '+learningSkills[+id.slice(-1)][0]+' · '+row.correct+'/'+row.total+' acertos · '+row.reviews+' revisões'));
            }
        }
        chart.append(add('small','Tentativas detalhadas disponíveis neste navegador. Período anterior → atual. Intervalos sem dados não indicam domínio.'));
        for(const [skill,[name]] of learningSkills.entries()){
            const rows=[...attempts,...bank].filter(a=>a.skill===skill&&a.at>end-2*span);
            const ratio=a=>a.length?a.filter(x=>x.ok&&x.mode!=='assistido').length+'/'+a.length:'sem dados';
            const recent=rows.filter(a=>a.at>end-span),review=recent.filter(a=>a.review);
            const item=add('details','');
            chart.append(item);
            item.append(add('summary',name+' · '+ratio(rows.filter(a=>a.at<=end-span))+' → '+ratio(recent)));
            item.append(add('p','Acertos independentes em revisões · '+ratio(review)+' · com ajuda · '+recent.filter(a=>a.mode==='assistido').length+' · erros com alta confiança · '+recent.filter(a=>!a.ok&&a.confidence===3).length));
            for(const x of events.filter(x=>x.skill===skill&&x.at>end-span&&x.type.includes('Projeto')))item.append(add('p',x.title));
            for(const x of recent.sort((a,b)=>b.at-a.at).slice(0,5))item.append(add('small',new Date(x.at).toLocaleDateString('pt-BR')+' · '+x.title+' · '+(x.ok?'acerto':'rever')));
        }
    }
    progress.ontoggle=()=>{if(progress.open)render();};period.onchange=render;
    const cases=[0,1,2,3,4,5,6,7,...Object.values(guideSequence).filter(x=>x.slug).map(x=>x.slug)].map(id=>read('case-'+id));
    const count=cases.filter(c=>c.published||c.history?.length).length;
    const drafts=cases.filter(c=>c.rev&&!c.published).length;
    add('a','Estudos de caso · '+count+' registrados · '+drafts+' rascunhos →').href='portfolio.html#estudos-de-caso';
    if(cases.slice(0,8).some(c=>c.rev&&!c.published))add('a','Retomar simulação →').href='praticar.html?retomar=1#career-lab';
}
