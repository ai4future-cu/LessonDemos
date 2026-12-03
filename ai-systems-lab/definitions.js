(function(root){
  'use strict';
  // Verified wording from the course slides; keep examples separate from definitions.
  const definitions={
    objective:{name:'Objective',text:'A goal an AI system works towards.',sourcePage:14},
    input:{name:'Input',text:'Input is information supplied to a system.',sourcePage:15},
    model:{name:'AI model',text:'An AI model is a part of an AI system that helps work out outputs from inputs.',sourcePage:17},
    inference:{name:'Inference',text:'Inference means applying one or more AI models to inputs to generate outputs.',sourcePage:19},
    output:{name:'Output',text:'An output is a result produced by a system.',sourcePage:20},
    environment:{name:'Environment',text:'Physical or digital setting an AI system receives information from and can affect.',sourcePage:13},
    context:{name:'Context',text:'Who uses the system, how and why it is used, and who may be affected.',sourcePage:13}
  };
  root.CourseDefinitions=definitions;
  if(typeof module!=='undefined'&&module.exports)module.exports=definitions;
})(typeof globalThis!=='undefined'?globalThis:this);
