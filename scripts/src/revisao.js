// Cada desafio tem uma chave estável. Guarda o último resultado e a próxima revisão, sem o texto da resposta.
window.practice=(()=>{
    const probes=[
        ['A IA mudou o horário de um aviso. O que usar?', ['O aviso original','O texto mais curto'],0,'O aviso original permite conferir o horário.'],
        ['Para obter uma tabela comparável, qual pedido é melhor?', ['Explique tudo','Liste preço e prazo em duas colunas'],1,'Defina o formato e as colunas que precisa comparar.'],
        ['Uma citação não aparece na fonte. Qual é a conclusão?', ['A fonte não a comprova','É necessariamente falsa'],0,'Falta de evidência não equivale a contradição.'],
        ['O limite é de 10 itens inclusive. Quais entradas testam a fronteira?', ['1 e 2','10 e 11'],1,'Teste o último valor aceito e o primeiro rejeitado.'],
        ['Um fluxo automático encontra uma exceção sem regra. O que fazer?', ['Encaminhar à revisão','Aprovar por padrão'],0,'Um responsável deve avaliar a exceção.'],
        ['Qual conjunto ajuda a medir generalização?', ['Os dados de treino','Exemplos separados e inéditos'],1,'Avalie em dados que não orientaram o ajuste.']
    ];
    const key='universal-ai.revisao.v1';
    const root=document.getElementById('review-panel');
    const skills=['Uso cotidiano','Prompts','Pensamento crítico','Programação','Automação','Fundamentos'];
    const tasks=new Map();
    probes.forEach((p,i)=>tasks.set('quiz-'+i,{skill:i,title:skills[i],quiz:p}));
    for (const [id,name,skill] of [['limit','Alertas',5],['review','Produtividade',4],['manual-total','Legendas',0]]) {
        ['Essencial','Intermediário','Avançado'].forEach((level,i)=>{
            tasks.set(id+'-'+i,{skill,title:name+' · '+level,href:'#pratica-'+id+'-'+i});
        });
    }
    for (const [slug,name,skill] of [['verificar-afirmacoes-da-ia','Conferir afirmações',2],['testes-de-mutacao','Testes de mutação',3],
        ['erros-de-classificacao','Erros de classificação',5],['avaliar-fluxo-de-triagem','Triagem',4]]) {
        tasks.set(slug,{skill,title:name,href:'projetos/'+slug+'/#roteiro'});
    }
    const labs=['Especificar um pedido','Verificar fontes','Revisar código','Validar JSON','Separar dados','Calibrar previsões','Estimar retorno','Encaminhar exceções'];
    labs.forEach((title,i)=>tasks.set('sim-'+i,{title,skill:[1,2,3,3,5,5,4,4][i],href:'#sim-'+i}));
    const missions=[
        ['Conferir uma afirmação',2],['Remover dados pessoais',0],['Comparar propostas',1],
        ['Corrigir uma regressão',3],['Validar uma integração',3],['Escolher testes',3],
        ['Evitar vazamento',5],['Comparar modelos',5],['Detectar mudança nos dados',5],
        ['Priorizar automações',4],['Avaliar fornecedores',4],['Definir uma aprovação',4]
    ];
    missions.forEach(([title,skill],i)=>tasks.set('missao-'+i,{title,skill,href:'#missao-'+i}));
    window.courseCases.forEach(([name,skill],i)=>tasks.set('caso-'+i,{title:name,skill,href:'#caso-'+i}));
    window.transferExercises=[
        [2,'Da notícia ao contrato','A IA afirma que há multa de 8%. O contrato só cita juros de 8% ao ano.','Confirmar a multa','Solicitar a cláusula de multa e marcar a afirmação como não verificada',1,'Compare o tipo de cobrança.','Juros e multa são obrigações diferentes. A taxa sozinha não comprova a afirmação.'],
        [0,'Do e-mail à ata','Você quer resumir reclamações com nomes e telefones. O objetivo é contar os temas.','Remover identificadores e agrupar por tema','Copiar as mensagens completas para o assistente',0,'Quais campos são realmente necessários?','Contagens por tema dispensam dados individuais. Revise também os trechos livres.'],
        [1,'Do resumo à comparação','Duas propostas misturam preços mensais e anuais. Como orientar a IA?','Pedir apenas a mais barata','Solicitar custo anual, taxas e campos ausentes, com a origem de cada valor',1,'Uniformize a unidade.','Uma base de tempo comum e referências permitem conferir a comparação.'],
        [3,'Da fronteira à API','Uma API aceita lotes de 1 a 100 registros. Qual conjunto testa os dois limites?','0, 1, 100 e 101','1, 50 e 99',0,'Inclua os vizinhos inválidos.','Teste a primeira e a última entrada válida e uma inválida em cada extremo.'],
        [3,'Do formulário ao webhook','O pagamento já foi registrado, mas a confirmação expirou. O evento chega de novo.','Lançar o pagamento de novo','Consultar a chave do evento e evitar duplicação',1,'A mesma mensagem pode chegar duas vezes.','A identificação persistente do evento permite processar a repetição sem cobrar outra vez.'],
        [3,'Da revisão à migração','A IA sugere trocar uma consulta. Ela ficou rápida, mas pode excluir pedidos sem itens.','Comparar só a latência','Comparar resultados com pedidos vazios e medir latência',1,'Separe desempenho de correção.','Um ganho de velocidade não compensa a perda de linhas válidas.'],
        [5,'Da classificação à triagem','Cada omissão custa 10 e cada alarme falso custa 1. A tem 1 omissão e 12 alarmes. B tem 3 e 2.','Escolher A','Escolher B',0,'Some os custos por categoria.','A custa 22 e B custa 32. Menos erros totais pode significar custo maior.'],
        [5,'Do cliente à série temporal','Você prevê demanda do mês seguinte. Qual validação simula a implantação?','Embaralhar meses','Treinar no passado e validar nos meses seguintes',1,'Que informação existia na data da previsão?','O corte cronológico impede que observações futuras orientem previsões passadas.'],
        [5,'Da média aos subgrupos','A precisão média é estável, mas as reclamações dobraram em uma região.','Examinar erros e amostra por região','Aprovar com base na média',0,'Considere a composição da amostra.','Uma média global pode ocultar degradação localizada. Compare também os tamanhos dos grupos.'],
        [4,'Do reembolso ao atendimento','Uma resposta automática pode cancelar um contrato. A política exige aprovação.','Enviar a proposta para revisão humana','Cancelar se a confiança passar de 95%',0,'Quem tem autoridade para decidir?','A confiança do modelo não substitui a autorização exigida.'],
        [4,'Do piloto ao custo real','O bot poupa R$ 1.200 e custa R$ 800, mais R$ 200 de revisão. Qual é o ROI?','50%','20%',1,'Inclua a revisão no custo.','O ganho líquido de R$ 200 dividido pelo custo total de R$ 1.000 resulta em 20%.'],
        [4,'Da operação ao fornecedor','Uma automação falha na troca de fornecedor. Qual medida reduz a interrupção?','Testar exportação e preparar um fluxo manual de contingência','Considerar apenas o preço da licença',0,'Imagine um dia sem o serviço.','Uma saída testada e responsáveis definidos permitem continuar a operação.']
    ];
    window.transferExercises.forEach(([skill,title],i)=>tasks.set('transferir-'+i,{skill,title,href:'#transferir-'+i}));
    window.advancedTitles=[
        [2,'Desinformação'],[1,'Comparação documental'],[0,'Privacidade'],[2,'Validação de respostas'],
        [3,'Revisão de código'],[3,'Arquitetura'],[3,'Observabilidade'],[3,'Testes de integração'],
        [5,'Calibração'],[5,'Mudança de distribuição'],[5,'Seleção de modelos'],[5,'Avaliação experimental'],
        [4,'Seleção de fornecedores'],[4,'Automação'],[4,'Governança'],[4,'Análise financeira']
    ];
    advancedTitles.forEach(([skill,title],i)=>tasks.set('avancado-'+i,{skill,title,href:'#avancado-'+i}));
    window.workshops=['Checar citações','Anonimizar listas','Dimensionar filas','Medir falhas','Comparar probabilidades','Calcular perdas','Projetar gastos','Triar exceções'];
    workshops.forEach((title,i)=>tasks.set('oficina-'+i,{skill:[2,0,3,3,5,5,4,4][i],title,href:'#oficina-'+i}));
    const defaults=[1,3,7,14,30];
    let intervals=defaults, records={},temporary=false;
    const basis=row=>row?.basis35??row?.attempts?.at(-1);
    const classify=a=>a?.replay?'antecipado':a?.mode==='assistido'?'apoio':'independente';
    let damaged=null;
    function inspect(raw){
        if(raw===null)return null;
        try{
            const data=JSON.parse(raw);
            if(!data||!validate(data))damaged=raw;
            return data;
        }catch{damaged=raw;return null;}
    }
    function load() {
        try {
            damaged=null;
            const stored=inspect(localStorage.getItem(key));
            if (stored && valid(stored.intervals)) intervals=stored.intervals;
            records={};
            for (const [id,row] of Object.entries(stored?.records||{})) {
                if (row&&validate({intervals,records:{[id]:row}}))
                    records[id]={...row,due:new Date(row.due).setHours(0,0,0,0)};
            }
        } catch {temporary=true;}
    }
    function valid(nums) {
        return Array.isArray(nums)&&nums.length===5&&nums.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=365&&(!i||n>nums[i-1]));
    }
    function persist() {
        try {
            const raw=localStorage.getItem(key);
            damaged=null;inspect(raw);
            if(damaged!==null){
                const copy='universal-ai.recuperar-revisao.'+Date.now();
                localStorage.setItem(copy,damaged);
                if(localStorage.getItem(copy)!==damaged||localStorage.getItem(key)!==raw)throw Error();
                window.dispatchEvent(new Event('recovery35'));
            }
            localStorage.setItem(key,JSON.stringify({intervals,records}));
        }
        catch {temporary=true;}
        window.dispatchEvent(new Event('evidencechange'));
    }
    const day=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime();};
    function after(n) {
        const d=new Date(day());
        return d.setDate(d.getDate()+n);
    }
    function record(id,ok,refresh=true,mode="praticar",variant=null,confidence=0,format="",cause="") {
        if (!tasks.has(id)) return;
        const last=records[id];
        const first={...last?.first};
        const now=Date.now();
        if(mode==='demonstrar'){
            const previous=Object.values(first).filter(a=>a.mode==='demonstrar');
            if(first[variant]||previous.some(a=>now-a.at<86400000)) return false;
        }
        if(variant!==null) first[variant]??={at:now,mode,ok};
        const eligible=!last||last.due<=day();
        // Responder à mesma solução antes do vencimento não é uma nova demonstração.
        const repeat=!eligible&&['praticar','simulacao'].includes(mode)&&
            (variant===null||(last.attempts||[]).some(a=>a.variant===variant));
        const prior=basis(last);
        const replay=repeat&&ok&&last.ok&&!last.recovering&&prior&&(prior.mode!=='assistido'||prior.replay);
        if(repeat)mode='assistido';
        const assisted=mode==='assistido';
        const recovering=!!last?.recovering||(prior?.mode==='assistido'&&!prior.replay);
        const independent=ok&&!assisted;
        const recovered=independent&&recovering&&eligible&&confidence!==1;
        const advance=eligible&&independent&&confidence!==1&&!recovering&&prior?.grade!==0;
        const level=!ok||assisted?0:recovered?1:recovering?0:last?.ok?Math.min(4,last.level+Number(advance)):0;
        const history=last?.attempts||[];
        const attempts=[...history,{at:now,variant,ok,mode,confidence,format,cause,...(replay?{replay:true}:{}),review:!!last&&eligible,recovered}];
        const archive=last?.archive||{months:{}};
        if(attempts.length>30){
            const old=attempts.shift();
            const month=new Date(old.at).toLocaleDateString('sv-SE').slice(0,7);
            const counts=archive.months[month]??={total:0,correct:0,assisted:0};
            counts.total++;counts.correct+=Number(old.ok);counts.assisted+=Number(old.mode==='assistido');
            archive.until=old.at;
        }
        const firstIndependent=last?.firstIndependent||history.find(a=>a.ok&&a.mode!=='assistido')?.at||attempts.find(a=>a.ok&&a.mode!=='assistido')?.at;
        const firstDemo=last?.firstDemo||history.find(a=>a.ok&&a.mode==='demonstrar')?.at||attempts.find(a=>a.ok&&a.mode==='demonstrar')?.at;
        const due=repeat&&!ok?after(1):assisted&&!eligible?last.due:assisted?after(1):recovered?after(Math.min(3,intervals[1])):
            confidence===1?Math.min(last?.due>day()?last.due:Infinity,after(intervals[0])):
            ok&&last?.ok&&!eligible?last.due:after(intervals[level]);
        records[id]=replay?{...last,attempts,archive}:{first,ok,level,due,attempts,archive,firstIndependent,firstDemo,
            recovering:assisted||(recovering&&!recovered)};
        persist();
        if (refresh) render();
        return true;
    }
    function forecastRating(row,grade){
        if(row.recovering||basis(row).recovered&&grade>=2||basis(row).mode==='assistido')return {level:row.level,due:row.due};
        const level=grade<=1?0:grade===3&&basis(row).review&&basis(row).confidence!==1&&classify(row.attempts.filter(x=>x.at<basis(row).at).at(-1))!=='apoio'?Math.min(4,row.level+1):row.level;
        return {level,due:grade===2?row.due:after(intervals[level])};
    }
    function rate(id,grade){
        const row=records[id];
        if(!row?.ok||row.rated) return;
        row.rated=true;
        if(grade===0) row.ok=false;
        Object.assign(row,forecastRating(row,grade));
        const selected=basis(row);
        const stored=row.attempts.find(x=>x.at===selected.at&&x.mode===selected.mode&&x.ok===selected.ok);
        if(stored)stored.grade=grade;
        selected.grade=grade;
        persist();
        render();
    }
    function summary(skill) {
        const rows=Object.entries(records).filter(([id])=>tasks.get(id).skill===skill);
        return rows.length?'Última resposta correta · '+rows.filter(([,r])=>r.ok).length+'/'+rows.length+' desafios tentados':'Sem desafios respondidos';
    }
    function add(parent,tag,text) {
        const node=document.createElement(tag);
        node.textContent=text;
        parent.append(node);
        return node;
    }
    let until=0, timer;
    function render() {
        if (!root) return;
        root.replaceChildren();
        const all=Object.entries(records).sort(([,a],[,b])=>Number(a.due>day())-Number(b.due>day())||Number(a.ok)-Number(b.ok)||a.due-b.due);
        const due=all.filter(([,r])=>r.due<=day()).length;
        root.parentElement.hidden=false;
        root.parentElement.querySelector('summary').textContent='Desafios · '+due+' para revisar até hoje';
        add(root,'p','Treine com as perguntas rápidas ou responda nos laboratórios e projetos. Revise primeiro o que já venceu ou vence hoje. Dentro de cada grupo, os erros têm prioridade. Acertos independentes consecutivos na data prevista ou depois podem ampliar o intervalo. Com dica ou baixa confiança, volte no primeiro intervalo. Um erro reinicia a sequência.');
        if(damaged!==null)add(root,'a','Histórico ilegível · verificar recuperação em Backup').href='aprendizado.html#backup';
        add(root,'p',temporary?'Sem armazenamento disponível. Resultados temporários.':'Resultados e datas ficam neste navegador. Respostas do diagnóstico não contam como desafios.');
        const feedback=add(root,'p','');
        feedback.setAttribute('role','status');
        const forecast=Array.from({length:7},(_,i)=>new Date(after(i)).toLocaleDateString('pt-BR',{weekday:'short'})+' '+all.filter(([,r])=>r.due===after(i)).length);
        add(root,'p','Próximos 7 dias · '+forecast.join('  ·  '));
        const session=add(root,'button','Sessão de 5 minutos');
        clearInterval(timer);
        const clock=add(root,'span','');
        const tick=()=>{
            const sec=Math.max(0,Math.ceil((until-Date.now())/1000));
            clock.textContent=' · '+(sec?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'Tempo concluído. Termine no seu ritmo.');
            if(!sec) {clearInterval(timer);session.textContent='Sessão de 5 minutos';}
        };
        if(until>Date.now()){
            session.textContent='Encerrar sessão';
            tick();
            timer=setInterval(tick,1000);
        }
        session.onclick=()=>{
            until=until>Date.now()?0:Date.now()+300000;
            render();
            root.querySelector('details[open]')?.scrollIntoView({block:'center'});
        };
        let opened=0;
        add(root,'p','Uma resposta incorreta reinicia o intervalo. Após acertar, marque a dificuldade. Fácil só antecipa o avanço quando a revisão já venceu.');
        const list=add(root,'div','');
        const queue=[...all,...probes.map((_,i)=>['quiz-'+i,null]).filter(([id])=>!records[id])];
        // Intercalar competências dentro de cada grupo sem antecipar revisões futuras.
        for(let j=1;j<queue.length;j++){
            const prior=tasks.get(queue[j-1][0]).skill;
            const group=r=>!r?4:(r.due<=day()?0:2)+Number(r.ok);
            if(tasks.get(queue[j][0]).skill!==prior)continue;
            const k=queue.findIndex(([id,r],n)=>n>j&&group(r)===group(queue[j][1])&&tasks.get(id).skill!==prior);
            if(k>j)queue.splice(j,0,queue.splice(k,1)[0]);
        }
        for (const [id,row] of queue) {
            const task=tasks.get(id);
            const item=add(list,'div','');
            item.className='practice-row';
            if(task.quiz) item.id=id;
            add(item,'strong',task.title);
            add(item,'span',row? (row.ok?'Acertou':'Revisar')+' · '+(row.due<day()?'Em atraso':row.due===day()?'Hoje':new Date(row.due).toLocaleDateString('pt-BR')):'Primeira tentativa');
            if (task.quiz) {
                const details=add(item,'details','');
                add(details,'summary','Responder');
                if(until>Date.now()&&opened++<3) details.open=true;
                const [question,answers,correct,why]=task.quiz;
                add(details,'p',question);
                answers.forEach((text,i)=>{
                    add(details,'button',text).onclick=()=>{
                        record(id,i===correct);
                        const status=root.querySelector('[role=status]');
                        status.textContent=task.title+' · '+(i===correct?'Correto. ':'Revise. ')+why;
                        status.tabIndex=-1;
                        status.focus();
                    };
                });
            } else add(item,'a','Praticar →').href=task.href.startsWith('#')?'praticar.html?origem=revisoes'+task.href:task.href;
            if(classify(basis(row))==='antecipado'){
                add(item,'small','Treino antecipado · nível e revisão preservados.');
            }else if(row?.recovering&&classify(basis(row))!=='apoio'){
                add(item,'small','Recuperação em andamento · confirme sem dica na próxima revisão.');
            }else if(classify(basis(row))==='apoio'){
                add(item,'small','Com dica · repita sem ajuda. Revisão de recuperação em um dia.');
            }else if(row?.ok&&!row.rated&&row.attempts?.length){
                const box=add(item,'div','Como foi lembrar? ');
                box.className='recall-rating';
                for(const [i,text] of ['Não lembrei','Difícil','Bom','Fácil'].entries()){
                    const option=add(box,'button',text);
                    option.setAttribute('aria-label',text);
                    add(option,'small',' · '+new Date(forecastRating(row,i).due).toLocaleDateString('pt-BR',{day:'numeric',month:'short'}));
                    option.onclick=()=>rate(id,i);
                }
            }
            if (row) add(item,'button','Adiar um dia').onclick=()=>{
                const d=new Date(Math.max(day(),row.due));
                row.due=d.setDate(d.getDate()+1);
                persist();
                render();
            };
        }
        const label=add(root,'label','Intervalos em dias · cinco valores crescentes de 1 a 365');
        const input=add(label,'input','');
        input.value=intervals.join(', ');
        add(root,'button','Aplicar aos próximos resultados').onclick=()=>{
            const nums=input.value.split(',').map(Number);
            if (!valid(nums)) {feedback.textContent='Confira os cinco números separados por vírgula.';return;}
            intervals=nums;
            persist();
            feedback.textContent='Intervalos atualizados para as próximas respostas.';
        };
        add(root,'button','Apagar histórico de revisão').onclick=()=>{
            if (!confirm('Apagar os resultados dos desafios e as datas de revisão?')) return;
            records={};
            intervals=defaults;
            persist();
            render();
        };
    }
    function refresh() {
        if (temporary) return;
        load();
        render();
        window.dispatchEvent(new Event('evidencechange'));
    }
    window.addEventListener('storage',e=>{if (e.key===key) refresh();});
    window.addEventListener('pageshow',e=>{if(e.persisted) refresh();});
    function stats(i) {
        const rows=Object.entries(records).filter(([key])=>tasks.get(key).skill===i).map(([,v])=>v);

        const errors=rows.filter(r=>!r.ok||classify(basis(r))==='apoio').length;
        const boost=errors ? (errors>=2?3:2) : rows.length?-1:0;
        return {errors,boost,correct:rows.length-errors,total:rows.length};
    }
    const snapshot=()=>({records,day:day(),tasks});
    const validate=data=>valid(data.intervals)&&!!data.records&&typeof data.records==='object'&&!Array.isArray(data.records)&&
        Object.entries(data.records).every(([id,r])=>tasks.has(id)&&r&&typeof r.ok==='boolean'&&
        Number.isInteger(r.level)&&r.level>=0&&r.level<5&&Number.isFinite(new Date(r.due).getTime())&&typeof r.due==='number'&&
        (r.archive===undefined||r.archive&&r.archive.months&&typeof r.archive.months==='object'&&
            (r.archive.until===undefined||Number.isFinite(r.archive.until))&&
            Object.entries(r.archive.months).every(([k,m])=>/^\d{4}-(0[1-9]|1[012])$/.test(k)&&m&&(m.through35===undefined||Number.isFinite(m.through35))&&[m.total,m.correct,m.assisted].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=m.total)))&&
        (r.basis35===undefined||Number.isFinite(r.basis35?.at)&&typeof r.basis35.ok==='boolean')&&
        (r.firstIndependent===undefined||Number.isFinite(r.firstIndependent))&&(r.firstDemo===undefined||Number.isFinite(r.firstDemo))&&
        (r.recovering===undefined||typeof r.recovering==='boolean')&&
        (r.first===undefined||r.first&&Object.entries(r.first).every(([k,a])=>/^(0|[1-9]\d{0,8})$/.test(k)&&typeof a.ok==='boolean'&&Number.isFinite(a.at)&&['praticar','demonstrar','assistido'].includes(a.mode)))&&
        (r.attempts===undefined||Array.isArray(r.attempts)&&r.attempts.length<=30&&r.attempts.every(a=>Number.isFinite(a.at)&&typeof a.ok==='boolean')));
    load();
    render();
    return {probes,summary,record,stats,snapshot,validate,labs,missions,refresh,basis,classify};
})();
