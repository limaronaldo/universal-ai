(()=>{
    function add(parent,tag,text){
        const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
    }
    for(const box of document.querySelectorAll('#missoes > details,#estudos > details,#integradores > details,#decisoes > details')){
        const button=add(box,'button','Modo foco');button.type='button';button.className='focus-action';
        box.querySelector('summary').after(button);
        const dialog=document.createElement('dialog');
        dialog.className='study-focus';
        dialog.setAttribute('aria-label',box.querySelector('summary').textContent);
        const exit=()=>{
            if(!dialog.open)return;
            dialog.close();
            dialog.replaceWith(box);
            box.classList.remove('focused');button.textContent='Modo foco';document.body.classList.remove('in-focus');
            (box.open?button:box.querySelector('summary')).focus();
        };
        dialog.oncancel=e=>{e.preventDefault();exit();};
        dialog.onkeydown=e=>{
            if(e.key!=='Tab')return;
            const items=[...box.querySelectorAll('summary,button,a[href],input,textarea,select,[tabindex]')]
                .filter(n=>n.tabIndex>=0&&!n.disabled&&n.getClientRects().length);
            const end=e.shiftKey?items[0]:items.at(-1);
            if(document.activeElement===end){
                e.preventDefault();
                (e.shiftKey?items.at(-1):items[0]).focus();
            }
        };
        button.onclick=()=>{
            if(box.classList.contains('focused'))return exit();
            box.classList.add('focused');document.body.classList.add('in-focus');button.textContent='Sair do foco';
            box.before(dialog);dialog.append(box);dialog.showModal();
            button.focus();box.scrollTop=0;
        };
        if(location.hash==='#'+box.id&&new URLSearchParams(location.search).get('foco')==='1'&&window.sessions?.step){
            window.addEventListener('load',()=>{box.open=true;button.click();},{once:true});
        }
        box.addEventListener('toggle',()=>{if(!box.open&&box.classList.contains('focused'))exit();});
        box.addEventListener('click',e=>{if(e.target.closest('a')&&box.classList.contains('focused'))exit();});
    }
})();
