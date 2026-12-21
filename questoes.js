// Cada par contém uma orientação válida e um equívoco sobre a mesma situação.
export async function start(root,refresh){
    const response=await fetch('dados/questoes.json');
    if(!response.ok)throw Error();
    const groups=await response.json();
    const key='universal-ai.questoes.v1';
    const read=()=>JSON.parse(localStorage.getItem(key)||'{"attempts":[]}').attempts;
    const add=(parent,tag,text)=>{
        const node=document.createElement(tag);
        node.textContent=text;parent.append(node);return node;
    };
    const select=(label,values)=>{
        const s=add(add(root,'label',label),'select','');
        values.forEach((v,i)=>s.add(new Option(v,i)));return s;
    };
    const themes=select('Tema',groups.map(g=>g.name));
    const types=['Conceito','Aplicação','Análise de erro','Decisão'];
    const mode=select('Tipo de questão',['Todos',...types]);
    const box=add(root,'div','');
    const kind=i=>i<3?0:i<6?1:i<8?2:3;
    function draw(target){
        const index=themes.selectedIndex,g=groups[index];
        const history=read(),last=new Map(history.map(x=>[x.id,x]));
        const ids=Array.from({length:10},(_,i)=>index*10+i).filter(i=>!mode.selectedIndex||kind(i%10)===mode.selectedIndex-1);
        const score=id=>{
            const x=last.get(id);
            return !x?0:x.at+(!x.ok?0:x.confidence===1?86400000:604800000);
        };
        for(let k=ids.length-1;k>0;k--){
            const j=Math.floor(Math.random()*(k+1));
            [ids[k],ids[j]]=[ids[j],ids[k]];
        }
        const id=target??ids.sort((a,b)=>score(a)-score(b))[0],i=id%10;
        const pair=g.pairs[i%5],valid=(i+index)%2===0;
        box.replaceChildren();
        const tag=types[kind(i)]+' · '+['Básico','Intermediário','Intermediário','Avançado'][kind(i)];
        add(box,'small',tag+' · '+ids.filter(k=>last.has(k)).length+'/'+ids.length+' respondidas neste filtro');
        add(box,'h3',pair[valid?0:1]+'.');
        const answer=select('Essa afirmação está correta?',['Escolha','Sim','Não']);
        const certainty=select('Como você se sente?',['Escolha','Em dúvida','Com segurança']);
        box.append(answer.parentNode,certainty.parentNode);
        const submit=add(box,'button','Conferir resposta');
        const status=add(box,'p','');status.setAttribute('role','status');
        submit.onclick=async()=>{
            const missing=[answer,certainty].find(x=>!x.selectedIndex);
            if(missing){status.textContent='Escolha uma resposta e indique sua confiança.';missing.focus();return;}
            const ok=(answer.selectedIndex===1)===valid,confidence=certainty.selectedIndex===1?1:3;
            const at=Date.now(),title=g.name+' · questão '+(i+1);
            const save=()=>{
                const events=read(),previous=events.findLast(x=>x.id===id);
                if(previous&&previous.at>(last.get(id)?.at||0))throw Error();
                events.push({at,id,skill:g.skill,title,ok,confidence,mode:'praticar',review:!!previous&&at-previous.at>=86400000});
                localStorage.setItem(key,JSON.stringify({attempts:events.slice(-2000)}));
            };
            submit.disabled=true;
            try{if(navigator.locks)await navigator.locks.request(key,save);else save();}
            catch{status.textContent='Tentativa não salva. Verifique o espaço e atualize a página se outra aba respondeu.';submit.disabled=false;return;}
            answer.disabled=certainty.disabled=true;
            status.textContent=(ok?'Acertou. ':'Reveja a ideia. ')+pair[0]+'. '+(valid?'Equívoco comum: '+pair[1]+'. ':'')+
                (!ok||confidence===1?'Retome amanhã na central de revisões.':'Tente aplicar em outra situação.');
            add(box,'a','Estudar o tema no catálogo →').href='catalogo.html#'+g.ids[0];
            add(box,'button','Próxima questão').onclick=()=>{draw();box.querySelector('select').focus();};
            refresh();
        };
    }
    themes.onchange=mode.onchange=()=>draw();
    const raw=new URLSearchParams(location.search).get('questao');
    if(raw&&/^\d+$/.test(raw)&&+raw<230){themes.selectedIndex=Math.floor(+raw/10);draw(+raw);}
    else draw();
}
