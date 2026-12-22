// O plano guarda apenas a ordem. O progresso vem das evidências já registradas.
const key='universal-ai.dominio.v1';
const modes=[['Aquecimento',3,2],['Desafio diário',8,5],['Revisão inteligente',10,5],['Desafio de domínio',15,8],['Avaliação de percurso',30,15],['Treino rápido',5,3]];
function storage(){return localStorage;}
export function exposed(data,id){
    return Date.now()-(data.seen32?.[memory28.family(id)]||0)<86400000;
}
export function current(){
    try{
        const plan=JSON.parse(storage().getItem(key));
        if(plan&&modes[plan.mode]&&Number.isFinite(plan.at)&&Array.isArray(plan.ids)&&plan.ids.length>0&&plan.ids.length<=15&&
           plan.ids.every(i=>Number.isInteger(i)&&i>=0&&i<230))return plan;
    }catch{}
}
export function progress(plan,data=JSON.parse(localStorage.getItem('universal-ai.questoes.v1')||'{}')){
    const {attempts}=memory28.project(data);
    const done=new Map();
    for(const x of attempts)if(x.session31===plan.at&&x.at>=plan.at&&!done.has(x.id))done.set(x.id,x);
    const pending=plan.ids.filter(id=>!done.has(id));
    const rows=plan.ids.map(id=>done.get(id)).filter(Boolean);
    return {pending,rows,title:modes[plan.mode][0]};
}
const kind=id=>[0,0,1,1,1,2,2,3,3,4][id%10];
const formats=['Conceito','Aplicação','Análise de erro','Decisão','Cálculo'];
const tracks=['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'];
export function breakdown(plan,rows){
    const grouped=fn=>[...new Set(rows.map(fn))].map(label=>{
        const list=rows.filter(x=>fn(x)===label);
        return label+' '+list.filter(x=>x.ok).length+'/'+list.length;
    }).join(' · ');
    return (tracks[plan.track]||'Percurso não registrado')+(plan.mixed?' + outros percursos':'')+
        ' — Acertos por tema · '+grouped(x=>curriculum.groups[Math.floor(x.id/10)].name)+
        ' — Por tipo · '+grouped(x=>formats[kind(x.id)]);
}
export function eligibility(ids){
    if(!ids.length)return 'Nenhuma questão disponível agora.';
    const types=new Set(ids.map(kind));
    const missing=[];
    if(ids.length<4)missing.push('mínimo de 4 questões');
    if(new Set(ids.map(id=>Math.floor(id/10))).size<2)missing.push('mínimo de 2 temas');
    if(types.size<4)missing.push('faltam tipos para chegar a 4 · opções ausentes: '+formats.filter((_,i)=>!types.has(i)).join(', '));
    if(ids.length>=5&&!types.has(4))missing.push('cálculo obrigatório ausente da seleção');
    return (missing.length?(ids.length<4?'Treino curto':'Treino')+' · '+missing.join(' · '):'Vale meta')+' · '+ids.length+' questões disponíveis.';
}
export function rubric(rows,total){
    const hits=rows.filter(x=>x.ok).length,need=Math.ceil(total*.8);
    const secure=rows.filter(x=>x.ok&&x.confidence===3).length;
    const topics=new Set(rows.filter(x=>x.ok&&x.confidence===3).map(x=>Math.floor(x.id/10))).size;
    const types=new Set(rows.map(x=>kind(x.id)));
    const covered=types.size>=Math.min(4,total)&&(total<5||types.has(4));
    const state=rows.length<total?'Em avaliação':hits<need?'Reforce antes de avançar':
        total<4?'Amostra insuficiente para comprovar domínio':
        !covered?'Cobertura insuficiente para a meta':secure<need||topics<2?'Confirme em nova avaliação':'Meta atingida';
    return state+' · '+types.size+' tipos · '+secure+' acertos seguros em '+topics+' tema(s) · '+hits+' de '+total+' acertos. '+(total<4&&hits<need?'Amostra insuficiente. ':'')+'Confirme a retenção na revisão sem consultar.';
}
export function choose(mode,profile,mixed=false){
    const data=JSON.parse(localStorage.getItem('universal-ai.questoes.v1')||'{}');
    const {latest,attempts}=memory28.project(data);
    const now=memory28.day(Date.now()),skills=[[0,1,2],[3],[5],[4]][profile]||[];
    const pool=[],used=new Map(),topics=new Map();
    curriculum.groups.forEach((g,index)=>{
        if(!mixed&&!skills.includes(g.skill))return;
        for(const offset of [0,1,2,3,4,9]){
            const first=index*10+offset,old=latest.get(first);
            if(exposed(data,first)||old&&!memory28.available(old,now))continue;
            const id=old?memory28.alternate(old.id):first;
            const wrong=old&&!old.ok;
            const familiar=attempts.some(x=>x.skill===g.skill);
            const priority=(skills.includes(g.skill)?2:0)+(wrong?6:0)+(old?3:0)+
                (mode===2&&wrong?8:0)+(mode===0&&familiar?3:0)+(mode===3&&id%10>=2?2:0);
            pool.push({id,skill:g.skill,index,priority});
            if(!old&&offset<4&&mode>=1)pool.push({id:id+5,skill:g.skill,index,priority});
        }
    });
    const ids=[],counts=[0,0,0,0,0];
    function score(x){return x.priority-(mode>=1?counts[kind(x.id)]*20:0)-(used.get(x.skill)||0)*5-(topics.get(x.index)||0)*7;}
    while(pool.length&&ids.length<modes[mode][2]){
        pool.sort((a,b)=>score(b)-score(a));
        const x=pool.shift();
        counts[kind(x.id)]++;
        const twin=pool.findIndex(y=>memory28.family(y.id)===memory28.family(x.id));
        if(twin>=0)pool.splice(twin,1);
        ids.push(x.id);used.set(x.skill,(used.get(x.skill)||0)+1);topics.set(x.index,(topics.get(x.index)||0)+1);
    }
    return ids;
}
export function mount(root,profile){
    const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;root.append(el);return el;};
    function render(){
        root.replaceChildren();
        const summary=add('summary','Desafios de domínio');
        const plan=current(),result=plan&&progress(plan);
        add('p','Meta do desafio · pelo menos 4 questões, 4 tipos e 80% de acertos seguros em dois temas. A partir de 5 questões, inclua cálculo. No passaporte, questões demonstram compreensão. Para avançar, aplique o conhecimento em uma atividade independente.');
        const log=JSON.parse(localStorage.getItem('universal-ai.questoes.v1')||'{}').history32||[];
        if(log.length){
            const history=add('details','');history.id='history32';
            const heading=document.createElement('summary');heading.textContent='Avaliações concluídas · '+log.length;history.append(heading);
            for(const r of log){
                const row=document.createElement('p');
                row.textContent=new Date(r.at).toLocaleString('pt-BR')+' · '+modes[r.mode][0]+' · '+r.score+' · '+(r.detail||'Sem detalhamento');
                history.append(row);
            }
        }
        if(result){
            const {pending,rows,title}=result;
            summary.textContent=title+' · '+rows.length+'/'+plan.ids.length;
            add('strong',pending.length?'Em andamento':'Desafio concluído');
            add('p',rows.filter(x=>x.ok).length+' acertos · '+rows.filter(x=>!x.ok).length+' para rever');
            add('p',rubric(rows,plan.ids.length));
            if(pending.length)add('a','Continuar desafio →').href='aprendizado.html?desafio='+plan.at+'#questoes26';
            for(const skill of new Set(rows.map(x=>x.skill))){
                const items=rows.filter(x=>x.skill===skill);
                add('small',learningSkills[skill][0]+' · '+items.filter(x=>x.ok).length+'/'+items.length+' acertos');
            }
        }
        const label=add('label','Escolha uma sessão'),select=document.createElement('select');label.append(select);
        modes.forEach(([name,min,count],i)=>select.add(new Option(name+' · '+min+' min · até '+count+' questões',i)));
        select.selectedIndex=plan?.mode??1;
        let noCode=false;
        try{noCode=JSON.parse(localStorage.getItem('universal-ai.plano.v1'))?.values?.[3]==='none';}catch{}
        const track=noCode&&[1,2].includes(profile)?0:profile;
        const mixed=document.createElement('input');mixed.type='checkbox';mixed.id='mixed32';
        add('small','Percurso · '+['Usuário de IA','Desenvolvedor com IA','Expert em IA','IA for Business'][track]+(noCode?' · sem programação':'')+'. A quantidade depende dos temas disponíveis.');
        add('label',' Incluir outros percursos, inclusive programação e temas avançados').prepend(mixed);
        const start=add('button',result?.pending.length?'Substituir desafio':'Iniciar desafio');
        const msg=add('p','');msg.setAttribute('role','status');
        const preview=()=>{msg.textContent=eligibility(choose(select.selectedIndex,track,mixed.checked));};
        select.onchange=mixed.onchange=preview;preview();
        start.onclick=async()=>{
            const mode=select.selectedIndex;
            if(result?.pending.length&&!confirm('Substituir a sequência atual? As respostas registradas serão mantidas.'))return;
            try{
                await navigator.locks.request('universal-ai.questoes.v1',()=>{
                    if(current()?.at!==plan?.at){render();return;}
                    const ids=choose(mode,track,mixed.checked);
                    const info=eligibility(ids);
                    if(msg.textContent!==info){msg.textContent=info;return;}
                    if(!ids.length){msg.textContent='Tudo em dia neste percurso. Escolha outro desafio ou faça um treino livre.';return;}
                    const at=Math.max(Date.now(),(plan?.at||0)+1);
                    storage().setItem(key,JSON.stringify({at,mode,ids,rev:33,track,mixed:mixed.checked}));
                    location.assign('aprendizado.html?desafio='+at+'#questoes26');
                });
            }catch{msg.textContent='Não foi possível salvar a sessão. Verifique as permissões de armazenamento.';}
        };
    }
    render();
    window.addEventListener('storage',function sync(e){
        if(!root.isConnected)window.removeEventListener('storage',sync);
        else if(e.key===key||e.key==='universal-ai.questoes.v1')render();
    });
}
