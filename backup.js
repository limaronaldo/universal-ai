// Só as categorias conhecidas podem ser transferidas. A última importação é reversível por sete dias.
(() => {
    const el=id=>document.getElementById(id);
    const {read,marks,labels,names,key,fingerprint}=copies32;
    const status=el('transfer-msg');
    const preview=el('preview-all');
    const listed=new Set();
    window.addEventListener('recovery35',recoveryCopies);
    function recoveryCopies(){
        let keys;
        try{keys=Object.keys(localStorage).filter(k=>k.startsWith('universal-ai.recuperar-revisao.'));}catch{return;}
        for(const k of keys){
            if(listed.has(k))continue;listed.add(k);
            const button=document.createElement('button');
            button.textContent='Baixar histórico original para recuperação · '+new Date(Number(k.split('.').pop())).toLocaleString('pt-BR');
            button.onclick=()=>{
                const raw=localStorage.getItem(k);
                if(raw===null)return;
                const a=document.createElement('a');
                const text=JSON.stringify({format:'universal-ai-recovery',version:1,data:{revisao:raw}});
                a.download='universal-ai-revisao-original.json';
                a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
                a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
            };
            el('backup-age').after(button);
        }
    }
    recoveryCopies();

    const object=data=>data&&typeof data==='object'&&!Array.isArray(data);
    function check(name,value){
        if(!object(value)) throw Error();
        if(name==='dominio'){
            const max=[2,5,5,8,15,3][value.mode];
            if(!Number.isInteger(value.mode)||!max||!Number.isSafeInteger(value.at)||value.at<=0||!Array.isArray(value.ids)||!value.ids.length||value.ids.length>max||
                !value.ids.every(id=>Number.isInteger(id)&&id>=0&&id<230)||new Set(value.ids.map(memory28.family)).size!==value.ids.length)throw Error();
        }
        if(name==='questoes'){
            if(value.advance35!==undefined&&(!object(value.advance35)||!Object.entries(value.advance35).every(([id,r])=>
                Number.isInteger(+id)&&String(+id)===id&&+id>=0&&+id<230&&memory28.family(+id)===+id&&
                object(r)&&Number.isSafeInteger(r.base)&&r.base>0&&Number.isSafeInteger(r.due)&&r.due>r.base&&r.due<8e15)))throw Error();
            if(value.seen32!==undefined&&(!object(value.seen32)||!Object.entries(value.seen32).every(([id,at])=>Number.isInteger(+id)&&String(+id)===id&&+id>=0&&+id<230&&Number.isSafeInteger(at)&&at>0)))throw Error();
            if(value.history32!==undefined&&(!Array.isArray(value.history32)||value.history32.length>100||!value.history32.every(x=>object(x)&&Number.isSafeInteger(x.at)&&x.at>0&&Number.isInteger(x.mode)&&x.mode>=0&&x.mode<=5&&typeof x.score==='string'&&x.score.length<500&&(x.detail===undefined||typeof x.detail==='string'&&x.detail.length<=3000))))throw Error();
            const valid=x=>object(x)&&(x.version===undefined||x.version===28)&&
                (x.version!==28||curriculum.groups[Math.floor(x.id/10)]?.skill===x.skill)&&
                (x.variant===undefined||Number.isInteger(x.variant)&&x.variant>=0&&x.variant<=(x.id%10===9?2:1))&&
                (x.session31===undefined||Number.isSafeInteger(x.session31)&&x.session31>0&&x.session31<=x.at)&&
                (x.answer===undefined||typeof x.answer==='string'&&x.answer.length<=500)&&
                (x.choice==null||[0,1,2].includes(x.choice))&&(x.review===undefined||typeof x.review==='boolean')&&
                (x.format===undefined||typeof x.format==='string'&&x.format.length<=80)&&Number.isInteger(x.id)&&x.id>=0&&x.id<230&&Number.isFinite(x.at)&&x.at>0&&x.at<8e15&&
                [1,3].includes(x.confidence)&&Number.isInteger(x.skill)&&x.skill>=0&&x.skill<6&&typeof x.ok==='boolean'&&typeof x.title==='string'&&x.title.length<200&&
                (x.due===undefined||Number.isFinite(x.due)&&x.due>=x.at&&x.due<8e15)&&['misses','days'].every(k=>x[k]===undefined||Number.isSafeInteger(x[k])&&x[k]>=0);
            if(!Array.isArray(value.attempts)||value.attempts.length>2000||!value.attempts.every(valid)||
               value.limit!==undefined&&![5,10,15,30,60].includes(value.limit)||
               !object(value.last??{})||!Object.entries(value.last??{}).every(([k,x])=>valid(x)&&String(x.id)===k)||
               !object(value.months??{})||!Object.entries(value.months??{}).every(([k,v])=>/^\d{4}-\d{2}-[0-5]$/.test(k)&&object(v)&&['correct','total','reviews'].every(n=>Number.isSafeInteger(v[n])&&v[n]>=0&&v[n]<=v.total)))throw Error();
        }
        if(name==='questoes'){
            value.attempts=value.attempts.map(memory28.reconcile);
            for(const k of Object.keys(value.last||{}))value.last[k]=memory28.reconcile(value.last[k]);
        }
        if(name==='blocos'&&!Object.entries(value).every(([id,r])=>Object.hasOwn(guideSequence,id)&&object(r)&&Number.isFinite(r.at)&&typeof r.rev==='string'&&[5,10,15,30,60].includes(r.time)&&Array.isArray(r.checked)&&r.checked.every(m=>[5,10,15,30,60].includes(m))&&[r.note,r.answer,r.date].every(x=>typeof x==='string'&&x.length<=3000)&&Array.isArray(r.history)&&r.history.every(h=>object(h)&&Number.isFinite(h.at)&&[5,10,15,30,60].includes(h.time)&&(!h.session||typeof h.session==='string'&&Number.isFinite(h.seconds)&&h.seconds>=0&&[1,3,7,14].includes(h.days)&&typeof h.answer==='string'))))throw Error();
        const validFields=f=>object(f)&&Object.values(f).every(x=>typeof x==='string'&&x.length<=4000);
        if(name.startsWith('case-')&&value.history!==undefined&&(!Array.isArray(value.history)||!value.history.every(h=>object(h)&&Number.isFinite(h.at)&&validFields(h.fields))))throw Error();
        if(name.startsWith('case-')&&!(Number.isFinite(value.at)&&typeof value.rev==='string'&&typeof value.published==='boolean'&&typeof value.title==='string'&&object(value.fields)&&Object.values(value.fields).every(x=>typeof x==='string'&&x.length<=4000)))throw Error();
        if(name.startsWith('tutor-')&&!(Array.isArray(value.skip)&&value.skip.length<=600&&value.skip.every(v=>typeof v==='string'&&v.length<400)&&
            ['Automática','Prática','Projeto','Material'].includes(value.type)&&['Todos','Português','Inglês','Espanhol'].includes(value.language)&&
            ['Minha agenda','5','10','15','30','60'].includes(value.volume)&&(!value.goal||Math.floor(Number(value.goal)/4)===Number(name.slice(-1)))))throw Error();
        if(name.startsWith('edicao-')&&!Object.values(value).every(r=>object(r)&&Number.isFinite(r.at)&&typeof r.text==='string'&&r.text.length<=2500))throw Error();
        if(name.startsWith('atividade.')&&!(value.version===1&&value.id===name.slice(10)&&typeof value.rev==='string'&&Number.isFinite(value.at)&&
            Number.isSafeInteger(value.round)&&value.round>=0&&typeof value.second==='boolean'&&typeof value.value==='string'&&value.value.length<100&&
            (!value.note||value.keep===true&&typeof value.note==='string'&&value.note.length<=1200)))throw Error();
        if(name==='hoje'&&!Object.entries(value).every(([i,p])=>/^[0-3]$/.test(i)&&typeof p.id==='string'&&phase19.validPlan(p)))throw Error();
        if(name==='reflexoes'&&!phase18.valid(value))throw Error();
        if(name==='decisoes'&&!phase17.valid(value))throw Error();
        if(name==='sessoes'&&!window.sessions.valid(value))throw Error();
        if(name==='integradores'&&!Object.entries(value).every(([k,rows])=>/^[0-3]-[0-3]$/.test(k)&&Array.isArray(rows)&&rows.length<=15&&rows.every(v=>Number.isFinite(v.at)&&typeof v.text==='string'&&v.text.length<=2500)))throw Error();
        if(name==='rubricas'&&!Object.entries(value).every(([k,rows])=>/^[a-z0-9-]+$/.test(k)&&Array.isArray(rows)&&rows.length<=30&&rows.every(r=>Number.isFinite(r.at)&&Array.isArray(r.v)&&r.v.length===6&&r.v.every(x=>[0,1,2,3].includes(x)))))throw Error();
        if(name==='biblioteca'&&!Object.entries(value).every(([k,v])=>/^[a-z0-9_-]+$/i.test(k)&&[1,2,3,4,5,6].includes(v)))throw Error();
        if(name==='horarios'&&value.reserved!==undefined&&(!Array.isArray(value.reserved)||value.reserved.length>100||
            !value.reserved.every(a=>[0,1,2,3].includes(a.profile)&&[10,15,30].includes(a.min)&&typeof a.title==='string'&&a.title.length<250&&!/[\r\n]/.test(a.title)&&/^[a-z0-9][a-z0-9.#/?=-]+$/.test(a.href)&&!a.href.includes('..')&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(a.earliest))))throw Error();
        if(name==='horarios'&&(!Array.isArray(value.slots)||value.slots.length!==7||
            !value.slots.every(v=>Array.isArray(v)&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<=240&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v[1])&&v[0]+Number(v[1].slice(0,2))*60+Number(v[1].slice(3))<=1440)||
            !Array.isArray(value.log)||value.log.length>1000||!value.log.every(v=>object(v)&&[0,1,2,3].includes(v.profile)&&typeof v.href==='string'&&typeof v.date==='string'&&typeof v.week==='string'&&[10,15,30].includes(v.min)&&Number.isFinite(v.at))))throw Error();
        if(name==='exposicoes'&&!Object.entries(value).every(([k,v])=>k==='texts'?object(v)&&Object.values(v).every(a=>Array.isArray(a)&&a.length<=100&&a.every(t=>typeof t==='string'&&t.length<1500)):/^missao-([0-9]|1[01])$/.test(k)&&Number.isInteger(v)&&v>=100000&&v<999999999))throw Error();
        if(name==='evolucao'&&(!Array.isArray(value.log)||value.log.length>365||!value.log.every(t=>Number.isFinite(t.at)&&Array.isArray(t.levels)&&t.levels.length===6&&t.levels.every(l=>Number.isInteger(l)&&l>=0&&l<=5))||!object(value.confidence)||!Object.values(value.confidence).every(n=>/^(|0|[1-9]0|100)$/.test(n))))throw Error();
        if(name==='semana'&&!Object.entries(value).every(([k,s])=>/^[0-3]$/.test(k)&&object(s)&&['start','mid','pick','test'].includes(s.entry)&&[0,1,2].includes(s.shift)&&typeof s.week==='string'&&object(s.later)&&Object.values(s.later).every(t=>Number.isFinite(new Date(t).getTime()))&&Array.isArray(s.answers)&&s.answers.length<=3&&s.answers.every(v=>typeof v==='boolean')&&[s.order,s.skip,s.done,s.planned].every(a=>Array.isArray(a)&&a.length<=200&&a.every(h=>typeof h==='string'&&h.length<300))))throw Error();
        if(name==='diario'||name==='rascunhos'){
            const rows=name==='diario'?(value.auto===true?(value.values?[value]:[]):null):value.versions;
            if(!Array.isArray(rows)||rows.length>12||!rows.every(v=>Number.isFinite(v.at)&&Array.isArray(v.values)&&v.values.length===document.querySelectorAll('#weekly select,#weekly input,#weekly textarea').length&&v.values.every(x=>typeof x==='string'&&x.length<=600)))throw Error();
        }
        if(name==='jornada'&&(![30,60,90,150,240].includes(value.minutes)||!Number.isInteger(value.profile)||value.profile<0||value.profile>4))throw Error();
        if(name==='estudo'){
            const clean=window.normalizeLibrary(value);
            if(!['projects','tasks','favorites','done','steps','recent'].every(k=>Array.isArray(value[k])&&value[k].length===clean[k].length)) throw Error();
            if(JSON.stringify(clean).length>160000) throw Error();
            return clean;
        }
        if(name==='metas'&&!window.validGoals(value)) throw Error();
        if(name==='plano'&&!window.validStudyPlan(value)) throw Error();
        if(name==='revisao'&&!window.practice.validate(value)) throw Error();
        if(name==='portfolio') window.portfolioChecks.validateDraft(value);
        if(name==='colecao'){
            if(new Blob([JSON.stringify(value)]).size>4000000) throw Error();
            window.portfolioChecks.validateArchive(JSON.stringify(value));
        }
        if(name==='evolucoes'){
            for(const row of Object.values(value)){
                if(!Number.isFinite(row.at)||typeof row.id!=='string'||typeof row.text!=='string'||row.text.length>1000)throw Error();
            }
            check('avaliacoes',Object.fromEntries(Object.entries(value).map(([slug,r])=>[slug,r.rows])));
        }
        if(name==='avaliacoes'){
            const projects=new Set([...document.querySelectorAll('a[href^="projetos/"]')].map(a=>a.getAttribute('href').split('/')[1]));
            if(!Object.entries(value).every(([slug,rows])=>projects.has(slug)&&Array.isArray(rows)&&rows.length===5&&
                rows.every(r=>Array.isArray(r)&&r.length===2&&[0,1,2].includes(r[0])&&typeof r[1]==='string'&&r[1].length<=1200))) throw Error();
        }
        return value;
    }
    function write(rows){
        for(const name of Object.keys(rows)) localStorage.removeItem(key(name));
        for(const [name,value] of Object.entries(rows)) if(value!==null) localStorage.setItem(key(name),value);
    }
    function apply(changes,before,restore=false){
        const commit=()=>applyLocked(changes,before,restore);
        if(navigator.locks)return navigator.locks.request('universal-ai-agenda',()=>
            (Object.hasOwn(changes,'questoes')||Object.hasOwn(changes,'dominio'))?navigator.locks.request(key('questoes'),commit):commit());
        commit();
    }
    // A prévia não grava nada. Cada conflito requer uma escolha explícita.
    function combine33(n,local,item,box,fragment){
        const join=document.createElement('input'),tag=document.createElement('label');
        join.type='checkbox';
        tag.append(join,' Mesclar '+labels[n]+' · manter itens distintos');
        const panel=document.createElement('div');
        panel.hidden=true;
        fragment.append(tag,panel);
        join.onchange=()=>{panel.hidden=!join.checked;if(join.checked)box.checked=false;};
        box.onchange=()=>{if(box.checked){join.checked=false;panel.hidden=true;}};
        const target=n==='revisao'?local.records:local;
        const source=n==='revisao'?item.records:item;
        let uncertain=0;
        const conflicts=[],finalize=[];
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        function conflict(title,left,right,apply){
            const label=document.createElement('label'),select=document.createElement('select');
            select.add(new Option('Escolha a versão',''));
            select.add(new Option('Manter local','local'));
            select.add(new Option('Usar arquivo','file'));
            label.append(title,select);
            panel.append(label);
            for(const [origin,entry] of [['Local',left],['Arquivo',right]]){
                const details=document.createElement('details'),summary=document.createElement('summary');
                summary.textContent=origin;
                const info=Array.isArray(entry)?entry.join(' · '):
                    entry.projects?describe('colecao',entry):
                    entry.name?entry.name+' · '+entry.history.length+' versões · '+entry.history.at(-1).at:
                    entry.level!==undefined?'Nível '+entry.level+' · '+(entry.ok?'acerto':'erro')+' · revisão '+new Date(entry.due).toLocaleDateString('pt-BR')+' · '+(entry.attempts||[]).length+' tentativas':
                    entry.session&&entry.time&&!entry.history?new Date(entry.at).toLocaleString('pt-BR')+' · '+entry.answer:
                    [entry.note&&'Nota · '+entry.note,entry.answer&&'Resposta · '+entry.answer,entry.date&&'Revisão · '+entry.date,
                     entry.verdict,entry.reflection,entry.blindDraft,entry.time+' min',new Date(entry.at).toLocaleString('pt-BR')].filter(Boolean).join(' · ');
                details.append(summary,info);panel.append(details);
                details.style.overflowWrap='anywhere';
            }
            conflicts.push({select,apply});
        }
        let added=0;
        if(n==='colecao'){
            for(const project of item.projects){
                const at=local.projects.findIndex(p=>project.source?p.source===project.source:
                    !p.source&&p.name===project.name&&p.skill===project.skill);
                if(at<0){local.projects.push(project);added++;continue;}
                const old=local.projects[at];
                if(same(old,project))continue;
                const versions=new Map(old.history.map(v=>[v.at,v]));
                const collision=project.history.some(v=>versions.has(v.at)&&!same(versions.get(v.at),v));
                const shared=project.history.some(v=>versions.has(v.at));
                if(collision||!shared||old.name!==project.name||old.skill!==project.skill){
                    conflict(project.name,old,project,v=>local.projects[at]=v==='file'?project:old);
                }else{
                    for(const v of project.history)if(!versions.has(v.at)){versions.set(v.at,v);added++;}
                    old.history=[...versions.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
                }
            }
        }else{
            for(const [id,row] of Object.entries(source)){
                if(!Object.hasOwn(target,id)){target[id]=row;added++;continue;}
                const old=target[id];
                if(same(old,row))continue;
                const block=n==='blocos',field=block?'history':'attempts';
                const title=guideSequence[id]?.name||practice.snapshot().tasks.get(id)?.title||id;
                const keyOf=h=>block&&h.session?h.session:JSON.stringify(h,Object.keys(h).sort());
                const merged=new Map((old[field]||[]).map(h=>[keyOf(h),h]));
                for(const h of row[field]||[]){
                    const k=keyOf(h),prior=merged.get(k);
                    if(!prior){merged.set(k,h);added++;}
                    else if(!same(prior,h)&&block&&h.session){
                        conflict(title+' · mesma sessão',prior,h,v=>merged.set(k,v==='file'?h:prior));
                    }
                }
                const monthOf=h=>new Date(h.at).toLocaleDateString('sv-SE').slice(0,7);
                const summarized=h=>[old,row].some(r=>{
                    const month=monthOf(h);
                    return r.archive?.months?.[month]&&h.at<=(r.archive.months[month].through35??r.archive.until??0);
                });
                if(!block){
                    const ordered=[...merged.values()].sort((a,b)=>a.at-b.at);
                    uncertain+=ordered.slice(0,Math.max(0,ordered.length-30)).filter(summarized).length;
                }
                const state=x=>{
                    const copy={...x};delete copy[field];
                    if(block){delete copy.at;delete copy.rev;delete copy.session;}
                    else{delete copy.archive;delete copy.first;delete copy.firstDemo;delete copy.firstIndependent;}
                    return copy;
                };
                let chosen=old;
                if(!same(state(old),state(row))){
                    conflict(title+' · escolha o estado atual. Os históricos serão unidos.',old,row,v=>{chosen=v==='file'?row:old;});
                }
                finalize.push(()=>{
                    const combined={...chosen};
                    if(!block){
                        const basis=practice.basis(chosen);
                        if(basis)combined.basis35={...basis};
                    }
                    const list=[...merged.values()].sort((a,b)=>a.at-b.at);
                    if(!block){
                        // Os totais antigos não contêm IDs. Não somar duas vezes um mês compartilhado.
                        const archive=structuredClone(chosen.archive||{months:{}});
                        for(const key of ['firstIndependent','firstDemo']){
                            const at=Math.min(old[key]??Infinity,row[key]??Infinity);
                            if(Number.isFinite(at))combined[key]=at;
                        }
                        if(old.first||row.first){
                            combined.first={...old.first};
                            for(const [key,evidence] of Object.entries(row.first||{})){
                                if(!combined.first[key]||evidence.at<combined.first[key].at)combined.first[key]=evidence;
                            }
                        }
                        const other=chosen===old?row:old;
                        for(const [month,counts] of Object.entries(other.archive?.months||{})){
                            if(!archive.months[month]||archive.months[month].total<counts.total)archive.months[month]={...counts};
                        }
                        archive.until=Math.max(archive.until||0,other.archive?.until||0);
                        while(list.length>30){
                            const h=list.shift();
                            if(summarized(h))continue;
                            const month=new Date(h.at).toLocaleDateString('sv-SE').slice(0,7);
                            const counts=archive.months[month]??={total:0,correct:0,assisted:0};
                            counts.total++;counts.correct+=Number(h.ok);counts.assisted+=Number(h.mode==='assistido');
                            counts.through35=Math.max(counts.through35||0,h.at);
                            archive.until=Math.max(archive.until,h.at);
                        }
                        if(archive.until||Object.keys(archive.months).length)combined.archive=archive;
                    }
                    target[id]={...combined,[field]:list};
                });
            }
            if(n==='revisao'&&!same(local.intervals,item.intervals)){
                const original=local.intervals;
                conflict('Intervalos de revisão',original,item.intervals,v=>local.intervals=v==='file'?item.intervals:original);
            }
        }
        if(uncertain)panel.append(document.createTextNode(' · '+uncertain+' tentativa(s) antigas podem estar nos resumos mensais. Não serão somadas novamente.'));
        panel.prepend(added+' itens ou versões a adicionar · '+conflicts.length+' conflitos');
        return [join,n,()=>{
            if(conflicts.some(c=>!c.select.value))throw Error('Escolha uma versão para cada conflito antes de importar.');
            for(const c of conflicts)c.apply(c.select.value);
            for(const finish of finalize)finish();
            try{return JSON.stringify(check(n,local));}
            catch{throw Error('A mesclagem excede os limites ou contém dados incompatíveis. Nenhuma alteração realizada.');}
        }];
    }
    function checkpoint32(method,value){
        return new Promise((resolve,reject)=>{
            const open=indexedDB.open('universal-ai-recovery',1);
            open.onupgradeneeded=()=>open.result.createObjectStore('imports');
            open.onerror=open.onblocked=()=>reject(Error('storage'));
            open.onsuccess=()=>{
                const db=open.result;
                try{
                    const tx=db.transaction('imports',method==='get'?'readonly':'readwrite');
                    const store=tx.objectStore('imports');
                    const op=method==='put'?store.put(value,'latest'):store[method]('latest');
                    tx.oncomplete=()=>resolve(op.result);
                    tx.onabort=()=>reject(tx.error);
                }catch(e){reject(e);}finally{db.close();}
            };
        });
    }
    async function applyLocked(changes,before,restore){
        if(!Object.keys(changes).length){status.textContent='Selecione ao menos uma categoria.';return;}
        if(window.portfolioChecks.pending()){
            status.textContent='Salve ou descarte as edições pendentes do portfólio antes de importar.';
            return;
        }
        if(!confirm('Substituir as categorias indicadas e recarregar? Salve edições abertas antes de continuar.')) return;
        try {
            if(JSON.stringify(read())!==JSON.stringify(before)){
                status.textContent='Os dados mudaram. Abra o arquivo novamente para conferir.';return;
            }
            const original=Object.fromEntries(Object.keys(changes).map(n=>[n,before[n]]));
            const prior=await checkpoint32('get');
            if(restore){
                if(prior?.id!==restore||Date.now()>=prior.until)throw Error();
            }else{
                const id=crypto.randomUUID();
                await checkpoint32('put',{original,expected:changes,id,until:Date.now()+7*86400000});
            }
            if(JSON.stringify(read())!==JSON.stringify(before)||window.portfolioChecks.pending()){
                if(!restore)await checkpoint32(prior?'put':'delete',prior);
                status.textContent='Os dados mudaram durante a conferência. Nada foi substituído.';return;
            }
            try{write(changes);}catch(error){
                write(original);
                if(!restore)await checkpoint32(prior?'put':'delete',prior);
                throw error;
            }
            if(restore)await checkpoint32('delete');
            location.reload();
        } catch {status.textContent='Falha ao restaurar. Confira o espaço e as permissões do navegador.';}
    }
    function describe(n,v){
        if(n.startsWith('edicao-'))return Object.keys(v).length+' cópia(s)';
        if(n==='dominio')return v.ids.length+' questões · inclua também o histórico para retomar';
        if(n==='questoes')return v.attempts.length+' tentativas recentes e '+Object.values(v.months||{}).reduce((n,x)=>n+x.total,0)+' arquivadas';
        if(n==='reflexoes')return Object.keys(v).length+' reflexões';
        if(n==='decisoes')return Object.keys(v).length+' simulações';
        if(n==='sessoes')return v.history.length+' sessões e '+(v.archive||[]).length+' arquivadas'+(v.active?' e uma em andamento':'');
        if(n==='colecao') return v.projects.length+' projetos, '+v.projects.reduce((a,p)=>a+p.history.length,0)+' versões';
        if(n==='estudo') return v.favorites.length+' favoritos, '+v.steps.length+' etapas, '+v.projects.length+' projetos';
        if(n==='revisao') return Object.keys(v.records).length+' desafios';
        if(n==='evolucoes')return Object.keys(v).length+' rascunhos';
        if(n==='avaliacoes') return Object.keys(v).length+' avaliações';
        if(n==='metas') return (1+(v.history?.length||0))+' semana(s)';
        if(['integradores','rubricas','biblioteca'].includes(n))return Object.keys(v).length+' registros';
        if(n==='horarios')return v.log.length+' conclusões';
        if(n==='semana')return Object.keys(v).length+' agendas';
        if(n==='exposicoes')return Object.keys(v).length+' missões';
        if(n==='evolucao')return v.log.length+' registros';
        if(n==='rascunhos')return v.versions.length+' versões';
        if(n==='jornada')return v.minutes+' min por semana';
        return n==='plano'?'1 plano':'1 rascunho';
    }
    el('backup').hidden=false;
    const dateKey='universal-ai.conferido-em32';
    function reminder(){
        try{
            const date=+localStorage.getItem(dateKey);
            el('backup-age').textContent=date?'Última cópia completa conferida · '+new Date(date).toLocaleDateString('pt-BR')+
                (Date.now()-date>7*86400000?' · Atualize sua cópia.':''):'Faça uma cópia antes de trocar de aparelho ou limpar o navegador.';
        }catch{}
    }
    reminder();
    window.addEventListener('storage',e=>{if(!e.key||e.key===dateKey)reminder();});
    el('print-study').onclick=()=>{
        const report=document.createElement('article');report.id='study-report';report.hidden=true;
        const line=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;report.append(node);};
        try{
            line('h1','Universal AI · '+new Date().toLocaleDateString('pt-BR'));
            const data=JSON.parse(localStorage.getItem(key('sessoes')))||{};
            const rows=[...(data.history||[]),...(data.archive||[]),...(data.active?[data.active]:[])];
            learningSkills.forEach(([name],i)=>{
                const answers=rows.flatMap(s=>s.answers.filter((a,j)=>practice.missions[s.plan[j].n][1]===i));
                line('h2',name);
                line('p',answers.length?answers.filter(a=>a.ok).length+' acertos em '+answers.length+' respostas':'Sem respostas em sessões.');
                for(const p of JSON.parse(localStorage.getItem(key('colecao')))?.projects||[]){
                    if(p.skill===i)line('p',p.name+' · '+p.history.length+' versões · '+new Date(p.history.at(-1).at).toLocaleDateString('pt-BR'));
                }
            });
            document.body.append(report);document.body.classList.add('print-study');window.print();
        }finally{document.body.classList.remove('print-study');report.remove();}
    };
    el('download-all').onclick=()=>download();
    el('download-track').onclick=()=>download(el('export-track').selectedIndex);
    async function download(track){
        try {
            const data={},invalid={},snapshot=read();
            for(const [n,raw] of Object.entries(snapshot)){
                if(raw===null||track!==undefined&&!['decisoes','sessoes','questoes'].includes(n))continue;

                try{data[n]=check(n,JSON.parse(raw));}catch{invalid[n]=raw;}
            }
            const skipped=Object.keys(invalid);
            el('raw31')?.remove();
            if(skipped.length){
                const raw=document.createElement('button');raw.type='button';raw.id='raw31';
                raw.textContent='Baixar dados brutos para recuperação · '+skipped.map(n=>labels[n]).join(', ');
                raw.onclick=()=>{
                    const a=document.createElement('a');
                    a.download='universal-ai-recuperacao-privada.json';
                    a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'universal-ai-recovery',version:1,data:invalid})],{type:'application/json'}));
                    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
                };
                status.after(raw);
            }
            if(track!==undefined){
                for(const n of Object.keys(data))if(!['decisoes','sessoes','questoes'].includes(n))delete data[n];
                if(data.questoes){
                    delete data.questoes.history32;
                    delete data.questoes.seen32;delete data.questoes.advance35;
                    const q=data.questoes,skills=[[0,1,2],[3],[5],[4]][track];
                    q.attempts=q.attempts.filter(x=>skills.includes(x.skill));
                    q.last=Object.fromEntries(Object.entries(q.last||{}).filter(([,x])=>skills.includes(x.skill)));
                    q.months=Object.fromEntries(Object.entries(q.months||{}).filter(([k])=>skills.includes(+k.slice(-1))));
                    if(!q.attempts.length&&!Object.keys(q.months).length)delete data.questoes;
                }
                if(data.decisoes)data.decisoes=data.decisoes[track]?{[track]:data.decisoes[track]}:undefined;
                if(!data.decisoes)delete data.decisoes;
                const s=data.sessoes;
                if(s){
                    const match=row=>row.plan.every(x=>Math.floor(x.n/3)===track);
                    s.versions=(s.versions||[]).filter(match);s.history=s.history.filter(match);s.archive=(s.archive||[]).filter(match);
                    if(s.active&&!match(s.active))delete s.active;
                    delete s.preferences;
                    s.counters=s.counters.map((v,i)=>Math.floor(i/3)===track?v:0);
                    if(!s.history.length&&!s.archive.length&&!s.active)delete data.sessoes;
                }
            }
            if(!Object.keys(data).length){status.textContent=skipped.length?'Nenhuma categoria válida. Use a recuperação abaixo.':'Ainda não há dados salvos.';return;}
            const a=document.createElement('a');
            const text=JSON.stringify({format:'universal-ai',version:1,data});
            const complete=track===undefined&&!skipped.length;
            if(complete)localStorage.setItem('universal-ai.export32',JSON.stringify({hash:await fingerprint(text),marks:await marks(snapshot)}));
            a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
            a.download=skipped.length?'universal-ai-parcial.json':track===undefined?'universal-ai-backup.json':'universal-ai-percurso-'+track+'.json';
            a.click();
            setTimeout(()=>URL.revokeObjectURL(a.href),30000);
            if(complete){status.textContent='Cópia preparada. Escolha o arquivo em “Conferir arquivo baixado” para validar o download.';return;}
            status.textContent=(skipped.length?'Cópia parcial. Não incluído · '+skipped.map(n=>labels[n]).join(', ')+'. Dados válidos · ':'Backup preparado · ')+Object.keys(data).map(n=>labels[n]).join(', ')+'.';
        } catch {status.textContent='Não foi possível validar os dados locais para exportação.';}
    };
    function merge(n,local,incoming){
        if(n==='decisoes'){
            const out={...local};
            for(const [i,row] of Object.entries(incoming)){
                if(!out[i]){out[i]=row;continue;}
                const {past,...entry}=row;
                const ids=new Set([out[i].id,...out[i].past.map(r=>r.id)]);
                for(const r of [entry,...past])if(!ids.has(r.id)){out[i].past.push(r);ids.add(r.id);}
            }
            return out;
        }
    }
    // A prévia é somente leitura. As versões descartadas da contagem ficam no backup.
    function reconcile(local,incoming,panel){
        const rows=d=>[...d.history,...(d.archive||[]),...(d.active?[d.active]:[])];
        const current=new Map(rows(local).map(r=>[r.token,r]));
        const versions=[...(local.versions||[])];
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        function keep(row){
            if(!versions.some(v=>same(v,row)))versions.push(row);
        }
        for(const row of incoming.versions||[])keep(row);
        const counts=[0,0,0,0],conflicts=[];
        const label=r=>new Date(r.end??r.draft?.at??r.answers.at(-1)?.at??r.started).toLocaleString('pt-BR')+
            ' · '+(r.end!=null?'encerrada':'aberta')+' · '+r.answers.length+'/'+r.plan.length+
            ' · respostas '+r.answers.map(a=>(a.value??'—')+(a.ok?' ✓':' ×')+' (confiança '+(a.confidence||'—')+')').join(', ')+
            (r.draft?' · rascunho '+r.draft.value:'');
        function choose(a,b){
            const group=document.createElement('fieldset');
            const heading=document.createElement('legend');heading.textContent='Qual versão usar nas métricas?';group.append(heading);
            const select=document.createElement('select');select.setAttribute('aria-label','Versão da sessão '+(conflicts.length+1));
            for(const [i,r] of [a,b].entries()){
                const p=document.createElement('p');p.textContent=(i?'Arquivo':'Aparelho')+' · '+label(r);group.append(p);
            }
            for(const name of ['Escolha uma versão','Aparelho','Arquivo'])select.add(new Option(name));
            group.append(select);panel.append(group);conflicts.push({a,b,select});counts[3]++;
        }
        for(const row of rows(incoming)){
            const old=current.get(row.token);
            if(!old){current.set(row.token,row);counts[0]++;continue;}
            if(same(old,row)){counts[1]++;continue;}
            const extendsRow=(x,y)=>x.started===y.started&&same(x.plan,y.plan)&&y.end==null&&!y.draft&&
                (x.answers.length>y.answers.length||x.end!=null)&&y.answers.every((a,i)=>same(x.answers[i],a));
            if(extendsRow(row,old)){keep(old);current.set(row.token,row);counts[2]++;}
            else if(extendsRow(old,row)){keep(row);counts[2]++;}
            else choose(old,row);
        }
        const active=[...current.values()].filter(r=>r.end==null);
        if(active.length>1&&!conflicts.some(c=>c.a.end==null||c.b.end==null))choose(...active);
        const summary=document.createElement('p');
        summary.textContent=counts[0]+' novas · '+counts[1]+' idênticas · '+counts[2]+' atualizadas · '+counts[3]+' conflitos. Versões anteriores ficam no backup completo, fora das métricas.';
        panel.prepend(summary);
        return ()=>{
            const chosen=new Map(current);
            for(const {a,b,select} of conflicts){
                if(!select.selectedIndex){select.focus();throw Error('Escolha a versão de cada conflito antes de mesclar.');}
                chosen.delete(a.token);chosen.delete(b.token);
                const [winner,other]=select.selectedIndex===1?[a,b]:[b,a];
                chosen.set(winner.token,winner);keep(other);
            }
            const all=[...chosen.values()].filter(r=>r.end!=null).sort((a,b)=>b.end-a.end);
            const open=[...chosen.values()].filter(r=>r.end==null);
            if(open.length>1){
                if(!confirm('Há duas sessões abertas. Manter a do aparelho e guardar a outra como versão no backup?'))throw Error('Importação cancelada.');
                keep(open.pop());
            }
            const result={...local,active:open[0],history:all.slice(0,365),archive:all.slice(365),versions,
                counters:local.counters.map((v,i)=>Math.max(v,incoming.counters[i]))};
            if(!sessions.valid(result))throw Error('Limite do histórico atingido. As duas cópias foram preservadas separadamente.');
            return JSON.stringify(result);
        };
    }
    el('upload-all').onchange=async e=>{
        const file=e.target.files[0];
        e.target.value='';
        preview.replaceChildren();
        status.textContent='';
        if(!file) return;
        try {
            if(file.size>16000000) throw Error();
            const {format,version,data:input}=JSON.parse(await file.text());
            const recovery=format==='universal-ai-recovery';
            if((!recovery&&format!=='universal-ai')||version!==1||!object(input)||!Object.keys(input).length)throw Error();
            const data=Object.create(null),rejected=[];
            for(const [name,raw] of Object.entries(input)){
                try{
                    if(!names.includes(name))throw Error();
                    data[name]=check(name,recovery?JSON.parse(raw):raw);
                }catch{rejected.push(names.includes(name)?labels[name]:name.slice(0,80));}
            }
            if(input.questoes!==undefined&&!data.questoes&&data.dominio){
                delete data.dominio;rejected.push(labels.dominio+' (depende das questões)');
            }
            const warning=rejected.length?'Categorias recusadas · '+rejected.join(', ')+'. ':'';
            if(!Object.keys(data).length){
                status.textContent='Backup inválido. '+warning+'Nenhuma alteração realizada.';return;
            }
            status.textContent=warning+(recovery?'Dados de recuperação revalidados. ':'');
            const before=read(), choices=[];
            if(data.questoes){
                const view=memory28.project(check('questoes',data.questoes));
                if(view.extra)status.textContent+=view.extra+' tentativa(s) equivalentes preservadas fora da pontuação.';
            }
            const fragment=document.createDocumentFragment();
            fragment.append((recovery||rejected.length?'Confira as categorias válidas antes de importar. ':'')+'Selecione as categorias a importar. O que ficar desmarcado será preservado. Você pode desfazer a última importação neste navegador por até sete dias, enquanto os dados importados não mudarem.');
            for(const [n,item] of Object.entries(data)){
                const incoming=JSON.stringify(check(n,item));
                const label=document.createElement('label');
                const box=document.createElement('input');
                box.type='checkbox';
                box.checked=before[n]===null;
                const same=before[n]===incoming;
                box.disabled=same;
                label.append(box,labels[n]+' · '+describe(n,item)+(same?' · idêntico':before[n]?' · substituir cópia local':' · adicionar'));
                let localBank;
                if(n==='questoes'&&before[n]&&!same){
                    try{localBank=check(n,JSON.parse(before[n]));}
                    catch{label.append(' Histórico local inválido. Baixe os dados brutos antes de substituir.');}
                }
                if(localBank){
                    const old=localBank;
                    const lost=old.attempts.filter(x=>!item.attempts.some(y=>y.at===x.at&&y.id===x.id&&y.ok===x.ok)).length;
                    label.append(' · Conflito entre cópias. Local: '+describe(n,old)+'. '+lost+' tentativa(s) locais ausentes no arquivo. Substituir troca o histórico de todos os percursos e encerra desafios que perderiam respostas.');
                }
                if(localBank){
                    const local=localBank;
                    const union=new Map(local.attempts.map(x=>[x.id+'-'+x.at,x]));
                    let compatible=true;
                    for(const x of item.attempts){
                        const k=x.id+'-'+x.at;
                        if(union.has(k)&&JSON.stringify(union.get(k))!==JSON.stringify(x))compatible=false;
                        union.set(k,x);
                    }
                    const merged={...local,attempts:[...union.values()].sort((a,b)=>a.at-b.at),last:{...local.last},months:{...local.months}};
                    if(local.seen32||item.seen32){
                        merged.seen32={...local.seen32};
                        for(const [id,at] of Object.entries(item.seen32||{}))merged.seen32[id]=Math.max(at,merged.seen32[id]||0);
                    }
                    if(local.advance35||item.advance35){
                        merged.advance35={...local.advance35};
                        for(const [id,r] of Object.entries(item.advance35||{})){
                            const old=merged.advance35[id];
                            if(!old||old.base<r.base||old.base===r.base&&old.due>r.due)merged.advance35[id]=r;
                        }
                    }
                    if(local.history32||item.history32){
                        const history=[...(local.history32||[]),...(item.history32||[])];
                        merged.history32=[...new Map(history.map(x=>[x.at,x])).values()].sort((a,b)=>b.at-a.at).slice(0,100);
                    }
                    for(const [k,x] of Object.entries(item.months||{})){
                        if(merged.months[k]&&JSON.stringify(merged.months[k])!==JSON.stringify(x))compatible=false;
                        merged.months[k]=x;
                    }
                    for(const [k,x] of Object.entries(item.last||{}))if(!merged.last[k]||merged.last[k].at<x.at)merged.last[k]=x;
                    if(compatible&&union.size<=2000&&!merged.attempts.some(x=>merged.last[x.id]?.at>=x.at)){
                        const join=document.createElement('input'),tag=document.createElement('label');
                        join.type='checkbox';
                        join.onchange=()=>{if(join.checked)box.checked=false;};
                        box.onchange=()=>{if(box.checked)join.checked=false;};
                        tag.append(join,'Combinar sem duplicar · '+describe(n,merged)+' · '+memory28.project(merged).extra+' equivalentes sem pontuar');
                        fragment.append(tag);choices.push([join,n,JSON.stringify(check(n,merged))]);
                    }else label.append(' Não foi possível combinar automaticamente com segurança.');
                }
                choices.push([box,n,incoming]);
                fragment.append(label);
                if(before[n]&&!same&&['blocos','revisao','colecao'].includes(n)){
                    try{choices.push(combine33(n,check(n,JSON.parse(before[n])),item,box,fragment));}
                    catch{label.append(' Dados locais incompatíveis com a mesclagem.');}
                }
                if(before[n]&&!same&&['sessoes','decisoes'].includes(n)){
                    const panel=document.createElement('div');
                    const merged=n==='sessoes'?reconcile(JSON.parse(before[n]),item,panel):JSON.stringify(check(n,merge(n,JSON.parse(before[n]),item)));
                    const choice=document.createElement('input');choice.type='checkbox';
                    const tag=document.createElement('label');
                    tag.append(choice,'Mesclar '+labels[n]+(n==='sessoes'?' · comparar tentativas':' · tentativas importadas do mesmo perfil vão para o arquivo.'));
                    fragment.append(panel);
                    choice.onchange=()=>{if(choice.checked)box.checked=false;};
                    box.onchange=()=>{if(box.checked)choice.checked=false;};
                    choices.push([choice,n,merged]);fragment.append(tag);
                }
            }
            const button=document.createElement('button');
            button.textContent='Importar seleção';
            button.onclick=()=>{
                try{
                    const selected=choices.filter(([b])=>b.checked&&!b.disabled);
                    if(selected.some(([,n])=>n==='dominio')){

                        if(data.questoes&&!selected.some(([,n])=>n==='questoes')&&JSON.stringify(data.questoes)!==before.questoes)throw Error('Inclua as questões por tema para retomar o desafio com o histórico correto.');
                    }
                    const changes=Object.fromEntries(selected.map(([,n,v])=>[n,typeof v==='function'?v():v]));
                    if(changes.questoes&&before.dominio&&!changes.dominio){
                        try{
                            const prior=check('dominio',JSON.parse(before.dominio)),attempts=JSON.parse(changes.questoes).attempts;
                            const original=check('questoes',JSON.parse(before.questoes||'{"attempts":[]}'));
                            if(original.attempts.some(x=>x.session31===prior.at&&!attempts.some(y=>y.session31===prior.at&&y.id===x.id)))changes.dominio=null;
                        }catch{changes.dominio=null;}
                    }
                    apply(changes,before);
                }catch(err){status.textContent=err.message;}
            };
            fragment.append(button);
            preview.append(fragment);
        } catch {status.textContent='Backup inválido ou incompatível. Nenhuma alteração realizada.';}
    };
    el('verify32').onchange=async e=>{
        const file=e.target.files[0];e.target.value='';
        if(!file)return;
        try{
            const pending=JSON.parse(localStorage.getItem('universal-ai.export32'));
            if(!pending||file.size>16000000||await fingerprint(await file.text())!==pending.hash)throw Error();
            localStorage.setItem('universal-ai.conferido32',JSON.stringify(pending.marks));
            localStorage.setItem(dateKey,String(Date.now()));
            reminder();window.dispatchEvent(new Event('backup31'));
            status.textContent='Arquivo conferido. O conteúdo coincide com a última exportação completa deste navegador.';
        }catch{status.textContent='Arquivo não confirmado. Selecione a última cópia completa criada neste navegador.';}
    };
    checkpoint32('get').then(async checkpoint=>{
        if(!checkpoint)return;
        if(Date.now()>=checkpoint.until){await checkpoint32('delete');return;}
        const previous=checkpoint?.original||checkpoint;
        if(object(previous)&&Object.keys(previous).every(n=>names.includes(n))){
            el('undo-all').hidden=false;
            const remove=el('forget32');remove.hidden=false;
            remove.onclick=async()=>{
                if(!confirm('Apagar o ponto de recuperação sem mudar seus estudos?'))return;
                try{
                    const forget=async()=>{
                        if((await checkpoint32('get'))?.id!==checkpoint.id)throw Error();
                        await checkpoint32('delete');
                    };
                    if(navigator.locks)await navigator.locks.request('universal-ai-agenda',forget);else await forget();
                    remove.hidden=el('undo-all').hidden=true;status.textContent='Ponto de recuperação excluído.';
                }catch{status.textContent='Reabra a página para conferir a recuperação.';}
            };
            status.textContent='Recuperação até '+new Date(checkpoint.until).toLocaleString('pt-BR')+' · '+Object.keys(previous).map(n=>labels[n]).join(', ');
            el('undo-all').onclick=()=>{
                const current=read();
                const changed=Object.keys(previous).filter(n=>checkpoint.expected?.[n]!==current[n]);
                if(changed.length){
                    status.textContent='Recuperação interrompida para preservar alterações em '+changed.map(n=>labels[n]).join(', ')+'. Exporte uma nova cópia antes de importar outra versão.';
                    return;
                }
                apply(previous,current,checkpoint.id);
            };
        }
    }).catch(()=>{status.textContent='Recuperação indisponível. A importação precisa de IndexedDB.';});
})();
