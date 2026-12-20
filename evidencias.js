// A mesma regra vale para a ficha, para versões antigas e para o passaporte.
window.evidenceRules=(()=>{
    const normalize=text=>text.normalize('NFD').toLowerCase().replace(/[^\p{L}]/gu,'');
    function scores(rows){
        const seen=new Set();
        return rows.map(([level,raw])=>{
            const text=raw.trim(),key=normalize(text);
            const words=text.toLowerCase().match(/\p{L}+/gu)||[];
            if(!level||text.length<24||new Set(words).size<4||seen.has(key)||/^https?:/i.test(text)) return 0;
            seen.add(key);
            return level;
        });
    }
    function assess(items){
        const seen=new Set();
        return items.map((item,index)=>{
            const latest=item.history.at(-1);
            const fields=latest.draft.values.slice(0,5);
            const values=scores(fields.map((v,i)=>[latest.ratings?.[i]??2,v]));
            const fingerprint=fields.map(normalize).filter(Boolean).sort().join('|');
            const count=values.filter(Boolean).length;
            const valid=count>=3&&values.reduce((a,b)=>a+b,0)>=6;
            const duplicate=valid&&seen.has(fingerprint);
            if(valid) seen.add(fingerprint);
            const revised=valid&&item.history.slice(0,-1).some(h=>h.draft.values.slice(0,5).map(normalize).filter(Boolean).sort().join('|')!==fingerprint);
            return {item,index,counts:valid&&!duplicate,status:duplicate?'Cópia':!valid?'Iniciado':revised?'Revisado':'Documentado'};
        });
    }
    return {scores,assess};
})();
