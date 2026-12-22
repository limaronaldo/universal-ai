from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'])
 for width in (360,1440):
  p=b.new_page(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360)
  p.goto(sys.argv[1]+'aprendizado.html?questao=0#questoes26')
  p.locator('#questoes26 legend').wait_for(timeout=12000)
  print(width,p.evaluate("""async()=>{
   const {start}=await import('./questoes.js?v=35'),groups=await (await fetch('./dados/questoes.json?v=33')).json();
   const counts={};
   for(let i=0;i<230;i++){
    const root=document.querySelector('#questoes26');
    root.replaceChildren();
    history.replaceState(null,'','?questao='+i+'#questoes26');
    await start(root,()=>{});
    const field=root.querySelector('fieldset'),numeric=i%10===9;
    if(!numeric&&new Set([...field.querySelectorAll('label')].map(x=>x.textContent)).size!==3)throw Error('opções '+i);
    if(numeric)field.querySelector('input').value=String(groups[Math.floor(i/10)].numeric[1]);
    else field.querySelector('[value="'+([5,6].includes(i%10)?1:0)+'"]').checked=true;
    root.querySelectorAll('select')[2].selectedIndex=2;
    await root.querySelector('button').onclick();
    if(!root.querySelector('[role=status]').textContent.startsWith('Acertou.')||document.documentElement.scrollWidth>innerWidth+1)throw Error('questão '+i);
    const type=root.querySelector('small').innerText.split(' · ')[0];
    counts[type]=(counts[type]||0)+1;
   }
   if(groups.length!==23)throw Error("Tamanho inesperado do banco");
   const cues=/\\b(sempre|nunca|apenas|exclusivamente|garante|garantem|comprova|comprovam)\\b/i;
   const positives=groups.flatMap(g=>[...g.pairs.map(p=>p[0]),...g.review]);
   const distractors=groups.flatMap(g=>[...g.pairs.map(p=>p[1]),...g.wrong,...g.alternatives]);
   const rate=items=>items.filter(t=>cues.test(t)).length/items.length;
   if(Math.abs(rate(positives)-rate(distractors))>.04)throw Error('pistas nas alternativas');
   let variants=0;
   const key='universal-ai.questoes.v1';
   for(const [index,g] of groups.entries()){
    if(g.review.length!==5||g.review.some((v,i)=>!v||v===g.pairs[i][0]))throw Error('reformulação '+index);
    if(!g.otherCase||g.otherCase===g.case||new Set([g.numeric,...g.numbers].map(row=>row[1])).size!==3)throw Error('variantes '+index);
    for(const [digit,variant] of [...[0,1,2,3,4,5,6,7,8].map(d=>[d,1]),[9,1],[9,2]]){
     const id=index*10+digit,root=document.querySelector('#questoes26');
     localStorage.setItem(key,JSON.stringify({attempts:[{id,rev:31,at:Date.now()-864000000,variant:variant-1,ok:true,confidence:3}]}));
     history.replaceState(null,'','?questao='+id+'#questoes26');
     root.replaceChildren();await start(root,()=>{});
     const field=root.querySelector('fieldset');
     if(digit!==9){
      if(!field.textContent.includes(g.review[digit%5]))throw Error('texto repetido '+id);
      if(digit===4&&!root.textContent.includes(g.otherCase))throw Error('cenário '+id);
      field.querySelector('[value="'+([5,6].includes(digit)?1:0)+'"]').checked=true;
     }else{
      const [prompt,answer]=g.numbers[variant-1];
      if(field.querySelector('legend').textContent!==prompt)throw Error('enunciado '+id);
      field.querySelector('input').value=String(answer);
     }
     root.querySelectorAll('select')[2].selectedIndex=2;
     await root.querySelector('button').onclick();
     const event=JSON.parse(localStorage.getItem(key)).attempts.at(-1);
     if(!event.ok||event.variant!==variant||document.documentElement.scrollWidth>innerWidth+1)throw Error('variante '+id);
     variants++;
    }
   }
   return {...counts,variants};
  }"""))
