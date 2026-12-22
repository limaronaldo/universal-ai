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
    const bankData=memory28.project(read('questoes'));
    const seen=read('questoes').seen32||{};
    const unlock=id=>(seen[memory28.family(id)]||0)+86400000;
    const blocked=id=>unlock(id)>Date.now();
    const latest=bankData.latest;
    for(const x of latest.values())if(x.due||!x.ok||x.confidence===1)
        queue.push({qid:x.id,date:new Date(Math.max(unlock(x.id),x.due||x.at+86400000)).toLocaleDateString('sv-SE'),name:x.title,href:'aprendizado.html?questao='+memory28.alternate(x.id)+'#questoes26',min:2,hard:!x.ok,priority:!x.ok&&x.confidence===3,why:'Questão · '+(x.misses>=2?'reestude o tema antes de responder':!x.ok?x.confidence===3?'erro com alta confiança':'corrigir erro':x.confidence===1?'acerto com dúvida':'revisão espaçada')+' · intervalo de '+(x.days||1)+' dia(s)'});
    queue.sort((a,b)=>a.date.localeCompare(b.date)||Number(b.hard)-Number(a.hard)||a.min-b.min);
    const pending=queue.filter(x=>x.date<=now&&(x.qid===undefined||!blocked(x.qid))).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority));
    const goal=add('select','');
    for(const n of [5,10,15,30,60])goal.add(new Option(n+' minutos',n));
    goal.value=String(bankData.limit||10);
    const panel=add('details','');panel.id='memoria25';
    panel.append(add('summary','Central de revisões · '+pending.length+' até hoje · '+pending.reduce((n,x)=>n+x.min,0)+' min'));
    if(location.hash==='#memoria25'){panel.open=true;panel.scrollIntoView();}
    const labelGoal=add('label','Tempo de revisão hoje');
    labelGoal.append(goal);panel.append(labelGoal);
    const pace=add('div','Ritmo da semana ');
    for(const [title,n] of [['Leve',5],['Equilibrado',15],['Intensivo',30]]){
        const b=add('button',title+' · '+n+' min');
        b.onclick=()=>{goal.value=n;goal.onchange();};
        pace.append(b);
    }
    panel.append(pace);
    const quick=add('div','');panel.append(quick);
    function minutesToday(bankData){
        const onDate=x=>memory28.day(x.at)===now;
        const questions=bankData.attempts.filter(x=>x.review&&onDate(x)).length*2;
        const challenges=Object.entries(records).reduce((sum,[id,x])=>sum+(x.attempts||[]).filter(a=>a.review&&onDate(a)).length*(id.startsWith('oficina-')?10:5),0);
        const study=library.reduce((sum,[,r])=>sum+(r.history||[]).slice(1).filter(onDate).reduce((s,h)=>s+(h.seconds>0?h.seconds/60:h.time),0),0);
        const used=Math.ceil(questions+challenges+study);
        return used;
    }
    function plan(){
        quick.replaceChildren();
        const used=minutesToday(bankData);
        const available=Math.max(0,+goal.value-used);
        quick.append(add('strong',used+' min de revisão hoje · '+available+' min disponíveis'));
        quick.append(add('small','Estimativa por atividade. Nos blocos, usamos o tempo em tela quando disponível.'));
        const waits=[...latest.values()].filter(x=>blocked(x.id)&&memory28.available(x,now));
        if(waits.length)quick.append(add('small','Revisões após treino · '+waits.map(x=>x.title+' em '+new Date(unlock(x.id)).toLocaleString('pt-BR')).join(' · ')));
        const sessions=[],extra=new Map(),load=new Map();
        for(const x of queue)if(x.date>now)load.set(x.date,(load.get(x.date)||0)+x.min);
        let large=0,minutes=0;
        for(const x of pending){
            if(x.min>+goal.value){large++;continue;}
            let n=0;
            while(true){
                if(!sessions[n]){
                    const d=new Date();d.setDate(d.getDate()+n);
                    const date=memory28.day(d);
                    sessions.push({date,title:n?d.toLocaleDateString('pt-BR'):'Hoje',items:[],left:n?+goal.value-(load.get(date)||0):available});
                }
                const slot=sessions[n++];
                if(slot.left<x.min)continue;
                slot.left-=x.min;slot.items.push(x);minutes+=x.min;
                extra.set(slot.date,(extra.get(slot.date)||0)+x.min);
                break;
            }
        }
        const left=sessions[0]?.left??available;
        for(const [i,x] of (sessions[0]?.items||[]).entries()){
            const link=add('a',(!i?'Revisão rápida · ':'')+x.name+' · '+x.min+' min →');
            link.href=x.href;quick.append(link);
        }
        const filled=sessions.filter(s=>s.items.length);
        if(filled.some(s=>s.date!==now)){
            const details=add('details','');details.id='return32';
            details.append(add('summary','Plano de retorno · '+filled.length+' sessões · '+minutes+' min'));
            details.append(add('small','Sugestão conforme a meta diária. Os vencimentos originais continuam valendo.'));
            for(const s of filled)details.append(add('p',s.title+' · '+extra.get(s.date)+' min · '+s.items.map(x=>x.name).join(', ')));
            quick.append(details);
        }
        if(large)quick.append(add('small',large+' atividade(s) acima da meta diária. Aumente o tempo para incluí-las.'));
        if(left===available)quick.append(add('small',!available?'Meta de hoje atingida.':pending.length?'Aumente o tempo para incluir uma atividade.':'Nenhuma revisão pendente hoje.'));
        const forecast=add('div','');quick.append(forecast);
        forecast.append(add('strong','Previsão de carga · 7 e 30 dias'));
        const chart=add('div','');chart.className='week29';forecast.append(chart);
        let total=0,over=0;
        const days=[];
        for(let n=1;n<=30;n++){
            const d=new Date();d.setDate(d.getDate()+n);
            const min=(load.get(memory28.day(d))||0)+(extra.get(memory28.day(d))||0);
            if(n<=7){
                const label=add('label',d.toLocaleDateString('pt-BR',{weekday:'short'}));
                const meter=add('meter','');meter.max=Math.max(+goal.value,min);meter.value=min;
                meter.setAttribute('aria-label',label.textContent+' '+min+' minutos');
                label.append(meter,document.createTextNode(min+' min'));chart.append(label);
            }
            total+=min;
            if(min>+goal.value)over++;
            if(n===7||n===30)forecast.append(add('p',n+' dias · '+total+' min agendados · '+over+' dia(s) acima da meta.'));
            if(min)days.push(add('small',d.toLocaleDateString('pt-BR')+' · '+min+' min'+(min>+goal.value?' · priorize revisões antes de novos temas':'')));
        }
        if(days.length){
            const show=add('button','Ver dias agendados');
            const schedule=add('div','');schedule.hidden=true;schedule.append(...days);
            show.setAttribute('aria-expanded','false');
            show.onclick=()=>{schedule.hidden=!schedule.hidden;show.setAttribute('aria-expanded',String(!schedule.hidden));show.textContent=schedule.hidden?'Ver dias agendados':'Ocultar dias';};
            forecast.append(show,schedule);
        }
    }
    goal.onchange=async()=>{
        plan();
        try{await navigator.locks.request('universal-ai.questoes.v1',()=>localStorage.setItem('universal-ai.questoes.v1',JSON.stringify({attempts:[],...read('questoes'),limit:+goal.value})));if(root.isConnected)summary29();else window.dispatchEvent(new Event('minutechange29'));}
        catch{quick.append(add('small','Meta não salva neste navegador.'));}
    };
    plan();
    for(const [title,items] of [['Em atraso',queue.filter(x=>x.date<now)],['Hoje',queue.filter(x=>x.date===now&&(x.qid===undefined||!blocked(x.qid)))],['Próximas',queue.filter(x=>x.date>now)]]){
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
    const host=root.closest('#hoje');
    const mode=add('button','');mode.id='modo28';mode.type='button';
    const prefs=add('details','');prefs.append(add('summary','Preferências de retomada'));
    const labelSave=add('label',' Lembrar a última questão neste navegador');
    const keep=add('input','');keep.type='checkbox';keep.checked=true;
    labelSave.prepend(keep);prefs.append(labelSave);
    prefs.append(add('small','Esta opção vale para questões avulsas. Os desafios ficam salvos neste navegador. Respostas incompletas ficam na aba.'));
    let simple=false;
    try{
        const pref=localStorage.getItem('ua28-mode');
        simple=pref?pref==='simple':(!location.hash||location.hash==='#hoje')&&!Object.keys(read('decisoes')).length&&!read('colecao').projects?.length&&!read('estudo').steps?.length&&!progress21.timeline().length&&!library.length&&!bankData.attempts.length&&!Object.keys(records).length&&!read('sessoes').history?.length;
        keep.checked=localStorage.getItem('universal-ai.posicao28')!=='off';
    }catch{}
    keep.onchange=()=>{
        try{if(!keep.checked)localStorage.setItem('universal-ai.posicao28','off');else localStorage.removeItem('universal-ai.posicao28');}
        catch{prefs.append(add('small','Preferência indisponível neste navegador.'));}
    };
    function switchMode(){
        host?.classList.toggle('essential28',simple);
        mode.textContent=simple?'Modo essencial · mostrar tudo':'Modo completo · simplificar';
        mode.setAttribute('aria-pressed',String(simple));
    }
    mode.onclick=()=>{simple=!simple;switchMode();summary29();try{localStorage.setItem('ua28-mode',simple?'simple':'full');}catch{}};
    root.prepend(mode);switchMode();
    const challenge=add('details','');challenge.id='dominio29';
    challenge.append(add('summary','Desafios de domínio'));
    root.insertBefore(challenge,recap);
    const roadmap=add('div','');roadmap.id='roteiro29';
    root.prepend(roadmap);
    function summary29(){
        roadmap.replaceChildren();
        const data=read('questoes'),recent=memory28.project(data);
        const blocked=id=>Date.now()-(data.seen32?.[memory28.family(id)]||0)<86400000;
        const first=pending.find(x=>x.qid===undefined||(!blocked(x.qid)&&memory28.available(recent.latest.get(memory28.family(x.qid)),now)));
        let action=first?['Revisar · '+first.name,first.href,first.why,first.min]:
            ['Escolher um desafio','aprendizado.html#dominio29',recent.attempts.length?'Revisões em dia. Pratique outro tema.':'Comece pelo aquecimento de duas questões.',3];
        if(!first&&blocks.length&&(!blocks[0][1].date||blocks[0][1].date<=now)){
            const [id,b]=blocks[0];
            action=['Continuar · '+guideSequence[id].name,'catalogo.html#'+id,'Você tem um bloco em aberto para estudar.',b.time];
        }
        try{
            const active=sessions.initial();
            if(active)action=['Continuar sessão de missões',sessions.url(active),'Você concluiu '+active.answers.length+' de '+active.plan.length+' missões.',5*(active.plan.length-active.answers.length)];
            const saved=JSON.parse(sessionStorage.getItem('ua27-current')||(keep.checked&&localStorage.getItem('universal-ai.posicao28'))||'null');
            if(!first&&!active&&saved?.started&&Number.isInteger(saved.id)&&saved.id>=0&&saved.id<230&&!saved.free&&!blocked(saved.id)&&memory28.available(recent.latest.get(memory28.family(saved.id)),now))
                action=['Continuar questão','aprendizado.html?questao='+saved.id+'&tipo='+(Number(saved.filter)||0)+'#questoes26','Sua última questão ficou sem resposta.',2];
            const plan=JSON.parse(localStorage.getItem('universal-ai.dominio.v1'));
            const completedIds=new Set(plan?recent.attempts.filter(x=>x.session31===plan.at&&x.at>=plan.at).map(x=>x.id):[]);
            const left=plan?.ids.filter(id=>!completedIds.has(id)).length;
            if(left)action=['Retomar desafio em andamento →','aprendizado.html?desafio='+plan.at+'#questoes26',left+' de '+plan.ids.length+' questões pendentes.',Math.ceil(left*[3,8,10,15,30,5][plan.mode]/plan.ids.length)];
        }catch{}
        if(simple&&!recent.attempts.length&&action[1]==='aprendizado.html#dominio29'){
            const start=curriculum.groups.flatMap((g,i)=>skills.includes(g.skill)?[0,1,2,3,4,9].map(n=>i*10+n):[]).find(id=>!blocked(id));
            if(start!==undefined)action=['Iniciar primeira questão','aprendizado.html?questao='+start+'#questoes26','Responda e confira a explicação.',2];
        }
        const primary=add('a',action[0]);primary.href=action[1];primary.className='next30';
        if(simple&&action[0]==='Iniciar primeira questão')primary.addEventListener('click',()=>{
            try{localStorage.setItem('ua28-mode','simple');}catch{}
        });
        roadmap.append(add('small','Próximo passo · '+action[3]+' min estimados'),primary,add('p',action[2]));
        const count=recent.attempts.filter(x=>memory28.day(x.at)===now).length;
        const due=[...recent.latest.values()].filter(x=>!blocked(x.id)&&memory28.available(x,now)).length;
        const headline=add('strong',count+' respostas hoje · '+due+' questões para rever');
        const alternate=first&&action[1]!==first.href?first:null;
        const other=add('a',alternate?'Também pendente · '+alternate.name:'Ver opções de revisão');
        other.href=alternate?.href||'#memoria25';roadmap.append(other);
        const marker=document.createComment('backup');
        roadmap.append(marker);
        function showBackup(text){
            if(!marker.isConnected)return;
            const link=document.createElement('a');
            link.href='aprendizado.html#backup';link.id='backup32';link.textContent=text;
            marker.replaceWith(link);
        }
        copies32.changed().then(names=>{
            if(names.length)showBackup('Sem cópia conferida · '+names.join(' · ')+' → Fazer backup');
        }).catch(()=>showBackup('Conferir backup manualmente'));
        if(recent.ungraded)roadmap.append(add('small',recent.ungraded+' resposta(s) antigas sem alternativa registrada. Preservadas sem nota.'));
        if(recent.attempts.some(x=>x.corrected))roadmap.append(add('small','Histórico de comunicação reavaliado com o gabarito corrigido.'));
        const completed=minutesToday(recent);
        const bar=add('progress','');
        bar.max=recent.limit||10;bar.value=Math.min(bar.max,completed);
        const text='Revisão · '+completed+' de '+bar.max+' min estimados';
        bar.setAttribute('aria-label',text);roadmap.append(add('small',text),bar);
        roadmap.append(headline);
        const links=[['Plano','#semana'],['Revisar','#memoria25'],['Evolução','#passaporte'],['Portfólio','portfolio.html#collection']];
        const nav=add('div','');roadmap.append(nav);
        for(const [title,href] of links){const link=add('a',title);link.href=href;nav.append(link);}
    }
    summary29();
    window.addEventListener('backup31',function changed(){
        if(root.isConnected)summary29();else window.removeEventListener('backup31',changed);
    });
    window.addEventListener('minutechange29',function update(){
        if(root.isConnected)summary29();else window.removeEventListener('minutechange29',update);
    });
    const initChallenge=()=>{
        if(challenge.dataset.loaded)return;
        challenge.dataset.loaded='1';
        import('./dominio.js?v=35').then(m=>m.mount(challenge,profile)).catch(()=>{
            delete challenge.dataset.loaded;challenge.append(add('p','Feche e abra de novo para carregar os desafios.'));
        });
    };
    challenge.ontoggle=()=>{if(challenge.open)initChallenge();};
    const route=()=>{
        if(location.hash==='#memoria25'){panel.open=true;panel.scrollIntoView();}
        else if(location.hash==='#dominio29'){challenge.open=true;initChallenge();challenge.scrollIntoView();}
        else if(location.hash==='#questoes26'){questions.open=true;load();questions.scrollIntoView();}
    };
    window.addEventListener('hashchange',function changed(){
        if(!root.isConnected)window.removeEventListener('hashchange',changed);else route();
    });
    const questions=add('details','');questions.id='questoes26';
    questions.append(add('summary','Questões por tema'));
    const load=()=>{if(questions.open&&!questions.dataset.started){
        questions.dataset.started='1';
        import('./questoes.js?v=35').then(m=>m.start(questions,syncBank)).catch(()=>{
            delete questions.dataset.started;questions.append(add('p','Falha ao carregar. Feche e tente novamente.'));
        });
    }};
    function syncBank(){
        summary29();render();window.dispatchEvent(new Event('tutor26'));
        const tmp=document.createElement('div');today(tmp,profile,true);
        panel.replaceChildren(...tmp.querySelector('#memoria25').childNodes);
    }
    window.addEventListener('storage',function sync(e){
        if(!root.isConnected)window.removeEventListener('storage',sync);
        else if(e.key==='universal-ai.questoes.v1')syncBank();else if(e.key==='universal-ai.conferido32'||copies32.names.some(n=>copies32.key(n)===e.key))summary29();
    });
    questions.ontoggle=load;
    route();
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
        const source=memory28.project(read('questoes')),bank=source.attempts;
        const events=progress21.timeline();
        if(source.extra)chart.append(add('p',source.extra+' registros equivalentes preservados e excluídos da pontuação.'));
        const retention=add('details','');chart.append(retention);
        retention.append(add('summary','Retenção por intervalo · questões'));
        let lower=0;
        for(const upper of [1,2,7,21,45,90,Infinity]){
            const samples=bank.filter(x=>x.at>end-span&&x.review&&x.interval>lower&&x.interval<=upper);
            if(samples.length)retention.append(add('p',(upper===Infinity?'Mais de 90':lower+1===upper?upper: (lower+1)+' a '+upper)+' dia(s) · '+samples.filter(x=>x.ok&&x.confidence===3).length+'/'+samples.length+' acertos seguros'+(samples.length<5?' · amostra pequena':'')));
            lower=upper;
        }
        if(!retention.querySelector('p'))retention.append(add('p','Ainda não há revisões com intervalo registrado neste período.'));
        const quality=add('details','');chart.append(quality);
        quality.append(add('summary','Desempenho individual por questão'));
        quality.append(add('small','Dados pessoais deste navegador. Um erro isolado não indica a dificuldade geral da questão.'));
        const groups=new Map();
        for(const x of bank){if(!groups.has(x.id))groups.set(x.id,[]);groups.get(x.id).push(x);}
        for(const rows of groups.values()){
            const x=rows.at(-1),errors=rows.filter(a=>!a.ok);
            const repeated=errors.length>=2&&errors.at(-1).choice!=null&&errors.at(-1).choice===errors.at(-2).choice;
            quality.append(add('p',x.title+' · '+(rows.length-errors.length)+'/'+rows.length+' acertos · '+(x.version?'v'+x.version:'versão anterior')+(repeated?' · mesma alternativa incorreta em duas tentativas. Reveja o conceito.':'')));
        }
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
            item.append(add('p','Acertos independentes em revisões · '+ratio(review)+' · com ajuda · '+recent.filter(a=>practice.classify(a)==='apoio').length+' · treinos antecipados · '+recent.filter(a=>a.replay).length+' · erros com alta confiança · '+recent.filter(a=>!a.ok&&a.confidence===3).length));
            for(const x of events.filter(x=>x.skill===skill&&x.at>end-span&&x.type.includes('Projeto')))item.append(add('p',x.title));
            for(const x of recent.sort((a,b)=>b.at-a.at).slice(0,5))item.append(add('small',new Date(x.at).toLocaleDateString('pt-BR')+' · '+x.title+' · '+(x.ok?'acerto':'rever')));
        }
    }
    progress.ontoggle=()=>{if(progress.open)render();};period.onchange=render;
    root.append(prefs);
    const cases=[0,1,2,3,4,5,6,7,...Object.values(guideSequence).filter(x=>x.slug).map(x=>x.slug)].map(id=>read('case-'+id));
    const count=cases.filter(c=>c.published||c.history?.length).length;
    const drafts=cases.filter(c=>c.rev&&!c.published).length;
    add('a','Estudos de caso · '+count+' registrados · '+drafts+' rascunhos →').href='portfolio.html#estudos-de-caso';
    if(cases.slice(0,8).some(c=>c.rev&&!c.published))add('a','Retomar simulação →').href='praticar.html?retomar=1#career-lab';
}
