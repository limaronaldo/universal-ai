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
                type:a.format==='Oficina v1'?'Oficina v1':a.review?'Revisão':'Prática',...events.get(key),...a});
        }
        for(const [id,row] of Object.entries(records))for(const a of row.attempts||[])put(id,{...a,assisted:practice.classify(a)==='apoio'});
        const sessions=read('sessoes');
        for(const s of [...(sessions.history||[]),sessions.active])s?.answers.forEach((a,i)=>{
            const mission='missao-'+s.plan[i].n;
            if(a.at<=records[mission]?.archive?.until)return;
            put(mission,{at:a.at,ok:a.ok,assisted:a.assisted,type:s.daily?'Sessão planejada':'Sessão livre'});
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
                type:project?'Projeto concluído':'Leitura',minutes:0,skill:project?item.skill:routes22.byId.get(id)?.skill});
        }
        for(const [i,p] of (read('colecao').projects||[]).entries())for(const [j,h] of p.history.entries()){
            events.set('portfolio:'+i+':'+j,{id:'portfolio',at:Date.parse(h.at)||0,title:p.name+' · v'+(j+1),type:'Portfólio',skill:p.skill,minutes:0});
        }
        for(const i of [0,1,2,3,4,5,6,7,...Object.values(guideSequence).filter(x=>x.slug).map(x=>x.slug)]){
            const row=read('case-'+i);
            for(const [j,v] of (row.history||(row.published?[row]:[])).entries())
                events.set('case-'+i+'-'+j,{id:'estudos-de-caso',type:'Estudo de caso',title:row.title+' · v'+(j+1),at:v.at,minutes:0});
        }
        for(const [id,r] of Object.entries(read('blocos'))){
            let last;
            for(const h of r.history||[]){
                // Preserva os originais. Repetições antigas muito próximas ficam sinalizadas.
                const key=id+':'+(h.session||h.at);
                const possible=!h.session&&last&&!last.session&&last.time===h.time&&h.at-last.at<h.time*60000;
                events.set('bloco:'+key,{id,session:key,at:h.at,type:possible?'Possível duplicata antiga':'Bloco de estudo',title:guideSequence[id]?.name,skill:routes22.byId.get(id)?.skill,minutes:possible?0:h.time,seconds:h.seconds||0,possible:!!possible});
                last=h;
            }
        }
        return [...events.values()].sort((a,b)=>b.at-a.at);
    }
    function stats(rows){
        const skills=new Set(rows.map(a=>a.skill).filter(s=>learningSkills[s]));
        return routes22.qty(rows.length,'atividade','atividades')+' · '+rows.reduce((n,a)=>n+a.minutes,0)+' min estimados de prática · '+routes22.qty(skills.size,'competência','competências');
    }
    function panel(root){
        const all=timeline(),monday=weekStart(),rows=all.filter(a=>!a.possible&&a.at>=monday);
        const advanced=all.filter(a=>a.ok&&!a.assisted&&!a.replay).length>=12;
        const outline=add(root,'details');
        outline.id='semana22';outline.open=all.length>0;
        add(outline,'summary',advanced?'Domínio e retenção':all.length?'Seu progresso':'Como acompanhar seu progresso');
        routes22.map(root,read('estudo'));
        root=outline;
        const grid=add(root,'div');grid.className='week20';
        for(let i=0;i<7;i++){
            const d=new Date(monday);d.setDate(d.getDate()+i);
            const col=add(grid,'span',d.toLocaleDateString('pt-BR',{weekday:'short'}));
            add(col,'b',String(rows.filter(a=>date(a.at)===date(d)).length));
            if(date(d)===date(Date.now()))col.setAttribute('aria-current','date');
        }
        add(root,'strong','Semana · todos os percursos');
        add(root,'small',stats(rows));
        if(!all.length)add(root,'p','Comece pela sugestão do tutor. Ao terminar uma atividade, confira aqui seu primeiro registro.');
        if(advanced)add(root,'p','Confira as revisões pendentes e use o mapa para escolher uma competência a aprofundar.');
        const summary=add(root,'details');
        summary.open=advanced;add(summary,'summary','Resultados por competência');
        learningSkills.forEach(([name],i)=>{
            const items=rows.filter(a=>a.skill===i&&typeof a.ok==='boolean');
            const independent=items.filter(a=>a.ok&&!a.assisted&&!a.replay).length;
            const label=add(summary,'label',name+' · '+independent+' acertos sem dica em '+items.length+' tentativas');
            const bar=add(label,'progress');bar.max=items.length||1;bar.value=independent;
        });
        const log=add(root,'details');add(log,'summary','Histórico de atividades · '+all.length);
        add(log,'small','Duração estimada para práticas e blocos. Leituras antigas sem data ficam fora da semana.');
        let cursor=0;
        function more(){
            for(const a of all.slice(cursor,cursor+20)){
                const when=a.at?new Date(a.at).toLocaleString('pt-BR'):'Sem data';
                add(log,'p',when+' · '+a.type+' · '+a.title+(a.ok==null?'':a.replay?' · Treino antecipado':a.ok?a.assisted?' · Com dica':' · Acerto':' · Rever'));
            }
            cursor+=20;
            if(cursor<all.length){const next=add(log,'button','Mostrar mais');next.onclick=()=>{next.remove();more();};}
        }
        more();
        routes22.archive(log,all);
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
                const t=tasks.get(id),last=practice.basis(records[id]);
                const state=last.ok&&practice.classify(last)!=='apoio'?'Acerto posterior':'Praticar novamente';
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
        add(host,'small','Tutor 10.0 · '+document.getElementById('primary-track').options[profile].text);
        const tip=add(host,'p','');
        const advise=()=>{
            const recent=[...Object.entries(records).flatMap(([id,r])=>(r.attempts||[]).map(x=>({...x,title:tasks.get(id)?.title,skill:tasks.get(id)?.skill}))),...memory28.project(read('questoes')).attempts]
              .filter(x=>skills.includes(x.skill)&&x.mode!=='assistido'&&[1,3].includes(x.confidence)).sort((a,b)=>b.at-a.at)[0];
            tip.hidden=!recent;
            if(recent)tip.textContent=recent.title+' · '+(recent.ok?(recent.confidence===3?'Acerto com segurança. Aplique a ideia em outro contexto.':'Acerto com dúvida. Explique a resposta amanhã sem consultar.'):(recent.confidence===3?'Erro com segurança. Confronte sua hipótese com a fonte antes de repetir.':'Erro com dúvida. Estude um exemplo resolvido e tente novamente.'));
        };
        advise();
        window.addEventListener('tutor26',function update(){if(host.isConnected)advise();else window.removeEventListener('tutor26',update);});
        const settings=routes22.prefs(profile),pref=settings.data;
        const result=add(host,'div');result.setAttribute('aria-live','polite');
        const another=add(host,'button','Outra sugestão');
        const options=add(host,'details');add(options,'summary','Ajustar tempo, idioma e formato');
        const select=(label,values)=>{
            const el=add(add(options,'label',label),'select');
            values.forEach(v=>el.add(new Option(v,v)));return el;
        };
        const type=select('Prioridade',['Automática','Prática','Projeto','Material']);
        const language=select('Idioma do material',['Todos','Português','Inglês','Espanhol']);
        const volume=select('Tempo disponível',['Minha agenda','5','10','15','30','60']);
        for(const option of [...volume.options].slice(1))option.textContent=option.value+' min';
        const skip=add(host,'button','Dispensar');
        host.insertBefore(skip,options);
        const reset=add(options,'button','Restaurar dispensadas');
        const status=add(host,'small');status.setAttribute('role','status');
        const fields={type,language,volume};
        const formats=add(options,'fieldset');add(formats,'legend','Formato do material');
        const modes={'Todos':[],Leitura:['Leitura','Documentação','Tutorial'],Vídeo:['Aulas','Aulas e exercícios'],Exercício:['Exercício','Aulas e exercícios'],Projeto:['Projeto']};
        for(const key of Object.keys(modes)){
            const label=add(formats,'label',key),input=add(label,'input');
            input.type='radio';input.name='format23';input.checked=key===(pref.format||'Todos');
            input.onchange=()=>{pref.format=key;type.value='Material';};
        }
        const note=add(host,'small');
        for(const [k,field] of Object.entries(fields))if([...field.options].some(o=>o.value===pref[k]))field.value=pref[k];
        let offset=0,serial=0,includeCatalog=type.value==='Material',current;
        function update(){
            for(const [k,field] of Object.entries(fields))pref[k]=field.value;
            status.textContent=settings.save()?'Preferências salvas neste navegador.':'Preferências válidas apenas nesta aba.';
            includeCatalog=true;offset=0;show();
        }
        window.addEventListener('tutor26',function sync(){if(host.isConnected)show();else window.removeEventListener('tutor26',sync);});
        const goal=routes22.goalPanel(root,profile,settings,library,update);
        const pathPanel=add(root,'details');pathPanel.id='plano29';
        const blocks=read('blocos');
        if(goal()||Object.values(blocks).some(b=>!b.done||b.date&&b.date<=date(Date.now())))includeCatalog=true;
        skip.onclick=()=>{if(current){pref.skip.push(current);update();}};
        reset.onclick=()=>{pref.skip=[];update();};
        async function show(){
            const seq=++serial;
            const time=volume.selectedIndex?Number(volume.value):Math.max(3,free);
            const list=[],path=goal();note.textContent='';
            const {attempts,latest}=memory28.project(read('questoes'));
            const practiced=evidenceRules.assess(read('colecao').projects||[]).filter(p=>p.counts).map(p=>p.item);
            for(const x of latest.values()){
                if(!skills.includes(x.skill)||date(x.due||x.at+86400000)>date(Date.now())||time<2)continue;
                const sample=attempts.filter(a=>a.skill===x.skill).slice(-10);
                const trend=memory28.trend(sample);
                const repeated=x.misses>=2;
                const skill=learningSkills[x.skill][0];
                const project=practiced.find(p=>p.skill===x.skill);
                if(language.selectedIndex&&language.value!=='Português')continue;
                list.push({kind:'Prática',title:x.title,href:'aprendizado.html?questao='+memory28.alternate(x.id)+'#questoes26',
                    rank:-trend.boost+(repeated?-10:!x.ok&&x.confidence===3?-8:!x.ok?-5:0)-(path?.resources.some(id=>routes22.byId.get(id)?.skill===x.skill)?2:0),
                    why:skill+' · '+trend.text+(trend.reason|| (repeated?'Erros repetidos. Releia a referência antes de tentar.':!x.ok?'Confira a hipótese que levou ao erro.':project?'Relacione a resposta ao projeto “'+project.name+'”.':'Teste a lembrança sem consultar.'))+' 2 min.'});
            }
            const next=path?.resources.find(id=>!library.done?.includes(id));
            function byGoal(id){return !!next&&routes22.byId.get(next)?.practices.includes(id);}
            const level=skills.reduce((n,s)=>n+practice.stats(s).correct,0);
            const errors=new Set(),independent=new Set();
            for(const [id,t] of tasks)if(records[id]?.attempts?.some(a=>a.ok&&practice.classify(a)==='independente'))independent.add(t.skill);
            for(const [id,t] of tasks){
                if(!skills.includes(t.skill)&&byGoal(id)===false)continue;
                const row=records[id],a=practice.basis(row),guided=id.startsWith('oficina-');
                const needs=row&&(!row.ok||practice.classify(a)==='apoio'||row.recovering);
                if(needs)errors.add(t.skill);
                const due=row?.due<=day;
                const mins=guided&&time<10?3:guided?10:5;
                if(mins>time||row?.ok&&!needs&&!due)continue;
                const misses=(row?.attempts||[]).slice(-4).filter(x=>!x.ok).length;
                const rank=needs?-misses-(misses>=2?6:0):due?1:!row&&guided?2:!row?4:8;
                list.push({kind:'Prática',title:t.title,href:destination(id,t),rank:rank-(byGoal(id)?2:0)-(independent.has(t.skill)?0:0.5),
                    why:(needs?(misses?misses+' erro(s) nas tentativas recentes. ':'Último acerto com dica. ')+'Repita sem ajuda para confirmar o resultado.':due?'Revisão prevista para hoje ou em atraso.':!independent.has(t.skill)?'Falta um acerto independente em '+learningSkills[t.skill][0]+'.':guided?'Acompanhe o exemplo resolvido.':'Treine '+learningSkills[t.skill][0]+'.')+' '+(guided&&mins===3?'Leitura · ':'')+mins+' min estimados.'});
            }
            for(const [id,p] of Object.entries(guideSequence)){
                if(time<15||!p.slug||(!skills.includes(p.skill)&&path?.project!==id)||library.projects?.includes(id))continue;
                const started=library.tasks?.some(s=>s.startsWith(id+'/'));
                list.push({kind:'Projeto',title:p.projectTitle,href:'projetos/'+p.slug+'/#roteiro',rank:path?.project===id&&!next?-4:started?1:level>=2&&time>=15?2:6,
                    why:started?'Continue o projeto iniciado · bloco de 15 min.':'Aplique '+learningSkills[p.skill][0]+' em uma entrega. Reserve 15 min para a primeira etapa.'});
            }
            function paint(){
                const choices=list.filter(o=>!pref.skip.includes(o.href)&&(!type.selectedIndex||o.kind===type.value)).sort((a,b)=>a.rank-b.rank);
                pathPanel.replaceChildren();
                add(pathPanel,'summary','Seu percurso · próximos passos');
                current=null;skip.disabled=!choices.length;reset.hidden=!pref.skip.length;
                another.disabled=choices.length<2;result.replaceChildren();
                if(!choices.length){
                    add(pathPanel,'p','Ajuste os filtros do tutor para montar seu percurso.');
                    add(result,'p',type.value==='Projeto'&&time<15?'Um bloco de projeto requer 15 min.':'Nenhuma atividade com duração confirmada cabe nesses filtros.');
                    if(type.value==='Prática'||!type.selectedIndex){add(result,'a','Ver fila de revisões →').href='aprendizado.html#revisoes';return;}
                    const fallback=add(result,'button','Ver práticas de até '+Math.floor(time)+' min');
                    fallback.onclick=()=>{type.value='Prática';language.selectedIndex=0;update();};
                    if(type.value==='Material')add(result,'a','Ver catálogo, inclusive materiais sem duração').href='catalogo.html';
                    return;
                }
                const pick=choices[offset%choices.length];current=pick.href;
                const sequence=[pick,...choices.filter(x=>x!==pick&&x.kind!==pick.kind),...choices.filter(x=>x!==pick&&x.kind===pick.kind)];
                const used=new Set(),steps=add(pathPanel,'ol');
                for(const x of sequence){
                    if(used.has(x.href))continue;
                    used.add(x.href);
                    const li=add(steps,'li');
                    const task=add(li,'a',x.title);task.href=x.href;
                    if(x.block)task.onclick=()=>{try{sessionStorage.setItem('bloco23',task.hash.slice(1)+':'+x.block);}catch{}};
                    add(li,'small',x.why);
                    add(li,'small',({Prática:'Demonstre um acerto sem dica.',Material:'Explique o conceito sem consultar.',Projeto:'Documente resultado e decisão.'})[x.kind]);
                    if(used.size===3)break;
                }
                add(pathPanel,'a','Conferir evidências no passaporte →').href='#passaporte';
                add(result,'strong',pick.title);add(result,'p',pick.why);if(!volume.selectedIndex&&free<3)add(result,'small','Agenda cheia · atividade opcional fora dos horários reservados.');
                const link=add(result,'a',({Prática:'Começar prática',Material:'Ver material',Projeto:'Abrir projeto'})[pick.kind]+' →');
                link.href=pick.href;
                if(pick.block)link.onclick=()=>{try{sessionStorage.setItem('bloco23',link.hash.slice(1)+':'+pick.block);}catch{}};
            }
            if(!includeCatalog||type.selectedIndex&&type.value!=='Material')paint();
            if(!includeCatalog||(type.selectedIndex&&type.value!=='Material'))return;
            current=null;skip.disabled=true;result.replaceChildren();add(result,'p','Consultando materiais…');
            try{
                catalog??=fetch('dados/catalogo.json').then(r=>r.json());
                const data=await catalog;if(serial!==seq)return;
                const allowed=Object.hasOwn(modes,pref.format)?modes[pref.format]:[];
                const match=c=>(!language.selectedIndex||c.idiomas.includes(language.value))&&
                    (pref.format==='Vídeo'?guideSequence[c.id].video:!allowed.length||c.formatos.some(f=>allowed.includes(f))||pref.format==='Projeto'&&c.projeto==='sim');
                const topic=routes22.byId.get(next);
                if(next&&!data.some(c=>c.id===next&&match(c))){
                    const similar=data.some(c=>routes22.byId.get(c.id)===topic&&match(c)&&!library.done?.includes(c.id));
                    note.textContent=similar?'O original fica no objetivo. A alternativa cobre o mesmo tema e pode ter outro nível.':'Sem substituto no tema. O objetivo mantém o original. Outras sugestões ampliam a busca.';
                }
                if(pref.format==='Vídeo')note.textContent+=' Materiais com indicação de vídeo ou aula gravada na ficha.';
                const block=[60,30,15,10,5].find(n=>n<=time);
                for(const c of data){
                    const meta=routes22.byId.get(c.id);
                    if(!meta||(!c.percursos.includes(slug)&&!path?.resources.includes(c.id)&&meta!==topic)||library.done?.includes(c.id)&&!blocks[c.id]||!match(c))continue;
                    if(!block&&type.value!=='Material')continue;
                    const b=blocks[c.id],review=b?.done&&b.date&&b.date<=date(Date.now())&&b.time<=time;
                    if(b?.done&&!review&&type.value!=='Material'&&next!==c.id)continue;
                    const related=errors.has(meta.skill)||errors.has(meta.secondary);
                    const foundation=c.requisitos&&!independent.has(meta.skill);
                    const prior=blocks[c.id];
                    const resume=prior&&!prior.done&&prior.time<=time&&(!prior.date||prior.date<=date(Date.now()));
                    const basic=c.nivel==='Iniciante',priority=next===c.id;
                    const duration=c.pratica_15_min==='sim'?'Prática de 15 min · total '+(c.duracao||'não informado'):c.duracao||'Duração não informada';
                    list.push({kind:'Material',title:c.titulo,href:'catalogo.html#'+c.id,
                        block:review?null:resume?prior.time:block,rank:review?-7:resume?-6:priority?-5:meta===topic?-3:(related?2:basic||level>=2?4:7)+(foundation?3:0),
                        why:(review?'Revisão vencida · última dificuldade indicou '+b.days+' dia(s). Repita de memória em '+b.time+' min. ':resume?'Retome seu bloco de '+prior.time+' min com as notas salvas. ':priority?'Próxima leitura do objetivo. ':related?'Revise uma dificuldade recente. ':'')+(foundation?'Confira a base antes de avançar. ':'')+meta.name+' · '+c.nivel+' · '+c.idiomas.join(', ')+' · '+(!review&&!resume&&block?'Bloco sugerido de '+block+' min · ':'')+duration+(c.requisitos?' · '+c.requisitos:'')});
                }
                paint();
            }catch{catalog=null;if(serial!==seq)return;paint();if(type.value==='Material')add(result,'a','Consultar catálogo').href='catalogo.html';}
        }
        another.onclick=()=>{includeCatalog=true;offset++;show();};
        options.onchange=e=>{if(e.target===language)type.value='Material';update();};
        show();
    }
    return {coach,mistakes,timeline,stats,weekStart,panel,draft,resume,add};
})();
