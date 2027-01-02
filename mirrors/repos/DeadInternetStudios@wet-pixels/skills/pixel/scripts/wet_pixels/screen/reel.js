"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const el = (name, text) => {
    const node = document.createElement(name);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const {items, instructions} = JSON.parse($("data").textContent);
  const player = $("player"), stage = $("stage"), canvas = $("screen");
  const ctx = canvas.getContext("2d"), slider = $("timeline"), dialog = $("modal");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pad = x => String(x).padStart(2, "0");
  const fmt = t => pad(Math.floor(t/1000))+"."+pad(Math.floor(t%1000/10));
  const mod = (x, n) => (x % n + n) % n;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(x, lo));
  let which = -1, item, source, tick = 0, rate = 1;
  let playing = false, previousTime = 0, request = null, resume = false;
  let view = 0, shift = [0,0], drag = null;

  // Decode only the original WebP update rectangles near the playhead.
  // Never retain an entire large animation as expanded RGBA canvases.
  class Film {
    constructor(position, entry) {
      this.entry = entry;
      const str = atob($("film-"+position).textContent);
      const bytes = new Uint8Array(str.length);
      for (let i=0; i<str.length; i++) bytes[i] = str.charCodeAt(i);
      this.blob = new Blob([bytes], {type:"image/webp"});
      this.parts = entry.frames;
      this.loaded = new Map();
      this.current = this.want = -1;
      this.pending = null;
    }
    at(ms) {
      let left = 0, right = this.parts.length;
      while (left+1 < right) {
        const mid = (left+right)>>1;
        if (this.parts[mid][0] <= ms) left = mid;
        else right = mid;
      }
      return left;
    }
    decode(i) {
      if (this.loaded.has(i)) return this.loaded.get(i);
      const [,start,end] = this.parts[i];
      const header = new Uint8Array([82,73,70,70,0,0,0,0,87,69,66,80]);
      new DataView(header.buffer).setUint32(4,end-start+4,true);
      const url = URL.createObjectURL(new Blob([header,this.blob.slice(start,end)],{type:"image/webp"}));
      const im = new Image();
      const ready = new Promise((resolve,reject) => {
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error("Cannot decode WebP frame "+i));
        im.src = url;
      }).finally(() => URL.revokeObjectURL(url));
      this.loaded.set(i,ready);
      return ready;
    }
    async draw() {
      while (this.want !== this.current && source === this) {
        const goal = this.want;
        let from = goal;
        while (from && !this.parts[from][6] && from !== this.current+1) from--;
        const tiles = [];
        for (let i=from; i<=goal; i++) tiles.push(this.decode(i));
        const images = await Promise.all(tiles);
        if (source !== this) return;
        // A rapid backwards seek may supersede this request during decode.
        if (goal !== this.want && (this.want < goal || this.want-goal > 4)) {
          this.trim(this.want);
          continue;
        }
        for (let n=0; n<images.length; n++) {
          const [, , , x,y,flags] = this.parts[from+n], im = images[n];
          if (flags === 2 || from+n === 0) ctx.clearRect(x,y,im.width,im.height);
          ctx.drawImage(im,x,y);
        }
        this.current = goal;
        this.trim(goal);
        if (playing) {
          for (let j=1; j<=3; j++) this.decode((goal+j)%this.parts.length).catch(() => {});
        }
      }
    }
    trim(i) {
      for (const n of this.loaded.keys()) {
        if (n < i-18 || n > i+6) this.loaded.delete(n);
      }
    }
    seek(i) {
      this.want = i;
      if (this.current !== i && !this.pending) {
        this.pending = this.draw().catch(err => {
          if (source === this) {
            play(false);
            $("error").textContent = err.message+". Open the original with Loop.";
            $("error").hidden = false;
          }
        }).finally(() => { this.pending = null; });
      }
      return this.pending;
    }
  }

  function clock(ms) {
    tick = mod(ms,item.ms);
    const i = source.at(tick);
    const time = item.cadence ? Math.floor(tick/item.cadence)*item.cadence : item.frames[i][0];
    const label = fmt(time);
    $("elapsed").textContent = label;
    const position = item.cadence ? Math.floor(time/item.cadence) : i;
    slider.value = position;
    slider.style.setProperty("--pct",100*position/Math.max(1,Number(slider.max))+"%");
    slider.setAttribute("aria-valuetext",time+" milliseconds, frame "+position);
    if (!item.cadence) {
      const ms = (item.frames[i+1]?.[0] ?? item.ms) - time;
      const cue = item.cues.find(c => c[0] === time);
      $("registration").textContent = "Cel "+i+"  ·  "+time+" ms  ·  hold "+ms+" ms"+(cue ? "  ·  "+cue[1].join(", ") : "");
    }
    return source.seek(i);
  }
  function advance(now) {
    request = null;
    if (!playing || document.hidden) return;
    if (previousTime) clock(tick+(now-previousTime)*rate);
    previousTime = now;
    request = requestAnimationFrame(advance);
  }
  function play(run) {
    playing = run && item.frames.length>1;
    previousTime = 0;
    const label = playing ? "Pause" : "Play";
    $("toggle").title = label+" (Space)";
    $("toggle").setAttribute("aria-label",label);
    $("toggle").querySelector("use").setAttribute("href",playing ? "#pause" : "#play");
    if (request !== null) cancelAnimationFrame(request);
    request = playing && !document.hidden ? requestAnimationFrame(advance) : null;
  }
  function go(position) {
    play(false);
    const idx = mod(Number(position),Number(slider.max)+1);
    clock(item.cadence ? idx*item.cadence : item.frames[idx][0]);
  }
  function rateChange() {
    rate = rate === 2 ? .25 : rate*2;
    $("speed").textContent = rate+"×";
    $("speed").setAttribute("aria-label","Speed "+rate+"×. Change speed");
  }
  function zoom() {
    view = ({0:1,1:4,4:8,8:0})[view];
    shift = [0,0];
    size();
  }
  function size() {
    const w=stage.clientWidth, h=stage.clientHeight;
    if (!w || !h) return;
    const scale = view || Math.min(w/canvas.width,h/canvas.height);
    const cw = Math.round(canvas.width*scale), ch = Math.round(canvas.height*scale);
    const bw = Math.max(0,(cw-w)/2), bh = Math.max(0,(ch-h)/2);
    shift = [clamp(shift[0],-bw,bw),clamp(shift[1],-bh,bh)];
    Object.assign(canvas.style, {
      width:cw+"px",height:ch+"px",
      left:Math.round((w-cw)/2+shift[0])+"px",top:Math.round((h-ch)/2+shift[1])+"px"
    });
    stage.classList.toggle("zoom", Boolean(bw || bh));
    $("fit").textContent = view ? (view===1 ? "1:1" : view+"×") : "Fit";
    $("fit").setAttribute("aria-label","Pixel scale "+$("fit").textContent+". Change scale");
  }
  function choose(index) {
    which = mod(index,items.length);
    item = items[which];
    $("list").querySelectorAll("button").forEach((b,i) => b.setAttribute("aria-current",String(i === which)));
    $("count").textContent = pad(which+1)+" / "+pad(items.length);
    $("caption").textContent = item.caption;
    $("name").textContent = item.name;
    $("meta").textContent = item.w+" × "+item.h;
    if (item.cadence) $("meta").append(el("span","   /   "+(1000/item.cadence)+" fps"));
    $("registration").hidden = !!item.cadence;
    $("tips").hidden = !item.godot;
    $("tip").textContent = item.godot;
    $("extra").hidden = !item.extra;
    $("extra").querySelector("span").textContent = item.action;
    $("error").hidden = true;
    $("length").textContent = fmt(item.ms);
    slider.max = (item.cadence ? Math.ceil(item.ms/item.cadence) : item.frames.length) - 1;
    for (const button of [$("toggle"),$("prev"),$("next"),$("speed"),slider]) button.disabled = Number(slider.max) === 0;
    source = new Film(which,item);
    $("cues").replaceChildren();
    for (const [t,names] of item.cues) {
      const mark = el("i");
      mark.title = names.join(", ");
      mark.style.left = 100*(item.cadence ? t/item.cadence : source.at(t))/Math.max(1,Number(slider.max))+"%";
      $("cues").append(mark);
    }
    canvas.width = item.w;
    canvas.height = item.h;
    stage.style.setProperty("--art",item.w+" / "+item.h);
    canvas.setAttribute("aria-label",item.name+". "+item.caption);
    shift = [0,0];
    view = 0;
    size();
    clock(motion.matches ? item.start : 0);
    play(!motion.matches);
  }

  for (const [i,e] of items.entries()) {
    const row=el("button"), thumb=el("img"), label=el("span",e.name);
    thumb.alt="";
    thumb.src=e.thumb;
    label.append(el("small",e.sub));
    row.append(thumb,label);
    row.onclick = () => {
      choose(i);
      if (player.getBoundingClientRect().top < 0) player.scrollIntoView({block:"start"});
    };
    $("list").append(row);
  }
  function expanded() {
    return document.fullscreenElement === player || player.classList.contains("expanded");
  }
  function fullIcon() {
    const text=expanded() ? "Leave fullscreen" : "Enter fullscreen";
    $("full").title = text+" (F)";
    $("full").setAttribute("aria-label",text);
    $("full").querySelector("use").setAttribute("href",expanded() ? "#shrink" : "#enlarge");
    size();
  }
  async function full() {
    if (document.fullscreenElement === player) await document.exitFullscreen();
    else if (player.classList.contains("expanded")) player.classList.remove("expanded");
    else {
      try { await player.requestFullscreen(); }
      catch { player.classList.add("expanded"); }
    }
    fullIcon();
  }
  document.addEventListener("fullscreenchange",fullIcon);
  document.addEventListener("visibilitychange",() => play(playing));
  motion.addEventListener("change",() => { if (motion.matches) play(false); });
  new ResizeObserver(size).observe(stage);
  slider.oninput = () => go(slider.value);
  slider.onpointerdown = () => play(false);
  $("toggle").onclick = () => play(!playing);
  $("prev").onclick = () => go(+slider.value-1);
  $("next").onclick = () => go(+slider.value+1);
  $("fit").onclick = zoom;
  $("speed").onclick = rateChange;
  $("full").onclick = full;
  stage.onpointerdown = e => {
    if (e.button || !e.isPrimary) return;
    stage.setPointerCapture(e.pointerId);
    drag = {x:e.clientX,y:e.clientY,shift,moved:false};
  };
  stage.onpointermove = e => {
    if (!drag || !e.isPrimary) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (Math.abs(dx)+Math.abs(dy)>4) drag.moved = true;
    if (drag.moved && stage.classList.contains("zoom")) {
      stage.classList.add("dragging");
      shift=[drag.shift[0]+dx,drag.shift[1]+dy];
      size();
    }
  };
  stage.onpointerup = e => { if (drag && !drag.moved && e.isPrimary) play(!playing); };
  stage.onlostpointercapture = () => {drag=null; stage.classList.remove("dragging");};
  function download(blob,suffix) {
    if (!blob) return;
    const a=el("a");
    a.href=URL.createObjectURL(blob);
    a.download=(item.name.replace(/[^A-Za-z0-9_-]+/g,"-").toLowerCase() || "art")+suffix;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href),30000);
  }
  $("loop").onclick = () => download(source.blob,".webp");
  $("still").onclick = async () => {
    play(false);
    const film=source;
    const position=slider.value;
    await source.pending;
    if (source === film && position === slider.value && film.current>=0) {
      const label="-"+String(position).padStart(4,"0")+".png";
      canvas.toBlob(b => { if (film===source) download(b,label); });
    }
  };
