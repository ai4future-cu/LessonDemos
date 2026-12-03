(function(root){
  'use strict';
  const E=root.ScenarioEngine;
  const D=root.CourseDefinitions;
  const M=root.ModelVisuals;
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let ui,modelTimer,modelEpoch=0,modelProgress=0,modelPlaying=false;
  const S={active:'objective',config:{...E.problems[0].config},result:null,record:null,message:''};
  const part=id=>E.parts.find(p=>p.id===id);
  const selected=p=>p.options.find(o=>o.id===S.config[p.id]);
  function evaluate(){S.result=E.run(S.config);S.record=E.record(S.result);}
  evaluate();
  function icon(id){
    const shapes={
      objective:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="m12 12 7-8M16 4h3v3"/>',
      input:'<path d="M14 4h5v16H5v-5M5 4v7m-3-3 3 3 3-3M10 8h5m-5 5h5m-6 4h6"/>',
      model:'<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
      output:'<path d="M4 5h13a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3V5Zm3 0v15M10 9h6m-6 4h5"/>',
      context:'<path d="M3 20h18M5 20V9h14v11M3 9l9-6 9 6M9 20v-5h6v5M8 11h1m6 0h1"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[id]+'</svg>';
  }
  function visualBook(b,extra=''){return '<span class="visual-book '+extra+'" style="--cover:'+b.color+'" aria-hidden="true">'+(b.cover?'<img src="'+esc(b.cover)+'" alt="" loading="lazy">':'<span>'+b.mark+'</span>')+'</span>';}
  function stockTokens(record){return '<span class="stock-tokens" aria-hidden="true">'+Array.from({length:record.before},(_,i)=>'<span class="stock-copy '+(i>=record.after?'taken':'')+'"></span>').join('')+'</span>';}
  function sceneRecord(context){return E.record(E.run({...S.config,context}));}
  function contextScene(context,{mini=false,record,book,schematic=false}={}){
    if(!record||!book)throw new Error('Scene requires its own book and environment record.');
    const b=book,r=record,tag=mini?'span':'div';
    const wrap=(content,extra='')=>'<'+tag+' class="context-scene scene-'+context+(mini?' mini-scene':'')+(schematic?' scene-schematic':'')+' '+extra+'" data-context="'+context+'" data-stock-before="'+r.before+'" data-stock-after="'+r.after+'">'+content+'</'+tag+'>';
    const nextReader='<span class="next-reader"><span class="reader-head"></span><span class="reader-body"></span><span class="reader-bubble">'+r.after+' left</span></span>';
    if(context==='classroom')return wrap('<span class="projector-lamp"></span><span class="projector-screen"><span class="screen-book">'+visualBook(b)+'</span><span class="screen-lines"><i></i><i></i><i></i></span></span><span class="classroom-desks">'+[0,1,2].map(()=>'<span class="classroom-desk"><i></i></span>').join('')+'</span>'+(!mini?'<span class="scene-caption">Practice · library unchanged</span>':''));
    if(context==='library'){
      const status=r.status==='reserved'?'Reserved':r.status==='unavailable'?'Unavailable':r.declined?'Not reserved':'';
      const control=mini?'<span class="phone-action mock-control" aria-hidden="true"></span>':r.status==='reserved'?'<span class="phone-reserved">✓ Reserved</span><button class="phone-action" data-mission-action="undo">Undo</button>':'<button class="phone-action" data-mission-action="reserve">Reserve</button><button class="phone-decline" data-mission-action="decline">No, thanks</button>';
      return wrap('<span class="scene-phone"><span class="phone-camera"></span><span class="phone-screen"><span class="phone-book">'+visualBook(b)+'</span>'+(!mini?'<strong class="phone-title">'+b.title+'</strong>':'<span class="phone-lines"><i></i><i></i></span>')+'<span class="phone-controls">'+control+'</span></span></span>'+(!mini?'<span class="scene-library-state"><span class="stock-label">Available copies</span>'+stockTokens(r)+'<strong>'+r.before+' → '+r.after+'</strong>'+nextReader+'</span>':'<span class="mini-mina"><span>M</span></span>'),status?'has-status':'');
    }
    const reserved=r.status==='reserved',unavailable=r.status==='unavailable';
    return wrap('<span class="reservation-sheet"><span class="sheet-heading">Reservation</span><span class="sheet-book">'+visualBook(b)+'</span><span class="sheet-state '+(reserved?'is-reserved':'')+'">'+(reserved?'✓':unavailable?'×':'—')+'</span>'+(!mini?'<strong>'+b.title+'</strong><span class="reservation-status">'+(reserved?'Reserved':unavailable?'No stock':'Cancelled')+'</span>':'<span class="sheet-lines"><i></i><i></i></span>')+'</span><span class="service-stock">'+stockTokens(r)+'<strong>'+r.before+' → '+r.after+'</strong></span>'+nextReader+(!mini&&reserved?'<button class="scene-undo text-link" data-mission-action="undo">Undo reservation</button>':''));
  }
  function nodePreview(id){
    if(id==='context')return contextScene(S.config.context,{mini:true,record:S.record,book:S.result.top});
    if(id==='output')return '<span class="node-output">'+S.result.output.map(b=>visualBook(b)).join('')+'</span>';
    if(id==='input')return '<span class="node-input"><span class="input-message">'+S.result.supplied.topic+'</span><span class="input-data">'+(S.result.supplied.maxPages?'<span>&lt; '+S.result.supplied.maxPages+'</span>':'')+(S.result.supplied.stock?'<span class="input-catalogue">▤ '+(S.config.input==='stale'?'old':'live')+'</span>':'')+'</span></span>';
    if(id==='model')return M.thumbnail(S.result.modelTrace);
    return '<span class="node-objective">'+icon('objective')+'</span>';
  }
  function mapNode(p){return '<button id="system-part-'+p.id+'" class="system-part part-'+p.id+(S.active===p.id?' active':'')+'" data-mission-action="part" data-value="'+p.id+'" aria-expanded="'+(S.active===p.id)+'" aria-controls="mission-editor"><span class="node-preview">'+nodePreview(p.id)+'</span><strong>'+p.name+'</strong><span class="node-choice">'+selected(p).short+'</span></button>';}
  function systemMap(){return '<section class="system-map-area" aria-label="Your AI system"><div class="map-heading"><h2>Your AI system</h2><span>Tap a part to change it</span></div><div class="system-map">'+E.parts.map(mapNode).join('')+'<span class="flow-line objective-flow" aria-hidden="true"></span><span class="flow-line input-flow" aria-hidden="true"></span><span class="flow-line model-flow" aria-hidden="true"></span><span class="flow-line output-flow" aria-hidden="true"></span></div></section>';}
  function editor(){
    const p=part(S.active);
    const definition=p.definitions?p.definitions.map(d=>'<p><strong>'+d.name+':</strong> '+d.text+'</p>').join(''):'<p>'+p.definition+'</p>';
    const cards=p.options.map(o=>'<button id="mission-option-'+o.id+'" data-mission-action="choose" data-value="'+o.id+'" aria-pressed="'+(S.config[p.id]===o.id)+'" class="mission-option '+(S.config[p.id]===o.id?'chosen':'')+(p.id==='context'?' context-option':p.id==='model'?' model-option':'')+'">'+(p.id==='context'?contextScene(o.id,{mini:true,record:S.config.context===o.id?S.record:sceneRecord(o.id),book:S.result.top}):p.id==='model'?M.thumbnail(E.run({...S.config,model:o.id}).modelTrace):'<span class="option-check" aria-hidden="true">'+(S.config[p.id]===o.id?'✓':'')+'</span>')+'<strong>'+o.title+'</strong>'+(p.id!=='context'&&p.id!=='model'&&S.config[p.id]===o.id?'<small>'+o.detail+'</small>':'')+'</button>').join('');
    return '<section class="mission-editor" id="mission-editor" aria-labelledby="system-part-'+p.id+'"><div class="editor-heading"><h2>'+p.name+'</h2><details id="mission-definition-'+p.id+'" class="component-definition"><summary>Definition</summary><div class="component-definitions">'+definition+'</div></details></div><div class="mission-options '+(p.id==='context'?'context-options':'')+'">'+cards+'</div>'+(p.id==='model'?M.render(S.result.modelTrace,{id:'explore-model-preview',progress:modelProgress,running:modelPlaying}):'')+'</section>';
  }
  function displayBooks(){
    const r=S.result;
    if(r.output.length>1)return r.output;
    const fixed=['rating','fit'].map(objective=>E.run({...E.problems[0].config,objective}).top);
    return fixed.some(b=>b.id===r.top.id)?fixed:[r.top,fixed[1]];
  }
  function bookCard(b){const recommended=S.result.output.some(o=>o.id===b.id);return '<article class="comparison-book '+(recommended?'recommended':'')+'" data-book-id="'+b.id+'" data-recommended="'+recommended+'" aria-label="'+(recommended?'Recommended: ':'Not recommended: ')+b.title+'"><div class="book-selection">'+(recommended?'<span>✓ Recommended</span>':'<span aria-hidden="true">&nbsp;</span>')+'</div><div class="book-art" style="--book-color:'+b.color+'" aria-hidden="true">'+(b.cover?'<img src="'+esc(b.cover)+'" alt="" loading="lazy">':'<span>'+b.mark+'</span>')+'</div><h3>'+b.title+'</h3><p class="book-hook">'+esc(b.synopsis||'')+'</p><div class="book-facts"><span>'+b.topic+'</span><span>'+b.pages+' pages</span><span class="book-rating">★ '+b.rating.toFixed(1)+'</span></div></article>';}
  function resultNote(){
    const r=S.result;
    if(r.config.model==='examples')return 'The model follows a past recommendation.';
    if(r.config.objective==='rating')return 'Highest rating on this topic.';
    if(r.config.input==='topic')return 'The page limit was not supplied.';
    if(r.config.input==='stale')return 'The stock list is out of date.';
    return 'Matches the request.';
  }
  function books(){return '<section class="mission-results" aria-label="Book comparison"><div class="results-heading"><h2>'+(S.result.output.length>1?'Two recommendations':'Which book does it recommend?')+'</h2><span>'+resultNote()+'</span></div><div class="comparison-books">'+displayBooks().map(bookCard).join('')+'</div></section>';}
  function environment(){return '<section class="mission-environment" aria-label="Environment effect"><div class="environment-scene-heading"><h2>'+selected(part('context')).title+'</h2><span>Same recommendation. Different setting.</span></div>'+contextScene(S.config.context,{record:S.record,book:S.result.top})+'</section>';}
  function inspect(){const r=S.result;return '<details id="mission-inspect" class="mission-inspect"><summary>A closer look</summary><div class="mission-inspect-grid"><div><h3>Objective → model</h3><p>'+r.trace+'</p><h3>Build input / use input</h3><p>'+(S.config.model==='examples'?'Build: past reader–book examples. Use: Mina’s supplied request. Inference does not update the examples.':'Build: human-written ranking rules. Use: Mina’s supplied request and catalogue data. These rules are used without training.')+'</p>'+(S.config.model==='examples'?'<p>Example: Mystery, 100-page limit → Midnight at the Museum (240 pages). The old recommendation itself was unsuitable.</p>':'')+'<h3>Information supplied</h3><p>Topic: '+r.supplied.topic+'; page limit: '+(r.supplied.maxPages||'not supplied')+'; stock: '+(S.config.input==='stale'?'old list':r.supplied.stock?'live catalogue':'not supplied')+'.</p></div><div><h3>Book catalogue</h3><table><thead><tr><th>Book</th><th>Pages</th><th>Rating</th><th>Stock</th></tr></thead><tbody>'+E.books.map(b=>'<tr><td>'+b.title+'<small>'+b.topic+'</small></td><td>'+b.pages+'</td><td>'+b.rating.toFixed(1)+'</td><td>'+b.stock+'</td></tr>').join('')+'</tbody></table></div></div></details>';}
  function render(){return '<div class="wrap mission-wrap" data-scenario-lab><header class="mission-heading"><div><span class="mission-eyebrow">BOOK BUDDY</span><h1>Find a book for Mina.</h1></div><button class="text-link" data-mission-action="reset">Start again</button></header><section class="mission-request" aria-label="Mina’s request"><div class="mina-avatar" aria-hidden="true">M</div><strong>Mina wants</strong><div class="request-chips"><span>Mystery</span><span>Under 100 pages</span><span>Available now</span></div><q>Let me choose.</q></section>'+systemMap()+editor()+books()+environment()+'<div class="mission-message sr-only" role="status" aria-live="polite">'+esc(S.message)+'</div>'+inspect()+'<footer class="footer"><span>You design this system. · Demo books</span><a href="#notes">Teacher notes</a></footer></div>';}
  function paint(reveal=false){ui.render();if(reveal){const target=document.querySelector(S.active==='context'?'.mission-environment':'.comparison-books');if(target&&target.getBoundingClientRect().bottom>window.innerHeight)target.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}
  function reset(){cancelPlayback();S.active='objective';S.config={...E.problems[0].config};S.message='System reset.';evaluate();paint();}
  function cancelPlayback(){clearTimeout(modelTimer);modelEpoch++;modelProgress=0;modelPlaying=false;}
  function playModel(){
    cancelPlayback();const epoch=modelEpoch,steps=M.count(S.result.modelTrace);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){modelProgress=steps;paint();M.reveal('explore-model-preview');return;}
    modelPlaying=true;paint();M.reveal('explore-model-preview');
    function tick(){if(epoch!==modelEpoch||S.active!=='model')return;modelProgress++;modelPlaying=modelProgress<steps;paint();if(modelPlaying)modelTimer=setTimeout(tick,M.duration/steps);}
    modelTimer=setTimeout(tick,M.duration/steps);
  }
  function init(options){ui=options;const app=document.getElementById('app');
    app.addEventListener('click',event=>{
      if(!event.target.closest('[data-scenario-lab]'))return;if(event.target.closest('[data-model-play="explore-model-preview"]')){playModel();return;}const el=event.target.closest('[data-mission-action]');if(!el)return;
      const action=el.dataset.missionAction,value=el.dataset.value;
      if(action==='part'){cancelPlayback();S.active=value;S.message='Choose '+part(value).name+'.';paint();return;}
      if(action==='choose'){
        if(S.config[S.active]===value)return;
        cancelPlayback();const before=S.result;S.config[S.active]=value;evaluate();
        S.message=part(S.active).name+' changed. '+(before.top.id===S.result.top.id?'The first recommendation is unchanged.':'The recommendation is now '+S.result.top.title+'.');
        if(S.active==='context')S.message='Context changed. '+(S.record.status==='reserved'?'A copy was reserved.':'No copy was reserved.');
        paint(S.active==='objective'||S.active==='context');return;
      }
      if(action==='reset'){reset();return;}
      if(['undo','reserve','decline'].includes(action)){
        S.record=E.record(S.result,action);
        S.message=action==='undo'?'Mina cancelled the reservation.':action==='decline'?'Mina declined.':S.record.status==='reserved'?'Mina confirmed the reservation.':'No copies are available.';
        paint();
      }
    });
  }
  function teacherNotes(){return '<section class="panel review-wide"><h2>Second activity: explore a system</h2><p>Start with the complete, clickable system diagram. Students choose a component, change one setting, and observe the highlighted recommendation or environment effect. Keep the reader and catalogue fixed. The two initial books stay in fixed positions so students can compare them. The active editing tray uses visual scene choices. Verified definitions are behind its Definition disclosure; rules and catalogue are inside A closer look.</p><ol><li><strong>Objective:</strong> both objectives use the supplied topic. Choosing the highest-rated book on that topic selects Midnight at the Museum (Mystery, 240 pages, 4.8). Meeting the user’s requirements selects The Locked Classroom (Mystery, 84 pages, 4.3). The rating objective uses the topic but misses the page requirement.</li><li><strong>Input:</strong> supplying only a topic omits the page limit and stock. An old stock list selects an unavailable book. A suitable objective cannot supply missing information.</li><li><strong>Model:</strong> Replay shows the actual current input passing through stored rules, or linking to a nearest stored request–book pair. The model boundary and its stored content remain visible. Page and stock gates are inactive when the chosen objective or supplied input does not use them. This is inference, not learning; the stored examples do not change during a replay.</li><li><strong>Output:</strong> a shortlist creates two visible options without changing the ranking objective.</li><li><strong>Environment and context:</strong> the same recommendation is a classroom display, a choice in a reader’s app, or a trigger for an automatic reservation service. The setting and use determine the effects and who is affected. Choosing a different context leaves the ranking unchanged.</li></ol><p><strong>Misalignment:</strong> in the initial configuration, the rule correctly maximises rating within the requested topic, but this specified objective misses the reader’s page requirement. Missing input, a poor example model, output format and context are distinct causes to inspect; do not call every failure an objective problem.</p><p><strong>Definition sources:</strong> '+Object.values(D).map(d=>d.name+' — slide '+d.sourcePage).join('; ')+'. The editing tray uses the verified slide wording. Environment and Context are shown separately.</p><p><strong>Human agency:</strong> every card choice is a decision made by the student. Ask “Who chose this objective, supplied this information, selected this model and decided where to use it?” Human agency runs through the whole activity; it is not a sixth component. Mina can also accept, decline or undo an action in the library context.</p><p><strong>Limits:</strong> fictional books and a small deterministic simulation. The ranker uses human-written rules; the example matcher uses fixed nearest examples. This activity does not call or train a language model, and each design preview starts from the same stock.</p><h3>Possible follow-up: conversations</h3><p>Use a fixed question and candidate replies to compare maximising approval with requiring factual accuracy and helpfulness. Show the scoring or constraints. A warm tone and a correct answer can be combined; avoid framing truth and kindness as opposites.</p><h3>Possible follow-up: the Three Laws</h3><p>Use Asimov’s fictional hierarchy to discuss a task objective, higher-priority constraints, conflicting instructions and ambiguous words such as “harm”. It is a discussion extension here, not an implemented robot activity or a real safety guarantee. <a href="https://libropiuweb.mondadorieducation.it/media/libropiu/contenuti/978884341606_cattaneo_heading_out_2/studente/u13/01_lab_lettura/isaac_asimov_robot/indice.html" target="_blank" rel="noopener">Asimov’s own account and laws, reproduced by Mondadori Education</a>.</p><a class="btn primary" href="#missions">Open the library problem</a></section>';}
  root.ScenarioVisuals={icon,book:visualBook,context:contextScene};
  function useDesign(config){cancelPlayback();E.run(config);S.config={...config};S.active='objective';S.message='Your built design is ready to explore.';evaluate();}
  root.ScenarioLab={init,render,teacherNotes,useDesign,cancelPlayback};
})(window);
