// IDs da fase anterior continuam válidos em links e backups.
const key='universal-ai.questoes.v1';
const read=()=>JSON.parse(localStorage.getItem(key)||'{"attempts":[]}');
const kinds=[0,0,1,1,1,2,2,3,3,4];
const types=['Conceito','Aplicação','Análise de erro','Decisão','Cálculo e dados'];
const sibling=memory28.family;
const date=t=>new Date(t).toLocaleDateString('sv-SE');
function record(event){
    const data=read(),events=data.attempts;
    const previous=memory28.project(data).latest.get(sibling(event.id));
    if(previous&&(date(previous.at)===date(event.at)||date(previous.due||previous.at)>date(event.at)))return false;
    if((previous?.at||0)!==event.base)throw Error('conflict');
    delete event.base;
    event.review=!!previous&&date(event.at)>date(previous.at)&&(!previous.due||date(event.at)>=date(previous.due));
    event.misses=event.ok?0:(previous?.misses||0)+1;
    // Uma resposta segura avança um estágio. Dúvida ou erro reinicia o ciclo.
    let interval=!event.ok||event.confidence===1?1:
        !previous?.ok||previous.confidence===1?2:previous.days>=7?21:7;
    if(event.review&&event.ok&&event.confidence===3){
        const load=new Map();
        for(const x of memory28.project(data).latest.values())if(x.due)load.set(date(x.due),(load.get(date(x.due))||0)+2);
        const target=new Date(event.at);target.setDate(target.getDate()+interval);
        for(let i=0;i<2&&interval<60&&(load.get(date(target))||0)+2>(data.limit||10);i++){
            target.setDate(target.getDate()+1);interval++;
        }
    }
    event.days=interval;
    const due=new Date(event.at);due.setDate(due.getDate()+interval);event.due=+due;
    events.push(event);
    if(events.length>2000){
        const old=events.shift(),month=date(old.at).slice(0,7);
        data.last??={};data.last[old.id]=old;
        data.months??={};
        const bucket=data.months[month+'-'+old.skill]??={total:0,correct:0,reviews:0};
        bucket.total++;bucket.correct+=Number(old.ok);bucket.reviews+=Number(!!old.review);
    }
    localStorage.setItem(key,JSON.stringify(data));return true;
}
export async function start(root,refresh){
    const response=await fetch('dados/questoes.json?v=28');
    if(!response.ok)throw Error();
    const groups=await response.json();
    const challengeId=Number(new URLSearchParams(location.search).get('desafio'));
    const challenge=challengeId?await import('./dominio.js?v=30'):null;
    const plan=challenge?.current();
    window.addEventListener('storage',function sync(e){
        if(!root.isConnected){window.removeEventListener('storage',sync);return;}
        if(challenge&&e.key==='universal-ai.dominio.v1'){advance();return;}
        if(!challenge&&e.key===key&&!root.querySelector('fieldset')&&root.querySelector('strong')){draw();return;}
        if(e.key!==key)return;
        const id=Number(new URLSearchParams(location.search).get('questao'));
        const prev=memory28.project(read()).latest.get(sibling(id));
        const status=root.querySelector('[role=status]');
        if(status&&prev&&date(prev.at)===date(Date.now())&&!root.querySelector('fieldset')?.disabled)
            status.textContent='Outra aba já registrou este conhecimento hoje. Você pode continuar em treino livre.';
    });
    const add=(parent,tag,text='')=>{
        const node=document.createElement(tag);
        node.textContent=text;parent.append(node);return node;
    };
    const select=(parent,label,values)=>{
        const s=add(add(parent,'label',label),'select');
        values.forEach((v,i)=>s.add(new Option(v,i)));return s;
    };
    const themes=select(root,'Tema',groups.map(g=>g.name));
    const mode=select(root,'Tipo de questão',['Todos',...types]);
    const box=add(root,'div');
    const locationKey='ua27-current',draftKey=id=>'ua27-draft-'+id;
    const get=k=>{try{return JSON.parse(sessionStorage.getItem(k));}catch{return null;}};
    const position='universal-ai.posicao28';
    function persist(state){
        try{if(localStorage.getItem(position)!=='off')localStorage.setItem(position,JSON.stringify(state));}catch{}
    }
    function advance(){
        box.replaceChildren();
        if(!plan||challenge.current()?.at!==challengeId){
            add(box,'p','Esta sequência foi encerrada ou substituída.');
            add(box,'a','Abrir desafios →').href='aprendizado.html#dominio29';return;
        }
        const {pending,rows,title}=challenge.progress(plan);
        if(!pending.length){
            add(box,'strong','Desafio concluído · '+title);
            add(box,'p',rows.filter(x=>x.ok).length+' acertos em '+rows.length+' atividades.');
            add(box,'p',challenge.rubric(rows,plan.ids.length));
            const miss=rows.find(x=>!x.ok);
            if(miss){
                const alt=memory28.alternate(miss.id);
                add(box,'a','Treinar outro caso sem pontuar →').href='aprendizado.html?livre=1&questao='+(alt===miss.id?miss.id-miss.id%10+2:alt)+'#questoes26';
            }
            add(box,'a','Escolher outro desafio →').href='aprendizado.html#dominio29';
            add(box,'a','Ver revisões →').href='aprendizado.html#memoria25';return;
        }
        themes.selectedIndex=Math.floor(pending[0]/10);mode.selectedIndex=0;
        themes.disabled=mode.disabled=true;
        draw(pending[0]);
        const heading=add(box,'strong',title+' · '+(rows.length+1)+' de '+plan.ids.length);
        box.prepend(heading);heading.after(add(box,'small',challenge.rubric(rows,plan.ids.length)));
        add(box,'a','Pausar e voltar a Hoje').href='aprendizado.html#hoje';
    }
    function draw(target,free=false){
        const index=themes.selectedIndex,g=groups[index];
        const {latest:last,attempts}=memory28.project(read());
        const ids=Array.from({length:10},(_,i)=>index*10+i).filter(i=>!mode.selectedIndex||kinds[i%10]===mode.selectedIndex-1);
        const today=date(Date.now());

        const score=id=>{
            const x=last.get(sibling(id));
            if(!x)return 0;
            return date(x.due||x.at)<=today?(x.confidence===3&&!x.ok?-2:-1):1;
        };
        const pool=ids.filter(id=>memory28.available(last.get(sibling(id)),today));
        box.replaceChildren();
        const id=target??pool.sort((a,b)=>score(a)-score(b)||Number(last.get(sibling(a))?.id===a)-Number(last.get(sibling(b))?.id===b))[0];
        if(id===undefined){
            const url=new URL(location.href);
            url.searchParams.delete('questao');url.searchParams.set('temaQuestao',index);url.searchParams.set('tipo',mode.selectedIndex);
            history.replaceState(history.state,'',url);
            const state={topic:index,filter:mode.selectedIndex,done:true};
            persist(state);try{sessionStorage.setItem(locationKey,JSON.stringify(state));}catch{}
            const families=[...new Set(ids.map(sibling))],rows=families.map(k=>last.get(k)).filter(Boolean);
            const due=Math.min(...rows.map(x=>x.due||x.at+86400000));
            add(box,'strong','Sessão concluída · '+g.name);
            add(box,'p',rows.length+' de '+families.length+' conhecimentos em dia · '+rows.filter(x=>x.ok).length+' acertos na última tentativa.');
            add(box,'p','Próxima revisão em '+new Date(due).toLocaleDateString('pt-BR')+'. As variações equivalentes ficam reservadas para outra sessão.');
            add(box,'a','Seguir para um desafio →').href='aprendizado.html#dominio29';
            add(box,'button','Praticar sem registrar').onclick=()=>draw(ids[0],true);
            return;
        }
        const i=id%10,kind=kinds[i],pair=g.pairs[i%5],numeric=kind===4;
        let practice=free||!pool.includes(id);
        const state={id,filter:mode.selectedIndex,free};
        const url=new URL(location.href);url.searchParams.delete('temaQuestao');url.searchParams.set('questao',id);
        url.searchParams.set('tipo',state.filter);url.hash='questoes26';
        history.replaceState(history.state,'',url);
        const draft=get(draftKey(id)),base=last.get(sibling(id))?.at||0;
        const restore=draft?.base===base&&draft.version===28;
        const remember=()=>{
            try{
                if(!challenge&&!practice){sessionStorage.setItem(locationKey,JSON.stringify(state));persist(state);}
                sessionStorage.setItem(draftKey(id),JSON.stringify({version:28,base,value:value(),confidence:certainty.selectedIndex}));
            }catch{status.textContent='O navegador bloqueou o rascunho. Mantenha esta aba aberta.';}
        };
        add(box,'small',types[kind]+' · '+['Básico','Intermediário','Intermediário','Avançado','Aplicado'][kind]+' · '+ids.filter(k=>attempts.some(a=>a.id===k)).length+'/'+ids.length+' respondidas neste filtro');
        if(practice)add(box,'small','Treino livre · sem alterar histórico ou agenda.');
        add(box,'p',g.case);
        const prompt=['Qual princípio é válido?','Que orientação você aplicaria?','Qual afirmação contém um erro?','Qual critério deve orientar a decisão?',g.numeric[0]][kind];
        const hint=add(box,'details');
        add(hint,'summary','Objetivo e dificuldade');
        add(hint,'p',learningSkills[g.skill][0]+' · '+g.name+' · '+(numeric?'Interpretar dados e justificar o cálculo':['Distinguir um princípio de uma generalização','Escolher uma ação para o cenário','Identificar a hipótese equivocada','Avaliar uma decisão e seu risco'][kind])+'.');
        const field=add(box,'fieldset');add(field,'legend',prompt);
        let value;
        if(numeric){
            const input=add(add(field,'label','Resultado numérico sem unidade'),'input');
            input.inputMode='decimal';input.maxLength=24;
            if(restore)input.value=draft.value;
            value=()=>input.value.trim();
        }else{
            const choices=[pair[0],pair[1],kind===2?g.pairs[(i+2)%5][0]:i<5?g.wrong[i]:g.alternatives[i-7]];
            const order=[0,1,2];
            for(let k=2;k>0;k--){const j=Math.floor(Math.random()*(k+1));[order[k],order[j]]=[order[j],order[k]];}
            for(const n of order){
                const label=add(field,'label'),radio=add(label,'input');
                radio.type='radio';radio.name='opcao27';radio.value=String(n);
                radio.checked=restore&&draft.value===radio.value;
                label.append(choices[n]);
            }
            value=()=>field.querySelector(':checked')?.value||'';
        }
        const certainty=select(box,'Como você se sente?',['Escolha','Em dúvida','Com segurança']);
        if(restore)certainty.selectedIndex=draft.confidence;
        const submit=add(box,'button','Conferir resposta');
        const status=add(box,'p');status.setAttribute('role','status');
        field.oninput=certainty.onchange=remember;remember();
        submit.onclick=async()=>{
            const raw=value();
            if(!raw||(numeric&&!/^[+-]?\d+(?:[.,]\d+)?$/.test(raw))){
                status.textContent=numeric?'Digite um número, por exemplo 2,5.':'Escolha uma alternativa.';
                field.querySelector('input').focus();return;
            }
            if(!certainty.selectedIndex){status.textContent='Indique sua confiança.';certainty.focus();return;}
            const ok=numeric?Math.abs(Number(raw.replace(',','.'))-g.numeric[1])<0.000001:+raw===(kind===2?1:0);
            const event={at:Date.now(),base,id,version:28,choice:numeric?null:+raw,skill:g.skill,title:g.name+' · questão '+(i+1),ok,confidence:certainty.selectedIndex===1?1:3,mode:'praticar',format:types[kind]};
            submit.disabled=field.disabled=certainty.disabled=true;
            try{
                if(challenge&&challenge.current()?.at!==challengeId){advance();return;}
                if(!practice){
                    if(!navigator.locks)throw Error('locks');
                    practice=!await navigator.locks.request(key,()=>record(event));
                }
            }catch(error){
                status.textContent=error.message==='locks'?'Para registrar com segurança, use um navegador compatível com Web Locks.':'Tentativa não salva. Confira se outra aba respondeu ou se o armazenamento está cheio.';
                submit.disabled=field.disabled=certainty.disabled=false;return;
            }
            try{sessionStorage.removeItem(draftKey(id));}catch{}
            let explanation;
            if(numeric){
                const n=Number(raw.replace(',','.'));
                explanation=(ok?'Cálculo conferido. ':n>g.numeric[1]?'Seu valor ficou acima do esperado. ':'Seu valor ficou abaixo do esperado. ')+g.numeric[2]+' = '+g.numeric[1].toLocaleString('pt-BR')+'.';
            }else{
                const selected=field.querySelector(':checked').parentElement.textContent;
                const reason=g.why[i%5]+'.';
                explanation=kind===2?
                    (ok?'Você identificou o equívoco. ': '“'+selected+'” é uma orientação válida. '+g.why[+raw===2?(i+2)%5:i%5]+'. ')+
                    'O erro está em “'+pair[1]+'”. '+reason:
                    (ok?'': '“'+selected+'” não se sustenta. ')+reason+' '+pair[0]+'.';
            }
            status.textContent=(ok?'Acertou. ':'Reveja a ideia. ')+explanation+
                (practice?' Resposta em treino livre, sem pontuação adicional.': ' Revisão em '+event.days+' dia(s). '+new Date(event.due).toLocaleDateString('pt-BR')+' · '+(!ok||event.confidence===1?'Erro ou dúvida pede retorno amanhã.':'Ciclo de 2, 7 e 21 dias, com ajuste à agenda.'));
            add(box,'p','Experimente em outro contexto · '+(numeric?'Mude um valor do enunciado e recalcule antes de conferir a fórmula.':'Use outro exemplo para explicar por que “'+pair[1]+'” pode levar a uma decisão errada.'));
            if(event.review&&!practice){
                add(box,'p',ok&&event.confidence===3&&last.get(sibling(id))?.ok?
                    'Retenção confirmada nesta revisão · você acertou de novo em outro dia com confiança.':
                    'Retenção ainda em avaliação · tente explicar sem consultar na próxima revisão.');
            }
            const ref=g.ids[0];
            add(box,'a','Revisar · '+(guideSequence[ref]?.name||g.name)+' →').href='catalogo.html#'+ref;
            if(!challenge&&!practice){
                const done={topic:index,filter:mode.selectedIndex,done:true};
                persist(done);try{sessionStorage.setItem(locationKey,JSON.stringify(done));}catch{}
            }
            const next=add(box,'button','Próxima questão');
            next.onclick=()=>{
                if(challenge)advance();else if(free)draw(ids[(ids.indexOf(id)+1)%ids.length],true);else draw();
                const nextFocus=box.querySelector('legend,strong,button');
                if(nextFocus){nextFocus.tabIndex=-1;nextFocus.focus();}
            };
            if(!practice)refresh();
        };
    }
    themes.onchange=mode.onchange=()=>draw();
    let saved=get(locationKey);
    try{
        const stored=localStorage.getItem(position);
        if(stored!=='off'&&!saved)saved=JSON.parse(stored);
    }catch{}
    const args=new URLSearchParams(location.search);
    const id=args.has('questao')?Number(args.get('questao')):saved?.id;
    const filter=args.has('questao')?Number(args.get('tipo')):saved?.filter;
    if(challenge){advance();return;}
    if(!args.has('questao')&&!args.has('temaQuestao')&&saved?.done&&groups[saved.topic]){
        themes.selectedIndex=saved.topic;mode.selectedIndex=types[saved.filter-1]?saved.filter:0;draw();return;
    }
    if(args.has('temaQuestao')&&groups[args.get('temaQuestao')]){
        themes.selectedIndex=Number(args.get('temaQuestao'));mode.selectedIndex=types[Number(args.get('tipo'))-1]?Number(args.get('tipo')):0;
        draw();
    }else if(Number.isInteger(id)&&id>=0&&id<230){
        themes.selectedIndex=Math.floor(id/10);
        if(filter===kinds[id%10]+1)mode.selectedIndex=filter;
        if(!args.has('questao')&&!memory28.available(memory28.project(read()).latest.get(sibling(id))))draw();
        else draw(id,args.get('livre')==='1');
    }else draw();
}
