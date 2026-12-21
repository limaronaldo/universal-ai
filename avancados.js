// Cada gerador produz contexto, pergunta, resposta numérica, ação adequada, distrator e critério.
(()=>{
    const cases=[
        n=>['Uma notícia fala em '+(n+8)+' estudos. Só '+n+' têm fonte identificável.','Quantos ainda precisam de fonte?',8,'Separar os não rastreáveis antes de publicar','Aceitar o total por aparecer na manchete','Uma referência rastreável ainda precisa de conferência.'],
        n=>['A proposta A custa R$ '+n+' ao mês. B custa R$ '+(10*n)+' por ano.','Quanto B economiza em um ano, em reais?',2*n,'Conferir escopo, taxas e reajustes','Escolher pelo menor valor nominal mensal','Normalize os períodos e verifique se os serviços são equivalentes.'],
        n=>['Uma ata tem '+(n+5)+' nomes. Apenas 5 já foram removidos.','Quantos nomes ainda precisam ser tratados?',n,'Revisar também identificadores indiretos','Compartilhar assim que retirar os nomes','O contexto também pode identificar participantes.'],
        n=>['O resumo atribui '+(n*2)+' entregas ao mês. O relatório registra '+n+'.','Qual é o excesso em unidades?',n,'Conferir período e definição na tabela original','Usar a média dos dois valores','A fonte primária permite localizar a divergência.'],
        n=>['O contrato permite até '+n+' itens. O código aceita apenas valores menores que '+n+'.','Qual entrada válida foi excluída?',n,'Testar o limite e o vizinho externo após corrigir','Testar apenas uma entrada intermediária','Um teste de fronteira protege o contrato.'],
        n=>['Uma fila recebe '+(3*n)+' tarefas por minuto. Dois consumidores processam '+n+' cada por minuto.','Quanto cresce a fila por minuto?',n,'Medir saturação e limitar a entrada se necessário','Aumentar apenas o prazo de espera','O prazo não muda a capacidade de processamento.'],
        n=>['Em 100 chamadas, '+n+' falharam. O painel mostra apenas médias de latência.','Qual a taxa percentual de erro?',n,'Separar falhas por rota e acompanhar percentis','Remover as falhas do painel','A média pode ocultar falhas concentradas.'],
        n=>['O webhook recebeu '+(n+3)+' mensagens, incluindo três reenvios idênticos.','Quantos efeitos únicos são esperados?',n,'Simular reenvio após falha de confirmação','Validar apenas o caminho sem falhas','A chave persistente impede duplicação de efeitos.'],
        n=>['Em 100 previsões de 70%, ocorreram '+(70-n)+' eventos.','Qual a diferença absoluta em pontos percentuais?',n,'Examinar outras faixas e o tamanho da amostra','Concluir que todas as faixas estão erradas','Calibração é avaliada por grupos de probabilidades.'],
        n=>['Uma categoria representava 20% do treino e agora representa '+(20+n)+'%.','Quantos pontos percentuais aumentou?',n,'Comparar erros recentes por segmento com rótulos','Descartar o modelo apenas pela mudança de frequência','Mudança nos dados não comprova queda de desempenho.'],
        n=>['O modelo A gera '+n+' alarmes falsos de custo 1 e duas omissões de custo 10.','Qual é o custo total de A?',n+20,'Comparar os modelos no mesmo conjunto pelo custo','Comparar só o total bruto de erros','O custo relativo pode mudar o vencedor.'],
        n=>['Um teste envolve '+(4*n)+' pessoas, divididas igualmente em quatro grupos.','Quantas pessoas por grupo?',n,'Fixar a métrica antes de observar os resultados','Escolher depois a métrica mais favorável','A escolha posterior cria viés de seleção.'],
        n=>['Um fornecedor cobra R$ '+n+' por mês e R$ 100 de instalação.','Qual o custo do primeiro ano em reais?',12*n+100,'Testar portabilidade e custos de saída','Ignorar a dependência do fornecedor','O custo de mudança também influencia a compra.'],
        n=>['De '+(n*3)+' solicitações, '+n+' são exceções com revisão obrigatória.','Quantas podem seguir pelo fluxo automático?',2*n,'Encaminhar exceções com registro da decisão','Automatizar exceções com alta confiança','A confiança não dispensa a regra de aprovação.'],
        n=>['A política exige revisão acima de R$ '+(100*n)+', em valores inteiros.','Qual o primeiro valor em reais sujeito a revisão?',100*n+1,'Registrar responsável e caminho de recurso','Guardar apenas a pontuação da IA','O registro deve permitir contestação e revisão.'],
        n=>['Um piloto poupa R$ '+(1000+10*n)+' e custa R$ 1.000 no período.','Qual o ROI percentual?',n,'Recalcular com supervisão e cenários de menor volume','Projetar o ganho sem custos de operação','O retorno usa o benefício líquido dividido pelo custo.']
    ];
    const add=(p,tag,text='')=>{const el=document.createElement(tag);el.textContent=text;p.append(el);return el;};
    cases.forEach((make,i)=>{
        const id='avancado-'+i,box=document.getElementById(id);
        const panel=add(box,'div');
        let round=practice.snapshot().records[id]?.attempts?.at(-1)?.variant??0;
        function draw(){
            panel.replaceChildren();
            const n=6+(i*3+round*7)%29;
            const [context,q,expected,good,bad,why]=make(n);
            add(panel,'p','Dados simulados · Critérios para aprovação: acertar o cálculo e a decisão sem dica. Justifique com um dado e uma limitação. O texto é para autoavaliação e não é salvo.');
            add(panel,'strong',context);
            const value=add(add(panel,'label',q),'input');value.type='number';
            const hint=add(panel,'details');add(hint,'summary','Dica');add(hint,'p',why);
            let helped=false;hint.ontoggle=()=>{if(hint.open)helped=true;};
            const next=add(panel,'button','Analisar a decisão');
            next.onclick=()=>{
                if(value.value===''||!value.checkValidity()){value.focus();return;}
                value.disabled=true;next.remove();
                add(panel,'p','Sua estimativa foi '+value.value+'. Que ação deve acompanhar esse resultado?');
                const action=add(panel,'fieldset');add(action,'legend','Decisão');
                for(const item of (round+i)%2?[good,bad]:[bad,good]){
                    const label=add(action,'label',item);
                    const option=document.createElement('input');option.type='radio';option.name=id;option.value=item;label.prepend(option);
                }
                const note=add(add(panel,'label','Justificativa · não inclua dados pessoais'),'textarea');
                note.maxLength=1200;
                const check=add(panel,'button','Conferir critérios');
                const result=add(panel,'p');result.setAttribute('role','status');
                check.onclick=()=>{
                    const selected=action.querySelector('input:checked');
                    if(!selected||note.value.trim().length<20){result.textContent='Escolha a ação e justifique com pelo menos 20 caracteres.';return;}
                    const ok=value.valueAsNumber===expected&&selected.value===good;
                    const assisted=helped||hint.open;
                    practice.record(id,ok,true,assisted?'assistido':'praticar',round,0,'Avaliação avançada');
                    result.textContent=(ok?'Cálculo e decisão corretos. ':'Reveja os critérios. ')+'Resultado esperado · '+expected+'. '+good+'. '+why+(assisted?' Tentativa assistida.':' Tentativa independente.');
                    action.disabled=note.disabled=check.disabled=true;
                    add(panel,'button','Tentar com outros dados').onclick=()=>{draw();panel.querySelector('input').focus();};
                };
                action.querySelector('input').focus();
            };
            round++;
        }
        draw();
    });
})();
