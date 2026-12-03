(function(root){
  'use strict';
  const D=root.CourseDefinitions||(typeof require==='function'?require('./definitions.js'):null);
  const slots=[
    {id:'objective',name:'Objective',definition:D.objective.text},
    {id:'data',name:'Build input',definition:D.input.text},
    {id:'model',name:'AI model',definition:D.model.text},
    {id:'output',name:'Output',definition:D.output.text},
    {id:'environment',name:'Environment and context',definition:D.environment.text,contextDefinition:D.context.text}
  ];
  const cards={
    objective:[
      {id:'identify-animals',title:'Identify cats and dogs',symbol:'◉',task:'animals',kind:'classification',targets:['Cat','Dog'],criterion:'log-loss',detail:'Target categories: Cat / Dog',supply:'Training criterion: make the correct animal label more likely.',code:'targets = [Cat, Dog]; minimise label error',badge:'Explicit training objective'},
      {id:'classify-feedback',title:'Classify school feedback',symbol:'Aa',task:'feedback',kind:'classification',targets:['Negative','Positive'],criterion:'log-loss',detail:'Target categories: Positive / Negative',supply:'Training criterion: make the correct feedback label more likely.',code:'targets = [Negative, Positive]; minimise label error',badge:'Explicit training objective'},
      {id:'continue-conversation',title:'Continue a conversation',symbol:'◌',task:'conversation',kind:'rules',detail:'Produce a reply that invites another turn.',supply:'Supply response rules. The wider conversational purpose is reflected in their templates.',code:'apply reply rules; invite another turn',badge:'Purpose reflected in rules'}
    ],
    data:[
      {id:'animal-examples',title:'Labelled animal pictures',symbol:'▧',task:'animals',modality:'image',kind:'labelled',detail:'16 examples with Cat / Dog labels',supply:'Picture features paired with the correct category.'},
      {id:'feedback-examples',title:'Labelled feedback messages',symbol:'Aa',task:'feedback',modality:'text',kind:'labelled',detail:'16 messages with Positive / Negative labels',supply:'Words paired with the correct feedback category.'},
      {id:'reply-rules',title:'IF–THEN reply rules',symbol:'⌘',task:'conversation',modality:'text',kind:'rules',detail:'I like [topic] → What do you like about [topic]?',supply:'Human-written patterns and reply templates. No training labels are needed.'},
      {id:'unlabelled-pictures',title:'Pictures without labels',symbol:'▧',task:'animals',modality:'image',kind:'unlabelled',detail:'Animal pictures, with no Cat / Dog targets',supply:'These pictures have features but no category labels.'}
    ],
    model:[
      {id:'image-classifier',title:'Trainable image classifier',symbol:'◉',task:'animals',modality:'image',kind:'classification',detail:'Picture features → a category label',supply:'Build a classifier from labelled picture features.'},
      {id:'text-classifier',title:'Trainable text classifier',symbol:'Aa',task:'feedback',modality:'text',kind:'classification',detail:'Words → a category label',supply:'Build a vocabulary and learn a classifier from labelled messages.'},
      {id:'reply-model',title:'Rule-based reply model',symbol:'⌘',task:'conversation',modality:'text',kind:'rules',detail:'Text → a reply from rules',supply:'Compile the supplied rules. This model is built without training from labelled examples.'}
    ],
    output:[
      {id:'animal-label',title:'A Cat / Dog label',symbol:'▱',task:'animals',kind:'animal-label',detail:'A prediction of the pictured animal’s category.'},
      {id:'feedback-label',title:'A Positive / Negative label',symbol:'▱',task:'feedback',kind:'feedback-label',detail:'A prediction of the feedback category.'},
      {id:'text-reply',title:'A reply in text',symbol:'≋',task:'conversation',kind:'text-reply',detail:'Content to show in a conversation.'},
      {id:'board-move',title:'A move on a board',symbol:'▦',task:'game',kind:'move',detail:'A selected position for a game-playing system.'}
    ],
    action:[
      {id:'display-only',title:'Show the result only',symbol:'◉',detail:'A person reads it. The connected app is not updated.'},
      {id:'ask-first',title:'Ask before applying',symbol:'☝',detail:'A person can apply the result or leave the app unchanged.'},
      {id:'automatic',title:'Apply automatically',symbol:'⚙',detail:'The app updates after inference. A person can undo it.'}
    ],
    environment:[
      {id:'photo-album',defaultAction:'ask-first',title:'Animal photo album',symbol:'▧',accepts:'animal-label',detail:'Use labels to organise a digital album.',badge:'Virtual environment'},
      {id:'feedback-dashboard',defaultAction:'automatic',title:'School feedback dashboard',symbol:'▥',accepts:'feedback-label',detail:'Add labelled messages to a digital dashboard.',badge:'Virtual environment'},
      {id:'conversation-window',defaultAction:'display-only',title:'Conversation window',symbol:'≋',accepts:'text-reply',detail:'Add the input and reply to a digital conversation.',badge:'Virtual environment'},
      {id:'robot-arm',defaultAction:'automatic',title:'A robot arm',symbol:'⚙',accepts:'motor-command',detail:'Needs movement commands and a control interface.',badge:'Physical environment'}
    ]
  };
  const imageExamples=[
    [.92,.12,.95,0],[.85,.18,.92,0],[.15,.18,.96,0],[.22,.22,.85,0],
    [.90,.25,.88,0],[.75,.15,1,0],[.25,.27,.90,0],[.82,.20,.93,0],
    [.10,.90,.08,1],[.88,.78,.12,1],[.85,.82,.06,1],[.16,.85,.12,1],
    [.74,.73,.15,1],[.22,.79,.05,1],[.94,.70,.09,1],[.17,.95,.10,1]
  ];
  const textExamples=[
    ['I loved the science activity',1],['The club was great and fun',1],['I enjoyed this lesson',1],['The activity was good',1],
    ['I like the helpful feedback',1],['The project was interesting',1],['I love this wonderful club',1],['It was enjoyable and useful',1],
    ['I hated the boring activity',0],['The lesson was bad',0],['I disliked the club',0],['The activity was awful',0],
    ['The instructions were confusing',0],['I hate this terrible project',0],['It was boring and unhelpful',0],['The club was disappointing',0]
  ];
  const replyRules=[
    {pattern:'I like [topic]',prefix:'I like ',slot:'topic',template:'What do you like about {topic}?'},
    {pattern:'I play [game]',prefix:'I play ',slot:'game',template:'How often do you play {game}?'}
  ];
  const inputs=[
    {id:'new-picture',name:'A new animal picture',type:'image',detail:'Snow',picture:{id:'snow',name:'Snow',kind:'husky',features:[.90,.75,.10]}},
    {id:'new-feedback',name:'A new feedback message',type:'text',text:'I enjoyed the useful science club.'},
    {id:'new-chat',name:'A new chat message',type:'text',text:'I like chess.'}
  ];
  const pictures=[inputs[0].picture,{id:'mimi',name:'Mimi',kind:'cat',features:[.95,.15,1]},{id:'bean',name:'Bean',kind:'fold',features:[.10,.20,1]},{id:'jet',name:'Jet',kind:'husky',features:[.92,.72,.08]}];
  const get=(slot,id)=>cards[slot]?.find(c=>c.id===id)||null;
  function validate(selection){
    const issues=[];for(const slot of slots)if(!get(slot.id,selection[slot.id]))issues.push({slot:slot.id,message:'Choose a card for '+slot.name+'.'});
    if(issues.length)return issues;
    const goal=get('objective',selection.objective),data=get('data',selection.data),model=get('model',selection.model),output=get('output',selection.output),environment=get('environment',selection.environment);
    if(data.modality!==model.modality)issues.push({slot:'model',message:data.title+' supply '+data.modality+' information. '+model.title+' needs '+model.modality+' input.'});
    else if(model.kind==='classification'&&data.kind!=='labelled')issues.push({slot:'data',message:model.title+' is a supervised classifier. It needs examples with target labels; '+data.title.toLowerCase()+' do not supply those labels.'});
    else if(model.kind==='rules'&&data.kind!=='rules')issues.push({slot:'data',message:'The reply model needs IF–THEN patterns and reply templates, not classification examples.'});
    else if(data.task!==model.task)issues.push({slot:'data',message:'The supplied examples do not contain the target categories needed by this model.'});
    if(goal.task!==model.task)issues.push({slot:'model',message:model.title+' does not perform the selected objective. Check its task as well as the kind of input it accepts.'});
    if(output.task!==goal.task)issues.push({slot:'output',message:output.title+' does not provide the result needed for “'+goal.title+'”.'});
    if(environment.accepts!==output.kind)issues.push({slot:'environment',message:environment.id==='robot-arm'?'A category or text reply is not a movement command. A robot also needs a suitable controller and action interface.':environment.title+' cannot use this output in the selected way. Check what information the app needs.'});
    return issues;
  }
  const tokens=text=>String(text).toLowerCase().match(/[a-z]+/g)||[];
  const sigmoid=x=>1/(1+Math.exp(-Math.max(-35,Math.min(35,x))));
  const probability=(model,x)=>sigmoid(model.bias+model.weights.reduce((s,w,i)=>s+w*x[i],0));
  const loss=(model,rows)=>-rows.reduce((sum,row)=>{const p=Math.max(1e-9,Math.min(1-1e-9,probability(model,row.x)));return sum+row.y*Math.log(p)+(1-row.y)*Math.log(1-p);},0)/rows.length;
  function train(rows,features,criterion){
    if(criterion!=='log-loss')throw new Error('Unsupported training criterion.');
    const model={weights:Array(features).fill(0),bias:0};const before=loss(model,rows);
    for(let iteration=0;iteration<600;iteration++){
      const gradient=Array(features).fill(0);let biasGradient=0;
      for(const row of rows){const error=probability(model,row.x)-row.y;biasGradient+=error;row.x.forEach((v,i)=>gradient[i]+=error*v);}
      model.weights=model.weights.map((w,i)=>w-.6*(gradient[i]/rows.length+.001*w));model.bias-=.6*biasGradient/rows.length;
    }
    return {...model,criterion,initialLoss:before,finalLoss:loss(model,rows),iterations:600};
  }
  function build(selection){
    const issues=validate(selection);if(issues.length)return {ok:false,issues};
    const goal=get('objective',selection.objective),source=get('data',selection.data),blueprint=get('model',selection.model);let model;
    if(goal.task==='animals')model={...train(imageExamples.map(row=>({x:row.slice(0,3),y:row[3]})),3,goal.criterion),type:'image',task:'animals',labels:[...goal.targets],trainingCount:imageExamples.length};
    else if(goal.task==='feedback'){
      const ignored=new Set(['i','the','a','this','was','and','it','were']);
      const vocabulary=[...new Set(textExamples.flatMap(([text])=>tokens(text)).filter(t=>!ignored.has(t)))].sort();
      const rows=textExamples.map(([text,y])=>{const words=new Set(tokens(text));return {x:vocabulary.map(w=>words.has(w)?1:0),y};});
      model={...train(rows,vocabulary.length,goal.criterion),type:'text',task:'feedback',vocabulary,labels:[...goal.targets],trainingCount:rows.length};
    }else model={type:'rules',task:'conversation',rules:JSON.parse(JSON.stringify(replyRules)),fallback:'Tell me more.',trainingCount:0};
    return {ok:true,selection:{...selection,action:get('environment',selection.environment).defaultAction},model,objective:{title:goal.title,criterion:goal.supply},buildInput:source.title,blueprint:blueprint.title};
  }
  function infer(built,input){
    if(!built?.ok)return {ok:false,error:'Build a connected system before running an input.'};
    const model=built.model,needs=model.type==='image'?'image':'text';
    if(input?.type!==needs)return {ok:false,error:'This built model expects '+(needs==='image'?'picture features':'text')+'. This input supplies '+(input?.type==='image'?'picture features':'text')+'. Choose a suitable use-phase input or rebuild the system.'};
    if(model.type==='rules'){
      const text=String(input.text||'').trim();if(!text)return {ok:false,error:'Enter a message to use as input.'};
      for(const rule of model.rules){if(text.toLowerCase().startsWith(rule.prefix.toLowerCase())){const capture=text.slice(rule.prefix.length).replace(/[.!?]+$/,'').trim();if(capture)return {ok:true,value:rule.template.replace('{'+rule.slot+'}',capture),kind:'text-reply',evidence:'Matched '+rule.pattern+'; '+rule.slot+' = '+capture,source:input.name||'A new message'};}}
      return {ok:true,value:model.fallback,kind:'text-reply',evidence:'No specific rule matched. The model used its general reply.',source:input.name||'A new message'};
    }
    let x,evidence;
    if(model.type==='image'){x=input.features;evidence='Used the supplied ears, muzzle and whisker features.';if(!Array.isArray(x)||x.length!==3||x.some(v=>!Number.isFinite(v)))return {ok:false,error:'The picture needs three supplied features for this teaching model.'};}
    else{const words=new Set(tokens(input.text));const known=model.vocabulary.filter(w=>words.has(w));if(!known.length)return {ok:false,error:'This small model has not learned any of these words. Try another message or use a model built from more examples.'};x=model.vocabulary.map(w=>words.has(w)?1:0);evidence='Recognised words from the model vocabulary: '+known.join(', ')+'.';}
    const p=probability(model,x);return {ok:true,value:model.labels[p>=.5?1:0],kind:model.task==='animals'?'animal-label':'feedback-label',evidence,source:input.name||input.text,probability:p};
  }
  const api={slots,cards,get,validate,build,infer,inputs,pictures,imageExamples,textExamples,replyRules};root.SystemBuilderEngine=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
