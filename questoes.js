// IDs da fase anterior continuam válidos em links e backups.
const key='universal-ai.questoes.v1';
const read=()=>JSON.parse(localStorage.getItem(key)||'{"attempts":[]}');
const kinds=[0,0,1,1,1,2,2,3,3,4];
const types=['Conceito','Aplicação','Análise de erro','Decisão','Cálculo e dados'];
const sibling=id=>id%10===9?id:Math.floor(id/10)*10+id%5;
const date=t=>new Date(t).toLocaleDateString('sv-SE');
function record(event){
    const data=read(),events=data.attempts;
    const previous=events.findLast(x=>x.id===event.id)||data.last?.[event.id];
    if(previous&&previous.at>event.base)throw Error('conflict');
    delete event.base;
    event.review=!!previous&&date(event.at)>date(previous.at)&&(!previous.due||date(event.at)>=date(previous.due));
    event.misses=event.ok?0:(previous?.misses||0)+1;
    const base=[4,3,2,3,2][kinds[event.id%10]];
    const interval=!event.ok||event.confidence===1?1:event.review&&previous.ok?
        Math.min(60,Math.max(base,previous.days||1)*2):base;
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
    localStorage.setItem(key,JSON.stringify(data));
}
export async function start(root,refresh){
    const response=await fetch('dados/questoes.json?v=27');
    if(!response.ok)throw Error();
    const groups=await response.json();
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
    function draw(target){
        const index=themes.selectedIndex,g=groups[index];
        const data=read(),last=new Map([...Object.values(data.last||{}),...data.attempts].map(x=>[x.id,x]));
        const ids=Array.from({length:10},(_,i)=>index*10+i).filter(i=>!mode.selectedIndex||kinds[i%10]===mode.selectedIndex-1);
        const today=date(Date.now());
        const seen=new Set([...last.values()].filter(x=>date(x.at)===today).map(x=>sibling(x.id)));
        const score=id=>{
            const x=last.get(id);
            if(!x)return 0;
            return date(x.due||x.at)<=today?(x.confidence===3&&!x.ok?-2:-1):1;
        };
        const pool=ids.filter(id=>!seen.has(sibling(id))&&score(id)<=0);
        box.replaceChildren();
        const id=target??pool.sort((a,b)=>score(a)-score(b))[0];
        if(id===undefined){
            const url=new URL(location.href);
            url.searchParams.delete('questao');url.searchParams.set('temaQuestao',index);url.searchParams.set('tipo',mode.selectedIndex);
            history.replaceState(history.state,'',url);
            add(box,'p','Treino deste filtro em dia. Questões equivalentes ficam separadas até amanhã. Escolha outro tema ou pratique sem alterar os intervalos.');
            add(box,'button','Praticar sem registrar').onclick=()=>draw(ids[0]);
            return;
        }
        const i=id%10,kind=kinds[i],pair=g.pairs[i%5],numeric=kind===4;
        const practice=!pool.includes(id);
        const state={id,filter:mode.selectedIndex};
        const url=new URL(location.href);url.searchParams.delete('temaQuestao');url.searchParams.set('questao',id);
        url.searchParams.set('tipo',state.filter);url.hash='questoes26';
        history.replaceState(history.state,'',url);
        const draft=get(draftKey(id)),base=last.get(id)?.at||0;
        const restore=draft?.base===base;
        const remember=()=>{
            try{
                sessionStorage.setItem(locationKey,JSON.stringify(state));
                sessionStorage.setItem(draftKey(id),JSON.stringify({base,value:value(),confidence:certainty.selectedIndex}));
            }catch{status.textContent='O navegador bloqueou o rascunho. Mantenha esta aba aberta.';}
        };
        add(box,'small',types[kind]+' · '+['Básico','Intermediário','Intermediário','Avançado','Aplicado'][kind]+' · '+ids.filter(k=>last.has(k)).length+'/'+ids.length+' respondidas neste filtro');
        if(practice)add(box,'small','Treino livre · sem alterar histórico ou agenda.');
        add(box,'p',g.case);
        const prompt=['Qual princípio é válido?','Que orientação você aplicaria?','Qual afirmação contém um erro?','Qual critério deve orientar a decisão?',g.numeric[0]][kind];
        const field=add(box,'fieldset');add(field,'legend',prompt);
        let value;
        if(numeric){
            const input=add(add(field,'label','Resultado numérico sem unidade'),'input');
            input.inputMode='decimal';input.maxLength=24;
            if(restore)input.value=draft.value;
            value=()=>input.value.trim();
        }else{
            const choices=[pair[0],pair[1],kind===2?g.pairs[(i+2)%5][0]:g.alternatives[i%2]];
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
            const event={at:Date.now(),base,id,skill:g.skill,title:g.name+' · questão '+(i+1),ok,confidence:certainty.selectedIndex===1?1:3,mode:'praticar',format:types[kind]};
            submit.disabled=field.disabled=certainty.disabled=true;
            try{
                if(!practice){
                    if(navigator.locks)await navigator.locks.request(key,()=>record(event));else record(event);
                }
            }catch{
                status.textContent='Tentativa não salva. Confira se outra aba respondeu ou se o armazenamento está cheio.';
                submit.disabled=field.disabled=certainty.disabled=false;return;
            }
            try{sessionStorage.removeItem(draftKey(id));}catch{}
            status.textContent=(ok?'Acertou. ':'Reveja a ideia. ')+(numeric?g.numeric[2]+' = '+g.numeric[1].toLocaleString('pt-BR'):
                pair[0]+'. Equívoco a evitar: '+pair[1]+'.')+
                (practice?'': ' Revisão em '+event.days+' dia(s).');
            add(box,'a','Estudar o tema no catálogo →').href='catalogo.html#'+g.ids[0];
            const next=add(box,'button','Próxima questão');
            next.onclick=()=>{
                if(practice)draw(ids[(ids.indexOf(id)+1)%ids.length]);else draw();
                box.querySelector('input,button')?.focus();
            };
            if(!practice)refresh();
        };
    }
    themes.onchange=mode.onchange=()=>draw();
    const args=new URLSearchParams(location.search),saved=get(locationKey);
    const id=args.has('questao')?Number(args.get('questao')):saved?.id;
    const filter=args.has('questao')?Number(args.get('tipo')):saved?.filter;
    if(args.has('temaQuestao')&&groups[args.get('temaQuestao')]){
        themes.selectedIndex=Number(args.get('temaQuestao'));mode.selectedIndex=types[Number(args.get('tipo'))-1]?Number(args.get('tipo')):0;
        draw();
    }else if(Number.isInteger(id)&&id>=0&&id<230){
        themes.selectedIndex=Math.floor(id/10);
        if(filter===kinds[id%10]+1)mode.selectedIndex=filter;
        draw(id);
    }else draw();
}
