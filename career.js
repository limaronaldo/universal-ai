// Cada caso tem uma chave própria. Exportações incluem apenas o relato escolhido.
(()=>{
    const root=document.getElementById(document.currentScript.dataset.target);
    const profiles=['Usuário','Desenvolvedor','Expert','Business'];
    const cases=[
        ['Preparar uma reunião','Entregue uma pauta para decidir se a campanha continua.','Ata · 120 contatos, 18 vendas. Assistente · conversão de 20%. Orçamento pendente.','Separe fatos, cálculo e perguntas para a direção.','18/120 = 15%. Corrija o resumo e confirme o orçamento antes da decisão.'],
        ['Conciliar documentos','Produza um relatório de inconsistências para compras.','Contrato assinado · entrega dia 12. E-mail posterior · dia 16. Ata automática · dia 14.','Compare autoria e autoridade. Indique a quem pedir confirmação.','Use dia 12 como referência contratual. Registre a divergência e solicite aditivo antes de mudar a data.'],
        ['Corrigir uma integração','Proponha correção e testes para um leitor de respostas de IA.','O cliente espera {"total":25}. Recebe {"total":"25 reais"}, null e {"total":0}.','Defina o contrato e o resultado esperado para cada entrada.','Valide objeto e número finito. Recuse texto e nulo, preserve zero. Teste os três casos e registre falhas sem dados pessoais.'],
        ['Construir um fluxo RAG','Desenhe a busca e a avaliação de respostas com fontes.','Política de 2024 · troca em 15 dias. Revisão de 2026 · 30 dias. Nenhuma menciona frete.','Defina filtro de versão, citação e duas perguntas de teste.','Recupere a versão vigente. Exija 30 dias com citação e abstenção sobre frete. Verifique ambos separadamente.'],
        ['Investigar degradação','Escreva um relatório experimental sobre queda na classificação.','Acurácia global de 92% para 80%. Tráfego móvel de 20% para 60%. Rótulos recentes incompletos.','Isole mudança de composição e desempenho por segmento.','Fixe uma janela com rótulos maduros e compare por dispositivo com pesos constantes. A correlação ainda não explica a queda.'],
        ['Otimizar inferência','Compare duas configurações e recomende um teste.','A · p95 de 240 ms, acurácia 94%. B · 145 ms, 92%. Metas · até 160 ms e pelo menos 93%.','Monte um benchmark com mesmo lote, equipamento e aquecimento.','Nenhuma atende às duas metas. Teste precisão mista e reporte dispersão em várias execuções.'],
        ['Automatizar atendimento','Desenhe um fluxo comercial com aprovação humana.','Pedido A · consulta de prazo. B · desconto de 18%. C · cancelamento. Descontos acima de 10% exigem gerente.','Indique responsável, condição de parada e registro.','Consulte o prazo na base. Suspenda B até aprovação e encaminhe C ao atendimento. Registre decisão e responsável.'],
        ['Decidir um investimento','Escreva uma recomendação de investimento para a diretoria.','Implantação de R$ 6 mil, operação de R$ 500/mês, economia estimada de R$ 1.500/mês.','Calcule ROI no primeiro ano e teste uma economia 50% menor.','Custo anual de R$ 12 mil. ROI de 50% no cenário base e −25% no adverso. Faça um piloto com limite de perda.']
    ];
    const checks=[
        [['Conversão correta (%)',15]],
        [['Dia previsto no contrato',12],['Dia indicado no e-mail',16]],
        [['Valor válido que deve ser preservado',0]],
        [['Prazo vigente em dias',30]],
        [['Queda global em pontos percentuais',12]],
        [['Quantas configurações passam nas duas metas?',0]],
        [['Desconto que precisa de aprovação (%)',18]],
        [['Implantação em reais',6000],['Operação anual em reais',6000],['Custo anual em reais',12000],['ROI anual (%)',50],['ROI adverso (%)',-25]]
    ];
    const advice=[
        'Mostre a conta e a correção antes de informar a direção.',
        'Identifique o documento que prevalece e quem deve confirmar a mudança.',
        'Registre o resultado dos três testes, inclusive quando o valor é zero.',
        'Documente o comportamento diante da pergunta sem fonte sobre frete.',
        'Compare dois segmentos e explique o efeito de rótulos incompletos.',
        'Compare latência e acurácia antes de recomendar uma configuração.',
        'Indique quem assume o pedido e quando a automação deve parar.',
        'Recomende investir ou aguardar e explique o risco de uma economia menor.'
    ];
    const projects=Object.values(guideSequence).filter(x=>x.slug);
    const add=(p,t,s='')=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
    const select=(p,label,items)=>{
        const s=add(add(p,'label',label),'select');
        items.forEach((x,i)=>s.add(new Option(x,i)));return s;
    };
    const key=i=>'universal-ai.case-'+(projects[i-8]?.slug||i)+'.v1';
    const read=i=>JSON.parse(localStorage.getItem(key(i))||'{}');
    const lab=root.id==='career-lab';
    add(root,'p','Dados locais neste navegador. Use exemplos fictícios e revise o conteúdo antes de compartilhá-lo.');
    const titles=cases.map(([name],i)=>profiles[i>>1]+' · '+name);
    if(!lab)titles.push(...projects.map(x=>'Projeto · '+x.projectTitle));
    const pick=select(root,lab?'Simulação':'Caso do portfólio',titles);
    const gallery=add(root,'details');gallery.hidden=lab;
    const view=add(root,'div');
    function showGallery(){
        gallery.replaceChildren();add(gallery,'summary','Galeria e exportação conjunta');
        const doc=document.implementation.createHTMLDocument('Portfólio Universal AI');
        add(doc.head,'meta').charset='utf-8';
        add(doc.head,'style','body{max-width:48rem;margin:auto;padding:2rem;color:#102844;font:16px/1.6 system-ui;overflow-wrap:anywhere}article{break-before:page}');
        const preview=add(gallery,'details');add(preview,'summary','Prévia das últimas versões registradas');
        const lang=select(gallery,'Idioma dos títulos',['Português','English']);
        const omit=add(gallery,'input');omit.type='checkbox';omit.id='omit25';omit.checked=true;
        add(gallery,'label','Omitir campos de contexto e evidências').htmlFor=omit.id;
        const profileFilter=select(gallery,'Percurso',['Todos',...profiles]);
        const skillFilter=select(gallery,'Competência',['Todas',...learningSkills.map(x=>x[0])]);
        const list=add(gallery,'div');
        const entries=[];
        function render(){
            preview.replaceChildren(preview.firstChild);doc.body.replaceChildren();
            const en=lang.selectedIndex;doc.documentElement.lang=en?'en':'pt-BR';
            let total=0;
            for(const card of list.children){
                card.hidden=!!((profileFilter.selectedIndex&&card.dataset.profile!=profileFilter.selectedIndex-1)||(skillFilter.selectedIndex&&card.dataset.skill!=skillFilter.selectedIndex-1));
                if(card.hidden||!card.dataset.i)continue;const {include,v,j,title}=entries[card.dataset.i];
                if(!include.checked)continue;
                total++;
                const entry=add(doc.body,'article');
                add(entry,'h2',(j>=8&&v.fields.real==='1'?'Real':en?'Simulation':'Simulação')+' · '+title);
                for(const [k,pair] of labels.entries()){
                    if(omit.checked&&[0,6].includes(k))continue;
                    add(entry,'strong',pair[en]);add(entry,'p',v.fields[k]);
                }
                preview.append(entry.cloneNode(true));
            }
            download.disabled=!total;
            info.textContent=total+' selecionados. Confira nomes e dados pessoais nos textos. Rascunhos e feedback ficam fora.';
        }
        let count=0;
        for(const [j,title] of titles.entries()){
            let r;try{r=read(j);}catch{continue;}
            if(!r.rev)continue;
            const versions=r.history||(r.published?[r]:[]),v=versions.at(-1);
            const card=add(list,'section');
            card.dataset.skill=projects[j-8]?.skill??[0,1,3,3,5,5,4,4][j];
            card.dataset.profile=j<8?j>>1:[0,0,0,1,3,2][card.dataset.skill];
            add(card,'strong',title);
            add(card,'p',(j>=8&&r.fields.real==='1'?'Real':'Simulação')+' · '+versions.length+' versões · '+(r.published?'registrado':'rascunho'));
            add(card,'button','Editar · '+title).onclick=()=>{if(!pending){pick.selectedIndex=j;gallery.open=false;draw();pick.focus();}};
            if(!v)continue;
            const include=add(card,'input');include.type='checkbox';include.id='include-'+j;
            add(card,'label','Incluir na apresentação').htmlFor=include.id;
            include.onchange=render;card.dataset.i=entries.length;
            entries.push({include,v,j,title});
            for(const up of [true,false])add(card,'button',up?'Subir':'Descer').onclick=()=>{
                const sibling=up?card.previousElementSibling:card.nextElementSibling;
                if(!sibling)return;
                if(up)sibling.before(card);else sibling.after(card);
                render();
            };
        }
        const info=add(gallery,'p','');
        const download=add(gallery,'button','Exportar portfólio HTML');
        profileFilter.onchange=skillFilter.onchange=lang.onchange=omit.onchange=render;
        render();
        download.onclick=()=>{
            const a=document.createElement('a');a.download='portfolio-universal-ai.html';
            a.href=URL.createObjectURL(new Blob(['<!doctype html>'+doc.documentElement.outerHTML],{type:'text/html'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        };
    }
    add(gallery,'summary','Galeria e exportação conjunta');
    gallery.ontoggle=()=>{if(gallery.open&&!gallery.querySelector('button'))showGallery();};

    const labels=[
        ['Contexto e objetivo','Context and goal'],['Restrições','Constraints'],['Estratégia e ferramentas','Strategy and tools'],
        ['Entrega e participação da IA','Deliverable and AI contribution'],['Revisão humana','Human review'],
        ['Resultados e limitações','Results and limitations'],['Evidência e reprodução','Evidence and reproduction'],['Aprendizados','Lessons learned']
    ];
    const criteria=[['Compreensão',15,'objetivo e restrições'],['Solução',25,'decisão e alternativa descartada'],['Validação',20,'teste e resultado observado'],['Uso responsável',15,'risco e controle humano'],['Comunicação',15,'conclusão para o público escolhido'],['Reprodução',10,'dados e passos repetíveis']];
    let pending=false,index=0;
    function draw(){
        index=pick.selectedIndex;
        const i=index,sim=cases[i],project=projects[i-8];
        view.replaceChildren();
        let record={},blocked=false;
        try{record=read(i);}catch{blocked=true;}
        const fields={...record.fields};
        let history=record.history||(record.published?[{fields:{...fields},at:record.at}]:[]);
        let step=Math.max(0,Math.min(lab?5:6,Number(record.step===undefined?0:record.step+(record.steps===7&&lab&&record.step>=4?-1:record.steps!==7&&!lab&&record.step>=4?1:0))||0));
        let requirements=[],rubricReady=!!sim;
        const mode=add(view,'button','Explorar livremente');
        let guided=true,full=false;
        const expand=add(view,'button','Exibir formulário completo');expand.hidden=lab;
        const progress=add(view,'strong');
        const versions=add(view,'details');
        function listVersions(){
            versions.replaceChildren();
            add(versions,'summary','Versões registradas · '+history.length);
            history.forEach((version,n)=>{
                const panel=add(versions,'details');
                add(panel,'summary','v'+(n+1)+' · '+new Date(version.at).toLocaleString('pt-BR'));
                panel.ontoggle=()=>{
                    if(!panel.open)return;
                    panel.replaceChildren(panel.firstChild);
                    const other=select(panel,'Comparar com',['Rascunho',...history.map((_,j)=>'v'+(j+1))]);
                    const diff=add(panel,'div');
                    other.onchange=()=>{
                        const right=history[other.selectedIndex-1]?.fields||fields;
                        diff.replaceChildren();
                        for(const [k,title] of [...labels.map(([name],j)=>[j,name]),...(checks[i]||[]).map(([name],j)=>['calc'+j,name]),['comparison','Comparação'],['feedback','Feedback'],...criteria.map(([name],j)=>['s'+j,name])]){
                            add(diff,'strong',title);
                            add(diff,'p',version.fields[k]||'—');
                            if(right[k]!==version.fields[k])add(diff,'p','→ '+(right[k]||'—'));
                        }
                    };
                    other.onchange();
                    add(panel,'button','Restaurar como rascunho').onclick=()=>{
                        if(pending||!confirm('Substituir o rascunho atual? As versões registradas serão mantidas.'))return;
                        if(save(false,version.fields))draw();
                    };
                };
            });
        }
        listVersions();
        const input=(p,label,k)=>{
            const n=add(add(p,'label',label),'textarea');
            n.maxLength=4000;n.rows=3;n.value=fields[k]||'';
            n.oninput=()=>{fields[k]=n.value;save(false);};return n;
        };
        add(view,'h3','1 · Briefing');
        add(view,'p',sim?sim[1]:project.projectTitle);
        if(project)add(view,'a','Consultar o roteiro e a referência').href='projetos/'+project.slug+'/#roteiro';
        add(view,'h3','2 · Dados');
        add(view,'p',sim?'Cenário simulado · '+sim[2]:'Registre a origem dos dados no contexto. Identifique explicitamente resultados simulados.');
        const origin=select(view,'Natureza do caso',sim?['Simulado']:['Simulado','Real']);
        origin.selectedIndex=sim?0:Number(fields.real==='1');
        origin.onchange=()=>{fields.real=origin.value;save(false);};
        add(view,'h3','3 · Estratégia');
        add(view,'p',sim?sim[3]:'Use o roteiro para justificar uma escolha e explicar como vai testá-la.');
        const evidence=sim?['o cálculo da conversão','as datas e suas fontes','uma entrada e a saída esperada','uma pergunta e a citação esperada','uma métrica por segmento','uma medição de latência','uma regra de aprovação','o cálculo do retorno'][i]:'um teste do roteiro e seu resultado';
        const nodes=labels.map(([name],j)=>{
            if(j===3)add(view,'h3','4 · Entrega');
            if(j===5&&!lab)add(view,'h3','4b · Resultados e evidências');
            if(j===6)add(view,'p','Inclua '+evidence+' e explique como conferir.');
            return input(view,name,j);
        });
        const objective=add(view,'fieldset');add(objective,'legend',sim?'Conferência objetiva · use números sem separador de milhar':'Critérios do projeto · confirmação pelo autor');
        if(sim){
            add(objective,'p',advice[i]);
            for(const [k,[label,expected]] of checks[i].entries()){
                const n=add(add(objective,'label',label),'input');
                n.type='text';n.inputMode='text';n.maxLength=16;n.value=fields['calc'+k]||'';
                n.oninput=()=>{fields['calc'+k]=n.value;save(false);};
                requirements.push(()=>n.value.trim()!==''&&/^[+−-]?\d+(?:[.,]\d+)?$/.test(n.value.trim())&&Number(n.value.replace(',','.').replace('−','-'))===expected?'':label);
            }
        }else{
            const state=add(objective,'p','Consultando critérios…');
            fetch('dados/criterios.json').then(r=>r.json()).then(data=>{
                if(!objective.isConnected)return;
                const [task,...items]=data[project.slug];state.textContent=task;
                for(const [k,item] of items.entries()){
                    const label=add(objective,'label',item),n=add(label,'input');
                    n.type='checkbox';label.prepend(n);n.checked=fields['item'+k]==='1';
                    n.onchange=()=>{fields['item'+k]=n.checked?'1':'0';save(false);};
                    requirements.push(()=>n.checked?'':item);
                }
                rubricReady=items.length>0;update();
            }).catch(()=>{state.textContent='Critérios indisponíveis. Reabra o projeto para tentar novamente.';});
        }
        const result=add(objective,'p');
        const hint=add(view,'details');add(hint,'summary','Dica para revisar a entrega');
        add(hint,'p',sim?sim[3]:'Compare o resultado com o exemplo do roteiro.');
        const more=add(hint,'details');add(more,'summary','Ver exemplo de referência');
        add(more,'p',sim?sim[4]:'Indique o dado de entrada, a previsão e a diferença observada. Use o roteiro do projeto para conferir.');
        add(view,'h3','5 · Compare e avalie');
        const ref=add(view,'details');add(ref,'summary','Consultar referência');
        add(ref,'p',sim?sim[4]:'Compare sua entrega com os critérios do roteiro. Verifique se outra pessoa consegue repetir o resultado.');
        input(view,'O que mudou após a comparação?','comparison');
        input(view,'Feedback externo, se houver','feedback');
        add(view,'p','Autoavaliação · 0 ausente, 1 mencionado, 2 explicado, 3 demonstrado com evidência.');
        const scores=criteria.map(([name,w,desc],j)=>{
            const s=select(view,name+' · '+w+'% · '+desc,['0','1','2','3']);
            s.value=fields['s'+j]||'0';
            s.onchange=()=>{fields['s'+j]=s.value;save(false);};return s;
        });
        add(view,'p','Insuficiente · “Deu certo”. Adequado · “Conferi a taxa na ata”. Excelente · “Dividi 18 por 120, obtive 15% e corrigi os 20% do resumo antes da reunião”.');
        const score=add(view,'p');
        add(view,'h3','6 · Registre a evidência');
        const missing=add(view,'p');
        const evidenceSummary=add(view,'p');
        const verdict=add(view,'small');
        const status=add(view,'p');status.setAttribute('role','status');
        const register=add(view,'button','Registrar no portfólio');
        register.onclick=()=>save(true);
        let invalid=[],refresh=()=>{};
        function update(){
            const values=nodes.map(n=>n.value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim());
            const issues=[];
            values.forEach((v,j)=>{
                if(v.length<15||new Set(v.split(' ')).size<3||values.findIndex(x=>x.replace(/\d+/g,'')===v.replace(/\d+/g,''))!==j)issues.push(labels[j][0]);
            });
            const sets=values.map(x=>new Set(x.split(' ')));
            for(let j=1;j<sets.length;j++)if(sets.slice(0,j).some(a=>{
                const both=[...a].filter(w=>sets[j].has(w)).length;
                return both>=4&&both/(a.size+sets[j].size-both)>=0.7;
            }))issues.push(labels[j][0]);
            const proof=[/\d/,/\d/,/json|null|total|entrada|teste|test|saída/,/fonte|cita|frete|troca|política|source|policy/,/\d/,/\d/,/aprov|gerente|desconto|manager|approval/,/\d/];
            if(sim&&!proof[i].test(values[6]))issues.push('Inclua '+evidence);
            const gaps=requirements.map(fn=>fn()).filter(Boolean);
            result.textContent=(sim?'Valores conferidos':'Itens declarados')+' · '+(requirements.length-gaps.length)+'/'+requirements.length+(gaps.length?' · Confira '+gaps.join(' · '):'');
            if(!rubricReady||gaps.length)issues.push('Critérios da entrega');
            invalid=issues;
            refresh();
            const points=Math.round(scores.reduce((n,s,j)=>n+s.selectedIndex*criteria[j][1],0)/3);
            score.textContent='Autoavaliação · '+(issues.length?'provisória':points+'/100')+'. Feedback externo declarado · '+(fields.feedback?.trim()?'informado':'ausente')+'.';
            missing.textContent=issues.length?'Reveja respostas curtas ou repetidas · '+issues.join(' · '):'Estrutura completa. A conferência automática não comprova a exatidão nem o domínio.';
            nodes.forEach((field,j)=>{
                const bad=issues.includes(labels[j][0])||(j===6&&issues.includes('Inclua '+evidence));
                field.setAttribute('aria-invalid',String(bad&&!!field.value.trim()));
            });
            const first=nodes.findIndex((n,j)=>issues.includes(labels[j][0]));
            if(first>=0){
                const jump=add(missing,'button','Revisar · '+labels[first][0]);
                jump.type='button';jump.onclick=()=>{
                    if(nodes[first].closest('[hidden]'))expand.click();
                    nodes[first].focus();
                };
            }
            verdict.textContent=score.textContent;
            evidenceSummary.textContent=result.textContent;
            register.disabled=!!issues.length||blocked||pending||JSON.stringify(history.at(-1)?.fields)===JSON.stringify(fields);
        }
        function save(published,snapshot=fields){
            if(published&&register.disabled)return false;
            pending=true;update();
            try{
                if(blocked||read(i).rev!==record.rev)throw Error();
                const at=Date.now(),saved={...snapshot};
                const next={fields:saved,at,rev:crypto.randomUUID(),published,title:titles[i],step,steps:lab?6:7,
                    history:published?[...history,{at,fields:saved}]:history};
                localStorage.setItem(key(i),JSON.stringify(next));
                record=next;pending=false;history=next.history;if(published){listVersions();if(gallery.open)showGallery();}update();
                pick.options[i].textContent=titles[i]+(published?' · registrado':' · rascunho');
                status.textContent=published?'Registrado no portfólio local.':'Rascunho salvo. Registre novamente após editar.';
            return true;
            }catch{status.textContent='Não foi possível salvar ou outra aba alterou o caso. Exporte a sua cópia antes de recarregar.';}
        }
        update();
        status.textContent=blocked?'Armazenamento indisponível. Exporte antes de sair.':record.published?'Registrado no portfólio local.':'Preencha os oito campos da entrega para registrar.';
        const lang=select(view,'Idioma dos títulos · o texto escrito é preservado',['Português','English']);
        const opt=add(view,'input');opt.type='checkbox';opt.id='extra-'+root.id;
        add(view,'label','Incluir critérios, evolução e feedback no relatório completo').htmlFor=opt.id;
        function report(short){
            const en=lang.selectedIndex;
            const type=origin.selectedIndex?(en?'Real':'Real'):(en?'Simulation':'Simulação');
            return ['# '+type+' · '+titles[i],...(!short&&opt.checked?[score.textContent,result.textContent,...(checks[i]||[]).map(([name],k)=>name+' · '+(fields['calc'+k]||'—')),...criteria.map(([name],j)=>name+' · '+scores[j].value+'/3'),fields.comparison||'',fields.feedback||'',history.length+' versões registradas']:[]),...labels.flatMap((pair,j)=>short&&![0,3,5,6].includes(j)?[]:['## '+pair[en],nodes[j].value.trim().slice(0,short?240:4000)])].join('\n\n');
        }
        function documentFor(short){
            const doc=document.implementation.createHTMLDocument(titles[i]);
            doc.documentElement.lang=lang.selectedIndex?'en':'pt-BR';
            const meta=add(doc.head,'meta');meta.charset='utf-8';
            add(doc.head,'style','body{font:16px/1.5 system-ui;color:#102844;max-width:46rem;margin:4% auto;padding:1rem;overflow-wrap:anywhere}h2{font-size:1.1em}p{white-space:pre-wrap}@media print{body{font-size:10pt}}');
            for(const line of report(short).split('\n\n'))add(doc.body,line.startsWith('## ')?'h2':line.startsWith('# ')?'h1':'p',line.replace(/^##? /,''));
            return '<!doctype html>'+doc.documentElement.outerHTML;
        }
        for(const [label,file,make] of [['HTML','caso.html',()=>documentFor(false)],['README GitHub','README.md',()=>report(false)],['Resumo LinkedIn','linkedin.txt',()=>report(true).replace(/^#+ /gm,'')],['Resumo executivo','resumo.html',()=>documentFor(true)]]){
            add(view,'button',label).onclick=()=>{
                const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([make()],{type:'text/plain;charset=utf-8'}));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
            };
        }
        add(view,'button','Imprimir ou salvar PDF').onclick=()=>{
            const w=window.open('','_blank');
            if(w){w.document.write(documentFor(false));w.document.close();w.print();}
            else status.textContent='Permita a janela de impressão ou abra o HTML exportado.';
        };
        add(view,'a',lab?'Ver estudos de caso no perfil':'Abrir Career Lab').href=lab?'portfolio.html#estudos-de-caso':'praticar.html#career-lab';
        {
            const groups=[];
            for(const child of [...view.children]){
                if(child.tagName==='H3')groups.push([]);
                if(groups.length&&child!==status)groups.at(-1).push(child);
            }
            const back=add(view,'button','Voltar'),forward=add(view,'button','Continuar');
            const guide=add(view,'small');
            view.append(status);
            refresh=()=>{
                const gaps=step===2?invalid.filter(x=>labels.slice(0,3).some(([l])=>l===x)):step===3&&!lab?invalid.filter(x=>labels.slice(3,5).some(([l])=>x===l)):step===groups.length-3?invalid:
                    step===groups.length-2&&!(fields.comparison||'').trim()?['Compare sua decisão com a referência']:[];
                guide.textContent=gaps.length?'Para avançar · '+[...new Set(gaps)].join(' · '):'';
                forward.disabled=guided&&gaps.length>0;
            };
            mode.onclick=()=>{guided=!guided;mode.textContent=guided?'Explorar livremente':'Voltar ao modo orientado';refresh();};
            expand.onclick=()=>{full=!full;expand.textContent=full?'Voltar às etapas':'Exibir formulário completo';display(false);};
            function display(move){
                progress.textContent='Etapa '+(step+1)+' de '+groups.length;
                groups.forEach((group,j)=>group.forEach(el=>el.hidden=!full&&j!==step));
                back.hidden=full;back.disabled=!step;forward.hidden=full||step===groups.length-1;refresh();
                if(move){
                    const title=groups[step][0];title.tabIndex=-1;title.focus();title.scrollIntoView({block:'center'});
                    try{if(!pending&&read(i).rev===record.rev){
                        const next={...record,step,steps:lab?6:7,fields,at:record.at||Date.now(),title:titles[i],published:!!record.published,rev:crypto.randomUUID(),history};
                        localStorage.setItem(key(i),JSON.stringify(next));record=next;
                    }}catch{status.textContent='Etapa disponível apenas nesta aba.';}
                }
            }
            back.onclick=()=>{step--;display(true);};
            forward.onclick=()=>{step++;display(true);};
            display(false);
        }
    }
    for(const [i,opt] of [...pick.options].entries()){
        try{const r=read(i);if(r.rev){opt.textContent+=r.published?' · registrado':' · rascunho';if(r.at>(read(pick.selectedIndex).at||0))pick.selectedIndex=i;}}catch{}
    }
    if(lab&&location.search.includes('retomar=1')){
        let recent=0;
        for(let j=0;j<8;j++)try{
            const saved=read(j);
            if(!saved.published&&saved.at>recent){recent=saved.at;pick.selectedIndex=j;}
        }catch{}
    }
    const target=guideSequence[new URLSearchParams(location.search).get('caso')];
    if(!lab&&target?.slug)pick.selectedIndex=8+projects.indexOf(target);
    pick.onchange=()=>{if(pending){pick.selectedIndex=index;return;}draw();};
    window.addEventListener('beforeunload',e=>{if(pending)e.preventDefault();});
    draw();
})();
