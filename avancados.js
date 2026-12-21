// Cada gerador produz contexto, pergunta, resposta numérica, ação adequada, distrator e critério.
(()=>{
    const cases=[
        (n,k)=>['Uma notícia fala em '+(n+k)+' estudos. Só '+n+' têm fonte identificável.','Quantos ainda precisam de fonte?',k,'Separar os não rastreáveis antes de publicar','Aceitar o total por aparecer na manchete','Uma referência rastreável ainda precisa de conferência.'],
        (n,k)=>['A proposta A custa R$ '+n+' ao mês. B custa R$ '+(12*n-k)+' por ano.','Quanto B economiza em um ano, em reais?',k,'Conferir escopo, taxas e reajustes','Escolher pelo menor valor nominal mensal','Normalize os períodos e verifique se os serviços são equivalentes.'],
        (n,k)=>['Uma ata tem '+(n+k)+' nomes. Apenas '+k+' já foram removidos.','Quantos nomes ainda precisam ser tratados?',n,'Revisar também identificadores indiretos','Compartilhar assim que retirar os nomes','O contexto também pode identificar participantes.'],
        (n,k)=>['O resumo atribui '+(n+k)+' entregas ao mês. O relatório registra '+k+'.','Qual é o excesso em unidades?',n,'Conferir período e definição na tabela original','Usar a média dos dois valores','A fonte primária permite localizar a divergência.'],
        (n,k)=>['O contrato permite lotes do tipo '+k+' com até '+n+' itens. O código aceita apenas valores menores que '+n+'.','Qual entrada válida foi excluída?',n,'Testar o limite e o vizinho externo após corrigir','Testar apenas uma entrada intermediária','Um teste de fronteira protege o contrato.'],
        (n,k)=>['Uma fila recebe '+(n+2*k)+' tarefas por minuto. Dois consumidores processam '+k+' cada por minuto.','Quanto cresce a fila por minuto?',n,'Medir saturação e limitar a entrada se necessário','Aumentar apenas o prazo de espera','O prazo não muda a capacidade de processamento.'],
        (n,k)=>['Em '+(100*k)+' chamadas, '+(n*k)+' falharam. O painel mostra apenas médias de latência.','Qual a taxa percentual de erro?',n,'Separar falhas por rota e acompanhar percentis','Remover as falhas do painel','A média pode ocultar falhas concentradas.'],
        (n,k)=>['O webhook recebeu '+(n+k)+' mensagens, incluindo '+k+' reenvios idênticos.','Quantos efeitos únicos são esperados?',n,'Simular reenvio após falha de confirmação','Validar apenas o caminho sem falhas','A chave persistente impede duplicação de efeitos.'],
        (n,k)=>['Em 100 previsões de '+(60+k)+'%, ocorreram '+(60+k-n)+' eventos.','Qual a diferença absoluta em pontos percentuais?',n,'Examinar outras faixas e o tamanho da amostra','Concluir que todas as faixas estão erradas','Calibração é avaliada por grupos de probabilidades.'],
        (n,k)=>['Uma categoria representava '+k+'% do treino e agora representa '+(k+n)+'%.','Quantos pontos percentuais aumentou?',n,'Comparar erros recentes por segmento com rótulos','Descartar o modelo apenas pela mudança de frequência','Mudança nos dados não comprova queda de desempenho.'],
        (n,k)=>['O modelo A gera '+n+' alarmes falsos de custo 1 e '+k+' omissões de custo 10.','Qual é o custo total de A?',n+10*k,'Comparar os modelos no mesmo conjunto pelo custo','Comparar só o total bruto de erros','O custo relativo pode mudar o vencedor.'],
        (n,k)=>['Um teste envolve '+(k*n)+' pessoas, divididas igualmente em '+k+' grupos.','Quantas pessoas por grupo?',n,'Fixar a métrica antes de observar os resultados','Escolher depois a métrica mais favorável','A escolha posterior cria viés de seleção.'],
        (n,k)=>['Um fornecedor cobra R$ '+n+' por mês e R$ '+k+' de instalação.','Qual o custo do primeiro ano em reais?',12*n+k,'Testar portabilidade e custos de saída','Ignorar a dependência do fornecedor','O custo de mudança também influencia a compra.'],
        (n,k)=>['De '+(n+k)+' solicitações, '+k+' são exceções com revisão obrigatória.','Quantas podem seguir pelo fluxo automático?',n,'Encaminhar exceções com registro da decisão','Automatizar exceções com alta confiança','A confiança não dispensa a regra de aprovação.'],
        (n,k)=>['A política exige revisão acima de R$ '+(100*n+k)+', em valores inteiros.','Qual o primeiro valor em reais sujeito a revisão?',100*n+k+1,'Registrar responsável e caminho de recurso','Guardar apenas a pontuação da IA','O registro deve permitir contestação e revisão.'],
        (n,k)=>['Um piloto poupa R$ '+(k*(100+n))+' e custa R$ '+(100*k)+' no período.','Qual o ROI percentual?',n,'Recalcular com supervisão e cenários de menor volume','Projetar o ganho sem custos de operação','O retorno usa o benefício líquido dividido pelo custo.']
    ];
    // Dois contadores defasados percorrem todas as 121 combinações antes de repetir.
    window.assessmentCase=(i,r)=>{
        const n=6+(i*3+r*7)%11;
        const k=8+(r%121+Math.floor(r%121/11))%11;
        return cases[i](n,k);
    };
    const traps=[
        'Contar endereços repetidos como fontes independentes','Comparar o custo mensal de A ao preço anual de B',
        'Considerar o documento anônimo assim que os nomes forem removidos','Usar o resumo como fonte para atualizar a tabela',
        'Testar apenas o primeiro valor acima do limite','Dimensionar a fila pela produção de um único consumidor',
        'Usar o tempo médio de resposta como indicador da taxa de erros','Registrar uma cobrança por tentativa de entrega',
        'Ajustar todas as previsões pelo desvio desta faixa','Usar a variação da frequência como medida da perda de precisão',
        'Escolher o modelo com menos alarmes falsos, sem estimar omissões','Encerrar o teste no primeiro resultado favorável',
        'Escolher pelo custo de instalação isolado','Retirar a revisão se o lote anterior não teve erros',
        'Aplicar a revisão também no valor exato do limite sem consultar a política','Usar a economia bruta como lucro do piloto'
    ];
    const add=(p,tag,text='')=>{const el=document.createElement(tag);el.textContent=text;p.append(el);return el;};
    cases.forEach((make,i)=>{
        const id='avancado-'+i,box=document.getElementById(id);
        const panel=add(box,'div');
        const draft=progress21.draft(id,box);
        let restore=draft.saved;
        let round=restore?.round??practice.snapshot().records[id]?.attempts?.at(-1)?.variant??0;
        function draw(){
            panel.replaceChildren();

            const [context,q,expected,good,original,why]=assessmentCase(i,round);
            const bad=round%2?traps[i]:original;
            const format=['Análise de um caso','Auditoria de uma estimativa','Revisão de uma decisão'][round%3];
            add(panel,'p','Dados simulados · Critérios para aprovação: acertar o cálculo e a decisão sem dica. Justifique com um dado e uma limitação. O texto é para autoavaliação. Salvar a justificativa é opcional.');
            add(panel,'strong',format+' · '+context);
            const audit=round%3===1;
            const estimate=expected+1+round%4;
            const prompt=audit?q+' Um colega informou '+estimate+'. Recalcule e informe o valor correto.':q;
            const value=add(add(panel,'label',prompt),'input');value.type='number';
            const hint=add(panel,'details');add(hint,'summary','Dica');add(hint,'p',why);
            const variant=round;
            let helped=!!restore?.helped,second=false,notes,consent;
            value.value=restore?.value||'';
            function save(){
                return draft.save({round:variant,second,value:value.value,helped:helped||hint.open,
                    choice:panel.querySelector('input:checked')?.value,keep:consent?.value==='yes',
                    note:consent?.value==='yes'?notes.value:''});
            }
            hint.ontoggle=()=>{if(hint.open){helped=true;save();}};
            value.oninput=save;
            const next=add(panel,'button','Analisar a decisão');
            next.onclick=()=>{
                if(value.value===''||!value.checkValidity()){value.focus();return;}
                second=true;
                value.disabled=true;next.remove();
                add(panel,'p','Sua estimativa foi '+value.value+'. Que ação deve acompanhar esse resultado?');
                const action=add(panel,'fieldset');add(action,'legend','Decisão');
                for(const item of (round*7+i)%11<5?[good,bad]:[bad,good]){
                    const label=add(action,'label',item);
                    const option=document.createElement('input');option.type='radio';option.name=id;option.value=item;label.prepend(option);
                }
                const note=add(add(panel,'label','Justificativa · não inclua dados pessoais'),'textarea');
                notes=note;note.maxLength=1200;
                consent=add(add(panel,'label','Salvar justificativa neste navegador'),'select');
                consent.add(new Option('Não salvar o texto','no'));consent.add(new Option('Salvar até concluir ou descartar','yes'));
                consent.value=restore?.keep?'yes':'no';
                note.value=restore?.keep?restore.note:'';
                for(const option of action.querySelectorAll('input'))option.checked=option.value===restore?.choice;
                action.onchange=consent.onchange=save;note.oninput=()=>{if(consent.value==='yes')save();};
                if(!restore?.second)save();
                const check=add(panel,'button','Conferir critérios');
                const result=add(panel,'p');result.setAttribute('role','status');
                check.onclick=()=>{
                    const selected=action.querySelector('input:checked');
                    if(!selected||note.value.trim().length<20||new Set(note.value.trim().toLowerCase()).size<7||note.value.trim().split(/\s+/).length<4){result.textContent='Escolha a ação e justifique em uma frase de pelo menos quatro palavras e 20 caracteres. Inclua um dado e uma limitação.';return;}
                    if(!draft.save(null))return;
                    const miss=value.valueAsNumber!==expected;
                    if(miss)add(panel,'p',value.valueAsNumber>expected?'Cálculo acima do esperado. Confira se somou um custo ou um item duas vezes.':'Cálculo abaixo do esperado. Confira as unidades, o período e os itens incluídos.');
                    if(selected.value!==good)add(panel,'p','Decisão a rever · '+why);
                    hint.ontoggle=null;consent.disabled=true;
                    const ok=value.valueAsNumber===expected&&selected.value===good;
                    add(panel,'p','Autoavaliação · Você citou o dado usado e explicou um limite da decisão? Compare sua frase com o critério abaixo.');
                    const assisted=helped||hint.open;
                    practice.record(id,ok,true,assisted?'assistido':'praticar',round,0,'Avaliação avançada v2',ok?'':value.valueAsNumber!==expected?'Cálculo':i>=12?'Negócios':i>=4&&i<8?'Engenharia':'Validação');
                    result.textContent=(ok?'Cálculo e decisão corretos. ':'Reveja os critérios. ')+(audit?'Excesso · '+(estimate-expected)+'. ':'')+'Resultado esperado · '+expected+'. '+good+'. '+why+(assisted?' Tentativa assistida.':' Tentativa independente.');
                    action.disabled=note.disabled=check.disabled=true;
                    add(panel,'button','Tentar com outros dados').onclick=()=>{draw();panel.querySelector('input').focus();};
                };
                if(!restore?.second)action.querySelector('input').focus();
            };
            if(restore?.second)next.click();
            restore=null;
            round++;
        }
        draw();
    });
})();