function panel(mode) {
    if (dialog.open || expanded()) return;
    resume = playing;
    play(false);
    const content=$("content");
    content.replaceChildren();
    dialog.classList.toggle("wide",mode==="extra");
    if (mode==="extra") {
      $("dialogTitle").textContent=item.name+" · "+item.action;
      const image=el("img");
      image.alt=item.detail;
      image.src=item.extra;
      content.append(image,el("p",item.detail));
    } else if (mode==="engine") {
      $("dialogTitle").textContent="Open in Godot 4.8";
      content.append(el("p",instructions));
      if (item.godot) content.append(el("p",item.name+"\n"+item.godot));
    } else {
      $("dialogTitle").textContent="Shortcuts";
      const table=el("dl");
      for (const [k,v] of [
        ["Space","Play or pause"],["←  →","Step one frame"],["Home  End","Go to the first or last frame"],
        ["↑  ↓","Change scene"],["1–9","Select a scene"],["S","Cycle playback speed"],
        ["Z","Fit, native, 4× and 8×. Drag to pan."],["F","Toggle fullscreen"],["Esc","Close the panel or leave fullscreen"],
        ["?","Show shortcuts"]
      ]) table.append(el("dt",k),el("dd",v));
      content.append(table);
    }
    dialog.showModal();
  }
  $("help").onclick = () => panel("help");
  $("engine").hidden = !instructions;
  $("engine").onclick = $("mobile-engine").onclick = () => panel("engine");
  $("extra").onclick = () => panel("extra");
  $("close").onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r=dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  };
  dialog.onclose = () => {
    $("content").replaceChildren();
    play(resume && !motion.matches);
  };
  let keyboardFocus=false;
  document.addEventListener("pointerdown",() => { keyboardFocus=false; });
  document.addEventListener("keydown",e => {
    if (e.altKey || e.ctrlKey || e.metaKey || dialog.open || e.isComposing) return;
    const k=e.key.toLowerCase();
    if (k===" " && e.target.tagName==="BUTTON" && keyboardFocus && e.target!==$("toggle")) return;
    if (k==="tab") keyboardFocus=true;
    if (e.repeat && !["arrowright","arrowleft"].includes(k)) {
      if (k===" ") e.preventDefault();
      return;
    }
    if (k===" ") play(!playing);
    else if (k==="arrowright" || k==="arrowleft") go(+slider.value+(k==="arrowright" ? 1 : -1));
    else if (k==="arrowup" || k==="arrowdown") choose(which+(k==="arrowup" ? -1 : 1));
    else if (k==="home") go(0);
    else if (k==="end") go(-1);
    else if (k==="s") rateChange();
    else if (k==="z") zoom();
    else if (k==="f") full();
    else if (k==="escape" && player.classList.contains("expanded")) full();
    else if (k==="?") panel("help");
    else if (/^[1-9]$/.test(k) && +k<=items.length) choose(+k-1);
    else return;
    e.preventDefault();
  });
  choose(0);
})();
