(() => {
  'use strict';

  const STORAGE_KEY = `site_figma_canvas_${location.pathname}`;
  const params = new URLSearchParams(location.search);
  const EXPORT_MODE = params.get('export') === '1';
  const EXPORT_SCALE = parseFloat(params.get('scale') || '1') || 1;
  if (EXPORT_MODE) document.body.classList.add('export-mode');

  const viewport = document.getElementById('viewport');
  const world = document.getElementById('world');
  const svg = document.getElementById('connectors-svg');
  const zoomReadout = document.getElementById('zoom-readout');
  const popover = document.getElementById('info-popover');
  const popTitle = document.getElementById('pop-title');
  const popUrl = document.getElementById('pop-url');
  const popBody = document.getElementById('pop-body');
  const popLinks = document.getElementById('pop-links');
  const popMeta = document.getElementById('pop-meta');
  const popClose = document.getElementById('pop-close');
  const inspBody = document.getElementById('insp-body');

  let baseScene = null;
  let scene = null;
  let showOverflows = true;
  let showUnlocalized = true;
  let showEdges = true;
  let editMode = false;
  let selectedRef = null; // { kind: 'page'|'overflow'|'pin', id, parentId? }

  // Viewport pan & zoom camera
  const cam = { x: 40, y: 24, scale: 0.22 };

  // Popover hover/click state
  let activeTrigger = null;
  let pinnedTrigger = null;
  let hideTimer = null;

  function applyCamera() {
    if (EXPORT_MODE) return;
    world.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.scale})`;
    const dotSize = Math.max(8, Math.min(48, 24 * cam.scale));
    viewport.style.backgroundSize = `${dotSize}px ${dotSize}px`;
    viewport.style.backgroundPosition = `${cam.x}px ${cam.y}px`;
    zoomReadout.textContent = `${Math.round(cam.scale * 100)}%`;
  }

  function zoomAt(screenX, screenY, factor) {
    const next = Math.max(0.05, Math.min(2.5, cam.scale * factor));
    const rect = viewport.getBoundingClientRect();
    const vx = screenX - rect.left;
    const vy = screenY - rect.top;
    const wx = (vx - cam.x) / cam.scale;
    const wy = (vy - cam.y) / cam.scale;
    cam.scale = next;
    cam.x = vx - wx * cam.scale;
    cam.y = vy - wy * cam.scale;
    applyCamera();
  }

  function fitBox(x, y, w, h, pad = 36) {
    const rect = viewport.getBoundingClientRect();
    const sx = (rect.width - pad * 2) / Math.max(1, w);
    const sy = (rect.height - pad * 2) / Math.max(1, h);
    cam.scale = Math.max(0.05, Math.min(1.2, Math.min(sx, sy)));
    cam.x = (rect.width - w * cam.scale) / 2 - x * cam.scale;
    cam.y = (rect.height - h * cam.scale) / 2 - y * cam.scale;
    applyCamera();
  }

  function fitAll() {
    if (!scene) return;
    fitBox(0, 0, scene.canvas.width, scene.canvas.height, 28);
  }

  // Compute CSS mask-image for non-destructive edge fading (top/bottom/left/right)
  function buildFadeMask(fade) {
    if (!fade) return '';
    const { top = 0, bottom = 0, left = 0, right = 0 } = fade;
    const masks = [];
    if (top > 0 || bottom > 0) {
      const t = top > 0 ? `transparent 0px, black ${top}px` : 'black 0px';
      const b = bottom > 0 ? `black calc(100% - ${bottom}px), transparent 100%` : 'black 100%';
      masks.push(`linear-gradient(to bottom, ${t}, ${b})`);
    }
    if (left > 0 || right > 0) {
      const l = left > 0 ? `transparent 0px, black ${left}px` : 'black 0px';
      const r = right > 0 ? `black calc(100% - ${right}px), transparent 100%` : 'black 100%';
      masks.push(`linear-gradient(to right, ${l}, ${r})`);
    }
    return masks.join(', ');
  }

  function applyMaskStyles(el, fade) {
    const mask = buildFadeMask(fade);
    if (mask) {
      el.style.maskImage = mask;
      el.style.webkitMaskImage = mask;
      if (mask.includes(',')) {
        el.style.maskComposite = 'intersect';
        el.style.webkitMaskComposite = 'source-in';
      } else {
        el.style.maskComposite = '';
        el.style.webkitMaskComposite = '';
      }
    } else {
      el.style.maskImage = '';
      el.style.webkitMaskImage = '';
    }
  }

  function applyCropStyles(cropBox, img, width, naturalH, crop) {
    const c = crop || { top: 0, bottom: 0, left: 0, right: 0 };
    const visW = Math.max(40, width - (c.left || 0) - (c.right || 0));
    const visH = Math.max(40, naturalH - (c.top || 0) - (c.bottom || 0));
    cropBox.style.width = `${visW}px`;
    cropBox.style.height = `${visH}px`;
    img.style.width = `${width}px`;
    img.style.marginTop = `${-(c.top || 0)}px`;
    img.style.marginLeft = `${-(c.left || 0)}px`;
  }

  // Native Popover positioning & hover/click lifecycle for [i] buttons
  function positionPopoverNear(trigger) {
    const tr = trigger.getBoundingClientRect();
    const pw = 340;
    const ph = popover.offsetHeight || 200;
    let left = tr.right + 10;
    if (left + pw > window.innerWidth - 12) left = tr.left - pw - 10;
    if (left < 12) left = Math.max(12, window.innerWidth - pw - 12);
    let top = tr.top - 6;
    if (top + ph > window.innerHeight - 12) top = window.innerHeight - ph - 12;
    if (top < 48) top = 48;
    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }

  function openInfo(trigger, info, pin = false) {
    if (EXPORT_MODE) return;
    clearTimeout(hideTimer);
    if (activeTrigger && activeTrigger !== trigger) {
      activeTrigger.setAttribute('aria-expanded', 'false');
    }
    activeTrigger = trigger;
    if (pin) pinnedTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');

    popTitle.textContent = info.title || '';
    if (info.url) {
      popUrl.textContent = info.url;
      popUrl.href = info.url;
      popUrl.style.display = 'block';
    } else {
      popUrl.style.display = 'none';
    }
    popBody.textContent = info.body || '';
    popLinks.innerHTML = '';
    if (info.links && info.links.length) {
      for (const lk of info.links) {
        const row = document.createElement('div');
        row.className = 'pop-link-row';
        const tag = document.createElement('span');
        tag.className = `pop-link-tag ${lk.kind === 'internal' ? 'tag-int' : 'tag-ext'}`;
        tag.textContent = lk.kind === 'internal' ? '站内' : '外链';
        const a = document.createElement('a');
        a.className = 'pop-link-a';
        a.href = lk.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = lk.label || lk.url;
        row.append(tag, a);
        popLinks.appendChild(row);
      }
      popLinks.style.display = 'flex';
    } else {
      popLinks.style.display = 'none';
    }
    popMeta.innerHTML = '';
    for (const tag of (info.meta || [])) {
      const s = document.createElement('span');
      s.className = 'pop-chip';
      s.textContent = tag;
      popMeta.appendChild(s);
    }
    popMeta.style.display = (info.meta && info.meta.length) ? 'flex' : 'none';

    if (typeof popover.showPopover === 'function') {
      try { popover.showPopover(); } catch (_) {}
    } else {
      popover.style.display = 'block';
    }
    positionPopoverNear(trigger);
  }

  function closeInfo(force = false) {
    if (!force && pinnedTrigger) return;
    if (activeTrigger) activeTrigger.setAttribute('aria-expanded', 'false');
    activeTrigger = null;
    pinnedTrigger = null;
    if (typeof popover.hidePopover === 'function') {
      try { popover.hidePopover(); } catch (_) {}
    } else {
      popover.style.display = 'none';
    }
  }

  popover.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  popover.addEventListener('mouseleave', () => {
    if (!pinnedTrigger) hideTimer = setTimeout(() => closeInfo(false), 160);
  });
  popover.addEventListener('toggle', (e) => {
    if (e.newState === 'closed') {
      if (activeTrigger) activeTrigger.setAttribute('aria-expanded', 'false');
      activeTrigger = null;
      pinnedTrigger = null;
    }
  });
  popClose.addEventListener('click', () => closeInfo(true));

  function makeInfoButton(info) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'info-btn';
    btn.textContent = '[i]';
    btn.setAttribute('aria-label', `查看 ${info.title || ''} 标注`);
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('mouseenter', () => {
      if (!pinnedTrigger) openInfo(btn, info, false);
    });
    btn.addEventListener('mouseleave', () => {
      if (!pinnedTrigger) hideTimer = setTimeout(() => closeInfo(false), 180);
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pinnedTrigger === btn) {
        closeInfo(true);
      } else {
        openInfo(btn, info, true);
      }
    });
    return btn;
  }

  function elevationShadow(level) {
    if (level === 'flat') return 'none';
    if (level === 'raised') return 'var(--elev-overflow)';
    if (level === 'floating') return 'var(--elev-popover)';
    return 'var(--elev-paper)';
  }

  // Render entire scene graph into #world
  function renderScene() {
    // Clear existing rendered elements except #connectors-svg
    Array.from(world.children).forEach((ch) => {
      if (ch.id !== 'connectors-svg') ch.remove();
    });

    world.style.width = `${scene.canvas.width}px`;
    world.style.height = `${scene.canvas.height}px`;
    if (EXPORT_MODE) {
      const ew = Math.ceil(scene.canvas.width * EXPORT_SCALE);
      const eh = Math.ceil(scene.canvas.height * EXPORT_SCALE);
      viewport.style.width = `${ew}px`;
      viewport.style.height = `${eh}px`;
      world.style.transform = `scale(${EXPORT_SCALE})`;
    }

    // 0. World Header
    if (scene.header) {
      const h = scene.header;
      const el = document.createElement('div');
      el.className = 'world-header';
      el.style.left = `${h.x}px`;
      el.style.top = `${h.y}px`;
      el.style.width = `${h.width}px`;
      const left = document.createElement('div');
      left.innerHTML = `<h1>${h.title}</h1><div class="meta-line">${h.stats.map(s => `<span>${s}</span>`).join('<span>·</span>')}</div>`;
      const leg = document.createElement('div');
      leg.className = 'legend-strip';
      leg.innerHTML = `
        <span class="legend-item"><span class="leg-swatch" style="border-top-style:solid;border-color:#2563EB"></span>主干与层级</span>
        <span class="legend-item"><span class="leg-swatch" style="border-top-style:dashed;border-color:#D97706"></span>跨栏目实测互链</span>
        <span class="legend-item"><span class="leg-swatch" style="border-top-style:dashed;border-color:#DB2777"></span>Blog 叶节点</span>
        <span class="legend-item"><span class="leg-swatch" style="border-top-style:solid;border-color:#0F172A"></span>横向溢出轮播</span>
      `;
      leg.appendChild(makeInfoButton(h.info));
      el.append(left, leg);
      world.appendChild(el);
    }

    // 1. Sections
    for (const sec of scene.sections) {
      const el = document.createElement('section');
      el.className = 'canvas-section';
      el.id = sec.id;
      el.style.left = `${sec.x}px`;
      el.style.top = `${sec.y}px`;
      el.style.width = `${sec.width}px`;
      el.style.height = `${sec.height}px`;
      el.style.background = sec.bg;
      el.style.borderColor = sec.border;

      const head = document.createElement('div');
      head.className = 'canvas-section-head';
      head.innerHTML = `
        <span class="sec-tag" style="background:${sec.color}">${sec.code}</span>
        <span class="sec-name">${sec.title}</span>
        <span class="sec-count">${sec.countLabel}</span>
      `;
      if (sec.info) head.appendChild(makeInfoButton(sec.info));
      el.appendChild(head);
      world.appendChild(el);
    }

    // 2. Vertical Full Pages + Horizontal Overflow Strips
    for (const p of scene.pages) {
      const node = document.createElement('article');
      node.className = 'page-node' + (p.isHub ? ' is-hub' : '');
      node.id = `node-${p.id}`;
      node.dataset.id = p.id;
      node.style.left = `${p.x}px`;
      node.style.top = `${p.y}px`;
      node.style.width = `${p.width}px`;
      if (p.zIndex) node.style.zIndex = p.zIndex;
      if (p.hubColor) node.style.setProperty('--hub-color', p.hubColor);

      const labelBar = document.createElement('div');
      labelBar.className = 'page-label-bar';
      const num = document.createElement('span');
      num.className = 'page-num';
      num.textContent = p.num;
      const ttl = document.createElement('span');
      ttl.className = 'page-title';
      ttl.textContent = p.label;
      const pathEl = document.createElement('span');
      pathEl.className = 'page-path-micro';
      pathEl.textContent = p.shortPath;
      labelBar.append(num, ttl, pathEl, makeInfoButton(p.info));
      node.appendChild(labelBar);

      const sheet = document.createElement('div');
      sheet.className = 'page-sheet';
      sheet.style.boxShadow = elevationShadow(p.elevation);

      const cropBox = document.createElement('div');
      cropBox.className = 'page-crop-box';
      const img = document.createElement('img');
      img.src = p.imgSrc;
      img.alt = p.label;
      img.width = p.width;
      img.height = p.displayH;
      applyCropStyles(cropBox, img, p.width, p.displayH, p.crop);
      applyMaskStyles(cropBox, p.fade);
      cropBox.appendChild(img);
      sheet.appendChild(cropBox);

      // Horizontal Overflow Strips attached at exact vertical Y of parent page!
      if (showOverflows && p.overflows && p.overflows.length) {
        for (const ov of p.overflows) {
          const strip = document.createElement('div');
          strip.className = 'overflow-strip';
          strip.id = `ov-${ov.id}`;
          strip.style.top = `${Math.round(ov.topOffset - (p.crop?.top || 0))}px`;
          strip.style.width = `${Math.round(ov.width - (ov.crop?.right || 0))}px`;
          strip.style.height = `${Math.round(ov.height)}px`;
          strip.style.setProperty('--overflow-accent', p.hubColor || '#2563EB');
          strip.style.boxShadow = elevationShadow(ov.elevation || 'raised');

          const flag = document.createElement('div');
          flag.className = 'overflow-flag';
          flag.textContent = `→ 横向溢出 ${ov.slideCount} 屏 (+${ov.overflowPx}px)${ov.truncated ? ' …' : ''}`;
          flag.appendChild(makeInfoButton(ov.info));
          strip.appendChild(flag);

          const ovCrop = document.createElement('div');
          ovCrop.className = 'overflow-crop-box';
          const ovImg = document.createElement('img');
          ovImg.src = ov.imgSrc;
          ovImg.alt = `${p.label} 横向轮播溢出`;
          ovImg.style.height = `${Math.round(ov.height)}px`;
          ovImg.style.width = `${Math.round(ov.width)}px`;
          ovImg.style.marginLeft = `${-(ov.crop?.left || 0)}px`;
          applyMaskStyles(ovCrop, ov.fade);
          ovCrop.appendChild(ovImg);
          strip.appendChild(ovCrop);

          // Select / edit overflow strip in Edit Mode
          strip.addEventListener('pointerdown', (e) => {
            if (!editMode) return;
            e.stopPropagation();
            selectItem({ kind: 'overflow', id: ov.id, parentId: p.id });
          });

          sheet.appendChild(strip);
        }
      }

      node.appendChild(sheet);

      // Per-page Unlocalized Boundary Bubble (indicates uncaptured internal articles & external links)
      if (showUnlocalized && p.unlocalized && (p.unlocalized.internalCount > 0 || p.unlocalized.externalCount > 0)) {
        const ub = document.createElement('div');
        ub.className = 'unloc-bubble';
        const parts = [];
        if (p.unlocalized.internalCount > 0) parts.push(`站内 ${p.unlocalized.internalCount}`);
        if (p.unlocalized.externalCount > 0) parts.push(`外链 ${p.unlocalized.externalCount}`);
        const txt = document.createElement('span');
        txt.className = 'unloc-text';
        txt.textContent = `↗ 未本地化 · ${parts.join(' · ')}`;
        ub.append(txt, makeInfoButton(p.unlocalized.info));
        node.appendChild(ub);
      }

      // Double click in Present Mode zooms neatly onto this page
      node.addEventListener('dblclick', (e) => {
        if (editMode) return;
        e.stopPropagation();
        fitBox(p.x - 40, p.y - 40, p.width + 80, Math.min(p.displayH, 1200) + 100, 32);
      });

      // Drag in Edit Mode
      enableNodeDrag(node, p, 'page');
      world.appendChild(node);
    }

    // 3. Standalone Ecosystem / Custom [i] Pin Cards
    for (const pin of (scene.pins || [])) {
      const card = document.createElement('div');
      card.className = 'pin-card';
      card.id = `pin-${pin.id}`;
      card.style.left = `${pin.x}px`;
      card.style.top = `${pin.y}px`;
      card.style.width = `${pin.width || 240}px`;
      if (pin.color) card.style.borderLeftColor = pin.color;

      const head = document.createElement('div');
      head.className = 'pin-card-head';
      const title = document.createElement('span');
      title.className = 'pin-card-title';
      title.textContent = pin.title;
      head.append(title, makeInfoButton(pin.info));
      card.appendChild(head);

      if (pin.host) {
        const host = document.createElement('div');
        host.className = 'pin-card-host';
        host.textContent = pin.host;
        card.appendChild(host);
      }

      enableNodeDrag(card, pin, 'pin');
      world.appendChild(card);
    }

    // 4. Global Unlocalized Boundary Callout Bubbles
    if (showUnlocalized) {
      for (const bub of (scene.unlocalizedBubbles || [])) {
        const el = document.createElement('div');
        el.className = 'unloc-global-card';
        el.id = `unloc-${bub.id}`;
        el.style.left = `${bub.x}px`;
        el.style.top = `${bub.y}px`;
        el.style.width = `${bub.width || 440}px`;
        if (bub.color) el.style.borderLeftColor = bub.color;

        const head = document.createElement('div');
        head.className = 'unloc-global-head';
        const ttl = document.createElement('span');
        ttl.className = 'unloc-global-title';
        ttl.textContent = bub.title;
        head.append(ttl, makeInfoButton(bub.info));
        el.appendChild(head);

        const sub = document.createElement('div');
        sub.className = 'unloc-global-sub';
        sub.textContent = bub.summary;
        el.appendChild(sub);

        if (bub.note) {
          const nt = document.createElement('div');
          nt.className = 'unloc-global-note';
          nt.textContent = bub.note;
          el.appendChild(nt);
        }

        enableNodeDrag(el, bub, 'unloc');
        world.appendChild(el);
      }
    }

    drawConnectors();
    highlightSelection();
  }

  function enableNodeDrag(el, item, kind) {
    el.addEventListener('pointerdown', (e) => {
      if (!editMode || e.button !== 0) return;
      e.stopPropagation();
      selectItem({ kind, id: item.id });
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = item.x;
      const origY = item.y;
      el.setPointerCapture(e.pointerId);

      function onMove(ev) {
        item.x = Math.round(origX + (ev.clientX - startX) / cam.scale);
        item.y = Math.round(origY + (ev.clientY - startY) / cam.scale);
        el.style.left = `${item.x}px`;
        el.style.top = `${item.y}px`;
        drawConnectors();
        updateInspectorCoords();
      }
      function onUp() {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerup', onUp);
        persistScene();
      }
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerup', onUp);
    });
  }

  // Orthogonal & Cross-Link SVG Connector Router (live recomputed from scene coords!)
  function drawConnectors() {
    svg.innerHTML = '';
    // Remove old edge [i] pins
    world.querySelectorAll('.edge-info-pin').forEach(n => n.remove());
    if (!showEdges) return;

    const W = scene.canvas.width;
    const H = scene.canvas.height;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);

    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'defs');
    const colors = [
      ['arr-slate', '#334155'],
      ['arr-blue', '#2563EB'],
      ['arr-purple', '#7C3AED'],
      ['arr-green', '#059669'],
      ['arr-orange', '#EA580C'],
      ['arr-amber', '#D97706'],
      ['arr-pink', '#DB2777'],
    ];
    for (const [id, col] of colors) {
      const m = document.createElementNS(NS, 'marker');
      m.setAttribute('id', id);
      m.setAttribute('viewBox', '0 0 10 10');
      m.setAttribute('refX', '8');
      m.setAttribute('refY', '5');
      m.setAttribute('markerWidth', '7');
      m.setAttribute('markerHeight', '7');
      m.setAttribute('orient', 'auto-start-reverse');
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M 0 1.5 L 9 5 L 0 8.5 z');
      path.setAttribute('fill', col);
      m.appendChild(path);
      defs.appendChild(m);
    }
    svg.appendChild(defs);

    const pageById = Object.fromEntries(scene.pages.map(p => [p.id, p]));
    function pbox(id) {
      const p = pageById[id];
      if (!p) return null;
      const top = p.y + 32; // sheet top below label bar
      const h = Math.max(40, p.displayH - (p.crop?.top || 0) - (p.crop?.bottom || 0));
      const botPad = p.unlocalized ? 44 : 4;
      return { l: p.x, r: p.x + p.width, t: top, b: top + h, botY: top + h + botPad, cx: p.x + p.width / 2, headY: top + 90 };
    }
    function hasBelowInSec(id) {
      const p = pageById[id];
      if (!p) return false;
      return scene.pages.some(q => q.id !== id && q.sectionId === p.sectionId && q.y > p.y + 40);
    }

    function addPath(d, color, width = 2.2, dash = '', marker = '', opacity = 0.9) {
      const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', d);
      el.setAttribute('fill', 'none');
      el.setAttribute('stroke', color);
      el.setAttribute('stroke-width', width);
      el.setAttribute('opacity', opacity);
      if (dash) el.setAttribute('stroke-dasharray', dash);
      if (marker) el.setAttribute('marker-end', `url(#${marker})`);
      svg.appendChild(el);
    }

    function addPort(x, y, color, r = 4.5) {
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', x - r);
      rect.setAttribute('y', y - r);
      rect.setAttribute('width', r * 2);
      rect.setAttribute('height', r * 2);
      rect.setAttribute('fill', '#FFFFFF');
      rect.setAttribute('stroke', color);
      rect.setAttribute('stroke-width', 2.4);
      svg.appendChild(rect);
    }

    // 1. Left Master Trunk: root page -> every section hub (dynamic from scene.rootId & scene.sections)
    const rootId = scene.rootId || (scene.pages[0] && scene.pages[0].id);
    const home = rootId ? pbox(rootId) : null;
    const trunkX = 36;
    const hubs = [];
    for (const sec of (scene.sections || [])) {
      const hubId = sec.hubId || (scene.hubGroups || []).find(g => {
        const hp = pageById[g.hub];
        return hp && hp.sectionId === sec.id;
      })?.hub;
      if (hubId && hubId !== rootId) {
        const mk = { '#2563EB': 'arr-blue', '#7C3AED': 'arr-purple', '#059669': 'arr-green', '#EA580C': 'arr-orange', '#DB2777': 'arr-pink', '#D97706': 'arr-amber' }[sec.color] || 'arr-slate';
        hubs.push([hubId, sec.color || '#334155', mk]);
      }
    }
    if (home && hubs.length) {
      const lastHub = pbox(hubs[hubs.length - 1][0]);
      addPort(home.l, home.headY, '#0F172A', 5);
      if (lastHub) {
        addPath(`M ${home.l} ${home.headY} L ${trunkX} ${home.headY} L ${trunkX} ${lastHub.headY}`, '#334155', 2.8);
      }
      for (const [hid, col, mk] of hubs) {
        const hb = pbox(hid);
        if (!hb) continue;
        addPath(`M ${trunkX} ${hb.headY} L ${hb.l - 5} ${hb.headY}`, col, 2.6, '', mk);
        addPort(trunkX, hb.headY, col, 4);
      }
    }

    // 2. Intra-section horizontal bus: group children by row (y) so multi-row sections (like Models 1A + 1B) connect cleanly
    for (const grp of scene.hubGroups) {
      const hb = pbox(grp.hub);
      if (!hb) continue;
      const children = grp.children.map(pbox).filter(Boolean);
      if (!children.length) continue;
      // Group children into horizontal rows by similar top Y
      const rows = [];
      for (const cb of children) {
        let row = rows.find(r => Math.abs(r[0].t - cb.t) < 60);
        if (!row) { row = []; rows.push(row); }
        row.push(cb);
      }
      addPort(hb.cx, hb.t - 26, grp.color, 4);
      const busY0 = hb.t - 42;
      for (let ri = 0; ri < rows.length; ri++) {
        const row = rows[ri];
        const rowBusY = row[0].t - 42;
        const maxCx = Math.max(...row.map(c => c.cx));
        const minCx = Math.min(...row.map(c => c.cx));
        if (ri === 0) {
          addPath(`M ${hb.cx} ${hb.t - 26} L ${hb.cx} ${busY0} L ${maxCx} ${busY0}`, grp.color, 2.0, '', '', 0.85);
        } else {
          // Drop vertically along left inner gutter (hb.l - 16) down to row 2 bus!
          const dropX = hb.l - 16;
          addPath(`M ${hb.l} ${hb.headY + 40} L ${dropX} ${hb.headY + 40} L ${dropX} ${rowBusY} L ${maxCx} ${rowBusY}`, grp.color, 2.0, '', '', 0.85);
          addPort(hb.l, hb.headY + 40, grp.color, 3.5);
        }
        for (const cb of row) {
          addPath(`M ${cb.cx} ${rowBusY} L ${cb.cx} ${cb.t - 30}`, grp.color, 2.0, '', grp.marker, 0.9);
          addPort(cb.cx, rowBusY, grp.color, 3);
        }
      }
    }

    // 3. Cross-section verified bridge connectors with compact [i] markers
    const crossList = scene.crossEdges || [];
    for (let eIdx = 0; eIdx < crossList.length; eIdx++) {
      const edge = crossList[eIdx];
      const a = pbox(edge.from);
      const b = pbox(edge.to);
      if (!a || !b) continue;
      let d = '';
      let mx = 0, my = 0;
      let portX = a.cx, portY = a.t - 26;
      const lane = edge.lane != null ? edge.lane : eIdx;
      const useGutter = edge.route === 'right-gutter' || (a.t < b.t && hasBelowInSec(edge.from));
      if (useGutter) {
        const gx = scene.canvas.width - 34 - (lane % 4) * 16;
        const ay = a.t - 56 - (lane % 3) * 8;
        const by = b.t - 56 - (lane % 3) * 8;
        d = `M ${a.cx} ${a.t - 26} L ${a.cx} ${ay} L ${gx} ${ay} L ${gx} ${by} L ${b.cx} ${by} L ${b.cx} ${b.t - 30}`;
        mx = gx - 96;
        my = ay + (by - ay) * (0.28 + 0.22 * (lane % 3));
      } else {
        const midY = edge.viaY || ((a.b + b.t) / 2);
        if (a.t < b.t) {
          d = `M ${a.cx} ${a.botY} L ${a.cx} ${midY} L ${b.cx} ${midY} L ${b.cx} ${b.t - 30}`;
          portY = a.botY;
        } else {
          d = `M ${a.cx} ${a.t - 26} L ${a.cx} ${midY} L ${b.cx} ${midY} L ${b.cx} ${b.botY}`;
        }
        mx = (a.cx + b.cx) / 2;
        my = midY;
      }
      addPath(d, edge.color, 2.4, '7,5', edge.marker, 0.92);
      addPort(portX, portY, edge.color, 3.8);

      if (edge.info) {
        const pin = document.createElement('div');
        pin.className = 'edge-info-pin';
        pin.style.left = `${mx}px`;
        pin.style.top = `${my}px`;
        pin.style.borderLeft = `3px solid ${edge.color}`;
        const span = document.createElement('span');
        span.textContent = edge.shortLabel;
        pin.append(span, makeInfoButton(edge.info));
        world.appendChild(pin);
      }
    }
  }

  // Selection & Non-Linear Inspector Panel
  function findSelectedItem() {
    if (!selectedRef || !scene) return null;
    if (selectedRef.kind === 'page') return scene.pages.find(p => p.id === selectedRef.id);
    if (selectedRef.kind === 'pin') return (scene.pins || []).find(p => p.id === selectedRef.id);
    if (selectedRef.kind === 'unloc') return (scene.unlocalizedBubbles || []).find(p => p.id === selectedRef.id);
    if (selectedRef.kind === 'overflow') {
      const p = scene.pages.find(x => x.id === selectedRef.parentId);
      return p ? (p.overflows || []).find(o => o.id === selectedRef.id) : null;
    }
    return null;
  }

  function highlightSelection() {
    world.querySelectorAll('.is-selected').forEach(el => el.classList.remove('is-selected'));
    if (!selectedRef) return;
    let el = null;
    if (selectedRef.kind === 'page') el = document.getElementById(`node-${selectedRef.id}`);
    else if (selectedRef.kind === 'overflow') el = document.getElementById(`ov-${selectedRef.id}`);
    else if (selectedRef.kind === 'pin') el = document.getElementById(`pin-${selectedRef.id}`);
    else if (selectedRef.kind === 'unloc') el = document.getElementById(`unloc-${selectedRef.id}`);
    if (el) el.classList.add('is-selected');
  }

  function selectItem(ref) {
    selectedRef = ref;
    highlightSelection();
    renderInspector();
  }

  function updateInspectorCoords() {
    const item = findSelectedItem();
    if (!item) return;
    const ix = document.getElementById('insp-x');
    const iy = document.getElementById('insp-y');
    if (ix) ix.value = item.x ?? '';
    if (iy) iy.value = item.y ?? '';
  }

  function renderInspector() {
    const item = findSelectedItem();
    if (!item) {
      inspBody.innerHTML = '<div class="insp-empty">点击画板中任意页面、横向溢出带或标注卡，可拖拽定位，并实时调节裁剪范围、边缘淡出遮罩与 [i] 标注文字。</div>';
      return;
    }
    const kind = selectedRef.kind;
    if (!item.crop) item.crop = { top: 0, bottom: 0, left: 0, right: 0 };
    if (!item.fade) item.fade = { top: 0, bottom: 0, left: 0, right: 0 };
    if (!item.info) item.info = { title: item.label || item.title || '', body: '', url: '', meta: [] };

    inspBody.innerHTML = `
      <div class="insp-section">
        <h4>选中元素 (${kind})</h4>
        <div style="font-size:13px;font-weight:700">${item.label || item.title || item.id}</div>
        ${kind !== 'overflow' ? `
        <div class="insp-grid-2">
          <div class="insp-field"><label>X</label><input id="insp-x" type="number" value="${item.x}"></div>
          <div class="insp-field"><label>Y</label><input id="insp-y" type="number" value="${item.y}"></div>
        </div>` : `
        <div class="insp-grid-2">
          <div class="insp-field"><label>纵向偏移 Y</label><input id="insp-ov-top" type="number" value="${Math.round(item.topOffset)}"></div>
          <div class="insp-field"><label>显示宽度</label><input id="insp-ov-w" type="number" value="${Math.round(item.width)}"></div>
        </div>`}
        ${kind === 'page' ? `
        <div class="insp-grid-2">
          <div class="insp-field"><label>宽度</label><input id="insp-w" type="number" value="${item.width}"></div>
          <div class="insp-field"><label>纸张阴影</label>
            <select id="insp-elev">
              <option value="paper" ${item.elevation==='paper'?'selected':''}>paper</option>
              <option value="raised" ${item.elevation==='raised'?'selected':''}>raised</option>
              <option value="floating" ${item.elevation==='floating'?'selected':''}>floating</option>
              <option value="flat" ${item.elevation==='flat'?'selected':''}>flat</option>
            </select>
          </div>
        </div>` : ''}
      </div>
      ${kind !== 'pin' ? `
      <div class="insp-section">
        <h4>非破坏性裁剪 (px)</h4>
        <div class="insp-grid-2">
          <div class="insp-field"><label>上裁 cropTop</label><input id="insp-ct" type="number" min="0" value="${item.crop.top||0}"></div>
          <div class="insp-field"><label>下裁 cropBottom</label><input id="insp-cb" type="number" min="0" value="${item.crop.bottom||0}"></div>
          <div class="insp-field"><label>左裁 cropLeft</label><input id="insp-cl" type="number" min="0" value="${item.crop.left||0}"></div>
          <div class="insp-field"><label>右裁 cropRight</label><input id="insp-cr" type="number" min="0" value="${item.crop.right||0}"></div>
        </div>
      </div>
      <div class="insp-section">
        <h4>边缘淡出遮罩 (px)</h4>
        <div class="insp-grid-2">
          <div class="insp-field"><label>上淡出</label><input id="insp-ft" type="number" min="0" value="${item.fade.top||0}"></div>
          <div class="insp-field"><label>下淡出</label><input id="insp-fb" type="number" min="0" value="${item.fade.bottom||0}"></div>
          <div class="insp-field"><label>左淡出</label><input id="insp-fl" type="number" min="0" value="${item.fade.left||0}"></div>
          <div class="insp-field"><label>右淡出</label><input id="insp-fr" type="number" min="0" value="${item.fade.right||0}"></div>
        </div>
      </div>` : ''}
      <div class="insp-section">
        <h4>[i] 标注内容</h4>
        <div class="insp-field"><label>标题</label><input id="insp-ititle" type="text" value="${(item.info.title||'').replace(/"/g,'&quot;')}"></div>
        <div class="insp-field"><label>说明文字</label><textarea id="insp-ibody">${item.info.body||''}</textarea></div>
      </div>
    `;

    const bindNum = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        fn(Number(el.value) || 0);
        persistScene();
        renderScene();
      });
    };
    bindNum('insp-x', v => { item.x = v; });
    bindNum('insp-y', v => { item.y = v; });
    bindNum('insp-w', v => {
      const ratio = item.displayH / item.width;
      item.width = Math.max(120, v);
      item.displayH = Math.round(item.width * ratio);
    });
    bindNum('insp-ov-top', v => { item.topOffset = v; });
    bindNum('insp-ov-w', v => { item.width = Math.max(60, v); });
    bindNum('insp-ct', v => { item.crop.top = Math.max(0, v); });
    bindNum('insp-cb', v => { item.crop.bottom = Math.max(0, v); });
    bindNum('insp-cl', v => { item.crop.left = Math.max(0, v); });
    bindNum('insp-cr', v => { item.crop.right = Math.max(0, v); });
    bindNum('insp-ft', v => { item.fade.top = Math.max(0, v); });
    bindNum('insp-fb', v => { item.fade.bottom = Math.max(0, v); });
    bindNum('insp-fl', v => { item.fade.left = Math.max(0, v); });
    bindNum('insp-fr', v => { item.fade.right = Math.max(0, v); });

    const elevEl = document.getElementById('insp-elev');
    if (elevEl) elevEl.addEventListener('change', () => { item.elevation = elevEl.value; persistScene(); renderScene(); });

    const itEl = document.getElementById('insp-ititle');
    const ibEl = document.getElementById('insp-ibody');
    if (itEl) itEl.addEventListener('input', () => { item.info.title = itEl.value; if (kind === 'pin') item.title = itEl.value; persistScene(); });
    if (ibEl) ibEl.addEventListener('input', () => { item.info.body = ibEl.value; persistScene(); });
  }

  function persistScene() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(scene)); } catch (_) {}
  }

  // Pan & zoom event bindings on #viewport
  let isPanning = false;
  let panStart = { x: 0, y: 0, cx: 0, cy: 0 };

  viewport.addEventListener('pointerdown', (e) => {
    if (EXPORT_MODE) return;
    if (e.button === 1 || (!editMode && e.button === 0) || (editMode && e.target === viewport || e.target === world)) {
      if (e.target === viewport || e.target === world || !editMode) {
        if (editMode && (e.target === viewport || e.target === world)) {
          selectedRef = null;
          highlightSelection();
          renderInspector();
        }
        isPanning = true;
        panStart = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y };
        viewport.classList.add('panning');
        viewport.setPointerCapture(e.pointerId);
      }
    }
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!isPanning) return;
    cam.x = panStart.cx + (e.clientX - panStart.x);
    cam.y = panStart.cy + (e.clientY - panStart.y);
    applyCamera();
  });

  viewport.addEventListener('pointerup', () => {
    isPanning = false;
    viewport.classList.remove('panning');
  });

  viewport.addEventListener('wheel', (e) => {
    if (EXPORT_MODE) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const factor = Math.exp(-e.deltaY * 0.008);
      zoomAt(e.clientX, e.clientY, factor);
    } else {
      // Trackpad two-finger scroll pans smoothly; hold Shift or use mouse wheel zoom?
      // Standard Figma behavior: two-finger pan, pinch (ctrlKey) zooms; for mouse wheel users also support +/- buttons
      cam.x -= e.deltaX;
      cam.y -= e.deltaY;
      applyCamera();
    }
  }, { passive: false });

  // HUD controls
  document.getElementById('btn-zoom-in').addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.25));
  document.getElementById('btn-zoom-out').addEventListener('click', () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 0.8));
  document.getElementById('btn-fit').addEventListener('click', fitAll);
  document.getElementById('btn-reset-zoom').addEventListener('click', () => { cam.scale = 1; applyCamera(); });

  const btnOv = document.getElementById('btn-toggle-overflows');
  btnOv.addEventListener('click', () => {
    showOverflows = !showOverflows;
    btnOv.textContent = `横向溢出: ${showOverflows ? '开' : '关'}`;
    renderScene();
  });

  const btnUnloc = document.getElementById('btn-toggle-unloc');
  if (btnUnloc) {
    btnUnloc.addEventListener('click', () => {
      showUnlocalized = !showUnlocalized;
      btnUnloc.textContent = `未本地化泡泡: ${showUnlocalized ? '开' : '关'}`;
      renderScene();
    });
  }

  const btnEd = document.getElementById('btn-toggle-edges');
  btnEd.addEventListener('click', () => {
    showEdges = !showEdges;
    btnEd.textContent = `关系连线: ${showEdges ? '开' : '关'}`;
    drawConnectors();
  });

  const btnEdit = document.getElementById('btn-edit-mode');
  btnEdit.addEventListener('click', () => {
    editMode = !editMode;
    document.body.classList.toggle('edit-mode-on', editMode);
    viewport.classList.toggle('edit-mode', editMode);
    btnEdit.classList.toggle('active', editMode);
    btnEdit.textContent = editMode ? '退出编辑' : '编辑画板';
  });

  function buildHudNav() {
    const brand = document.getElementById('hud-brand');
    if (brand && scene) {
      brand.textContent = scene.brandTitle || (scene.header && scene.header.title ? scene.header.title.split('—')[0].trim() : '无限画板');
      document.title = (scene.header && scene.header.title) || brand.textContent;
    }
    const navGroup = document.getElementById('hud-nav-group');
    if (!navGroup || !scene) return;
    navGroup.querySelectorAll('[data-jump]').forEach(el => el.remove());
    for (const sec of (scene.sections || [])) {
      const btn = document.createElement('button');
      btn.className = 'hud-btn';
      btn.dataset.jump = sec.id;
      btn.textContent = sec.navLabel || sec.code || sec.title;
      btn.addEventListener('click', () => {
        fitBox(sec.x, sec.y, sec.width, Math.min(sec.height, 1800), 32);
      });
      navGroup.appendChild(btn);
    }
  }

  document.getElementById('btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'scene.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById('btn-add-pin').addEventListener('click', () => {
    if (!scene.pins) scene.pins = [];
    const rect = viewport.getBoundingClientRect();
    const wx = Math.round((rect.width / 2 - cam.x) / cam.scale);
    const wy = Math.round((rect.height / 2 - cam.y) / cam.scale);
    const pin = {
      id: `custom-${Date.now()}`,
      x: wx,
      y: wy,
      width: 220,
      color: '#2563EB',
      title: '自定义标注',
      host: '',
      info: { title: '自定义标注', body: '在右侧属性面板编辑标注内容，或拖拽定位到任意位置。', meta: ['Custom Pin'] }
    };
    scene.pins.push(pin);
    persistScene();
    renderScene();
    selectItem({ kind: 'pin', id: pin.id });
  });

  document.getElementById('btn-reset-scene').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    scene = structuredClone(baseScene);
    selectedRef = null;
    renderScene();
    renderInspector();
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === '0') fitAll();
    else if (e.key === '1') { cam.scale = 1; applyCamera(); }
    else if (e.key === 'Escape') closeInfo(true);
    else if (e.key === '=' || e.key === '+') zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1.2);
    else if (e.key === '-') zoomAt(window.innerWidth / 2, window.innerHeight / 2, 0.8);
  });

  // Boot: load scene.json over HTTP if available, else fallback cleanly to window.__SCENE__
  async function boot() {
    let loaded = window.__SCENE__;
    if (location.protocol.startsWith('http')) {
      try {
        const res = await fetch('./scene.json', { cache: 'no-store' });
        if (res.ok) loaded = await res.json();
      } catch (_) {}
    }
    baseScene = loaded;
    if (!EXPORT_MODE) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.version === loaded.version) loaded = parsed;
        }
      } catch (_) {}
    }
    scene = structuredClone(loaded);
    buildHudNav();
    renderScene();
    if (!EXPORT_MODE) fitAll();
  }

  boot();
})();
