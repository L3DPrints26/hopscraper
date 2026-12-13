/* Hopscraper art pack: Blender renders (art/art.py, art/worlds.py) drawn by the game in place of its code-drawn shapes.
 *   art/w1/ .. art/w9/   one pack per world: blocks, block tops, the exit, sky and three parallax layers
 *                        (w1 also holds the pieces every world shares: coin, gem, note, spikes, the square's body;
 *                        w9 also holds Monster Woods' zombie, ogre and ghost parts)
 *   art/hz/              the hazards, shared by every world: saw, laser beam + emitter, key, locked door (leaf and
 *                        jamb per tile, lock, rail, strike plate), lava and molten gold, rocket launchers and rockets,
 *                        gas-vent nozzle, gravity-well core
 *   art/fx/              particle sprites for the game's world FX (leaves, petals, wood chips)
 *   art/xmas/            the holiday season's Christmas props (art/xmas/xmas.py), only fetched while the look is on
 * The game calls ART.* from a few hooks; each returns true when it drew, false to let the game draw its own version.
 * That fallback is per picture: a world with no pack, or a picture that hasn't loaded (or failed to), draws the old
 * code art, so a build without any of this still plays and looks exactly as before. Nothing here changes gameplay.
 * A world's pack is only fetched the first time something of that world is drawn, and the least recently used ones
 * are let go again: nine worlds of 1920x1080 backgrounds decoded at once is a lot to ask of an older iPhone.
 * Shipped next to the game: ios-app/scripts/copy-game.js copies art.js and every folder of PNGs here into www/art/. */
