var CONFIG={
  storageKey:'contoso-foundry-ignite-2026-v1',
  title:'Contoso · What’s new in Microsoft Foundry · Ignite 2026',
  minutes:40,
  locale:'en-US',
  theme:{preset:'midnight',tokens:{'--bg':'#03042a','--bg2':'#0a0c52','--panel':'rgba(16,18,86,.62)','--panel-solid':'#10125a','--line':'rgba(150,160,255,.2)','--text':'#ffffff','--muted':'#c3c8ef','--dim':'#8a90c4','--blue':'#2f8fff','--accent':'#5fe08a','--cyan':'#3ee6d0','--violet':'#8a7dff','--pink':'#ff5fd2','--ok':'#4cd964','--warn':'#ffc83d','--bad':'#f65567','--grad-text':'linear-gradient(90deg,#ff7a8a,#4aa3ff 36%,#5fe08a 68%,#ffc83d)','--grad-ui':'linear-gradient(120deg,#f65567,#0a6bba 38%,#4aa647 72%,#bf890d)','--font':'"Segoe UI Variable Display","Segoe UI Variable","Segoe UI",system-ui,-apple-system,sans-serif'}},
  motion:{level:'full',transition:'fade',stagger:110,autoCycleMs:2200,simSecondsPerDay:0.42},
  sound:{enabled:false,volume:0.35,events:{nav:true,reveal:true,poll:true,vote:true,alert:true,decision:true},files:{}},
  links:{newTab:true,inSynthesis:true},
  // chapters: index = data-seg of the slides; a..b = planned minutes (drives the timer and the progress bar)
  segments:[{n:'Opening',a:0,b:3},{n:'What’s new',a:3,b:22},{n:'In practice',a:22,b:34},{n:'Wrap-up',a:34,b:40},{n:'Appendix',a:40,b:40}],
  segmentsDemo:[{n:'Opening',a:0,b:3},{n:'What’s new',a:3,b:22},{n:'In practice',a:22,b:34},{n:'Wrap-up',a:34,b:40},{n:'Appendix',a:40,b:40}],
  demo:{enabled:false,seconds:300,warnAt:60}
};
var CONTENT={
  links:__LINKS__,
  hook:{total:0,cols:10,categories:[]},
  poll:[],
  votes:[]
};
