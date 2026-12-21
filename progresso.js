// Projeção dos registros existentes. Uma resposta de sessão usa o mesmo id e instante da missão.
window.progress21=(()=>{
    const read=name=>{try{return JSON.parse(localStorage.getItem('universal-ai.'+name+'.v1'))||{};}catch{return {};}};
    const add=(p,t,text)=>{const n=document.createElement(t);n.textContent=text||'';p.append(n);return n;};
    const date=at=>new Date(at).toLocaleDateString('sv-SE');
    const weekStart=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d;};
    function timeline(){
        const {records,tasks}=practice.snapshot(),events=new Map();
        function put(id,a){
            const t=tasks.get(id);
            if(!t||!Number.isFinite(a.at))return;
            const key=id+':'+a.at;
            events.set(key,{id,title:t.title,skill:t.skill,minutes:id.startsWith('oficina-')?10:5,
                type:a.review?'Revisão':'Prática',...events.get(key),...a});
        }
        for(const [id,row] of Object.entries(records))for(const a of row.attempts||[])put(id,{...a,assisted:a.mode==='assistido'});
        const sessions=read('sessoes');
        for(const s of [...(sessions.history||[]),sessions.active])s?.answers.forEach((a,i)=>{
            put('missao-'+s.plan[i].n,{at:a.at,ok:a.ok,assisted:a.assisted,type:s.daily?'Sessão planejada':'Sessão livre'});
        });
        for(const [id,versions] of Object.entries(read('integradores'))){
            if(!Array.isArray(versions))continue;
            for(const [j,v] of versions.entries()){
                const [profile,step]=id.split('-').map(Number);
                events.set('integrador:'+id+':'+j,{id,at:Number(v.at)||0,type:'Projeto integrador',title:'Etapa '+(step+1)+' · v'+(j+1),skill:[2,3,5,4][profile],minutes:0});
            }
        }
        const library=read('estudo');
        for(const group of ['done','projects'])for(const id of library[group]||[]){
            const item=guideSequence[id],at=library.dates?.[group+':'+id];
            if(!item)continue;
            const project=group==='projects';
            events.set(group+id,{at:at||0,id,title:project?item.projectTitle:item.name,
                type:project?'Projeto concluído':'Leitura',minutes:0,skill:project?item.skill:learningSkills.findIndex(s=>s[4].includes(id))});
        }
        for(const [i,p] of (read('colecao').projects||[]).entries())for(const [j,h] of p.history.entries()){
            events.set('portfolio:'+i+':'+j,{id:'portfolio',at:Date.parse(h.at)||0,title:p.name+' · v'+(j+1),type:'Portfólio',skill:p.skill,minutes:0});
        }
        return [...events.values()].sort((a,b)=>b.at-a.at);
    }
    function stats(rows){
        const skills=new Set(rows.map(a=>a.skill).filter(s=>learningSkills[s]));
        return rows.length+' atividades · '+rows.reduce((n,a)=>n+a.minutes,0)+' min estimados de prática · '+skills.size+' competências';
    }
    function panel(root){
        const all=timeline(),monday=weekStart(),rows=all.filter(a=>a.at>=monday);
        const grid=add(root,'div');grid.className='week20';
        for(let i=0;i<7;i++){
            const d=new Date(monday);d.setDate(d.getDate()+i);
            const col=add(grid,'span',d.toLocaleDateString('pt-BR',{weekday:'short'}));
            add(col,'b',String(rows.filter(a=>date(a.at)===date(d)).length));
            if(date(d)===date(Date.now()))col.setAttribute('aria-current','date');
        }
        add(root,'strong','Semana · todos os percursos');
        add(root,'small',stats(rows));
        const summary=add(root,'details');add(summary,'summary','Resultados por competência');
        learningSkills.forEach(([name],i)=>{
            const items=rows.filter(a=>a.skill===i&&typeof a.ok==='boolean');
            const independent=items.filter(a=>a.ok&&!a.assisted).length;
            const label=add(summary,'label',name+' · '+independent+' acertos sem dica em '+items.length+' tentativas');
            const bar=add(label,'progress');bar.max=items.length||1;bar.value=independent;
        });
        const log=add(root,'details');add(log,'summary','Histórico de atividades · '+all.length);
        add(log,'small','Duração estimada apenas para práticas. Leituras antigas sem data ficam fora da semana.');
        let cursor=0;
        function more(){
            for(const a of all.slice(cursor,cursor+20)){
                const when=a.at?new Date(a.at).toLocaleString('pt-BR'):'Sem data';
                add(log,'p',when+' · '+a.type+' · '+a.title+(a.ok==null?'':a.ok?a.assisted?' · Com dica':' · Acerto':' · Rever'));
            }
            cursor+=20;
            if(cursor<all.length){const next=add(log,'button','Mostrar mais');next.onclick=()=>{next.remove();more();};}
        }
        more();
    }
    const draftKey=id=>'universal-ai.atividade.'+id+'.v1';
    function readDraft(id){
        const d=read('atividade.'+id);
        return d.version===1&&d.id===id&&Number.isSafeInteger(d.round)&&d.round>=0?d:null;
    }
    function draft(id,root){
        const key=draftKey(id),saved=readDraft(id);
        let rev=saved?.rev,stale=false;
        const msg=add(root,'small',saved?'Etapa recuperada neste navegador.':'');msg.setAttribute('role','status');
        const clear=add(root,'a','Recomeçar');clear.href='#'+id;clear.hidden=!saved;
        function conflict(){
            stale=true;msg.textContent='A atividade mudou em outra aba. Copie sua resposta e recarregue antes de continuar.';
            return false;
        }
        function save(data){
            if(stale||readDraft(id)?.rev!==rev)return conflict();
            try{
                if(data){
                    const entry={...data,rev:crypto.randomUUID(),at:Date.now(),id,version:1};
                    localStorage.setItem(key,JSON.stringify(entry));rev=entry.rev;
                }else{localStorage.removeItem(key);rev=undefined;}
                clear.hidden=!data;msg.textContent=data?'Etapa salva neste navegador.':'';
                return true;
            }catch{msg.textContent='Armazenamento indisponível. Esta prática ficará apenas na aba.';return true;}
        }
        clear.onclick=e=>{e.preventDefault();if(confirm('Descartar este rascunho e recomeçar?')&&save(null))location.reload();};
        window.addEventListener('storage',e=>{if((e.key===key||!e.key)&&readDraft(id)?.rev!==rev)conflict();});
        return {saved,save};
    }
    function resume(root){
        const drafts=[...practice.snapshot().tasks.keys()].filter(id=>/^(oficina|avancado)-/.test(id)).map(readDraft).filter(Boolean).sort((a,b)=>b.at-a.at);
        if(!drafts.length)return;
        const card=add(root,'div');card.className='coach20';
        add(card,'small','Continue de onde parou');
        for(const d of drafts)add(card,'a',practice.snapshot().tasks.get(d.id).title+' · '+(d.second?'Etapa final':'Primeira etapa')+' →').href='praticar.html#'+d.id;
    }
    function destination(id,t){
        return t.quiz?'aprendizado.html#'+id:t.href.startsWith('#')?'praticar.html'+t.href:t.href;
    }
    const advice={
        'Cálculo':'Refaça a conta com as unidades visíveis e confira a ordem das operações.',
        'Negócios':'Compare custos totais e regras de aprovação antes de decidir.',
        'Engenharia':'Teste uma entrada no limite e outra fora dele.',
        'Validação':'Confira a afirmação na fonte original e anote o que falta verificar.',
        'Interpretação':'Reescreva o pedido e separe as condições obrigatórias.',
        'Conceito':'Explique a regra em suas palavras e procure um contraexemplo.'
    };
    function mistakes(root){
        const {records,tasks}=practice.snapshot();
        const panel=add(root,'details');panel.id='meus-erros';
        const groups=new Map();
        for(const [id,r] of Object.entries(records)){
            const t=tasks.get(id);if(!t)continue;
            for(const a of r.attempts||[]){
                if(a.ok)continue;
                const cause=Object.hasOwn(advice,a.cause)?a.cause:t.quiz?'Conceito':'Interpretação';
                if(!groups.has(cause))groups.set(cause,new Map());
                const items=groups.get(cause);
                items.set(id,(items.get(id)||0)+1);
            }
        }
        add(panel,'summary','Meus erros · '+groups.size+' categorias');
        add(panel,'p',groups.size?'Causas sugeridas a partir da resposta ou do tipo de exercício.':'Ainda não há erros registrados.');
        for(const [cause,items] of groups){
            add(panel,'strong',cause);add(panel,'p',advice[cause]);
            for(const [id,count] of items){
                const t=tasks.get(id),last=records[id].attempts.at(-1);
                const state=last.ok&&last.mode!=='assistido'?'Acerto posterior':'Praticar novamente';
                add(panel,'a',t.title+' · '+count+' erro(s) · '+state+' →').href=destination(id,t);
            }
        }
    }
    let catalog;
    function coach(root,profile,free){
        const slug=['usuario-de-ia','desenvolvedor-com-ia','expert-em-ia','ia-for-business'][profile];
        const skills=[[0,1,2],[3],[5],[4]][profile];
        const {tasks,records,day}=practice.snapshot(),library=read('estudo');
        const host=add(root,'div');host.className='coach20';host.id='tutor21';
        add(host,'small','Orientação local · '+document.getElementById('primary-track').options[profile].text);
        const result=add(host,'div');result.setAttribute('aria-live','polite');
        const another=add(host,'button','Outra sugestão');
        const options=add(host,'details');add(options,'summary','Escolher tipo e idioma');
        const select=(label,values)=>{
            const el=add(add(options,'label',label),'select');
            values.forEach(v=>el.add(new Option(v,v)));return el;
        };
        const type=select('Prioridade',['Automática','Prática','Projeto','Material']);
        const language=select('Idioma do material',['Todos','Português','Inglês','Espanhol']);
        const volume=select('Tempo disponível',['Minha agenda','5','10','15','30','60']);
        let offset=0,serial=0,includeCatalog=false;
        async function show(){
            const seq=++serial;
            const time=volume.selectedIndex?Number(volume.value):Math.max(3,free);
            const list=[];
            const level=skills.reduce((n,s)=>n+practice.stats(s).correct,0);
            const errors=new Set();
            for(const [id,t] of tasks){
                if(!skills.includes(t.skill))continue;
                const row=records[id],a=row?.attempts?.at(-1),guided=id.startsWith('oficina-');
                const needs=row&&(!row.ok||a?.mode==='assistido');
                if(needs)errors.add(t.skill);
                const due=row?.due<=day;
                const mins=guided&&time<10?3:guided?10:5;
                const misses=(row?.attempts||[]).slice(-4).filter(x=>!x.ok).length;
                const rank=needs?-misses:due?1:!row&&guided?2:!row?4:8;
                list.push({kind:'Prática',title:t.title,href:destination(id,t),rank:rank+(mins>time?1:0),
                    why:(needs?(misses?misses+' erro(s) nas tentativas recentes. ':'Último acerto com dica. ')+'Repita sem ajuda para confirmar o resultado.':due?'Revisão prevista para hoje ou em atraso.':guided?'Trabalhe a partir do exemplo resolvido.':'Treine '+learningSkills[t.skill][0]+'.')+' '+(guided&&mins===3?'Somente o exemplo · ':'')+mins+' min estimados.'});
            }
            for(const [id,p] of Object.entries(guideSequence)){
                if(!p.slug||!skills.includes(p.skill)||library.projects?.includes(id))continue;
                const started=library.tasks?.some(s=>s.startsWith(id+'/'));
                list.push({kind:'Projeto',title:p.projectTitle,href:'projetos/'+p.slug+'/#roteiro',rank:started?1:level>=2&&time>=15?2:6,
                    why:started?'Continue o projeto iniciado.':'Aplique '+learningSkills[p.skill][0]+' em uma entrega. Reserve 15 min para a primeira etapa.'});
            }
            function paint(){
                const choices=list.filter(o=>!type.selectedIndex||o.kind===type.value).sort((a,b)=>a.rank-b.rank);
                another.disabled=choices.length<2;result.replaceChildren();
                if(!choices.length){add(result,'p','Nenhuma sugestão com esses filtros. Selecione outro idioma ou tipo.');return;}
                const pick=choices[offset%choices.length];
                add(result,'strong',pick.title);add(result,'p',pick.why);
                add(result,'a',pick.kind+' · Abrir →').href=pick.href;
            }
            if(!includeCatalog||type.selectedIndex&&type.value!=='Material')paint();
            if(!includeCatalog||(type.selectedIndex&&type.value!=='Material'))return;
            result.replaceChildren();add(result,'p','Consultando materiais…');
            try{
                catalog??=fetch('dados/catalogo.json').then(r=>r.json());
                const data=await catalog;if(serial!==seq)return;
                for(const c of data){
                    if(!c.percursos.includes(slug)||library.done?.includes(c.id)||language.selectedIndex&&!c.idiomas.includes(language.value))continue;
                    const basic=c.nivel==='Iniciante',quick=c.pratica_15_min==='sim';
                    const related=[...errors].some(i=>learningSkills[i][4].includes(c.id));
                    list.push({kind:'Material',title:c.titulo,href:'catalogo.html#'+c.id,
                        rank:(related?2:basic||level>=2?4:7)+(time<15&&!quick?1:0),
                        why:(related?'Retome um fundamento ligado aos erros recentes. ':'')+c.nivel+' · '+c.idiomas.join(', ')+' · '+(c.duracao||'Duração não informada')+(c.requisitos?' · '+c.requisitos:'')});
                }
                paint();
            }catch{catalog=null;if(serial!==seq)return;paint();if(type.value==='Material')add(result,'a','Consultar catálogo').href='catalogo.html';}
        }
        another.onclick=()=>{includeCatalog=true;offset++;show();};
        options.onchange=e=>{includeCatalog=true;offset=0;if(e.target===language)type.value='Material';show();};
        show();
    }
    return {coach,mistakes,timeline,stats,weekStart,panel,draft,resume,add};
})();
