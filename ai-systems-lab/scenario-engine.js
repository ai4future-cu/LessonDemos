(function(root){
  'use strict';
  const D=root.CourseDefinitions||(typeof require==='function'?require('./definitions.js'):null);
  const books=[
    {id:'universe',title:'The Brilliant Universe',synopsis:'Visit distant planets and discover what lights up the night sky.',cover:null,topic:'Science',pages:320,rating:4.9,stock:3,color:'#267b96',mark:'✦'},
    {id:'stonebridge',title:'Midnight at the Museum',synopsis:'A painting vanishes. The security camera shows nobody.',cover:'assets/midnight-museum-v1.png',topic:'Mystery',pages:240,rating:4.8,stock:2,color:'#6951a0',mark:'⌂'},
    {id:'map',title:'The Missing Map',synopsis:'A school treasure map disappears just before the hunt begins.',cover:null,topic:'Mystery',pages:88,rating:4.6,stock:0,color:'#b2673c',mark:'⌖'},
    {id:'clockwork',title:'The Locked Classroom',synopsis:'A tablet vanishes from a locked classroom. Who took it?',cover:'assets/locked-classroom-v1.png',topic:'Mystery',pages:84,rating:4.3,stock:2,color:'#31837b',mark:'◷'},
    {id:'moonlight',title:'The Moonlight Mystery',synopsis:'Strange footsteps lead two friends through the school after dark.',cover:null,topic:'Mystery',pages:92,rating:4.1,stock:1,color:'#6a5990',mark:'☾'}
  ];
  const reader={name:'Mina',topic:'Mystery',maxPages:100,request:'A mystery under 100 pages, available now. Let me choose before reserving.'};
  const parts=[
    {id:'objective',name:'Objective',definition:D.objective.text,options:[{id:'rating',title:'Highest-rated on this topic',detail:'Topic first, then rating.',short:'Topic + rating'},{id:'fit',title:'Meet the user’s requirements',detail:'Fit first. Then compare ratings.',short:'Fit the reader'}]},
    {id:'input',name:'Input',definition:D.input.text,options:[{id:'full',title:'Request + live catalogue',detail:'Topic · page limit · availability',short:'Full request'},{id:'topic',title:'Topic + catalogue',detail:'No page limit or stock.',short:'Topic only'},{id:'stale',title:'Request + old stock list',detail:'Shows an unavailable book as in stock.',short:'Old stock list'}]},
    {id:'model',name:'AI model',definition:D.model.text,options:[{id:'ranker',title:'Goal-based ranking rules',detail:'Rank using the chosen objective.',short:'Ranking rules'},{id:'examples',title:'Match past examples',detail:'Reuse a similar reader’s past recommendation.',short:'Past examples'}]},
    {id:'output',name:'Output',definition:D.output.text,options:[{id:'one',title:'One recommendation',detail:'Show the first book.',short:'One book'},{id:'list',title:'A shortlist',detail:'Show the first two books.',short:'Two choices'}]},
    {id:'context',name:'Environment and context',definitions:[D.environment,D.context],options:[{id:'classroom',title:'Classroom display',detail:'Practice results. No library changes.',short:'Classroom display'},{id:'library',title:'Mina’s library app',detail:'Recommendations Mina can choose to reserve.',short:'Reader’s app'},{id:'service',title:'Automatic reservation service',detail:'The top book reserves a copy.',short:'Reservation service'}]}
  ];
  const base={objective:'fit',input:'full',model:'ranker',output:'one',context:'library'};
  const problems=[
    {id:'goal',name:'The “best” book',question:'Would Mina choose this?',part:'objective',prompt:'Change the objective. Watch the book.',config:{...base,objective:'rating'}},
    {id:'input',name:'Missing information',question:'Why is this mystery too long?',part:'input',prompt:'Change the input. Watch the book.',config:{...base,input:'topic'}},
    {id:'model',name:'Past recommendations',question:'Why does it copy an unsuitable choice?',part:'model',prompt:'Change the model. Watch the book.',config:{...base,model:'examples'}},
    {id:'output',name:'One book or a choice?',question:'Could Mina compare two books?',part:'output',prompt:'Change the output. Watch the options.',config:{...base}},
    {id:'context',name:'Where it is used',question:'Same book. Different effect?',part:'context',prompt:'Change the context. Watch the library record.',config:{...base,context:'classroom'}}
  ];
  const pastExamples=[{topic:'Mystery',maxPages:100,book:'stonebridge'},{topic:'Science',maxPages:350,book:'universe'}];
  const getBook=id=>books.find(b=>b.id===id);
  function ruleModel(config,supplied){
    const observedStock=b=>supplied.stock?(config.input==='stale'&&b.id==='map'?1:b.stock):null;
    const rows=books.map(b=>({id:b.id,title:b.title,topic:b.topic,pages:b.pages,stock:observedStock(b),rating:b.rating}));
    const rules=[
      {id:'topic',label:'Topic',enabled:true},
      {id:'pages',label:'Pages',enabled:config.objective==='fit'&&supplied.maxPages!==null,skip:config.objective==='rating'?'Not used':'Not supplied'},
      {id:'stock',label:'Stock',enabled:config.objective==='fit'&&supplied.stock,skip:config.objective==='rating'?'Not used':'Not supplied',source:supplied.stock?(config.input==='stale'?'old':'live'):null},
      {id:'rating',label:'Rating',enabled:true}
    ];
    let remaining=[...books];const gates=[];
    function gate(id,label,value,predicate){
      const checks=remaining.map(b=>({id:b.id,value:value(b),pass:predicate(b)}));
      const before=remaining.map(b=>b.id);remaining=remaining.filter(predicate);
      gates.push({id,label,before,after:remaining.map(b=>b.id),checks});
    }
    gate('topic',supplied.topic,b=>b.topic,b=>b.topic===supplied.topic);
    if(rules[1].enabled)gate('pages','< '+supplied.maxPages,b=>b.pages,b=>b.pages<supplied.maxPages);
    if(rules[2].enabled)gate('stock',config.input==='stale'?'Old stock':'Live stock',observedStock,b=>observedStock(b)>0);
    const beforeSort=remaining.map(b=>b.id);remaining.sort((a,b)=>b.rating-a.rating);
    return {ranked:remaining,modelTrace:{kind:'rules',input:{...supplied,stockSource:rules[2].source},rows,rules,gates,sort:{before:beforeSort,after:remaining.map(b=>b.id)}}};
  }
  function exampleModel(supplied){
    const examples=pastExamples.map((e,index)=>{
      const topicPenalty=e.topic===supplied.topic?0:3;
      const pagePenalty=supplied.maxPages===null?0:Math.abs(e.maxPages-supplied.maxPages)/350;
      return {...e,id:'example-'+index,bookId:e.book,topicPenalty,pagePenalty,distance:topicPenalty+pagePenalty};
    });
    const match=[...examples].sort((a,b)=>a.distance-b.distance)[0];
    const ranked=[getBook(match.book),...books.filter(b=>b.id!==match.book).sort((a,b)=>b.rating-a.rating)];
    return {ranked,modelTrace:{kind:'examples',input:{...supplied},examples,matchedExampleId:match.id}};
  }
  function run(config,currentRequest=reader){
    for(const p of parts)if(!p.options.some(o=>o.id===config[p.id]))throw new Error('Choose a valid '+p.name+' card.');
    const supplied={topic:currentRequest.topic,maxPages:config.input==='topic'?null:currentRequest.maxPages,stock:config.input!=='topic'};
    const model=config.model==='examples'?exampleModel(supplied):ruleModel(config,supplied);
    const ranked=model.ranked;let reason,trace;
    if(config.model==='examples'){
      reason='A similar reader was given '+ranked[0].title+'.';
      trace='The fixed example model matches topic and page limit. It does not enforce the chosen objective or check stock. Changing the objective card alone does not rebuild this model.';
    }else if(config.objective==='rating'){
      reason='Highest-rated on this topic: '+ranked[0].rating.toFixed(1)+' / 5.';
      trace='Filter to the supplied topic, then maximise rating. This objective does not use the page limit or stock.';
    }else{
      reason=config.input==='topic'?'Highest-rated on the supplied topic. Page limit and stock missing.':config.input==='stale'?'Fits the request using the old stock list.':'Fits the request, then wins on rating.';
      trace='Explicit rule: filter by the supplied requirements, then maximise rating among the remaining books.';
    }
    const output=ranked.slice(0,config.output==='list'?2:1),top=output[0];
    const checks=[{id:'topic',label:currentRequest.topic,pass:top.topic===currentRequest.topic},{id:'length',label:'Under '+currentRequest.maxPages+' pages',pass:top.pages<currentRequest.maxPages},{id:'stock',label:'Available now',pass:top.stock>0}];
    const modelTrace={...model.modelTrace,selectedBookId:top.id,rankedIds:ranked.map(b=>b.id),outputIds:output.map(b=>b.id)};
    return {config:{...config},supplied,ranked,output,top,checks,fit:checks.every(c=>c.pass),reason,trace,modelTrace};
  }
  function record(result,decision='preview',bookId){
    const b=getBook(bookId)||result.top;
    if(decision==='undo'||decision==='decline')return {status:'none',book:null,before:b.stock,after:b.stock,by:'reader',declined:decision==='decline'};
    if((decision==='reserve'&&result.config.context==='library')||result.config.context==='service')return b.stock>0?{status:'reserved',book:b,before:b.stock,after:b.stock-1,by:decision==='reserve'?'reader':'system'}:{status:'unavailable',book:b,before:0,after:0,by:decision==='reserve'?'reader':'system'};
    return {status:result.config.context==='library'?'pending':'none',book:null,before:b.stock,after:b.stock,by:null};
  }
  root.ScenarioEngine={books,reader,parts,problems,pastExamples,run,record,getBook};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ScenarioEngine;
})(typeof globalThis!=='undefined'?globalThis:this);
