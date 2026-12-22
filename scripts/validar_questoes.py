from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'])
 for width in (360,1440):
  p=b.new_page(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360)
  p.goto(sys.argv[1]+'aprendizado.html?questao=0#questoes26')
  p.locator('#questoes26 legend').wait_for(timeout=12000)
  print(width,p.evaluate("""async()=>{
   const {start}=await import('./questoes.js?v=30'),groups=await (await fetch('./dados/questoes.json?v=28')).json();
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
   return counts;
  }"""))
