"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const review = JSON.parse($("data").textContent);
  const {version, token, questions, sources} = review;
  const pairs = review.pairs.map(row => row.map(i => sources[i]));
  const labels = ["left","right","tie","skip"];
  const names = ["First","Second","Tie","Skip"];
  const stage = $("spread"), seek = $("timeline"), dialog = $("sheet");
  const canvases = [$("first"),$("second")];
  const options = Array.from(document.querySelectorAll("[data-side]"));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width:760px)");
  const pad = n => String(n).padStart(2,"0");
  const clock = t => pad(Math.floor(t/1000))+"."+pad(Math.floor(t/10)%100);
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
  const storageKey = "wet_pixels.review."+token;
  let answers = questions.map(() => ({choice:null,note:""}));
  let index = 0, current, running = false, previousTime = null, resume = false;
  let rate = 1, frameRequest = null, zoom = 0, matte = 0, drag = null, pan = [0,0];
  const backgrounds = ["#151a27","#789191","#eee4cf","#090a0d"];

  // Find the last change at or before t. Hold the final cel of a shorter
  // performance until both performances return to the start.
  function at(starts,t) {
    let a=0, b=starts.length;
    while(a+1<b) {
      const m=(a+b)>>1;
      if(starts[m]>t) b=m;
      else a=m;
    }
    return a;
  }

  class Track {
    constructor(take) {
      Object.assign(this,take);
      this.loaded = new Map();
    }
    async page(i) {
      if(!this.loaded.has(i)) {
        const image = new Image();
        image.src = this.pages[i];
        this.loaded.set(i,image.decode().then(() => image));
      }
      return this.loaded.get(i);
    }
    async prepare(t) {
      const f=at(this.starts,t), i=Math.floor(f/this.capacity);
      const n=f%this.capacity;
      const image=await this.page(i);
      for(const k of this.loaded.keys()) if(Math.abs(k-i)>1) this.loaded.delete(k);
      if(running && i+1<this.pages.length) this.page(i+1).catch(()=>{});
      return {image, x:n%this.cols*this.w, y:Math.floor(n/this.cols)*this.h};
    }
  }

  class Pair {
    constructor(pair) {
      this.tracks = pair.map(t => new Track(t));
      this.duration = Math.max(1,...pair.map(t=>t.starts.length===1 ? 0 : t.ms));
      this.changes = [...new Set(pair.flatMap(t=>t.starts))].sort((a,b)=>a-b);
      this.position = -1;
      this.time = 0;
      this.wanted = 0;
      this.busy = false;
      this.still = this.changes.length===1;
    }
    set(t) {
      this.time = (t+this.duration)%this.duration;
      this.wanted = at(this.changes,this.time);
      if(this.wanted===this.position) this.sync();
      else if(!this.busy) this.render();
    }
    sync() {
      const ms=this.wanted===this.position ? Math.floor(this.time) : this.changes[this.position];
      seek.value=ms;
      seek.style.setProperty("--pct",100*ms/seek.max+"%");
      seek.setAttribute("aria-valuetext",ms+" milliseconds");
      $("elapsed").textContent=clock(ms);
    }
    async render() {
      this.busy = true;
      try {
        while(this.position!==this.wanted && current===this) {
          const next=this.wanted, ms=this.changes[next];
          const prepared=await Promise.all(this.tracks.map(t=>t.prepare(ms)));
          if(current!==this) return;
          if(next!==this.wanted && !running) continue;
          // Paint both or neither on each turn. The two performances cannot
          // slip a frame apart when one takes longer to decode.
          prepared.forEach(({image,x,y},i) => {
            const canvas=canvases[i], ctx=canvas.getContext("2d");
            const w=canvas.width, h=canvas.height;
            ctx.clearRect(0,0,w,h);
            ctx.drawImage(image,x,y,w,h,0,0,w,h);
          });
          this.position=next;
          this.sync();
          stage.removeAttribute("aria-busy");
        }
      } catch {
        if(current!==this) return;
        play(false);
        $("error").textContent="The browser could not decode this pair. Try opening the file in another browser.";
        $("error").hidden=false;
      } finally {
        this.busy=false;
      }
    }
  }

  function tick(now) {
    frameRequest=null;
    if(!running || document.hidden) return;
    if(previousTime!==null) current.set(current.time+(now-previousTime)*rate);
    previousTime=now;
    frameRequest=requestAnimationFrame(tick);
  }
  function play(run) {
    running=run && !current.still;
    previousTime=null;
    const label=running?"Pause":"Play";
    $("toggle").title=label+" (Space)";
    $("toggle").setAttribute("aria-label",label);
    $("toggle").querySelector("use").setAttribute("href",running ? "#pause" : "#play");
    if(frameRequest!==null) cancelAnimationFrame(frameRequest);
    frameRequest=running && !document.hidden ? requestAnimationFrame(tick) : null;
  }
  function step(pos) {
    play(false);
    const times=current.changes;
    current.set(times[(pos+times.length)%times.length]);
  }
  function layout() {
    const w=Math.max(...canvases.map(c=>c.width)), h=Math.max(...canvases.map(c=>c.height));
    const stacked=narrow.matches && w/h>1.18;
    stage.classList.toggle("stack",stacked);
    stage.style.setProperty("--ratio", Math.min(2.4,Math.max(.70,w/h)));
    stage.style.setProperty("--limit",stacked ? "min(30svh,260px)" : "min(48svh,476px)");
    const boxes=canvases.map(c=>c.parentNode);
    const vw=Math.min(...boxes.map(b=>b.clientWidth)), vh=boxes[0].clientHeight;
    if(!vw || !vh) return;
    // Never introduce unequal pixel widths on a greatly magnified sprite.
    const fit=Math.min(vw/w,vh/h);
    const scale=zoom || (fit>=4 || Math.floor(fit)>=.90*fit ? Math.floor(fit) : fit);
    const dx=Math.max(0,(w*scale-vw)/2), dy=Math.max(0,(h*scale-vh)/2);
    pan=[clamp(pan[0],-dx,dx),clamp(pan[1],-dy,dy)];
    const panning=dx>.5 || dy>.5;
    stage.classList.toggle("zoom",panning);
    $("hint").textContent=panning
      ?"Drag or use Shift + arrows to pan both drawings. Press Z to change scale."
      :"Use 1–4 to choose, Enter to move on, or "+(current.still?"Z to zoom.":"Space to pause.");
    canvases.forEach((canvas,i) => {
      const width=Math.round(canvas.width*scale),height=Math.round(canvas.height*scale);
      Object.assign(canvas.style,{
        width:width+"px",height:height+"px",
        left:Math.round((boxes[i].clientWidth-width)/2+pan[0])+"px",
        top:Math.round((vh-height)/2+pan[1])+"px"
      });
    });
    $("size").textContent=zoom?zoom+"×":"Fit";
    $("size").setAttribute("aria-label","Zoom both drawings. Current "+$("size").textContent);
  }
  function magnify() {
    zoom=({0:1,1:2,2:4,4:8,8:0})[zoom];
    pan=[0,0];
    layout();
  }
  function resizeNote() {
    $("note").style.height="auto";
    $("note").style.height=Math.max(44,$("note").scrollHeight)+"px";
  }
  function mark() {
    const choice=answers[index].choice;
    for(const button of options) button.setAttribute("aria-pressed",String(choice===button.dataset.side));
    $("next").disabled=!choice;
    const last=index===pairs.length-1;
    $("next").querySelector("span").textContent=last?"Finish":"Next";
    $("back").disabled=index===0;
    for(let i=0;i<answers.length;i++) $("progress").children[i].classList.toggle("done",!!answers[i].choice);
  }
  function present(i) {
    index=i;
    current=new Pair(pairs[i]);
    stage.setAttribute("aria-busy","true");
    $("question").textContent=questions[i] || "Which version would you keep?";
    $("counter").textContent=pad(i+1)+" / "+pad(pairs.length);
    $("counter").setAttribute("aria-label","Pair "+(i+1)+" of "+pairs.length);
    $("note").value=answers[i].note;
    $("error").hidden=true;
    $("length").textContent=clock(current.duration);
    $("elapsed").textContent="00.00";
    $("transport").classList.toggle("still",current.still);
    $("static").hidden=!current.still;
    seek.max=Math.max(1,current.duration-1);
    seek.value=0;
    seek.style.setProperty("--pct","0%");
    zoom=0;
    pan=[0,0];
    current.tracks.forEach((take,i)=>{
      canvases[i].width=take.w;
      canvases[i].height=take.h;
    });
    mark();layout();resizeNote();current.set(0);play(!motion.matches);
  }
  function snapshot() {
    return {version,token,answers};
  }
  function recover(state) {
    if(state?.version!==version || state.token!==token ||
       !Array.isArray(state.answers) || state.answers.length!==pairs.length) {
      throw new Error("Open a file saved from this exact review.");
    }
    return state.answers.map(a=>{
      if(!a || (a.choice!==null && !labels.includes(a.choice)) ||
          (a.note!==undefined && typeof a.note!=="string")) throw new Error("One or more answers are unreadable.");
      return {choice:a.choice,note:a.note??""};
    });
  }
  function remember() {
    try {sessionStorage.setItem(storageKey,JSON.stringify(snapshot()));} catch {}
  }
  function choose(side) {
    answers[index].choice=side;
    $("saved").textContent=names[labels.indexOf(side)]+" selected for pair "+(index+1);
    mark();remember();
  }
  function move(i) {
    if(i===pairs.length) return openSheet();
    if(i<0 || i>=pairs.length) return;
    present(i);
    $("question").focus({preventScroll:true});
    if(document.querySelector("header").getBoundingClientRect().bottom<0) window.scrollTo(0,0);
  }
  function sheet() {
    const count=answers.filter(a=>a.choice).length;
    const complete=count===answers.length;
    $("status").textContent=count+" of "+answers.length+" answered. "+
      (complete?"Select a pair to revisit your choice.":"Save a draft or choose an unfinished pair.");
    $("download").textContent=complete?"Save answers":"Save draft";
    $("jump").replaceChildren();
    answers.forEach((a,i)=>{
      const button=document.createElement("button");
      button.textContent=pad(i+1);
      const note=a.choice?names[labels.indexOf(a.choice)]:"Unanswered";
      button.title=note;
      button.setAttribute("aria-label","Pair "+(i+1)+", "+note);
      button.classList.toggle("active",i===index);
      button.classList.toggle("done",!!a.choice);
      button.onclick=()=>{resume=false;dialog.close();move(i);};
      $("jump").append(button);
    });
    $("json").value=JSON.stringify(snapshot(),null,2);
  }
  function openSheet() {
    resume=running;
    play(false);
    $("notice").textContent="";
    $("fallback").open=false;
    sheet();
    dialog.showModal();
  }
  function save() {
    const out=new Blob([$("json").value+"\n"],{type:"application/json"});
    const link=document.createElement("a");
    const kind=answers.every(a=>a.choice)?"answers":"draft";
    link.download="review-"+token+"-"+kind+".json";
    link.href=URL.createObjectURL(out);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    $("notice").textContent="If the download didn’t start, use Copy as text.";
  }
  async function restore() {
    const file=$("upload").files[0];
    if(!file) return;
    $("upload").value="";
    try {
      const next=recover(JSON.parse(await file.text()));
      if(!dialog.open) return;
      if(answers.some(a=>a.choice || a.note) && !confirm("Replace the current answers with this file?")) return;
      answers=next;
      const i=answers.findIndex(a=>!a.choice);
      remember();
      resume=false;
      dialog.close();
      move(i<0 ? 0 : i);
    } catch (e) {
      $("notice").textContent=e instanceof SyntaxError ? "Open a valid JSON answers file." : e.message;
    }
  }

  for(const _ of questions) $("progress").append(document.createElement("i"));
  for(const button of options) {
    button.addEventListener("click",event=>{
      if(event.detail && suppress && button.classList.contains("pane")) return;
      choose(button.dataset.side);
      if(event.detail) $("question").focus({preventScroll:true});
    });
  }
  let suppress=false;
  stage.addEventListener("pointerdown",e=>{
    suppress=false;
    if(!stage.classList.contains("zoom") || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:pan};
    e.target.closest(".pane")?.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove",e=>{
    if(!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!suppress && Math.abs(dx)+Math.abs(dy)<5) return;
    suppress=true;
    stage.classList.add("dragging");
    pan=[drag.start[0]+dx,drag.start[1]+dy];
    layout();
  });
  function drop() {drag=null;stage.classList.remove("dragging");}
  stage.addEventListener("pointerup",drop);
  stage.addEventListener("pointercancel",drop);
  $("note").oninput=()=>{answers[index].note=$("note").value;resizeNote();remember();};
  $("back").onclick=()=>move(index-1);
  $("next").onclick=()=>move(index+1);
  $("answers").onclick=openSheet;
  $("close").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>{if(resume) play(true);});
  $("download").onclick=save;
  $("select").onclick=()=>{$("json").focus();$("json").select();};
  $("restore").onclick=()=>$("upload").click();
  $("upload").onchange=restore;
  $("prev").onclick=()=>step(current.wanted-1);
  $("forward").onclick=()=>step(current.wanted+1);
  $("toggle").onclick=()=>play(!running);
  $("size").onclick=magnify;
  $("speed").onclick=()=>{
    rate=rate===2 ? .25 : rate*2;
    $("speed").textContent=rate+"×";
  };
  $("background").onclick=()=>{
    matte=(matte+1)%backgrounds.length;
    stage.style.setProperty("--matte",backgrounds[matte]);
  };
  seek.oninput=()=>{play(false);current.set(Number(seek.value));};
  document.addEventListener("keydown",event=>{
    if(dialog.open || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if(event.target===$("note")) {
      if(event.key==="Escape") $("note").blur();
      return;
    }
    const directions={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
    if(event.shiftKey && stage.classList.contains("zoom") && Object.hasOwn(directions,event.key)) {
      const [x,y]=directions[event.key];
      pan=[pan[0]+x*zoom*8,pan[1]+y*zoom*8];
      layout();
    } else if(event.key>="1" && event.key<="4" && event.key.length===1) {
      choose(labels[Number(event.key)-1]);
      $("question").focus({preventScroll:true});
    } else if(event.key==="ArrowLeft") step(current.wanted-1);
    else if(event.key==="ArrowRight") step(current.wanted+1);
    else if(event.key.toLowerCase()==="z") magnify();
    else if(event.key==="Enter" && !event.target.closest("button")) {
      if(!event.repeat && answers[index].choice) move(index+1);
    } else if(event.key===" " && !event.target.closest("button")) {
      if(!event.repeat) play(!running);
    } else return;
    event.preventDefault();
  });
  document.addEventListener("visibilitychange",()=>play(running));
  motion.addEventListener("change",()=>{if(motion.matches)play(false);});
  new ResizeObserver(layout).observe(stage);
  window.addEventListener("resize",()=>{layout();resizeNote();});
  try {
    const stored=sessionStorage.getItem(storageKey);
    if(stored) answers=recover(JSON.parse(stored));
  } catch {}
  present(Math.max(0,answers.findIndex(a=>!a.choice)));
})();
