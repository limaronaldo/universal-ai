(() => {
    const el = id => document.getElementById(id);
    const form = el('skill-form');
    if (!form) return;
    const tracks = [
        ['ia-para-iniciantes', 'Usuário de IA', [0,1,2,2,0]],
        ['programacao-com-ia', 'Desenvolvedor com IA', [3,3,1,3,3]],
        ['especialista-em-ia', 'Expert em IA', [5,5,2,5,5]],
        ['ia-para-negocios', 'IA for Business', [4,2,4,4,4]]
    ];
    const skills = [
        ['Uso cotidiano', 'Revisar um resumo feito por IA'],
        ['Engenharia de prompts', 'Especificar objetivo, contexto e formato'],
        ['Pensamento crítico', 'Conferir uma afirmação na fonte original'],
        ['Programação', 'Testar uma correção de código sugerida pela IA'],
        ['Automação', 'Definir quando um fluxo deve chamar uma pessoa'],
        ['Fundamentos técnicos', 'Medir erros de um modelo em dados novos']
    ];
    function add(parent, tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        parent.append(node);
        return node;
    }
    const stages = tracks.flatMap(([slug, name, map]) => window.guideMinutes[slug].map((mins, i) => ({
        slug, name, mins, skill:map[i], id:slug + '/' + (i+1),
        title:window.guideStages[slug][i], href:'percursos/' + slug + '/#etapa-' + (i+1)
    })));
    for (const [slug,name] of tracks) el('goal').add(new Option(name,slug));
    const inputs = skills.map(([name, task]) => {
        const label = add(el('skill-questions'), 'label', '');
        add(label,'strong', name);
        add(label,'span', task);
        const select = add(label,'select','');
        select.required = true;
        ['Selecione…','Ainda não consigo','Com orientação','Com autonomia'].forEach((text,i) =>
            select.add(new Option(text, i ? String(i-1) : '')));
        return select;
    });
    let completed = [];
    const result = el('personal-plan');
    const probes=window.practice.probes.map(([question,options])=>{
        const select=add(add(el('probes'),'label',question),'select','');
        select.add(new Option('Pular esta questão',''));
        options.forEach((text,i)=>select.add(new Option(text,String(i))));
        return select;
    });
    const settings=[el('goal'),el('pace'),el('experience'),el('coding'),...inputs,...probes];
    const prefs=()=>settings.map(input=>input.value);
    const agenda=window.studyAgenda;
    const key='universal-ai.plano.v1';
    const msg=el('plan-message');
    const today=el('study-today');
    let saved, selected;
    const unanswered=()=>inputs.some(input=>input.value==='');
    function plan() {
        const levels=inputs.map(i=>Number(i.value));
        const wrong=probes.map((input,i)=>input.value!=='' && Number(input.value)!==window.practice.probes[i][2]);
        const evidence=levels.map((_,i)=>window.practice.stats(i));
        const gaps=levels.map((n,i)=>Math.max(0,2-n+(wrong[i]?3:0)+evidence[i].boost));
        const coding=el('coding').value, experience=el('experience').value;
        const advanced=levels.every(n=>n===2) && !wrong.some(Boolean) && !evidence.some(e=>e.errors);
        const beginner=levels.every(n=>n===0);
        const rank=tracks.map(([slug,name,map],index)=>{
            let score=map.reduce((sum,i)=>sum+gaps[i],0);
            if (index===0 && (experience==='new'||beginner)) score+=4;
            if (index===3 && experience==='regular') score+=2;
            if (index===2 && (advanced||experience==='advanced')) score+=4;
            if ([1,2].includes(index)) {
                if (coding==='none') score-=6;
                else if (coding==='python') score+=2;
                else if (coding==='other' && index===1) score+=2;
            }
            return {slug,name,score};
        }).sort((a,b)=>b.score-a.score);
        const automatic=rank.find(t=>t.slug===el('goal').value)||rank[0];
        const same=saved&&JSON.stringify(saved.values)===JSON.stringify(prefs());
        const chosen=(same&&rank.find(t=>t.slug===saved.track))||automatic;
        selected=chosen.slug;
        // Preserve the first restored recommendation from older backups.
        if(same&&!saved.track){
            saved.track=selected;
            try {localStorage.setItem(key,JSON.stringify(saved));} catch {}
        }
        const alternative=rank.find(t=>t!==chosen);
        const pace = Number(el('pace').value);
        const pending = stages.filter(stage => stage.slug === chosen.slug && !completed.includes(stage.id));
        const priorities = [...new Set(pending.map(s => s.skill))].sort((a,b) => gaps[b]-gaps[a]);
        result.replaceChildren();
        add(result,'h3',chosen.name);
        if(same && automatic!==chosen){
            add(result,'p','Seu percurso continua salvo. Os resultados recentes sugerem outra opção para reforço. Você pode manter o plano e praticar só a competência indicada.');
            const change=add(result,'button','Trocar plano para '+automatic.name);
            change.type='button';
            change.onclick=()=>{
                if(!confirm('Substituir o percurso salvo por '+automatic.name+'? O progresso anterior será mantido.')) return;
                el('goal').value=automatic.slug;
                build();
                if(!result.hidden) el('save-plan').click();
            };
        }
        const technical=['programacao-com-ia','especialista-em-ia'].includes(chosen.slug);
        const reason=el('goal').value ? 'Seu objetivo teve prioridade.' :
            advanced && technical ? 'Você indicou autonomia nas seis competências. A sugestão aprofunda a prática técnica.' :
            beginner && chosen.slug==='ia-para-iniciantes' ? 'Comece com tarefas do cotidiano que dispensam programação.' :
            'A sugestão combina as lacunas das etapas com sua experiência e familiaridade com programação.';
        add(result,'p',reason);
        const prior=saved?.values.slice(4,10);
        if (prior) {
            const changes=levels.flatMap((v,i)=>v===+prior[i]?[]:[skills[i][0]+' '+prior[i]+' → '+v]);
            if (changes.length) add(result,'p','Desde o último plano salvo · escala de 0 a 2 · '+changes.join(' · '));
        }
        const gap=evidence.map((e,i)=>({...e,i})).filter(e=>e.errors).sort((a,b)=>b.boost-a.boost)[0];
        if (gap) {
            add(result,'p','Reforce '+skills[gap.i][0]+'. Há '+gap.errors+' desafio(s) com erro na última resposta. Erros repetidos aumentam a prioridade e acertos reduzem o peso da lacuna.');
            add(result,'a','Rever material da competência →').href='catalogo.html#'+window.learningSkills[gap.i][4][0];
        } else if(evidence.some(e=>e.total)) add(result,'p','Os acertos recentes reduzem o peso das competências já praticadas.');
        const redo=el('redo-plan');
        redo.type='button';
        redo.onclick=()=>{
            for (const s of [...inputs,...probes]) s.value='';
            result.hidden=true;
            tools();
            refreshEvidence();
            inputs[0].focus();
        };
        if (technical && ['none','other'].includes(coding))
            add(result,'a','Preparação recomendada · introdução ao Python').href='catalogo.html#enap-python';
        add(add(result,'p','Outra opção · '),'a',alternative.name).href='percursos/'+alternative.slug+'/';
        if (probes.some(p=>p.value!=='')) {
            const feedback=add(result,'details','');
            add(feedback,'summary','Ver gabarito e justificativas');
            probes.forEach((p,i)=>{
                if (p.value!=='') add(feedback,'p',skills[i][0]+(wrong[i]?' · Revisar. ':' · Acertou. ')+window.practice.probes[i][3]);
            });
        }
        const weak=skills.filter((_,i)=>gaps[i]>0).map(([name])=>name);
        add(result,'p',weak.length?'Pontos a desenvolver · '+weak.join(', '):'Nenhuma lacuna apontada. Valide sua experiência nos desafios.');
        if (saved && JSON.stringify(saved.values)===JSON.stringify(prefs())) {
            today.replaceChildren();
            today.hidden=false;
            add(today,'strong',chosen.name+' · '+(5-pending.length)+'/5 etapas');
            if (pending.length) add(today,'a','Continuar · '+pending[0].title+' →').href=pending[0].href;
            add(today,'a','Ver plano salvo').href='#personal-plan';
        }
        if (!pending.length) {
            add(result,'a','Etapas concluídas · documentar uma entrega →').href='#portfolio';
            return;
        }
        add(result,'p','Prioridades do percurso · ' + priorities.map(i => skills[i][0]).join(' · '));
        add(result,'h4','Três práticas para começar');
        const exercises = [
            'Resuma um aviso público em três linhas e compare com o original.',
            'Escreva um pedido e repita com um exemplo do formato esperado.',
            'Separe um fato de uma opinião e registre a fonte.',
            'Descreva a saída esperada para uma lista vazia antes de testar o código.',
            'Desenhe uma regra de triagem e um caso que exige revisão humana.',
            'Compare dois limites de alerta e conte as falhas perdidas.'
        ];
        const list = add(result,'ol','');
        const order = [...new Set([...priorities,...levels.map((_,i)=>i).sort((a,b)=>levels[a]-levels[b])])];
        for (const i of order.slice(0,3)) {
            const activity = add(list,'li', exercises[i] + ' ');
            const target = pending.find(s=>s.skill===i) || stages.find(s=>s.skill===i);
            add(activity,'a','Ver prática de ' + skills[i][0].toLowerCase()).href=target.href;
        }
        add(result,'h4','Plano das etapas pendentes');
        add(result,'p','Estimativas do guia para as etapas, sem incluir cursos completos ou o aquecimento acima. Marque cada entrega no percurso para atualizar o painel.');
        const schedule = add(result,'ol','');
        const sessions=agenda.split(pending,pace);
        sessions.forEach(({date,parts},i)=>{
            const row=add(schedule,'li',(pace===120?'Fim de semana ':'Dia ')+(i+1)+' · '+date.toLocaleDateString('pt-BR')+' · '+el('start-time').value);
            for (const {stage,mins,continuation} of parts) {
                const item=add(row,'div','');
                add(item,'a',stage.title+(continuation?' · continuação':'')).href=stage.href;
                add(item,'span',' · '+mins+' min');
            }
        });
        const save = add(result,'button','Baixar plano em texto');
        save.type='button';
        save.onclick=()=>{
            const link=document.createElement('a');
            link.href=URL.createObjectURL(new Blob([result.innerText.split(save.textContent)[0],
                '\n',...Array.from(result.querySelectorAll('a'),a=>a.textContent+' — '+a.href+'\n')],{type:'text/plain;charset=utf-8'}));
            link.download='universal-ai-plano.txt';
            link.click();
            setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        };
        const calendar=add(result,'button','Baixar calendário (.ics)');
        calendar.id='ics';
        calendar.type='button';
        calendar.onclick=()=>agenda.export(sessions);
    }
    function tools() {
        el('plan-tools').hidden=result.hidden && !saved;
        el('restore-plan').hidden=el('forget-plan').hidden=!saved;
        el('save-plan').hidden=result.hidden;
        el('redo-plan').hidden=result.hidden;
    }
    function build() {
        try {
            agenda.validate();
            msg.textContent='';
            plan();
            result.hidden=false;
        } catch (error) {
            msg.textContent=error.message;
            el('calendar-options').open=true;
            result.hidden=true;
        }
        tools();
    }
    function restorePlan() {
        if (!saved || saved.version!==1 || saved.values.length!==settings.length) throw Error();
        settings.forEach((control,i)=>{
            if (![...control.options].some(opt=>opt.value===saved.values[i])) throw Error();
            control.value=saved.values[i];
        });
        if (unanswered()) throw Error();
        agenda.restore(saved.calendar);
        build();
        msg.textContent='Plano restaurado. As sessões pendentes partem de hoje ou da data de início, se futura.';
    }
    el('save-plan').onclick=()=>{
        const data={version:1,track:selected,values:prefs(),calendar:agenda.read()};
        try {
            localStorage.setItem(key,JSON.stringify(data));
            saved=data;
            build();
            window.dispatchEvent(new Event('planchange'));
            msg.textContent='Plano e respostas salvos neste navegador.';
        } catch { msg.textContent='Não foi possível salvar. Baixe o plano em texto.'; }
    };
    el('restore-plan').onclick=restorePlan;
    el('forget-plan').onclick=()=>{
        if (!confirm('Apagar o plano e as respostas salvas deste navegador?')) return;
        try {
            localStorage.removeItem(key);
            saved=null;
            today.hidden=true;
            window.dispatchEvent(new Event('planchange'));
            tools();
            msg.textContent='Plano removido. As respostas atuais ainda estão na página.';
        } catch { msg.textContent='Não foi possível apagar o plano.'; }
    };
    form.onchange=()=>{result.hidden=true;msg.textContent='';tools();};
    form.onsubmit=event=>{
        event.preventDefault();
        build();
        if (!result.hidden) result.focus();
    };
    try {
        saved=JSON.parse(localStorage.getItem(key));
        if (saved) restorePlan();
    } catch {
        saved=null;
        msg.textContent='Plano indisponível. Você ainda pode gerar e baixar um plano.';
    }
    tools();
    today.addEventListener('click',e=>{
        if(e.target.hash==='#personal-plan') {guide.open=true;restorePlan();}
    });
    const guide=el('diagnostico');
    guide.hidden=false;
    el('diagnostic-link').hidden=false;
    function reveal() {
        if (location.hash === '#diagnostico') {
            guide.open=true;
            guide.scrollIntoView();
        }
    }
    window.addEventListener('hashchange',reveal);
    reveal();
    function refreshEvidence() {
        const boxes=el('skill-progress').querySelectorAll('.ua-grid > div');
        boxes.forEach((box,i)=>{
            const labels=box.querySelectorAll('small');
            labels[0].textContent='Autoavaliação · '+(inputs[i].value===''?'pendente':inputs[i].selectedOptions[0].textContent);
            labels[1].textContent=window.practice.summary(i);
            box.querySelector('.evidence-count').textContent=evidenceCount(i);
            const meter=box.querySelector('progress');
            const rank=domain(i,meter.value);
            box.querySelector('strong:last-of-type').textContent=rank;
            window.updateOrbit?.(i,meter.value,meter.max,rank);
        });
    }
    form.addEventListener('change',refreshEvidence);
    window.addEventListener('evidencechange',()=>{
        refreshEvidence();
        if (!result.hidden) build();
    });
    window.validStudyPlan=data=>data.version===1&&(!data.track||tracks.some(t=>t[0]===data.track))&&Array.isArray(data.values)&&data.values.length===settings.length&&
        settings.every((c,i)=>[...c.options].some(o=>o.value===data.values[i])&&(i<4||i>=10||data.values[i]!==''))&&
        window.studyAgenda.accepts(data.calendar,data.values[1]);
    function evidenceCount(skill){
        const {tasks,records,day}=window.practice.snapshot();
        const rows=Object.entries(records).filter(([id])=>tasks.get(id)?.skill===skill);
        const due=rows.filter(([,r])=>r.due<=day).length;
        const passed=rows.filter(([id,r])=>id.startsWith('missao-')&&r.ok&&
            Object.values(r.first||{}).some(a=>a.mode==='demonstrar'&&a.ok)).length;
        return 'Missões demonstradas · '+passed+' · Revisões pendentes · '+due;
    }
    function domain(skill,done){
        const {records,tasks}=window.practice.snapshot();
        const rows=Object.entries(records).filter(([id])=>tasks.get(id)?.skill===skill);
        let rank=done?1:0;
        for(const [id,row] of rows){
            rank=Math.max(rank,2);
            if(!id.startsWith('missao-')||!row.ok)continue;
            const evidence=Object.values(row.first||{}).filter(a=>a.ok&&a.mode==='demonstrar');
            if(!evidence.length)continue;
            const reviewed=row.attempts?.some(a=>a.review&&a.ok&&a.mode!=='assistido'&&evidence.some(e=>a.at-e.at>=86400000));
            rank=Math.max(rank,reviewed?4:3);
        }
        return ['Não iniciado','Em estudo','Em prática','Demonstrado','Consolidado'][rank];
    }
    window.renderCompetencies = steps => {
        completed=steps;
        const panel=el('skill-progress');
        panel.replaceChildren();
        add(panel,'h3','Progresso por competência');
        add(panel,'p','Etapas marcadas por você nos quatro percursos. Cada etapa conta uma vez, na competência principal. A barra mede atividades concluídas, sem atribuir uma nota de domínio. Praticar registra uma tentativa. Para demonstrar, acerte uma missão no modo Demonstrar. Para consolidar, acerte uma revisão dessa missão após pelo menos 24 horas.');
        const grid=add(panel,'div','');
        grid.className='ua-grid';
        skills.forEach(([name],i)=>{
            const group=stages.filter(s=>s.skill===i);
            const todo=group.filter(s=>!completed.includes(s.id));
            const done=group.length-todo.length;
            const levelName=domain(i,done);
            window.updateOrbit?.(i,done,group.length,levelName);
            const box=add(grid,'div','');
            add(box,'strong',name+' · '+done+'/'+group.length);
            const meter=add(box,'progress','');
            meter.setAttribute('aria-label',name);
            meter.max=group.length;
            meter.value=done;
            const level=inputs[i].value;
            add(box,'small','Autoavaliação · '+(level===''?'pendente':inputs[i].selectedOptions[0].textContent));
            add(box,'strong',levelName);
            add(box,'small',window.practice.summary(i));
            add(box,'p',evidenceCount(i)).className='evidence-count';
            add(box,'a','Ver evidências de '+name+' →').href='aprendizado.html#evidencia-'+i;
            if (todo.length) add(box,'a',todo[0].title+' →').href=todo[0].href;
            else add(box,'span','Todas as etapas concluídas');
        });
        if (!result.hidden) plan();
    };
})();
