// A entrada sem histórico oferece busca e navegação antes de baixar a área de estudos.
(()=>{
    const template=document.getElementById('study-tools');
    document.getElementById('diagnostic-link').hidden=false;
    let loading,ready=false;
    function load(){
        if(loading)return loading;
        const scripts=[...template.content.querySelectorAll('script')];
        loading=Promise.all(scripts.map(source=>new Promise((resolve,reject)=>{
            const script=document.createElement('script');
            script.async=false;
            script.src=source.getAttribute('src');
            script.onload=resolve;
            script.onerror=reject;
            document.head.append(script);
        }))).then(()=>{
            ready=true;
            if(location.hash)window.dispatchEvent(new Event('hashchange'));
        }).catch(()=>{
            const alert=document.createElement('p');
            alert.setAttribute('role','alert');
            alert.textContent='Algumas ferramentas não carregaram. ';
            const retry=document.createElement('a');
            retry.href=location.href;retry.textContent='Recarregar a página';
            alert.append(retry);document.body.prepend(alert);
        });
        return loading;
    }
    document.addEventListener('click',async event=>{
        const link=event.target.closest('a[href^="#"]');
        if(ready||!link||event.ctrlKey||event.metaKey||link.hasAttribute('data-skill')||link.hasAttribute('data-goal'))return;
        if(link.hash==='#conteudo')return;
        event.preventDefault();event.stopImmediatePropagation();
        await load();
        if(ready)link.click();
    },true);
    window.addEventListener('hashchange',()=>{if(location.hash)load();});
    window.addEventListener('storage',e=>{if(e.key?.startsWith('universal-ai.'))load();});
    try{
        if(location.hash||location.search||Object.keys(localStorage).some(k=>k.startsWith('universal-ai.')))load();
    }catch{load();}
})();
