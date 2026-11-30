{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  const state = { view: "site", mode: "day", block: null, floor: null, unit: null, room: 0 };

  // ------------------------------------------------------------------
  // Yardımcılar
  // ------------------------------------------------------------------
  const floorLabel = (f) => (f === 0 ? "Zemin kat" : f + ". Kat");
  const getFloor = (b, f) => BLOCKS[b].floorList.find((x) => x.floor === f);
  const typeSummary = (units) => {
    const c = {};
    units.forEach((u) => (c[u.type] = (c[u.type] || 0) + 1));
    return Object.entries(c).map(([t, n]) => n + " × " + t).join(" · ");
  };
  const unitCount = (b) => BLOCKS[b].floorList.reduce((s, f) => s + f.units.length, 0);
  const priceNote = () =>
    `<div class="price-note"><b>Fiyat için arayın</b><a href="${PROJECT.phoneHref}">${esc(PROJECT.phone)}</a></div>`;
  const sampleNote = `<p class="sample">Kat dağılımı ve m² değerleri örnektir, gerçek bilgilerle güncellenecek.</p>`;

  // Uzun oda adlarını kutuya sığacak şekilde satırlara böl
  function fitText(name, w, fs) {
    const words = name.split(" ");
    for (let size = fs; size >= 1.6; size -= 0.2) {
      const max = (w - 2) / (size * 0.56);
      const lines = [];
      let cur = "";
      words.forEach((wd) => {
        const t = cur ? cur + " " + wd : wd;
        if (t.length > max && cur) { lines.push(cur); cur = wd; } else cur = t;
      });
      lines.push(cur);
      if (lines.every((l) => l.length <= max)) return { lines, size };
    }
    return { lines: words, size: 1.6 };
  }

  // ------------------------------------------------------------------
  // Çizimler (render gelene kadar)
  // ------------------------------------------------------------------
  function towerSVG(b, x, w, groundY, fh, gh, mode, big, px) {
    const blk = BLOCKS[b];
    const n = blk.floors;
    const height = gh + n * fh;
    const top = groundY - height;
    const day = mode === "day";
    const body = day ? `url(#${px}bodyDay)` : `url(#${px}bodyNight)`;
    let s = `<rect x="${x}" y="${top}" width="${w}" height="${height}" fill="${body}"/>`;
    s += `<rect x="${x - 6}" y="${top - 10}" width="${w + 12}" height="12" fill="${day ? "#c9d1d8" : "#1d2733"}"/>`;
    const cols = big ? 8 : 6;
    const gap = w / cols;
    for (let f = 1; f <= n; f++) {
      const y = groundY - gh - f * fh;
      for (let c = 0; c < cols; c++) {
        const lit = hash(f * 31 + c * 7 + b.charCodeAt(0)) > 0.55;
        const fill = day ? (c % 2 ? "#86a9c8" : "#9cbbd6") : lit ? "#ffd27a" : "#16202b";
        s += `<rect x="${x + c * gap + gap * 0.12}" y="${y + fh * 0.18}" width="${gap * 0.76}" height="${fh * 0.6}" fill="${fill}"/>`;
      }
      s += `<rect x="${x - 4}" y="${y + fh - 3}" width="${w + 8}" height="3" fill="${day ? "#f4f6f8" : "#3a4756"}"/>`;
    }
    // zemin
    const gy = groundY - gh;
    const shop = blk.ground.units.length > 0;
    s += `<rect x="${x}" y="${gy}" width="${w}" height="${gh}" fill="${day ? "#5c6b78" : "#121a23"}"/>`;
    for (let c = 0; c < (shop ? 4 : 3); c++) {
      const cw = w / (shop ? 4 : 3);
      s += `<rect x="${x + c * cw + 6}" y="${gy + 10}" width="${cw - 12}" height="${gh - 10}" fill="${day ? "#9fb6c9" : shop ? "#ffe2a3" : "#3b4a5a"}" opacity="${day ? 0.9 : 0.85}"/>`;
    }
    return { svg: s, top, height };
  }

  function sceneSVG(mode, px = "s") {
    const W = 1600, H = 900, G = 770;
    const day = mode === "day";
    let s = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${px}sky" x1="0" y1="0" x2="0" y2="1">${day ? '<stop offset="0" stop-color="#6fb1ec"/><stop offset="1" stop-color="#dcefff"/>' : '<stop offset="0" stop-color="#070d1c"/><stop offset="1" stop-color="#22355a"/>'}</linearGradient>
        <linearGradient id="${px}bodyDay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#cdd6de"/></linearGradient>
        <linearGradient id="${px}bodyNight" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3948"/><stop offset="1" stop-color="#1f2a37"/></linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#${px}sky)"/>`;
    if (!day) for (let i = 0; i < 70; i++) s += `<circle cx="${hash(i) * W}" cy="${hash(i + 99) * 420}" r="${hash(i + 7) * 1.4 + 0.4}" fill="#fff" opacity="${hash(i + 3) * 0.7 + 0.2}"/>`;
    // uzak siluet
    for (let i = 0; i < 22; i++) {
      const bw = 40 + hash(i + 50) * 70, bh = 90 + hash(i + 80) * 200, bx = i * 75 - 20;
      s += `<rect x="${bx}" y="${G - bh}" width="${bw}" height="${bh}" fill="${day ? "#b7c9d9" : "#16223a"}" opacity="${day ? 0.6 : 0.9}"/>`;
    }
    s += `<rect y="${G}" width="${W}" height="${H - G}" fill="${day ? "#8b9aa5" : "#0d141d"}"/>`;
    s += `<rect y="${G}" width="${W}" height="10" fill="${day ? "#a9b6bf" : "#1a2430"}"/>`;
    const blocks = [["A", 470, 340], ["B", 900, 300]];
    blocks.forEach(([b, x, w]) => {
      const t = towerSVG(b, x, w, G, 40, 60, mode, false, px);
      const cx = x + w / 2;
      s += `<g class="blk" data-b="${b}" tabindex="0" role="button" aria-label="${b} Blok, ${BLOCKS[b].floors} kat. İncelemek için seçin.">
        ${t.svg}
        <rect class="blk-hl" x="${x - 8}" y="${t.top - 18}" width="${w + 16}" height="${t.height + 18}" fill="rgba(245,197,66,.18)" stroke="#f5c542" stroke-width="4"/>
        <g class="pill"><rect x="${cx - 62}" y="${t.top - 78}" width="124" height="44" rx="22" fill="#101820"/>
        <text x="${cx}" y="${t.top - 49}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="20" font-weight="700" fill="#f5c542">${b} Blok</text></g>
      </g>`;
    });
    // ağaçlar
    for (let i = 0; i < 26; i++) {
      const tx = i * 64 + 10, r = 18 + hash(i + 200) * 14;
      if (tx > 440 && tx < 1230) continue;
      s += `<circle cx="${tx}" cy="${G - r + 6}" r="${r}" fill="${day ? "#5f8a5a" : "#0f1d16"}"/>`;
    }
    return s + "</svg>";
  }

  function elevSVG(b, mode) {
    const blk = BLOCKS[b];
    const n = blk.floors, fh = 52, gh = 72, w = 460, x0 = 130, W = 720, padT = 50, padB = 46;
    const H = padT + gh + n * fh + padB;
    const G = H - padB;
    const day = mode === "day";
    const px = "e";
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${b} Blok cephesi">
      <defs>
        <linearGradient id="esky" x1="0" y1="0" x2="0" y2="1">${day ? '<stop offset="0" stop-color="#6fb1ec"/><stop offset="1" stop-color="#dcefff"/>' : '<stop offset="0" stop-color="#070d1c"/><stop offset="1" stop-color="#22355a"/>'}</linearGradient>
        <linearGradient id="${px}bodyDay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#cdd6de"/></linearGradient>
        <linearGradient id="${px}bodyNight" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3948"/><stop offset="1" stop-color="#1f2a37"/></linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#esky)"/>
      <rect y="${G}" width="${W}" height="${padB}" fill="${day ? "#8b9aa5" : "#0d141d"}"/>`;
    const t = towerSVG(b, x0, w, G, fh, gh, mode, true, px);
    s += t.svg;
    for (let f = n; f >= 1; f--) {
      const y = G - gh - f * fh;
      const fl = getFloor(b, f);
      s += `<g class="fl" data-f="${f}" tabindex="0" role="button" aria-label="${f}. Kat, ${fl.units.length} daire. Kat planını aç.">
        <rect class="fl-hl" x="${x0 - 12}" y="${y}" width="${w + 24}" height="${fh}"/>
        <rect x="${x0 - 12}" y="${y}" width="${w + 24}" height="${fh}" fill="transparent"/>
        <text x="${x0 - 26}" y="${y + fh / 2 + 6}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="17" font-weight="600" fill="${day ? "#1d2b38" : "#9eabb8"}">${f}</text>
      </g>`;
    }
    const gy = G - gh;
    const click = blk.ground.units.length > 0;
    s += `<g class="fl ground${click ? " click" : ""}" data-f="0" ${click ? 'tabindex="0" role="button"' : ""} aria-label="${esc(blk.ground.label)}">
      <rect class="fl-hl" x="${x0 - 12}" y="${gy}" width="${w + 24}" height="${gh}"/>
      <rect x="${x0 - 12}" y="${gy}" width="${w + 24}" height="${gh}" fill="transparent"/>
      <text x="${x0 - 26}" y="${gy + gh / 2 + 6}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="15" font-weight="600" fill="${day ? "#1d2b38" : "#9eabb8"}">Z</text>
    </g>`;
    return s + "</svg>";
  }

  // Higgsfield'da üretilen karşıdan görünüş üzerine kat bantları
  function elevImageSVG(b) {
    const blk = BLOCKS[b], fr = blk.front;
    const n = blk.floors;
    const fh = (fr.groundTop - fr.roofTop) / n;
    const w = fr.right - fr.left;
    let s = `<svg viewBox="0 0 ${fr.width} ${fr.height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${b} Blok karşıdan görünüş">
      <image class="img-day${state.mode === "day" ? "" : " off"}" href="${esc(fr.day)}" width="${fr.width}" height="${fr.height}"/>
      <image class="img-night${state.mode === "night" ? "" : " off"}" href="${esc(fr.night || fr.day)}" width="${fr.width}" height="${fr.height}"/>`;
    const fs = Math.max(18, Math.min(30, fh * 0.42));
    for (let f = n; f >= 1; f--) {
      const y = fr.groundTop - f * fh;
      const fl = getFloor(b, f);
      s += `<g class="fl" data-f="${f}" tabindex="0" role="button" aria-label="${f}. Kat, ${fl.units.length} daire. Kat planını aç.">
        <rect class="fl-hl" x="${fr.left}" y="${y}" width="${w}" height="${fh}"/>
        <rect x="${fr.left}" y="${y}" width="${w}" height="${fh}" fill="transparent"/>
        <text class="fl-no" x="${fr.left - 18}" y="${y + fh / 2 + fs * 0.36}" text-anchor="end" font-size="${fs}">${f}</text>
      </g>`;
    }
    const gh = fr.groundBottom - fr.groundTop;
    const click = blk.ground.units.length > 0;
    s += `<g class="fl ground${click ? " click" : ""}" data-f="0" ${click ? 'tabindex="0" role="button"' : ""} aria-label="${esc(blk.ground.label)}">
      <rect class="fl-hl" x="${fr.left}" y="${fr.groundTop}" width="${w}" height="${gh}"/>
      <rect x="${fr.left}" y="${fr.groundTop}" width="${w}" height="${gh}" fill="transparent"/>
      <text class="fl-no" x="${fr.left - 18}" y="${fr.groundTop + gh / 2 + fs * 0.36}" text-anchor="end" font-size="${fs}">Z</text>
    </g>`;
    return s + "</svg>";
  }

  function floorPlanSVG(b, f) {
    let s = `<svg id="floorSvg" viewBox="0 0 1000 620" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${b} Blok ${floorLabel(f)} planı">
      <rect x="30" y="30" width="940" height="560" fill="#fff" stroke="#24323f" stroke-width="6"/>`;
    if (f === 0) {
      BLOCKS[b].ground.units.forEach((u) => {
        s += `<g class="u static"><rect class="u-fill" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" stroke="#24323f" stroke-width="3"/>
          <text x="${u.x + u.w / 2}" y="${u.y + u.h / 2 - 6}" text-anchor="middle" font-size="30" font-weight="700">${esc(u.name)}</text>
          <text x="${u.x + u.w / 2}" y="${u.y + u.h / 2 + 26}" text-anchor="middle" font-size="20" fill="#5b6977">${u.m2} m²</text></g>`;
      });
      return s + "</svg>";
    }
    s += `<rect x="40" y="280" width="920" height="60" fill="#e4e9ee"/>
      <text x="250" y="317" text-anchor="middle" font-size="17" fill="#6b7987">Kat holü</text>
      <text x="750" y="317" text-anchor="middle" font-size="17" fill="#6b7987">Kat holü</text>
      <rect x="460" y="40" width="80" height="240" fill="#d5dce3" stroke="#24323f" stroke-width="3"/>
      <text x="500" y="165" text-anchor="middle" font-size="15" fill="#3d4b58" transform="rotate(-90 500 160)">Asansör</text>
      <rect x="460" y="340" width="80" height="240" fill="#d5dce3" stroke="#24323f" stroke-width="3"/>
      <text x="500" y="465" text-anchor="middle" font-size="15" fill="#3d4b58" transform="rotate(-90 500 460)">Merdiven</text>`;
    getFloor(b, f).units.forEach((u) => {
      const sl = SLOTS[u.slot];
      const t = TYPES[u.type];
      const cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2;
      s += `<g class="u" data-no="${u.no}" tabindex="0" role="button" aria-label="Daire ${u.no}, ${u.type}, net ${t.net} metrekare">
        <rect class="u-fill" x="${sl.x}" y="${sl.y}" width="${sl.w}" height="${sl.h}" stroke="#24323f" stroke-width="3"/>
        <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-size="34" font-weight="700">Daire ${u.no}</text>
        <text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="20" fill="#3d4b58">${u.type} · ${t.net} m² net</text>
        <text x="${cx}" y="${cy + 48}" text-anchor="middle" font-size="15" fill="#7a8794">${u.facade}</text>
      </g>`;
    });
    return s + "</svg>";
  }

  function unitPlanSVG(type) {
    const t = TYPES[type];
    let s = `<svg viewBox="-6 -6 112 82" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${type} daire planı">`;
    t.rooms.forEach((r, i) => {
      const ft = fitText(r.name, r.w, 2.6);
      const lh = ft.size * 1.15;
      const cy = r.y + r.h / 2 - ((ft.lines.length - 1) * lh) / 2;
      s += `<g class="room" data-i="${i}" tabindex="0" role="button" aria-label="${esc(r.name)}, ${r.m2} metrekare. Görseli aç.">
        <rect class="r-fill" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" stroke="#24323f" stroke-width=".5"/>
        ${ft.lines.map((l, k) => `<text x="${r.x + r.w / 2}" y="${cy + k * lh}" text-anchor="middle" font-size="${ft.size.toFixed(1)}" font-weight="600">${esc(l)}</text>`).join("")}
        <text x="${r.x + r.w / 2}" y="${cy + ft.lines.length * lh + 0.6}" text-anchor="middle" font-size="2.1" fill="#5b6977">${r.m2} m²</text>
        <circle class="r-dot" cx="${r.x + 2.6}" cy="${r.y + 2.6}" r="1.1"/>
      </g>`;
    });
    s += `<rect x="0" y="0" width="100" height="70" fill="none" stroke="#24323f" stroke-width="1.4"/>`;
    return s + "</svg>";
  }

  // ------------------------------------------------------------------
  // Görünümleri çiz
  // ------------------------------------------------------------------
  function renderSite() {
    const ex = PROJECT.exterior;
    if (!ex.day) {
      $("scene").innerHTML = sceneSVG(state.mode);
    } else {
      const areas = Object.entries(ex.areas).map(([b, pts]) => {
        const [lx, ly] = ex.labels[b];
        return `<g class="area blk" data-b="${b}" tabindex="0" role="button" aria-label="${b} Blok, zemin + ${BLOCKS[b].floors} kat. İncelemek için seçin.">
          <polygon points="${pts}"/>
          <g class="pill"><rect x="${lx - 92}" y="${ly - 34}" width="184" height="68" rx="34" fill="#101820" fill-opacity=".88" stroke="#f5c542" stroke-width="2"/>
          <text x="${lx}" y="${ly + 11}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="30" font-weight="700" fill="#f5c542">${b} Blok</text></g>
        </g>`;
      }).join("");
      $("scene").innerHTML = `
        <img class="img-day${state.mode === "day" ? "" : " off"}" src="${esc(ex.day)}" alt="${esc(PROJECT.name)} gündüz görünüm, solda A Blok, sağda B Blok">
        <img class="img-night${state.mode === "night" ? "" : " off"}" src="${esc(ex.night || ex.day)}" alt="${esc(PROJECT.name)} gece görünüm" loading="lazy">
        <svg viewBox="0 0 ${ex.width} ${ex.height}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${areas}</svg>`;
    }
    $("scene").querySelectorAll(".blk").forEach((g) => {
      g.addEventListener("click", () => enterBlock(g.dataset.b, g));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); enterBlock(g.dataset.b, g); } });
    });
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll(".daynight button").forEach((x) => x.classList.toggle("on", x.dataset.mode === mode));
    const d = $("scene").querySelector(".img-day"), n = $("scene").querySelector(".img-night");
    if (d && n) { d.classList.toggle("off", mode !== "day"); n.classList.toggle("off", mode !== "night"); }
    else if (state.view === "site") renderSite();
    const ed = $("elev").querySelector(".img-day"), en = $("elev").querySelector(".img-night");
    if (ed && en) { ed.classList.toggle("off", mode !== "day"); en.classList.toggle("off", mode !== "night"); }
    else if (state.view === "block") renderBlock();
  }

  function renderBlock() {
    const b = state.block, blk = BLOCKS[b];
    $("elev").innerHTML = blk.front && blk.front.day ? elevImageSVG(b) : elevSVG(b, state.mode);
    const floors = [...blk.floorList].reverse();
    $("blockPanel").innerHTML = `
      <div class="kicker">${esc(PROJECT.name)}</div>
      <h2>${blk.name}</h2>
      <dl class="facts">
        <div><dt>Kat</dt><dd>Zemin + ${blk.floors}</dd></div>
        <div><dt>Daire</dt><dd>${unitCount(b)}</dd></div>
      </dl>
      <p>Katın üzerine gelin, kat planını açmak için tıklayın.</p>
      <ul class="list">
        ${floors.map((f) => `<li><button data-f="${f.floor}"><span class="no">${f.floor}. Kat</span><span class="meta">${typeSummary(f.units)}</span></button></li>`).join("")}
        <li>${blk.ground.units.length ? `<button data-f="0"><span class="no">Zemin</span><span class="meta">${blk.ground.units.length} ticari alan</span></button>` : `<div class="row"><span class="no">Zemin</span><span class="meta">${esc(blk.ground.label.replace("Zemin kat · ", ""))}</span></div>`}</li>
      </ul>
      ${priceNote()}
      ${sampleNote}`;
    const svgFloors = $("elev").querySelectorAll(".fl");
    svgFloors.forEach((g) => {
      const f = +g.dataset.f;
      const can = f > 0 || g.classList.contains("click");
      g.addEventListener("mouseenter", () => showTip(g, f));
      g.addEventListener("focus", () => showTip(g, f));
      g.addEventListener("mouseleave", hideTip);
      g.addEventListener("blur", hideTip);
      if (can) {
        g.addEventListener("click", () => openFloor(f));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFloor(f); } });
      }
    });
    $("blockPanel").querySelectorAll("button[data-f]").forEach((btn) => {
      const f = +btn.dataset.f;
      const g = $("elev").querySelector(`.fl[data-f="${f}"]`);
      btn.addEventListener("mouseenter", () => { g.classList.add("hot"); showTip(g, f); });
      btn.addEventListener("mouseleave", () => { g.classList.remove("hot"); hideTip(); });
      btn.addEventListener("click", () => openFloor(f));
    });
  }

  function showTip(g, f) {
    const b = state.block;
    const r = g.querySelector(".fl-hl").getBoundingClientRect();
    const v = $("v-block").getBoundingClientRect();
    const tip = $("floorTip");
    tip.innerHTML = f === 0
      ? `Zemin kat <span>· ${esc(BLOCKS[b].ground.label.replace("Zemin kat · ", ""))}</span>`
      : `${f}. Kat <span>· ${getFloor(b, f).units.length} daire</span>`;
    tip.style.left = r.right - v.left + "px";
    tip.style.top = r.top - v.top + r.height / 2 + "px";
    tip.hidden = false;
  }
  function hideTip() { $("floorTip").hidden = true; }

  function renderFloor() {
    const b = state.block, f = state.floor;
    $("floorPlan").innerHTML = floorPlanSVG(b, f);
    const panel = $("floorPanel");
    if (f === 0) {
      const g = BLOCKS[b].ground;
      panel.innerHTML = `
        <button class="back" data-go="block">‹ ${BLOCKS[b].name} cephesi</button>
        <div class="kicker">${BLOCKS[b].name}</div>
        <h2>Zemin kat</h2>
        <p>${g.units.length} ticari alan.</p>
        <ul class="list">${g.units.map((u) => `<li><div class="row"><span class="no">${esc(u.name)}</span><span class="meta">${u.m2} m²</span></div></li>`).join("")}</ul>
        ${priceNote()}${sampleNote}`;
    } else {
      const fl = getFloor(b, f);
      panel.innerHTML = `
        <button class="back" data-go="block">‹ ${BLOCKS[b].name} cephesi</button>
        <div class="kicker">${BLOCKS[b].name}</div>
        <h2>${f}. Kat</h2>
        <p>Bu katta ${fl.units.length} daire var. İncelemek istediğiniz daireye tıklayın.</p>
        <ul class="list">
          ${fl.units.map((u) => `<li><button data-no="${u.no}"><span><span class="no">Daire ${u.no}</span></span><span class="meta">${u.type} · ${TYPES[u.type].net} m² net · ${TYPES[u.type].brut} m² brüt</span></button></li>`).join("")}
        </ul>
        ${priceNote()}${sampleNote}`;
      const svg = $("floorPlan");
      svg.querySelectorAll(".u[data-no]").forEach((g) => {
        const no = +g.dataset.no;
        g.addEventListener("click", () => zoomToUnit(no));
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); zoomToUnit(no); } });
      });
      panel.querySelectorAll("button[data-no]").forEach((btn) => {
        const no = +btn.dataset.no;
        const g = svg.querySelector(`.u[data-no="${no}"]`);
        btn.addEventListener("mouseenter", () => g.classList.add("hot"));
        btn.addEventListener("mouseleave", () => g.classList.remove("hot"));
        btn.addEventListener("click", () => zoomToUnit(no));
      });
    }
    panel.querySelector("[data-go]").addEventListener("click", () => go("block"));
  }

  function currentUnit() {
    return getFloor(state.block, state.floor).units.find((u) => u.no === state.unit);
  }

  function renderUnit() {
    const u = currentUnit(), t = TYPES[u.type];
    $("unitPlan").innerHTML = t.plan ? `<img src="${esc(t.plan)}" alt="${u.type} daire planı" style="max-width:100%;max-height:100%">` : unitPlanSVG(u.type);
    $("unitPanel").innerHTML = `
      <button class="back" data-go="floor">‹ ${state.floor}. Kat planı</button>
      <div class="kicker">${BLOCKS[state.block].name} · ${state.floor}. Kat</div>
      <h2>Daire ${u.no}</h2>
      <dl class="facts">
        <div><dt>Tip</dt><dd>${u.type}</dd></div>
        <div><dt>Cephe</dt><dd>${u.facade}</dd></div>
        <div><dt>Net alan</dt><dd>${t.net} m²</dd></div>
        <div><dt>Brüt alan</dt><dd>${t.brut} m²</dd></div>
      </dl>
      <p>Odalara tıklayarak görsellerini inceleyin.</p>
      <ul class="list">${t.rooms.map((r, i) => `<li><button data-i="${i}"><span>${esc(r.name)}</span><span class="meta">${r.m2} m²</span></button></li>`).join("")}</ul>
      ${priceNote()}${sampleNote}`;
    $("unitPanel").querySelector("[data-go]").addEventListener("click", () => go("floor"));
    const svg = $("unitPlan");
    svg.querySelectorAll(".room").forEach((g) => {
      const i = +g.dataset.i;
      g.addEventListener("click", () => openRoom(i));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openRoom(i); } });
    });
    $("unitPanel").querySelectorAll("button[data-i]").forEach((btn) => {
      const i = +btn.dataset.i;
      const g = svg.querySelector(`.room[data-i="${i}"]`);
      btn.addEventListener("mouseenter", () => g && g.classList.add("hot"));
      btn.addEventListener("mouseleave", () => g && g.classList.remove("hot"));
      btn.addEventListener("click", () => openRoom(i));
    });
  }

  function renderRoom() {
    const u = currentUnit(), t = TYPES[u.type], r = t.rooms[state.room];
    $("roomMedia").innerHTML = r.img
      ? `<img src="${esc(r.img)}" alt="${esc(r.name)}, Daire ${u.no}">`
      : `<div class="room-ph"><div><b>${esc(r.name)}</b><span>Bu oda için render eklenecek</span></div></div>`;
    $("roomCap").innerHTML = `
      <div class="kicker">Daire ${u.no} · ${u.type} · ${state.room + 1} / ${t.rooms.length}</div>
      <h2>${esc(r.name)}</h2>
      <p>${r.m2} m²</p>
      <button class="back" data-go="unit">‹ Daire planına dön</button>`;
    $("roomCap").querySelector("[data-go]").addEventListener("click", () => go("unit"));
  }

  // ------------------------------------------------------------------
  // Gezinme
  // ------------------------------------------------------------------
  function show(view) {
    state.view = view;
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === "v-" + view));
    hideTip();
    renderCrumbs();
  }

  function go(view) {
    if (view === "site") { state.block = null; renderSite(); }
    if (view === "block") renderBlock();
    if (view === "floor") renderFloor();
    if (view === "unit") renderUnit();
    if (view === "room") renderRoom();
    show(view);
  }

  function enterBlock(b, g) {
    state.block = b;
    const scene = $("scene");
    if (reduced || !g) { go("block"); return; }
    const r = g.getBoundingClientRect(), s = scene.getBoundingClientRect();
    scene.style.transformOrigin = `${r.left + r.width / 2 - s.left}px ${r.top + r.height / 2 - s.top}px`;
    scene.style.transform = "scale(2.6)";
    scene.classList.add("zoom");
    setTimeout(() => {
      go("block");
      setTimeout(() => { scene.style.transition = "none"; scene.style.transform = ""; scene.classList.remove("zoom"); scene.offsetHeight; scene.style.transition = ""; }, 650);
    }, 650);
  }

  function openFloor(f) { state.floor = f; go("floor"); }

  function zoomToUnit(no) {
    state.unit = no;
    const u = currentUnit(), sl = SLOTS[u.slot];
    const svg = $("floorSvg");
    if (reduced || !svg) { go("unit"); return; }
    const pad = 16, ratio = 1000 / 620;
    let w = sl.w + pad * 2, h = sl.h + pad * 2;
    if (w / h > ratio) h = w / ratio; else w = h * ratio;
    const to = [sl.x + sl.w / 2 - w / 2, sl.y + sl.h / 2 - h / 2, w, h];
    const from = [0, 0, 1000, 620];
    const t0 = performance.now(), dur = 750;
    svg.querySelectorAll(".u").forEach((g) => { if (+g.dataset.no !== no) g.style.opacity = ".35"; else g.classList.add("hot"); });
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      svg.setAttribute("viewBox", from.map((v, i) => v + (to[i] - v) * e).join(" "));
      if (p < 1) requestAnimationFrame(step); else setTimeout(() => go("unit"), 120);
    };
    requestAnimationFrame(step);
  }

  function openRoom(i) { state.room = i; go("room"); }
  function stepRoom(d) {
    const n = TYPES[currentUnit().type].rooms.length;
    state.room = (state.room + d + n) % n;
    renderRoom();
    renderCrumbs();
  }

  function renderCrumbs() {
    const items = [{ label: PROJECT.name, view: "site" }];
    if (state.view !== "site" && state.block) items.push({ label: BLOCKS[state.block].name, view: "block" });
    if (["floor", "unit", "room"].includes(state.view)) items.push({ label: floorLabel(state.floor), view: "floor" });
    if (["unit", "room"].includes(state.view)) items.push({ label: "Daire " + state.unit, view: "unit" });
    if (state.view === "room") items.push({ label: TYPES[currentUnit().type].rooms[state.room].name, view: "room" });
    $("crumbs").innerHTML = items.map((it, i) => {
      const last = i === items.length - 1;
      return (i ? '<span class="sep">›</span>' : "") + `<button data-view="${it.view}" ${last ? 'aria-current="page"' : ""}>${esc(it.label)}</button>`;
    }).join("");
    $("crumbs").querySelectorAll("button:not([aria-current])").forEach((btn) => btn.addEventListener("click", () => go(btn.dataset.view)));
  }

  function back() {
    const order = { room: "unit", unit: "floor", floor: "block", block: "site" };
    if (order[state.view]) go(order[state.view]);
  }

  // ------------------------------------------------------------------
  // Başlangıç
  // ------------------------------------------------------------------
  $("brandName").textContent = PROJECT.name;
  $("brand").addEventListener("click", () => go("site"));
  $("callPhone").href = PROJECT.phoneHref;
  $("callPhone").innerHTML = `${esc(PROJECT.phone)}<span>Telefonla arayın</span>`;
  $("callMail").href = "mailto:" + PROJECT.mail;
  $("callMail").innerHTML = `${esc(PROJECT.mail)}<span>E-posta gönderin</span>`;
  const callBtn = $("callBtn"), callBox = $("callBox");
  callBtn.addEventListener("click", (e) => { e.stopPropagation(); callBox.hidden = !callBox.hidden; callBtn.setAttribute("aria-expanded", String(!callBox.hidden)); });
  document.addEventListener("click", (e) => { if (!callBox.hidden && !callBox.contains(e.target)) { callBox.hidden = true; callBtn.setAttribute("aria-expanded", "false"); } });

  document.querySelectorAll(".daynight button").forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.mode)));

  $("roomPrev").addEventListener("click", () => stepRoom(-1));
  $("roomNext").addEventListener("click", () => stepRoom(1));
  document.addEventListener("keydown", (e) => {
    if (!$("intro").classList.contains("done")) { if (e.key === "Escape" || e.key === "Enter") endIntro(); return; }
    if (e.key === "Escape") back();
    if (state.view === "room" && e.key === "ArrowRight") stepRoom(1);
    if (state.view === "room" && e.key === "ArrowLeft") stepRoom(-1);
  });
  window.addEventListener("resize", hideTip);

  // Tanıtım ekranı
  const INTRO_MS = 5400;
  const [p1, p2] = PROJECT.partners;
  const logoHTML = (p, cls) => p.logo ? `<img class="${cls}" src="${esc(p.logo)}" alt="${esc(p.name)}">` : `<span class="${cls}" style="font-size:28px;font-weight:700">${esc(p.name)}</span>`;
  $("introLogos").innerHTML = logoHTML(p1, "l1") +
    `<svg class="intro-x" viewBox="0 0 24 24" aria-hidden="true"><line x1="2" y1="2" x2="22" y2="22"/><line x1="22" y1="2" x2="2" y2="22"/></svg>` +
    logoHTML(p2, "l2");
  $("introWith").textContent = PROJECT.partnerLine;
  $("intro").style.setProperty("--intro-ms", (INTRO_MS - 200) + "ms");

  let introTimer;
  function endIntro() {
    if ($("intro").classList.contains("done")) return;
    clearTimeout(introTimer);
    $("intro").classList.add("done");
    $("v-site").classList.add("enter");
    setTimeout(() => { $("intro").setAttribute("aria-hidden", "true"); $("v-site").classList.remove("enter"); }, 1700);
  }
  $("intro").addEventListener("click", endIntro);
  $("introSkip").addEventListener("click", (e) => { e.stopPropagation(); endIntro(); });
  introTimer = setTimeout(endIntro, reduced ? 1500 : INTRO_MS);

  renderSite();
  show("site");
}