'use strict';
window.ART = (() => {
  const BASE = (document.currentScript && document.currentScript.src.replace(/[^/]*$/, '')) || 'art/';
  const ok = i => !!(i && i.complete && i.naturalWidth);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  // ---- the pieces every world shares: small, so they load straight away ----
  const FXN = ['leaf0', 'leaf1', 'leaf2', 'leaf3', 'petal', 'chip0', 'chip1'];
  const SHARED = ['coin', 'note', 'hero', 'spikes', 'spikes_v', 'spikes_l', 'spikes_r', 'gem0', 'gem1', 'gem2', 'gem3', 'gem4', 'gem5', 'gem6', 'gem7'];
  const IM = {}; let left = SHARED.length;
  FXN.forEach(n => { const i = new Image(); i.src = BASE + 'fx/' + n + '.png'; IM[n] = i; });   // (FX checks each one is loaded before using it)
  const A = { ready: false, on: true, IM };
  A.loaded = new Promise(res => SHARED.forEach(n => { const i = new Image(); i.onload = i.onerror = () => { if (--left === 0) { A.ready = true; res(); } }; i.src = BASE + 'w1/' + n + '.png'; IM[n] = i; }));

  // ---- per world: what its pack holds and how it is drawn ----
  // blk: the block body (4 variants, one per row), cap: the top that sits on any block open to the sky,
  // edge: the colour of the dark line where a block ends, layers: [picture, parallax speed, lift] back to front.
  const LAYERS = [['bg_far', .045, -175], ['bg_mid', .09, -135], ['bg_near', .18, -70]];
  const MONSTERS = ['z_torso', 'z_head', 'z_limb_l', 'z_limb_d', 'z_boot', 'o_legs', 'o_torso', 'o_head', 'o_club', 'o_fist', 'o_arm_f', 'o_arm_n', 'g_dome', 'g_tail'];
  const BG = ['bg_sky', 'bg_far', 'bg_mid', 'bg_near'];
  const WP = [
    { dir: 'w1', blk: 'stone', cap: 'grass_', edge: '10,16,28' },   // Green Fields (approved; art.py)
    { dir: 'w2', blk: 'blk', cap: 'top_', edge: '26,12,4' },         // Saw Mill
    { dir: 'w3', blk: 'blk', cap: 'top_', edge: '4,8,22' },          // Laser Lab
    { dir: 'w4', blk: 'blk', cap: 'top_', edge: '18,4,10' },         // Magma Core
    { dir: 'w5', blk: 'blk', cap: 'top_', edge: '4,2,14' },          // The Top
    { dir: 'w6', blk: 'blk', cap: 'top_', edge: '6,4,12' },          // Rocket Yard
    { dir: 'w7', blk: 'blk', cap: 'top_', edge: '6,6,10' },          // Low-G Zone
    { dir: 'w8', blk: 'blk', cap: 'top_', edge: '74,44,4' },         // Gilded Vale
    { dir: 'w9', blk: 'blk', cap: 'top_', edge: '8,6,2', extra: MONSTERS },   // Monster Woods (its monsters live in its pack)
  ];
  // THE HOLIDAY LOOK (the game's HOLIDAY SEASON): World 1 under snow. art/w1s/ is made from art/w1/ by art/snowpack.py
  // (same names, same shapes, grass turned to snow), so while A.snow is on, World 1 is simply drawn from that folder
  // instead - same draw calls, nothing extra per frame. The game sets A.snow; its chunk keys carry the look ('0s:'), so
  // blocks baked green are never reused under snow or the other way round.
  const WSNOW = { dir: 'w1s', blk: 'stone', cap: 'grass_', edge: '10,16,28' };
  WP.concat(WSNOW).forEach(w => { w.names = [0, 1, 2, 3].map(v => w.blk + v).concat(['left', 'mid', 'right'].map(k => w.cap + k), ['door'], BG, w.extra || []); });
  A.snow = false;
  const DOOR = [];   // the locked door, one picture per tile of it: dl_ leaf / dj_ jamb, column S/L/R, row S/T/M/B
  ['dl_', 'dj_'].forEach(k => ['S', 'L', 'R'].forEach(c => ['S', 'T', 'M', 'B'].forEach(r => DOOR.push(k + c + r))));
  const HZ = ['saw', 'lz_beam_p', 'lz_beam_c', 'lz_cap', 'key', 'lock', 'strap', 'strike', 'lava_body', 'lava_crest', 'gold_body', 'gold_crest',
    'rk_box_s', 'rk_box_h', 'rk_tube', 'rk_yoke', 'rk_shot', 'rk_seek', 'vent', 'well', 'bp_base', 'bp_cap', 'flag_pole', 'cv_l', 'cv_m', 'cv_r', 'cv_s'].concat(DOOR);
  const BPC = [3, 4, 5, 6, 7, 8, 9];   // the bounce pad's spring, rendered at each of these lengths (game px)
  BPC.forEach(n => HZ.push('bp_coil' + n));

  // ---- lazy packs ----
  // PK[key] = { im, left, done, t }. key is a world folder ('w3') or 'hz'. A pack is asked for on every draw that
  // needs it; the first ask starts the download and every ask until it lands gets null (= draw the code version).
  const PK = {}, MAXW = 3, onDone = [];
  function pack(key, names) {
    let p = PK[key];
    if (!p) {
      p = PK[key] = { im: {}, left: names.length, done: false, t: now(), key };
      names.forEach(n => { const i = new Image(); i.onload = i.onerror = () => { if (--p.left === 0 && PK[key] === p) { p.done = true; onDone.forEach(f => f(key)); } }; i.src = BASE + key + '/' + n + (/\.\w+$/.test(n) ? '' : '.png'); p.im[n] = i; });
      trim(key);
    }
    p.t = now();
    return p.done ? p : null;
  }
  // let go of the least recently used world packs (never one drawn in the last few seconds: in a climb two worlds are
  // on screen at once while the sky cross-fades). A pack let go is simply fetched again if it is needed again.
  function trim(keep) {
    const ws = Object.keys(PK).filter(k => k[0] === 'w' && k !== keep && now() - PK[k].t > 4000).sort((a, b) => PK[a].t - PK[b].t);
    const n = Object.keys(PK).filter(k => k[0] === 'w').length;
    for (let i = 0; i < n - MAXW && i < ws.length; i++) delete PK[ws[i]];
  }
  const wpOf = ti => (ti === 0 && A.snow) ? WSNOW : WP[ti];   // World 1's pack, or its snow pack while the holiday look is on
  const world = ti => { const w = A.on && wpOf(ti); return w ? pack(w.dir, w.names) : null; };
  const hz = () => A.on ? pack('hz', HZ) : null;
  // THE HOLIDAY DECORATIONS (the game's HOLIDAY DECOR): Christmas props rendered by art/xmas/xmas.py. The game keeps their
  // sizes and light points (XMD, from art/xmas/xmas.json) and asks for one picture at a time; the pack is only fetched
  // the first time one is asked for (in the season, with the look on) and gives nothing until all of it is in, so a
  // scene never shows half rendered props next to half code-drawn ones. A.under is the game's hook for the props that
  // stand between World 1's middle and near hills under the snow (see A.bg).
  const XMN = ['ginger', 'tree', 'cane', 'snowman', 'gifts', 'lamp', 'wreath', 'stocking', 'garland', 'bow', 'holly',
    'orn_r', 'orn_g', 'orn_b', 'bulb_r', 'bulb_y', 'bulb_g', 'bulb_b', 'tree2', 'ladder', 'adv', 'ginger2', 'bits'];
  const xmasPack = () => A.on ? pack('xmas', XMN) : null;
  A.xmas = n => { const p = xmasPack(), im = p && p.im[n]; return ok(im) ? im : null; };
  A.xmasReady = () => !!xmasPack();
  A.under = null;
  // is world ti's whole backdrop in? (asking starts the download.) The level map bakes a world's scene once, so it
  // waits for the real pictures instead of baking the code stand-in for good.
  A.bgReady = ti => { const p = world(ti); return !!p && BG.every(n => ok(p.im[n])); };
  A.load =key => new Promise(res => { const k = typeof key === 'number' ? wpOf(key) && wpOf(key).dir : key; if (!k) return res(); (k === 'hz' ? hz() : k === 'xmas' ? xmasPack() : k === WSNOW.dir ? pack(k, WSNOW.names) : world(WP.findIndex(w => w.dir === k)));
    const chk = () => (!PK[k] || PK[k].done) ? res() : setTimeout(chk, 30); chk(); });
  // Blocks are baked into the level's chunk canvases once, so a world's blocks that were baked as code art before its
  // pack arrived are thrown away here and re-baked with the pictures on the next frame (the lava in them, for 'hz').
  onDone.push(key => {
    try {
      if (typeof G === 'undefined' || !G || !G.L || !G.L.chunks) return;
      const pre = key === WSNOW.dir ? '0s:' : WP.findIndex(w => w.dir === key) + ':';   // (the snow pack's chunks are '0s:')
      for (const k of [...G.L.chunks.keys()]) if (key === 'hz' || k.indexOf(pre) === 0) G.L.chunks.delete(k);
    } catch (e) { }
  });
  const inLevel = () => A.on && A.ready && typeof G !== 'undefined' && G && G.L;

  // ---- background: sky, then three layers sliding at different speeds ----
  // Never touches globalAlpha: climb mode cross-fades two skies by running this through a proxy ctx whose alpha it
  // owns (drawBGFade). Each layer is trimmed to the rows that have art in them and drawn bottom-aligned.
  // Under each layer, down to the floor: its own bottom row's colour (averaged once), easing a little darker with depth
  // like ground falling into shade. The art settles into that single colour on its last rows (art/bg5.js), so this
  // carries on without a join; stretching the last rows instead smeared whatever stood on them into vertical streaks.
  // [colour, colour 130 px further down], or null when the canvas won't hand pixels back (a file:// page).
  const foot = img => {
    if (img._foot === undefined) {
      img._foot = null;
      try {
        const w = img.naturalWidth, c = document.createElement('canvas'); c.width = w; c.height = 1; const g = c.getContext('2d');
        g.drawImage(img, 0, img.naturalHeight - 1, w, 1, 0, 0, w, 1); const d = g.getImageData(0, 0, w, 1).data; let r = 0, gr = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
        const c3 = k => 'rgb(' + Math.round(r / w * k) + ',' + Math.round(gr / w * k) + ',' + Math.round(b / w * k) + ')';
        img._foot = [c3(1), c3(.86)];
      } catch (e) { }
    }
    return img._foot;
  };
  A.bg = (th, cx, cy, t, hy) => {
    const ti = WORLDS.indexOf(th), p = world(ti); if (!p) return false;
    const im = p.im; if (!BG.every(n => ok(im[n]))) return false;
    hz();   // whatever world is up next, its hazards will want drawing too
    // a climb changes world every CLIMB_BAND metres and cross-fades the sky: fetch the next band's world now, so it is
    // in by the time the fade starts instead of popping from code art to the pictures halfway through it
    // (the next world is the game's own rule, themeOf: floor(height / CLIMB_BAND) % 5)
    if (typeof G !== 'undefined' && G && (G.mode === 'endless' || G.mode === 'daily') && typeof CLIMB_BAND !== 'undefined') world((Math.floor(G.height / CLIMB_BAND) + 1) % 5);
    const pcy = hy != null ? hy : cy;
    ctx.drawImage(im.bg_sky, 0, 0, VW, VH);
    // the world's own live sky pieces still go on top of its painted sky
    if (QUAL && th.moonEarth) drawW6Sky(cy);    // Low-G: which planet hangs up there is per level
    if (QUAL && th.deco == 7) drawGoldRays(cx, t);
    (WP[ti].layers || LAYERS).forEach(([n, d, lift]) => {
      // under the holiday snow, the game's props go in just before the near hills (which hide their feet), lifted and
      // dropped with them
      if (n === 'bg_near' && ti === 0 && A.snow && A.under) A.under(cx, -Math.max(-60, Math.min(60, pcy * d * .25)));
      const img = im[n], h = img.naturalHeight * VH / 1080;
      // 1px overlap: at a fractional x both tiles' edges went soft and the sky showed through as a thin light line where
      // the picture repeats. The overlap alone hides it, so x stays fractional - rounding it made the slow home-screen
      // scroll visibly step a pixel at a time
      let ox = -((cx * d) % VW); if (ox > 0) ox -= VW;
      const oy = lift - Math.max(-60, Math.min(60, pcy * d * .25));   // (the layers sit up behind the level)
      for (let x = ox; x < VW; x += VW) ctx.drawImage(img, x, oy + VH - h, VW + 1, h);
      if (oy < 0) {   // (carried on down to the floor)
        const f = foot(img);
        if (f) { const y0 = oy + VH - 1, g = ctx.createLinearGradient(0, y0, 0, y0 + 130); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); ctx.fillStyle = g; ctx.fillRect(0, y0, VW, 1 - oy); }
        else for (let x = ox; x < VW; x += VW) ctx.drawImage(img, 0, img.naturalHeight - 1, img.naturalWidth, 1, x, oy + VH - 1, VW + 1, 1 - oy);
      }
    });
    if (QUAL) bgFx(th.deco, cx, cy, t);   // the world's own sky life (birds, sawdust, embers...) still drifts over it
    return true;
  };

  // ---- solid blocks: a body that runs on seamlessly, the world's top on any block open to the sky, dark edges where it ends ----
  // Variants 0 and 2 share one brick bond and join each other seamlessly, 1 and 3 the other (art/worlds.py courses()), and
  // any variant sits on any other. So a row keeps its bond (rows still alternate 0/3/2/1 as before) and picks between that
  // bond's two pictures tile by tile: a thick wall is no longer the same brick every 24 px.
  // mask: 1 up, 2 down, 4 left, 8 right are solid; 16 / 32 the tile up-left / up-right is solid (a wall rising beside this
  // floor): the top then stops at that wall's face instead of poking a tab out over it.
  const mix = (x, y) => { let h = Math.imul(x, 0x9E3779B1) ^ Math.imul(y + 977, 0x85EBCA77); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); return (h >>> 13) & 1; };
  A.solid = (ti, mask, x, y, px, py) => {
    const p = world(ti); if (!p) return false;
    const w = WP[ti], im = p.im, st = im[w.blk + (((((y * 7) % 4) + 4) % 4 & 1) + 2 * mix(x, y))];
    if (!ok(st)) return false;
    ctx.drawImage(st, 16, 16, 96, 96, px, py, TS, TS);
    const up = mask & 1, dn = mask & 2, lf = mask & 4, rt = mask & 8;
    ctx.fillStyle = 'rgba(' + w.edge + ',.55)';
    if (!lf) ctx.fillRect(px, py, 1.5, TS);
    if (!rt) ctx.fillRect(px + TS - 1.5, py, 1.5, TS);
    if (!dn) { const g = ctx.createLinearGradient(0, py + TS - 6, 0, py + TS); g.addColorStop(0, 'rgba(' + w.edge + ',0)'); g.addColorStop(1, 'rgba(' + w.edge + ',.55)'); ctx.fillStyle = g; ctx.fillRect(px, py + TS - 6, TS, 6); }
    if (!up) {
      const L = im[w.cap + 'left'], R = im[w.cap + 'right'], wl = mask & 16, wr = mask & 32;
      if (wl || wr) { ctx.save(); ctx.beginPath(); ctx.rect(wl ? px : px - 4, py - 4, (wr ? px + TS : px + 28) - (wl ? px : px - 4), 32); ctx.clip(); }
      if (!lf && !rt && ok(L) && ok(R)) { ctx.save(); ctx.beginPath(); ctx.rect(px - 4, py - 4, 16, 32); ctx.clip(); ctx.drawImage(L, px - 4, py - 4, 32, 32); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(px + 12, py - 4, 16, 32); ctx.clip(); ctx.drawImage(R, px - 4, py - 4, 32, 32); ctx.restore(); }
      else { const c = im[w.cap + (!lf ? 'left' : !rt ? 'right' : 'mid')]; if (ok(c)) ctx.drawImage(c, px - 4, py - 4, 32, 32); }
      if (wl || wr) ctx.restore();
    }
    return true;
  };
  // ceiling and wall spikes have pictures of their own (art.py spikes_turned: the same pieces turned in the scene, so
  // they keep the top-left light); turning the floor picture, the fallback, turned its light round with it
  const SPK = { 'v': 'spikes_v', '<': 'spikes_l', '>': 'spikes_r' };
  A.spike = (ti, c, px, py) => {
    if (!(A.on && ok(IM.spikes))) return false;
    const own = SPK[c] && IM[SPK[c]];
    if (ok(own)) { ctx.drawImage(own, px - 4, py - 4, 32, 32); return true; }
    const r = { '^': 0, '>': Math.PI / 2, 'v': Math.PI, '<': -Math.PI / 2 }[c];
    ctx.save(); ctx.translate(px + 12, py + 12); ctx.rotate(r); ctx.drawImage(IM.spikes, -16, -16, 32, 32); ctx.restore();
    return true;
  };

  // ---- pickups and the exit (coin, gem and note are the same in every world, just like the code versions) ----
  A.coin = (x, y, r, sp) => {
    if (!inLevel() || !ok(IM.coin)) return false;
    const c = Math.cos(sp || 0), w = (c < 0 ? -1 : 1) * Math.max(.36, Math.abs(c)), S = 2 * r / .68;
    ctx.save(); ctx.translate(x, y); ctx.scale(w, 1); ctx.drawImage(IM.coin, -S / 2, -S / 2, S, S); ctx.restore();
    return true;
  };
  A.gem = (x, y, r, col) => {
    if (!inLevel() || col !== '#5ff4ff') return false;
    const S = 2.2 * r / .6, f = Math.floor(gtime * 10) % 8;
    if (!ok(IM['gem' + f])) return false;
    ctx.drawImage(IM['gem' + f], x - S / 2, y - S / 2, S, S);
    return true;
  };
  A.note = (n, t) => {
    if (!inLevel() || !ok(IM.note)) return false;
    const b = Math.sin(t * 2.5) * 3, r = Math.sin(t * 1.7) * .12;
    ctx.save(); ctx.translate(n.x, n.y + b); ctx.globalAlpha = .3; ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(0, 0, 15 + Math.sin(t * 4) * 1.5, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.rotate(r); ctx.drawImage(IM.note, -16, -16, 32, 32); ctx.restore();
    return true;
  };
  A.exit = (L, th, t) => {
    if (!inLevel()) return false;
    const p = world(WORLDS.indexOf(th)); if (!p || !ok(p.im.door)) return false;
    const px = L.exit.x * TS, py = L.exit.y * TS;
    ctx.save(); ctx.shadowColor = th.acc; ctx.shadowBlur = 16 + Math.sin(t * 4) * 4; ctx.drawImage(p.im.door, px - 4, py - 18, 32, 48); ctx.restore();
    return true;
  };

  // ---- hazards ----
  // the saw: called inside drawSaw with the blade's centre already at the origin and its spin already applied
  A.saw = () => {
    const p = hz(); if (!p || !ok(p.im.saw)) return false;
    ctx.drawImage(p.im.saw, -17, -17, 34, 34);
    return true;
  };
  // a FIRING laser tile ('v' or 'h' run; the lone 'p' kind stays code-drawn). Same bar as the code's - near-black rim,
  // saturated body, white core - lit as a tube. The picture is one tile long and the same all the way down, so it is
  // slid along the beam (energy running down it); held still on Low graphics and under Reduce Motion.
  A.beam = (c, o, px, py) => {
    if (o !== 'v' && o !== 'h') return false;
    const p = hz(), im = p && p.im[c === 'l' ? 'lz_beam_p' : 'lz_beam_c']; if (!ok(im)) return false;
    const off = (QUAL && !RM()) ? (gtime * 40) % TS : 0;
    ctx.save();
    if (o === 'h') { ctx.translate(px + TS / 2, py + TS / 2); ctx.rotate(Math.PI / 2); ctx.translate(-TS / 2, -TS / 2); } else ctx.translate(px, py);
    ctx.beginPath(); ctx.rect(0, 0, TS, TS); ctx.clip();
    ctx.drawImage(im, 0, off, TS, TS); if (off > 0) ctx.drawImage(im, 0, off - TS, TS, TS);
    ctx.restore();
    return true;
  };
  // an emitter housing at the end of a run (laserCap's place). The lens is the same 14x3 window the code fills, and it
  // is filled the same way: white while firing, the charge gauge (in the laser's colour) while armed.
  A.lzCap = (cx, cy, cw, ch, horz, on, w, col, fl) => {
    const p = hz(), im = p && p.im.lz_cap; if (!ok(im)) return false;
    const lw = (horz ? cw : ch) - 4, lh = (horz ? ch : cw) - 4;
    ctx.save(); ctx.translate(cx + cw / 2, cy + ch / 2); if (!horz) ctx.rotate(Math.PI / 2);
    ctx.drawImage(im, -12, -6, 24, 12);
    if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-lw / 2, -lh / 2, lw, lh); }
    else if (w > 0) { ctx.globalAlpha = fl; ctx.fillStyle = col; if (horz) ctx.fillRect(-lw / 2, -lh / 2, lw * w, lh); else ctx.fillRect(lw / 2 - lw * w, -lh / 2, lw * w, lh); ctx.globalAlpha = 1; }
    ctx.restore();
    return true;
  };
  // LAVA. The melt is baked into the chunks like the blocks (A.lava); on a pool's top tile it only starts 8 px down,
  // which is exactly where the hurt box starts. The crest (A.lavaTop) is drawn over it every frame and slides along, the
  // code's travelling wave; held still on Low graphics and under Reduce Motion. The Gilded Vale pours molten gold.
  const melt = (th, part) => { const p = hz(), im = p && p.im[(th && th.deco == 7 ? 'gold' : 'lava') + part]; return ok(im) ? im : null; };
  const isGold = th => !!(th && th.deco == 7);
  // Where a pool or a fall is open to the air (e bits from the game's lavaEdge: 4 left, 8 right, 16 below) the melt keeps
  // a skin: a dark crust line, a hot bright line just inside it and a little shade, like the crest's own bright line, and
  // the bottom of a fall hangs in rounded drips instead of ending square. All inside the tile, so the picture never
  // reaches past what can hurt you (the corners it rounds off are a few px of the hurt box at most).
  const RIM = { lava: ['rgba(58,8,4,.9)', 'rgba(255,214,120,.8)', 'rgba(120,18,0,.3)'], gold: ['rgba(84,44,0,.9)', 'rgba(255,246,190,.85)', 'rgba(150,80,0,.28)'] };
  function meltEdge(px, py, d, e) {   // -> [outline of the melt in this tile (closed), its open edges (to stroke)]
    const oL = e & 4, oR = e & 8, oB = e & 16, R = 6, y0 = py + d, yb = py + TS;
    const bot = x => {   // the bottom of a fall: a few round drips of different sizes (world-anchored, so they run on across
      // tiles), the outer corners rounded where a side is open too
      const a = Math.max(0, Math.cos(x * 2 * Math.PI / 14 + 1.7 * Math.sin(x * .11))), dr = Math.pow(a, 1.4) * (3.0 + 1.4 * Math.sin(x * .23 + 1));
      let y = yb - 4.4 + dr;
      if (oL && x < px + R) y = Math.min(y, yb - 4.4 - R + Math.sqrt(Math.max(0, R * R - (px + R - x) * (px + R - x))));
      if (oR && x > px + TS - R) y = Math.min(y, yb - 4.4 - R + Math.sqrt(Math.max(0, R * R - (x - px - TS + R) * (x - px - TS + R))));
      return y;
    };
    // (the outline reaches a pixel past the tile on its closed sides, so tile meets tile without an antialiased seam)
    const shape = new Path2D(), rim = new Path2D(), xl = oL ? px : px - 1, xr = oR ? px + TS : px + TS + 1, yt = d ? y0 : y0 - 1;
    shape.moveTo(xl, yt); shape.lineTo(xr, yt);
    if (oB) { shape.lineTo(xr, bot(px + TS)); for (let x = px + TS; x >= px - .01; x -= 1) shape.lineTo(x, bot(x)); shape.lineTo(xl, bot(px)); }
    else { shape.lineTo(xr, yb + 1); shape.lineTo(xl, yb + 1); }
    shape.closePath();
    if (oL) { rim.moveTo(px, y0); rim.lineTo(px, oB ? bot(px) : yb); }
    if (oB) { if (!oL) rim.moveTo(px, bot(px)); for (let x = px + 1; x <= px + TS + .01; x += 1) rim.lineTo(x, bot(x)); }
    if (oR) { if (!oB) rim.moveTo(px + TS, yb); rim.lineTo(px + TS, y0); }
    return [shape, rim];
  }
  // The melt picture repeats every 2 tiles each way, and wraps. Its mirror images join it (and each other) just as
  // seamlessly - the edge a mirrored copy turns outward is the same edge again - so each 2x2-tile cell of a pool, a fall or
  // the rising lava takes one of the four (as is, flipped across, up, or both) by a hash of where it is: a big body of
  // lava stops being one blob pattern stamped every 48 px (most of all the rising lava's top, finding 6's "o'o'o'").
  const flips = im => im._fl || (im._fl = [0, 1, 2, 3].map(f => {
    if (!f) return im;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
    g.translate(f & 1 ? c.width : 0, f & 2 ? c.height : 0); g.scale(f & 1 ? -1 : 1, f & 2 ? -1 : 1); g.drawImage(im, 0, 0); return c;
  }));
  const cellFlip = (cx, cy) => { let h = Math.imul(cx, 0x27d4eb2d) ^ Math.imul(cy + 31, 0x165667b1); h ^= h >>> 15; return (Math.imul(h, 0x2C1B3C6D) >>> 28) & 3; };
  A.lava = (ti, e, px, py) => {
    const th = WORLDS[ti], im = melt(th, '_body'); if (!im) return false;
    if (typeof e === 'boolean') e = e ? 1 : 0;   // (an older caller: only "is it a surface")
    // each tile takes its own quarter of its cell's picture; a surface tile's melt starts 8 px down (where the hurt box
    // starts) and the crest goes on over it live (lavaTop)
    const k = im.naturalWidth / (2 * TS), sx = (((px / TS) % 2 + 2) % 2) * TS * k, sy = (((py / TS) % 2 + 2) % 2) * TS * k, d = e & 1 ? 8 : 0;
    const src = flips(im)[cellFlip(Math.floor(px / (2 * TS)), Math.floor(py / (2 * TS)))], open = e & 28;
    let sh = null, rim = null;
    if (open) { [sh, rim] = meltEdge(px, py, d, e); ctx.save(); ctx.clip(sh); }
    ctx.drawImage(src, sx, sy + d * k, TS * k, (TS - d) * k, px, py + d, TS, TS - d);
    if (e & 2) {   // pouring out from under a block: in its shadow for the first few px
      const g = ctx.createLinearGradient(0, py, 0, py + 6); g.addColorStop(0, 'rgba(40,6,0,.5)'); g.addColorStop(1, 'rgba(40,6,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, TS, 6);
    }
    if (open) {
      const c = RIM[isGold(th) ? 'gold' : 'lava'];
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = c[2]; ctx.lineWidth = 9; ctx.stroke(rim);
      ctx.strokeStyle = c[1]; ctx.lineWidth = 4.6; ctx.stroke(rim);
      ctx.strokeStyle = c[0]; ctx.lineWidth = 2.4; ctx.stroke(rim);
      ctx.restore();
    }
    return true;
  };
  // The crest, cut in two. Its top rows are a glow standing over the surface; drawn as it was, tile by tile, that glow
  // was a pale box with square ends the exact width of the pool. Now it fades out over the last tile at each end of a run
  // (e: 32 / 64 = the tile to the left / right is more surface). The rest, the bright crest line itself, comes from one
  // long strip made once from the tile picture with its waves spaced unevenly
  // (STRIP tiles before it repeats), so a long run, and the rising lava most of all, isn't one bump stamped every 24 px.
  // Where the surface ends in the air (e 4 / 8) its corner is rounded off.
  const GLOW_ROWS = 26, STRIP = 16;
  function crestParts(th, im) {
    const p = hz(), key = isGold(th) ? 'gold' : 'lava', c0 = p['crest_' + key];
    if (c0 && c0.src === im) return c0;
    const k = im.naturalWidth / TS, gh = GLOW_ROWS * k / 4, H = im.naturalHeight - gh;
    const glow = [0, 1, 2, 3].map(v => {   // 0 plain, 1 fades out to the left, 2 to the right, 3 both
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = Math.ceil(gh); const g = c.getContext('2d');
      g.drawImage(im, 0, 0, im.naturalWidth, gh, 0, 0, c.width, gh);
      if (v) {
        const f = g.createLinearGradient(0, 0, c.width, 0), e = [0, .08, .2, .38, .6, .8, 1].map(u => u * u * (3 - 2 * u));
        for (let i = 0; i <= 6; i++) { const u = i / 6, a = Math.min(v & 1 ? e[i] : 1, v & 2 ? e[6 - i] : 1); f.addColorStop(u, 'rgba(0,0,0,' + a.toFixed(3) + ')'); }
        g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, c.width, c.height);
      }
      return c;
    });
    // column by column, the waves spaced unevenly by a smooth warp that comes round to itself over the strip. (Not lifted
    // or dropped: the crest's solid band only just covers the top of the melt under it, at y 8.)
    const s = document.createElement('canvas'), W = STRIP * TS; s.width = W * k; s.height = Math.ceil(H); const g = s.getContext('2d');
    for (let cx = 0; cx < s.width; cx++) {
      const u = cx / k, a = 2 * Math.PI * u / W;
      const wx = 3.2 * Math.sin(3 * a) + 2.1 * Math.sin(5 * a + 1.3) + 1.2 * Math.sin(11 * a + .4);
      const sxx = ((((u + wx) % TS) + TS) % TS) * k;
      g.drawImage(im, Math.min(im.naturalWidth - 1, Math.floor(sxx)), gh, 1, H, cx, 0, 1, H);
    }
    return p['crest_' + key] = { src: im, glow, strip: s, k, gh: gh / k, sh: s.height / k };
  }
  // the crest strip along world x from xa to xb, its top at y, slid along by o px (the travelling wave)
  function crestRun(cp, xa, xb, y, o) {
    const W = STRIP * TS, k = cp.k;
    for (let x = xa; x < xb - .001;) {
      const u = ((((x + o) % W) + W) % W), n = Math.min(W - u, xb - x);
      ctx.drawImage(cp.strip, u * k, 0, n * k, cp.strip.height, x, y, n, cp.sh); x += n;
    }
  }
  A.lavaTop = (th, px, py, t, e) => {
    const im = melt(th, '_crest'); if (!im || !melt(th, '_body')) return false;
    e = e || 0; const cp = crestParts(th, im);
    ctx.drawImage(cp.glow[(e & 32 ? 0 : 1) | (e & 64 ? 0 : 2)], px, py, TS, cp.gh);
    const o = (QUAL && !RM()) ? (t * 14) % (STRIP * TS) : 0, oL = e & 4, oR = e & 8;
    if (oL || oR) {   // (a pixel past the tile on a side that carries on, so the clip's soft edge isn't a seam there)
      const x0 = oL ? px : px - 1, w = (oR ? px + TS : px + TS + 1) - x0;
      ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, py + 3, w, TS - 3, [oL ? 6 : 0, oR ? 6 : 0, 0, 0]) : ctx.rect(x0, py + 3, w, TS - 3); ctx.clip();
    }
    crestRun(cp, px, px + TS, py + cp.gh, o);
    if (oL || oR) ctx.restore();
    return true;
  };
  // the rising lava (climbs and Endless): the same melt, put together into one 8x8-tile block once so a screenful is a
  // handful of draws, riding UP WITH ITS SURFACE (owner: pinned to the world it looked like a fixed picture being uncovered, not lava
  // rising), churning slowly sideways, with bubbles rising through it that pop at the top; deeper down it darkens
  A.rise = (ly, x0, x1, t) => {
    const p = hz(), body = melt(null, '_body'), crest = melt(null, '_crest'); if (!body || !crest) return false;
    // (16 x 8 tiles of it, each 2x2-tile cell one of the melt's mirror images, see flips: it repeats every 384 px, not 48)
    let blk = p.riseBlk;
    if (!blk) { blk = p.riseBlk = document.createElement('canvas'); blk.width = 768; blk.height = 384; const g = blk.getContext('2d'), F = flips(body); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) g.drawImage(F[cellFlip(i, j)], i * 96, j * 96, 96, 96); }
    const BW = 16 * TS, B = 8 * TS, y1 = Math.min(ly + VH + 200, G.cam.y + VH + 30);
    if (y1 > ly) {
      ctx.save(); ctx.beginPath(); ctx.rect(x0, ly, x1 - x0, y1 - ly); ctx.clip();
      const mv = QUAL && !RM(), sx = mv ? (t * 9) % BW : 0, top = Math.round(ly) - 4;
      for (let y = top; y < y1; y += B) for (let x = Math.floor((x0 - sx) / BW) * BW + sx; x < x1; x += BW) ctx.drawImage(blk, x, y, BW, B);
      if (mv) { const w = x1 - x0; ctx.fillStyle = '#ffe08a'; for (let i = 0; i < 9; i++) { const d = (i * 41 + t * (22 + i % 3 * 6)) % 110, bx = x0 + ((i * 173 + Math.sin(t * 0.8 + i) * 18) % w + w) % w, by = ly + 104 - d;
        ctx.globalAlpha = Math.min(1, d / 30) * Math.min(1, (110 - d) / 18) * 0.75; ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, 7); ctx.fill() } ctx.globalAlpha = 1 }
      const g = ctx.createLinearGradient(0, ly + 30, 0, ly + 220); g.addColorStop(0, 'rgba(90,8,16,0)'); g.addColorStop(1, 'rgba(90,8,16,.62)');
      ctx.fillStyle = g; ctx.fillRect(x0, ly + 30, x1 - x0, y1 - ly - 30); ctx.restore();
    }
    const cp = crestParts(null, crest), o = (QUAL && !RM()) ? (t * 14) % (STRIP * TS) : 0;
    ctx.drawImage(cp.glow[0], x0, ly - 8, x1 - x0, cp.gh);
    crestRun(cp, x0, x1, ly - 8 + cp.gh, o);
    return true;
  };
  // ROCKET YARD. Each piece takes the code version's exact footprint and leaves it every telegraph: the fuse bar in the
  // housing's bottom slot, the muzzle and sensor lenses, the scanner collar and sweep, the flame, the lock hoop.
  const hzImg = n => { const p = hz(), im = p && p.im[n]; return ok(im) ? im : null; };
  A.rkBox = (x, y, hm) => { const im = hzImg(hm ? 'rk_box_h' : 'rk_box_s'); if (!im) return false; ctx.drawImage(im, x - 4, y - 4, 32, 32); return true; };
  // these three are called with the piece's own pivot at the origin and its turn already applied (pointing along +x)
  A.rkTube = () => { const im = hzImg('rk_tube'); if (!im) return false; ctx.drawImage(im, -16, -16, 32, 32); return true; };
  A.rkYoke = () => { const im = hzImg('rk_yoke'); if (!im) return false; ctx.drawImage(im, -16, -16, 32, 32); return true; };
  A.rocket = seek => { const im = hzImg(seek ? 'rk_seek' : 'rk_shot'); if (!im) return false; ctx.drawImage(im, -16, -16, 32, 32); return true; };
  // LOW-G. A vent's nozzle (up = on a floor, blowing up; otherwise hung under a ceiling, blowing down) - the code still
  // blinks its three lights on top. A gravity well's core, called with the well's centre at the origin; its accretion
  // ring turns slowly (still on Low graphics and under Reduce Motion).
  A.vent = (mx, my, up) => {
    const im = hzImg('vent'); if (!im) return false;
    ctx.save(); ctx.translate(mx, up ? my - 3 : my + 3); if (!up) ctx.scale(1, -1); ctx.drawImage(im, -16, -8, 32, 16); ctx.restore();
    return true;
  };
  A.well = t => {
    const im = hzImg('well'); if (!im) return false;
    ctx.save(); if (QUAL && !RM()) ctx.rotate(t * .6); ctx.drawImage(im, -16, -16, 32, 32); ctx.restore();
    return true;
  };
  // CHECKPOINT: the flag's pole on its footing (worlds.py flag_pole), in the code pole's place; drawFlag still raises and
  // flies the cloth from x 8 of the tile and does the whip when you reach it
  A.flagPole = (px, py) => { const im = hzImg('flag_pole'); if (!im) return false; ctx.drawImage(im, px - 4, py - 14, 24, 40); return true; };
  // CONVEYOR BELT, one tile: k 'l' / 'r' the ends of a run, 'm' the middle, 's' a belt one tile long (worlds.py belt). The
  // game still runs the chevrons along its top
  A.belt = (k, px, py) => { const im = hzImg('cv_' + k); if (!im) return false; ctx.drawImage(im, px - 4, py - 4, 32, 32); return true; };
  // BOUNCE PAD, the tile at (px, py): the footing on the floor, the spring, the pink cap. drawWorld works the twang and
  // hands it over: c = how far the cap is pushed down from rest (game px; below 0 = up past rest), wb = its rock
  // (radians), sq = its squash (x scale). The spring is the rendered length nearest the gap it has to fill, stretched the
  // last bit, so a slammed pad shows its coils bunched up. Cap top at rest is y 10.5 of the tile; the footing ends on y 24.
  A.pad = (px, py, c, wb, sq) => {
    const p = hz(); if (!p) return false; const im = p.im;
    const L = 7 - c; let n = BPC[0]; for (const k of BPC) if (Math.abs(k - L) < Math.abs(n - L)) n = k;
    const co = im['bp_coil' + n]; if (!ok(co) || !ok(im.bp_base) || !ok(im.bp_cap)) return false;
    const s = L / n; ctx.drawImage(co, px + 4, py + 22 - 10.5 * s, 16, 12 * s);   // (bottom end tucked behind the footing)
    ctx.drawImage(im.bp_base, px - 4, py + 18, 32, 8);
    ctx.save(); ctx.translate(px + 12, py + 13 + c); if (wb) ctx.rotate(wb); if (sq !== 1) ctx.scale(sq, 1);
    ctx.drawImage(im.bp_cap, -16, -5, 32, 10); ctx.restore();
    return true;
  };
  // MONSTERS (Monster Woods: zombie, ogre, ghost). Cut-out parts the game's own drawZombie / drawOgreStuff / drawGhosts
  // pose: every walk cycle, wind-up, telegraph and face movement is still computed there, these only put a rendered
  // body part where the code's shape was. ART.mon() is null until all of them are in (then the code shapes draw).
  //   part(n, x, y, w, h)          the picture centred on (x, y), w x h (its frame in the code's units)
  //   limb(n, x0, y0, x1, y1, wd)  a rounded limb stretched from one joint to the next, wd thick
  //   tail(x, dp)                  a ghost tail hanging from y=4 at x, as long as the code's waver dp makes it
  let MON = null, MONP = null;
  A.mon = () => {
    const p = world(8); if (!p) return null;
    if (MONP === p) return MON;
    if (!MONSTERS.every(n => ok(p.im[n]))) return null;
    const im = p.im; MONP = p;
    return MON = {
      part: (n, x, y, w, h) => ctx.drawImage(im[n], x - w / 2, y - h / 2, w, h),
      limb: (n, x0, y0, x1, y1, wd) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), sx = (L + wd) / 22, sy = wd / 6;
        ctx.save(); ctx.translate((x0 + x1) / 2, (y0 + y1) / 2); ctx.rotate(Math.atan2(dy, dx)); ctx.drawImage(im[n], -12 * sx, -4 * sy, 24 * sx, 8 * sy); ctx.restore(); },
      tail: (x, dp) => { const sy = Math.max(.25, (dp - 2) * .7 / 11); ctx.save(); ctx.translate(x, 4); ctx.scale(1, sy); ctx.drawImage(im.g_tail, -6, -2, 12, 14); ctx.restore(); },
    };
  };
  // the key (in the level and on the HUD): s is the code's own size, 14 in the level
  A.key = (x, y, s) => {
    const p = hz(), im = p && p.im.key; if (!ok(im)) return false;
    const S = 32 * s / 14; ctx.drawImage(im, x - S / 2, y - S / 2, S, S);
    return true;
  };
  // a LOCKED DOOR tile, v=0 the leaf, v=1 the jamb it leaves standing. Only the picture changes: drawWorld still decides
  // which part shows, swings the leaf and darkens it exactly as before. Each tile is put together once (its cell of the
  // door, plus the lock, its rail and the strike plate where the code puts them) at 4 px per game px, tile + 4 px all
  // round, the same footprint as the code's 32x32 door sprites.
  const DC = {};
  A.door = (dm, v, px, py) => {
    const p = hz(); if (!p) return false;
    const key = v + ':' + dm; let c = DC[key];
    if (c === undefined) {
      c = DC[key] = null;
      const up = dm & 1, dn = dm & 2, lf = dm & 4, rt = dm & 8, lk = dm & 16;
      if (lf && rt) return false;   // (no level has a door three wide: that one stays code-drawn)
      const im = p.im[(v ? 'dj_' : 'dl_') + (lf ? 'R' : rt ? 'L' : 'S') + (up && dn ? 'M' : up ? 'B' : dn ? 'T' : 'S')];
      const need = v ? (lk && !rt ? ['strike'] : []) : (lk ? ['lock'].concat(up || dn ? ['strap'] : []) : []);
      if (!ok(im) || !need.every(n => ok(p.im[n]))) { delete DC[key]; return false; }   // (not yet: ask again next frame)
      c = DC[key] = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.drawImage(im, 16, 16, 96, 96, 16, 16, 96, 96);
      const put = (n, x, y) => g.drawImage(p.im[n], (x + 4 - 16) * 4, (y + 4 - 16) * 4, 128, 128);   // a 32 px sprite centred on (x,y) of the tile
      if (!v && lk && (up || dn)) put('strap', 12 + (rt ? .5 : 0) - (lf ? .5 : 0), 12);
      if (!v && lk) put('lock', 12 + (rt ? 4 : 0), 12);
      if (v && lk && !rt) put('strike', 21.2, 11.5);
    }
    if (!c) return false;
    ctx.drawImage(c, px - 4, py - 4, 32, 32);
    return true;
  };

  // ---- the 3D wordmark (art/logo.py -> art/ui/logo.png + one picture per letter): title screen, main menu, credits ----
  // bottom = where the bottom of the picture sits; w = its width (default 580). still = no wave, no shine (Reduce Motion).
  // A gentle swell rolls through the word, H first: each letter bobs a few px and tips a hair with the slope, like a
  // float on the sea. The letters (art/logo_letters.sh) are logo_N.png (letter + its outline) and logo_Nc.png (the bare
  // letter, same box); LOGO_AT is their boxes in logo.png's frame. All the outlines go down first, then the bare letters,
  // the outer ones first, so no neighbour's outline cuts into a letter and the ones that touch overlap as in the 3D render.
  // logo.png stands in until the letters have loaded (and is the still picture); without either the game draws its own.
  const LOGO = new Image(); LOGO.src = BASE + 'ui/logo.png'; IM.logo = LOGO;
  const LOGO_AT = { w: 1800, h: 447, at: [[71,163,202,213],[249,137,206,227],[420,149,171,208],[583,137,170,208],[731,127,182,208],[907,102,175,226],[1063,108,190,210],[1236,99,178,204],[1379,72,178,224],[1532,79,197,210]] };   // (written by art/logo_letters.sh) each letter's x, y, w, h in logo.png's frame
  const WAVE = { amp: 4.5, tip: .022, speed: 2.2, len: 1750 };   // px up and down (at 580 wide), radians of tip, radians a second, wavelength in logo.png px
  const LET = LOGO_AT.at.map((b, i) => { const o = new Image(), c = new Image(); o.src = BASE + 'ui/logo_' + i + '.png'; c.src = BASE + 'ui/logo_' + i + 'c.png'; return { b, o, c }; });
  const mid = b => Math.abs(b[0] + b[2] / 2 - LOGO_AT.w / 2), BACK = LET.map((_, i) => i).sort((i, j) => mid(LET[j].b) - mid(LET[i].b));
  const okIm = im => im.complete && im.naturalWidth > 0;
  const sized = (im, q) => {   // a letter scaled once to the screen's resolution, halving first so it doesn't shimmer as it moves
    let src = im, w = im.naturalWidth, h = im.naturalHeight; const tw = Math.max(1, Math.round(w * q)), th = Math.max(1, Math.round(h * q));
    for (;;) {
      const last = w / 2 < tw, c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = w = last ? tw : Math.ceil(w / 2); c.height = h = last ? th : Math.ceil(h / 2);
      g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h); src = c; if (last) return c;
    }
  };
  // SNOW ON THE WORDMARK (the holiday look): the grass on top of every letter turned to snow, keeping the render's own
  // light, so the letters read as snow-capped. Made once per picture (a letter scaled to the screen is ~200 px square,
  // so this is a few milliseconds the first time the menu shows in the season). A page that can't read its own pixels
  // back (opened straight from a file) gets a plain white band along each letter's top edge instead.
  const snowed = src => {
    const c = document.createElement('canvas'); c.width = src.width || src.naturalWidth; c.height = src.height || src.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0);
    try {
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], gr = p[i + 1], b = p[i + 2]; if (!p[i + 3] || gr <= r + 18 || gr <= b + 8) continue;
        const v = Math.min(1, 0.55 + (r + gr + b) / 765 * 0.6);   // the grass's light, as snow from blue shade to white
        p[i] = 225 * v + 20; p[i + 1] = 238 * v + 14; p[i + 2] = 255 * v;
      }
      g.putImageData(d, 0, 0);
    } catch (e) {
      const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const h = m.getContext('2d'), dy = Math.max(2, c.height * 0.07);
      h.drawImage(src, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = '#f3f8ff'; h.fillRect(0, 0, m.width, m.height);
      h.globalCompositeOperation = 'destination-out'; h.drawImage(src, 0, dy);
      g.globalCompositeOperation = 'source-atop'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-over';
    }
    return c;
  };
  let LS = null, LC = null, LQ = 0, LCS = null, LQS = 0, LOGOS = null;
  A.dropSnow = () => { LCS = null; LOGOS = null; };   // (the game's dropBakes: iOS can empty canvases while the app is away)
  A.logo = (t, bottom, w, still, snow) => {
    if (!A.on) return false;
    const lets = LET.every(L => okIm(L.o) && okIm(L.c));
    if (!lets && !okIm(LOGO)) return false;
    const W = w || 580, s = W / LOGO_AT.w, H = LOGO_AT.h * s, x = VW / 2 - W / 2, k = Math.max(1, Math.min(3, ctx.getTransform().a || 1));
    if (!lets || (still && okIm(LOGO))) {   // the whole picture (the letters not in yet, or standing still)
      const H = W * LOGO.naturalHeight / LOGO.naturalWidth, y = bottom - H + (still ? 0 : Math.sin(t * 1.6) * 6);
      const pic = snow ? (LOGOS || (LOGOS = snowed(LOGO))) : LOGO;
      if (still) { ctx.drawImage(pic, x, y, W, H); return true; }
      const cw = Math.ceil(W * k), ch = Math.ceil(H * k);
      if (!LS || LS.width !== cw || LS.height !== ch) { LS = document.createElement('canvas'); LS.width = cw; LS.height = ch; }
      const g = LS.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch); g.drawImage(pic, 0, 0, cw, ch);
      logoShine(g, t, k, cw, ch); ctx.drawImage(LS, x, y, W, H); return true;
    }
    // the letters, composed at the screen's own resolution so they stay sharp; P = room above and below for the wave
    const q = s * k, A0 = WAVE.amp * W / 580, P = Math.ceil(A0 + 4), cw = Math.ceil(W * k), ch = Math.ceil((H + 2 * P) * k);
    if (!LC || LQ !== q) { LQ = q; LC = LET.map(L => [sized(L.o, q), sized(L.c, q)]); }
    if (snow && (!LCS || LQS !== q)) { LQS = q; LCS = LC.map(p => [snowed(p[0]), snowed(p[1])]); }
    const LC0 = snow ? LCS : LC;
    if (!LS || LS.width !== cw || LS.height !== ch) { LS = document.createElement('canvas'); LS.width = cw; LS.height = ch; }
    const g = LS.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch);
    const put = (i, im) => {
      const b = LET[i].b, ph = still ? 0 : t * WAVE.speed - 2 * Math.PI * (b[0] + b[2] / 2) / WAVE.len;   // the crest reaches the H first
      const dy = still ? 0 : -Math.sin(ph) * A0 * k, r = still ? 0 : WAVE.tip * Math.cos(ph), cs = Math.cos(r), sn = Math.sin(r);   // (tips the way the slope runs)
      g.setTransform(cs, sn, -sn, cs, (b[0] + b[2] / 2) * q, (b[1] + b[3] / 2) * q + P * k + dy);
      g.drawImage(im, -b[2] * q / 2, -b[3] * q / 2, b[2] * q, b[3] * q);
    };
    for (let i = 0; i < LET.length; i++) put(i, LC0[i][0]);
    for (const i of BACK) put(i, LC0[i][1]);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!still) logoShine(g, t, k, cw, ch);
    ctx.drawImage(LS, x, bottom - H - P, W, H + 2 * P); return true;
  };
  function logoShine(g, t, k, cw, ch) {   // the shine sweeping across, only over the picture itself
    g.globalCompositeOperation = 'source-atop'; const sx = ((t * 260 * k) % (cw + 240 * k)) - 120 * k;
    const sg = g.createLinearGradient(sx - 50 * k, 0, sx + 50 * k, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.45)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'source-over';
  }

  // ---- the square: a rendered body, any skin's color laid over it ----
  const tint = {};
  A.body = (w, h, s, col) => {
    if (!(A.on && A.ready && ok(IM.hero))) return false;
    let c = tint[col];
    if (!c) {
      if (Object.keys(tint).length > 40) for (const k in tint) delete tint[k];
      c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.fillStyle = col; g.fillRect(0, 0, 128, 128);
      g.globalCompositeOperation = 'overlay'; g.drawImage(IM.hero, 0, 0);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(IM.hero, 0, 0);
      tint[col] = c;
    }
    ctx.drawImage(c, -.75 * w, -1.25 * h, 1.5 * w, 1.5 * h);
    return true;
  };
  // THE STORYBOOK MAP's pictures (art/map4/, rendered in Blender by art/map4/map4.py): per world one picture of the sky, hills and island
  // (map<n>.jpg, opaque) and one sprite per landmark (its own soft shadow, transparent). Fetched the first time the map is opened; gives
  // nothing until every picture is in (the game draws its vector stand-in till then).
  const MAP4 = ['map1.jpg', 'cottage', 'tower', 'bramble', 'stones', 'gems', 'hill', 'canyon', 'gate'];
  A.map4 = () => { const p = A.on ? pack('map4', MAP4) : null; return p && MAP4.every(n => ok(p.im[n])) ? p : null; };
  A.PK = PK; A.WP = WP;
  return A;
})();
