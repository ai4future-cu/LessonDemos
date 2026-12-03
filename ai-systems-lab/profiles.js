(function(root){
  'use strict';
  const KEY='ai-system-playground-designs-v1';
  const copy=x=>JSON.parse(JSON.stringify(x));
  function createStore(storage){
    let data={pets:[],library:[],builder:[]},persistent=true,serial=0;
    try{const saved=JSON.parse(storage.getItem(KEY)||'null');if(saved)for(const lab of ['pets','library','builder'])if(Array.isArray(saved[lab]))data[lab]=saved[lab].filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&x.design&&typeof x.design==='object').slice(0,3);}catch{persistent=false;}
    function persist(){try{storage.setItem(KEY,JSON.stringify(data));}catch{persistent=false;}}
    return {
      list:lab=>copy(data[lab]),
      get:(lab,id)=>copy(data[lab].find(x=>x.id===id)||null),
      isPersistent:()=>persistent,
      save(lab,name,design,id){
        name=String(name||'').trim().slice(0,32);if(!name)return {ok:false,error:'Give your system a name.'};
        const index=data[lab].findIndex(x=>x.id===id);
        if(index<0&&data[lab].length>=3)return {ok:false,error:'You have 3 saved systems. Update one or remove one before saving another.'};
        const profile={id:index>=0?id:'design-'+Date.now().toString(36)+'-'+(++serial),name,design:copy(design)};
        if(index>=0)data[lab][index]=profile;else data[lab].push(profile);
        persist();return {ok:true,profile:copy(profile)};
      },
      remove(lab,id){const i=data[lab].findIndex(x=>x.id===id);if(i<0)return null;const [p]=data[lab].splice(i,1);persist();return copy(p);},
      restore(lab,profile){if(!profile||data[lab].length>=3||data[lab].some(p=>p.id===profile.id))return false;data[lab].push(copy(profile));persist();return true;}
    };
  }
  const api={createStore};root.LabProfiles=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
