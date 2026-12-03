(function(root){
  'use strict';
  const E=root.ScenarioEngine||(typeof require==='function'?require('./scenario-engine.js'):null);
  const parts=E.parts.map(p=>p.id);
  function create(){return {stage:0,selection:{},phase:'build',runPhase:null,runToken:0,pending:null,result:null,record:null};}
  const complete=s=>parts.every(id=>s.selection[id]);
  function invalidated(s,stage=s.stage){return {...s,stage,phase:stage===parts.length?'ready':'build',runPhase:null,runToken:s.runToken+1,pending:null,result:null,record:null};}
  function choose(s,value){
    const p=E.parts[s.stage];if(!p||!p.options.some(o=>o.id===value))throw new Error('Choose an option for the current component.');
    return {...invalidated(s),selection:{...s.selection,[p.id]:value}};
  }
  function next(s){if(s.stage>=parts.length||!s.selection[parts[s.stage]])return s;return invalidated(s,s.stage+1);}
  function edit(s,id){const stage=parts.indexOf(id);if(stage<0||(!s.selection[id]&&stage>s.stage))return s;return invalidated(s,stage);}
  function back(s){return s.stage>0?invalidated(s,s.stage-1):s;}
  function begin(s){
    if(!complete(s)||s.stage!==parts.length)return s;
    return {...s,phase:'running',runPhase:'input',runToken:s.runToken+1,pending:E.run(s.selection),result:null,record:null};
  }
  function advance(s,token){
    if(s.phase!=='running'||s.runToken!==token)return s;
    if(s.runPhase==='input')return {...s,runPhase:'model'};
    if(s.runPhase==='model')return {...s,runPhase:'output',result:s.pending};
    if(s.runPhase==='output')return {...s,runPhase:'context',record:E.record(s.pending)};
    return {...s,phase:'done',runPhase:null,pending:null};
  }
  function act(s,decision){if(s.phase!=='done'||!s.result)return s;return {...s,record:E.record(s.result,decision)};}
  function cancel(s){return s.phase==='running'?invalidated(s):s;}
  root.GuidedEngine={parts,create,complete,choose,next,edit,back,begin,advance,act,cancel};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.GuidedEngine;
})(typeof globalThis!=='undefined'?globalThis:this);
