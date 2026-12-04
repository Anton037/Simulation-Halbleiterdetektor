/* Halbleiterdetektor – einfache Ansicht
 * p⁺n-Silizium-Detektor, 300 µm dick. Die Sperrschicht (Raumladungszone) beginnt am Übergang (y = 0)
 * und wächst mit W = √(2 ε (U_D + U) / (e N_D)) in die schwach dotierte n-Schicht.
 * Längen in µm, Energien in keV. Bewegungen in Zeitlupe.
 */
(() => {
  'use strict';

  // ---------- Physik ----------
  const K = {
    e: 1.602e-19, eps: 11.7 * 8.854e-12,
    ND: 1.5e18,          // Donatordichte der n-Schicht in m^-3 (1,5·10^12 cm^-3)
    D: 300,              // Dicke in µm
    UD: 0.6,             // Diffusionsspannung in V
    alphaE: 5486, alphaR: 28,   // α (Am-241): Energie in keV, Reichweite in Si in µm
    betaMPV: 0.274       // β⁻ (MIP): wahrscheinlichster Energieverlust in keV/µm (≈ 76 Paare/µm · 3,6 eV)
  };
  const Uvoll = K.e * K.ND * Math.pow(K.D * 1e-6, 2) / (2 * K.eps) - K.UD; // ≈ 104 V
  const S = { polung: 'sperr', U: 50 };

  function breite() { // Sperrschichtbreite in µm
    const Ut = S.polung === 'sperr' ? K.UD + S.U : Math.max(K.UD - S.U, 0);
    return Math.min(K.D, Math.sqrt(2 * K.eps * Ut / (K.e * K.ND)) * 1e6);
  }
  function feld(y, W) { // relative Feldstärke 0…1 (Maximum am Übergang, linear abfallend)
    if (W >= K.D) return 0.5 + 0.5 * (1 - y / K.D);
    return y < W ? 1 - y / W : 0;
  }
  let W = breite();

  // ---------- Zeichenfläche ----------
  const cv = document.getElementById('bild');
  const CW = 920, CH = 560;
  const r = window.devicePixelRatio || 1;
  cv.width = CW * r; cv.height = CH * r;
  const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
  const X0 = 170, BR = 420, PP = 44, Y0 = 134, SK = 1.2; // Detektor: links, Breite, p⁺-Höhe, Oberkante n, px pro µm
  const py = y => Y0 + y * SK;
  const XM = X0 + BR / 2;

  // n-Schicht: 6 Spalten × 10 Reihen ortsfeste Donator-Ionen (⊕) und gleich viele freie Elektronen.
  // Die Elektronen einer Spalte rücken wie eine Kette: Wächst die Sperrschicht um k Reihen, rückt die Kette
  // um k Reihen nach unten und k Elektronen fließen über den Pluspol in den Stromkreis ab (und umgekehrt).
  // So entsteht und verschwindet kein Elektron aus dem Nichts.
  const NR = 10, NS = 6;
  const reiheY = j => 15 + 30 * j;              // Tiefe der Ionenreihe j in µm
  const spaltenX = i => X0 + 35 + 70 * i;
  const eKette = [];                             // eKette[i][k]: Position des k-ten Elektrons in Reihen
  // p⁺-Schicht: 30 Spalten × 4 Reihen Akzeptor-Ionen (⊖), dazu gleich viele freie Löcher (ebenfalls als Kette)
  const PR = 4, PS = 30, PDY = 10, PDX = BR / PS;
  const pReiheY = j => Y0 - PP + 7 + PDY * j;    // Pixelhöhe der p⁺-Reihe j (0 = oben)
  const lKette = [];                             // lKette[c][k]: Position des k-ten Lochs in Reihen
  function zonenReihen() { let z = 0; while (z < NR && reiheY(z) < W) z++; return z; }
  // Ladungsbilanz: In der p⁺-Schicht fehlen genau so viele Löcher (freigelegte ⊖) wie Elektronen in der n-Schicht
  function lochVerlust(c, z) {
    const h = NS * z, basis = Math.floor(h / PS), rest = h % PS;
    return basis + ((c * 7) % PS < rest ? 1 : 0);
  }
  function initKetten() {
    const z = zonenReihen();
    eKette.length = 0; lKette.length = 0;
    for (let i = 0; i < NS; i++) eKette.push(Array.from({ length: NR }, (_, k) => z + k));
    for (let c = 0; c < PS; c++) { const v = lochVerlust(c, z); lKette.push(Array.from({ length: PR }, (_, k) => k - v)); }
  }
  initKetten();
  const klemme = x => Math.max(0, Math.min(1, x));

  // ---------- Teilchen und Paare ----------
  let flug = null, ev = null;
  const pulse = [];
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * v); };

  function schiesse(typ) {
    if (flug || (ev && !ev.fertig)) return;
    flug = { typ, x: XM + (Math.random() - 0.5) * 160, p: 0 };
  }
  function trifft(f) {
    const paare = [];
    let Edep = 0;
    if (f.typ === 'alpha') {
      const n = 8, w = K.alphaE / n;
      for (let i = 0; i < n; i++) { // dichter am Ende der Spur (Bragg-Peak)
        const u = (i + 0.5) / n, y = K.alphaR * (1 - Math.pow(1 - u, 1.5));
        paare.push(paar(f.x + (i - 3.5) * 3, y, w));
      }
      Edep = K.alphaE;
    } else {
      // Landau-Schwankung einmal pro Teilchen (Moyal-Näherung): Maximum bei ≈ 82 keV, langer Ausläufer
      const z = gauss(), lam = Math.min(20, -Math.log(z * z + 1e-12));
      const proUm = K.betaMPV * (1 + 0.09 * lam);
      for (let y = 18.75; y < K.D; y += 37.5) {
        const w = proUm * 37.5 * (0.9 + 0.2 * Math.random());
        paare.push(paar(f.x, y, w)); Edep += w;
      }
    }
    ev = { typ: f.typ, x: f.x, paare, Edep, Q: 0, t: 0, fertig: false, Wsammel: W };
  }
  function paar(x, y, w) {
    return { x, y, ye: y, yh: y, w, imFeld: y < W, ea: 1, ha: 1, eFertig: false, hFertig: false, t: 0 };
  }

  // ---------- Bedienung ----------
  const $ = id => document.getElementById(id);
  const uR = $('uRegler');
  const zahl = (x, d) => x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
  function setzeU() {
    S.U = +uR.value;
    $('uWert').textContent = S.polung === 'sperr' ? zahl(S.U, 0) + ' V' : zahl(S.U, 2) + ' V';
    uR.style.setProperty('--anteil', (S.U / +uR.max * 100) + '%');
  }
  uR.addEventListener('input', setzeU);
  document.querySelectorAll('input[name=polung]').forEach(el => el.addEventListener('change', () => {
    S.polung = document.querySelector('input[name=polung]:checked').value;
    const sp = S.polung === 'sperr';
    if (ev && !ev.fertig) ev = null; // laufendes Ereignis abbrechen, sonst würden Paare im falschen Feld weiterdriften
    strom = [];
    uR.max = sp ? 150 : 0.8; uR.step = sp ? 1 : 0.01; uR.value = sp ? 50 : 0.7;
    $('uSkala').innerHTML = (sp ? [0, 50, 100, 150] : [0, 0.2, 0.4, 0.6, 0.8])
      .map(t => '<span>' + zahl(t, sp ? 0 : 1) + '</span>').join('');
    setzeU();
  }));
  $('btnAlpha').addEventListener('click', () => schiesse('alpha'));
  $('btnBeta').addEventListener('click', () => schiesse('beta'));
  $('btnTheorie').addEventListener('click', () => $('dlgTheorie').showModal());
  $('btnVersuche').addEventListener('click', () => $('dlgVersuche').showModal());
  document.querySelectorAll('[data-schliessen]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  document.querySelectorAll('#reiter button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#reiter button, .tab').forEach(x => x.classList.remove('aktiv'));
    b.classList.add('aktiv'); $(b.dataset.tab).classList.add('aktiv');
  }));

  // ---------- Aktualisierung ----------
  let Walt = W, aenderung = 0, richtung = 1, strom = [], blitze = [];
  function update(dt) {
    W = breite();
    if (Math.abs(W - Walt) > 0.5) { aenderung = 2.5; richtung = Math.sign(W - Walt); }
    aenderung = Math.max(0, aenderung - dt);
    Walt = W;

    // freie Ladungsträger als Ketten: Elektronen rücken zum Pluspol bzw. zurück, Löcher zum Minuspol bzw. zurück
    const z = zonenReihen(), sch = 5 * dt;
    const nach = (a, b) => a < b ? Math.min(b, a + sch) : Math.max(b, a - sch);
    for (const kette of eKette) kette.forEach((v, k) => { kette[k] = nach(v, z + k); });
    lKette.forEach((kette, c) => { const fehl = lochVerlust(c, z); kette.forEach((v, k) => { kette[k] = nach(v, k - fehl); }); });

    // Durchlassrichtung: Elektronen kommen vom Minuspol (unten), Löcher vom Pluspol (oben).
    // Sie treffen sich kurz hinter dem Übergang und rekombinieren paarweise.
    if (S.polung === 'durch' && S.U > 0.45 && Math.random() < dt * 25 * (S.U - 0.4)) {
      strom.push({ x: X0 + 20 + Math.random() * (BR - 40), m: 5 + Math.random() * 35, t: 0 });
    }
    strom = strom.filter(s => {
      s.t += dt;
      if (s.t >= 1.8) { blitze.push({ x: s.x, y: s.m, a: 1 }); return false; }
      return S.polung === 'durch';
    });
    blitze = blitze.filter(b => (b.a -= dt * 1.5) > 0);

    if (flug) {
      flug.p += dt / 0.6;
      if (flug.p >= 1) { trifft(flug); flug = null; }
    }
    if (ev && !ev.fertig) {
      ev.t += dt;
      if (ev.t < 0.7) return; // erst Spur und Paare zeigen, dann trennen
      let offen = 0;
      const Wc = Math.max(ev.Wsammel, 1);
      const yOben = -PP / SK, yUnten = K.D + 6;                                   // Elektroden
      const imZ = (a, b) => Math.max(0, Math.min(b, Wc) - Math.max(a, 0));      // Wegstück in der Sperrschicht
      for (const p of ev.paare) {
        p.t += dt;
        if (p.imFeld) {
          // getrennt: Elektron driftet zum Pluspol (unten), Loch zum Minuspol (oben). Nur die Bewegung
          // in der Sperrschicht trägt zum Impuls bei (Influenz), danach fließen sie über die Elektroden ab.
          if (!p.eFertig) {
            const v = 160 * (0.35 + 0.65 * feld(p.ye, Wc)) * dt;    // Elektronen: hohe Beweglichkeit
            const neu = Math.min(yUnten, p.ye + v); ev.Q += p.w * imZ(p.ye, neu) / Wc; p.ye = neu;
            if (p.ye >= yUnten) p.eFertig = true;
          }
          if (!p.hFertig) {
            const v = 60 * (0.35 + 0.65 * feld(Math.max(p.yh, 0), Wc)) * dt; // Löcher: etwa 3-mal langsamer
            const neu = Math.max(yOben, p.yh - v); ev.Q += p.w * imZ(neu, p.yh) / Wc; p.yh = neu;
            if (p.yh <= yOben) p.hFertig = true;
          }
          if (p.eFertig) p.ea = Math.max(0, p.ea - dt * 3);
          if (p.hFertig) p.ha = Math.max(0, p.ha - dt * 3);
          if (p.ea > 0 || p.ha > 0) offen++;
        } else {
          // ohne Feld: Elektron und Loch bleiben zusammen und rekombinieren
          p.ea = p.ha = Math.max(0, 1 - p.t / 1.6);
          if (!p.blitz && p.ea < 0.15) { blitze.push({ x: p.x, y: p.y, a: 1 }); p.blitz = true; }
          if (p.ea > 0) offen++;
        }
      }
      if (!offen) {
        ev.fertig = true;
        pulse.push({ typ: ev.typ, E: ev.Q, Edep: ev.Edep, durch: S.polung === 'durch' });
        if (pulse.length > 6) pulse.shift();
      }
    }
  }

  // ---------- Zeichnen ----------
  function text(t, x, y, font, farbe, ausr) {
    g.font = font; g.fillStyle = farbe; g.textAlign = ausr || 'left'; g.fillText(t, x, y);
  }
  function pfeil(x, y1, y2, farbe) {
    g.strokeStyle = g.fillStyle = farbe; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2 + 10); g.stroke();
    g.beginPath(); g.moveTo(x, y2); g.lineTo(x - 7, y2 + 12); g.lineTo(x + 7, y2 + 12); g.closePath(); g.fill();
  }
  function plus(x, y, farbe) {
    g.strokeStyle = farbe; g.lineWidth = 1.8;
    g.beginPath(); g.arc(x, y, 8, 0, 6.3); g.stroke();
    g.beginPath(); g.moveTo(x - 4.5, y); g.lineTo(x + 4.5, y); g.moveTo(x, y - 4.5); g.lineTo(x, y + 4.5); g.stroke();
  }
  function minus(x, y) {
    g.strokeStyle = '#b23a3a'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y, 3.8, 0, 6.3); g.stroke();
    g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 2, y); g.stroke();
  }
  const elektron = (x, y, rr) => { g.fillStyle = '#0b5bff'; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.fill(); };
  const loch = (x, y, rr) => { g.strokeStyle = '#e0261b'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, rr, 0, 6.3); g.stroke(); };

  function zeichne() {
    g.fillStyle = '#fff'; g.fillRect(0, 0, CW, CH);
    const sperr = S.polung === 'sperr';
    const yZ = py(W), z = zonenReihen();

    // Schichten
    g.fillStyle = '#f6d6d6'; g.fillRect(X0, Y0 - PP, BR, PP);
    for (let c = 0; c < PS; c++) { // verarmter Rand der p⁺-Schicht: so viele freigelegte ⊖ wie ⊕ in der n-Schicht
      const fehl = lochVerlust(c, z);
      if (fehl) { g.fillStyle = 'rgba(255, 226, 120, 0.85)'; const yt = pReiheY(PR - fehl) - 5; g.fillRect(X0 + c * PDX, yt, PDX, Y0 - yt); }
    }
    g.fillStyle = '#e4ecfa'; g.fillRect(X0, Y0, BR, K.D * SK);
    if (W > 0.5) {
      g.fillStyle = 'rgba(255, 226, 120, 0.55)'; g.fillRect(X0, Y0, BR, yZ - Y0);
      g.strokeStyle = '#c9a200'; g.lineWidth = 2; g.setLineDash([7, 5]);
      if (W < K.D) { g.beginPath(); g.moveTo(X0, yZ); g.lineTo(X0 + BR, yZ); g.stroke(); }
      g.setLineDash([]);
    }
    g.strokeStyle = '#666'; g.lineWidth = 1; g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X0 + BR, Y0); g.stroke();

    // p⁺-Schicht: ⊖-Ionen dicht, freie Löcher daneben
    for (let c = 0; c < PS; c++) {
      const x = X0 + c * PDX + 4.5;
      for (let j = 0; j < PR; j++) minus(x, pReiheY(j));
      for (const v of lKette[c]) {
        const a = klemme(2 * (v + 1));
        if (a > 0.02) { g.globalAlpha = a; loch(x + 6, Y0 - PP + 7 + PDY * v, 2.6); g.globalAlpha = 1; }
      }
    }
    // n-Schicht: ⊕-Ionen (in der Sperrschicht kräftig = nicht abgedeckt), freie Elektronen daneben
    for (let i = 0; i < NS; i++) {
      for (let j = 0; j < NR; j++) plus(spaltenX(i), py(reiheY(j)), j < z ? '#2c55a8' : '#8aa3d6');
      for (const v of eKette[i]) {
        const y = reiheY(v), a = klemme((K.D + 3 - y) / 12); // verschwindet in der Pluspol-Elektrode
        if (a > 0.02) { g.globalAlpha = a; elektron(spaltenX(i) + 16, py(Math.min(y, K.D - 9)) + 9, 4.5); g.globalAlpha = 1; }
      }
    }
    // Durchlassstrom: Elektron von unten, Loch von oben, sie treffen sich und rekombinieren
    for (const s of strom) {
      const f = Math.min(1, s.t / 1.8), yO = -PP / SK;
      elektron(s.x, py(K.D - (K.D - s.m) * f), 4.5);
      loch(s.x, py(yO + (s.m - yO) * f), 4.5);
    }
    for (const b of blitze) {
      g.globalAlpha = b.a * 0.8; g.fillStyle = '#ffb000';
      g.beginPath(); g.arc(b.x, py(b.y), 4 + (1 - b.a) * 8, 0, 6.3); g.fill(); g.globalAlpha = 1;
    }

    // Feld in der Sperrschicht
    if (W > 25 && sperr) {
      const ym = Math.min(W / 2, 140);
      for (const x of [X0 + 70, X0 + 210, X0 + 350]) pfeil(x, py(ym) + Math.min(40, W * 0.4), py(ym) - Math.min(40, W * 0.4), '#c99a00');
      text('E', X0 + 70 - 22, py(ym) + 5, 'italic bold 16px Lato, Arial', '#a07a00');
    }

    // Elektroden und Spannungsquelle
    g.fillStyle = '#9c8a4a'; g.fillRect(X0, Y0 - PP - 6, BR, 6); g.fillRect(X0, py(K.D), BR, 6);
    g.strokeStyle = '#333'; g.lineWidth = 1.2; g.strokeRect(X0, Y0 - PP, BR, PP + K.D * SK);
    const wx = 630, yo = Y0 - PP - 3, yu = py(K.D) + 3, yb = (yo + yu) / 2;
    g.strokeStyle = '#333'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(X0 + BR, yo); g.lineTo(wx, yo); g.lineTo(wx, yb - 12); g.moveTo(wx, yb + 12); g.lineTo(wx, yu); g.lineTo(X0 + BR, yu); g.stroke();
    // Batterie: langer Strich = Pluspol
    g.lineWidth = 3; g.beginPath();
    if (sperr) { g.moveTo(wx - 8, yb - 12); g.lineTo(wx + 8, yb - 12); g.moveTo(wx - 16, yb + 12); g.lineTo(wx + 16, yb + 12); }
    else { g.moveTo(wx - 16, yb - 12); g.lineTo(wx + 16, yb - 12); g.moveTo(wx - 8, yb + 12); g.lineTo(wx + 8, yb + 12); }
    g.stroke();
    text(sperr ? '−' : '+', wx + 22, yb - 6, 'bold 18px Lato, Arial', '#c62828');
    text(sperr ? '+' : '−', wx + 22, yb + 20, 'bold 18px Lato, Arial', '#c62828');
    text((sperr ? zahl(S.U, 0) : zahl(S.U, 2)) + ' V', wx - 22, yb + 5, '13px Lato, Arial', '#333', 'right');
    text((sperr ? 'Minuspol' : 'Pluspol'), X0 + BR - 4, yo - 8, 'bold 12px Lato, Arial', '#555', 'right');
    text((sperr ? 'Pluspol' : 'Minuspol'), X0 + BR - 4, yu + 20, 'bold 12px Lato, Arial', '#555', 'right');

    // Beschriftung links
    text('p-Schicht (p⁺)', X0 - 12, Y0 - PP / 2 - 2, 'bold 14px Lato, Arial', '#b03a3a', 'right');
    text('stark dotiert, vergrößert', X0 - 12, Y0 - PP / 2 + 13, '11px Lato, Arial', '#b03a3a', 'right');
    const nY = W < K.D - 30 ? (yZ + py(K.D)) / 2 : py(K.D) - 8;
    text('n-Schicht', X0 - 12, nY + 5, 'bold 14px Lato, Arial', '#2f5aa8', 'right');
    if (W > 0.5) {
      g.strokeStyle = '#c99a00'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(X0 - 6, Y0 - 9); g.lineTo(X0 - 12, Y0 - 9); g.lineTo(X0 - 12, yZ); g.lineTo(X0 - 6, yZ); g.stroke();
      const zy = Math.max(Y0 + 18, (Y0 + yZ) / 2);
      text('Sperrschicht', X0 - 20, zy - 4, 'bold 14px Lato, Arial', '#8a6a00', 'right');
      text('W = ' + zahl(W, 0) + ' µm', X0 - 20, zy + 13, '13px Lato, Arial', '#8a6a00', 'right');
    }

    // Präparat und Teilchen
    g.fillStyle = '#555'; g.fillRect(XM - 90, 22, 180, 10);
    text('radioaktives Präparat', XM + 100, 31, '12px Lato, Arial', '#555');
    if (flug) {
      const y = 32 + (Y0 - PP - 32) * flug.p;
      g.fillStyle = flug.typ === 'alpha' ? '#e8590c' : '#0b8fbf';
      g.beginPath(); g.arc(flug.x, y, flug.typ === 'alpha' ? 7 : 4, 0, 6.3); g.fill();
      text(flug.typ === 'alpha' ? 'α' : 'β⁻', flug.x + 11, y + 5, 'bold 15px Lato, Arial', g.fillStyle);
    }
    if (ev) {
      const a = ev.fertig ? 0.25 : 0.8;
      g.globalAlpha = a; g.strokeStyle = ev.typ === 'alpha' ? '#e8590c' : '#0b8fbf';
      g.lineWidth = ev.typ === 'alpha' ? 6 : 2;
      g.beginPath(); g.moveTo(ev.x, Y0 - PP);
      g.lineTo(ev.x, ev.typ === 'alpha' ? py(K.alphaR) : py(K.D) + 40); g.stroke();
      g.globalAlpha = 1;
      for (const p of ev.paare) {
        const d = p.imFeld ? 7 : 7 * p.ea; // ohne Feld rücken Elektron und Loch zusammen (Rekombination)
        if (p.ea > 0.02) { g.globalAlpha = p.ea; elektron(p.x - d, py(p.ye), 6.5); }
        if (p.ha > 0.02) { g.globalAlpha = p.ha; loch(p.x + d, py(p.yh), 6.5); }
        g.globalAlpha = 1;
      }
    }

    zeichneMesser();
  }

  // Impulshöhen der letzten Teilchen (∝ gesammelte Ladung ∝ Energie)
  function zeichneMesser() {
    const x0 = 720, x1 = 900, yT = Y0 - PP, yB = py(K.D);
    text('Impulshöhe', (x0 + x1) / 2, yT - 26, 'bold 14px Lato, Arial', '#333', 'center');
    text('∝ gesammelte Ladung', (x0 + x1) / 2, yT - 10, '12px Lato, Arial', '#666', 'center');
    g.fillStyle = '#f4f6f9'; g.fillRect(x0, yT, x1 - x0, yB - yT);
    g.strokeStyle = '#bbb'; g.lineWidth = 1; g.strokeRect(x0, yT, x1 - x0, yB - yT);
    const Emax = 6000, h = E => (yB - yT) * Math.min(1, E / Emax);
    for (const m of [0, 2, 4, 6]) {
      const y = yB - h(m * 1000);
      g.strokeStyle = '#ddd'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      text(m + ' MeV', x0 - 6, y + 4, '11px Lato, Arial', '#777', 'right');
    }
    const liste = pulse.slice();
    if (ev && !ev.fertig && ev.t >= 0.7) liste.push({ typ: ev.typ, E: ev.Q, laufend: true });
    const bw = (x1 - x0) / 6;
    liste.slice(-6).forEach((p, i) => {
      const x = x0 + i * bw + 5, hh = Math.max(p.E > 1 ? 2 : 0, h(p.E));
      g.fillStyle = p.typ === 'alpha' ? '#e8590c' : '#0b8fbf';
      g.fillRect(x, yB - hh, bw - 10, hh);
      const lab = p.E >= 1000 ? zahl(p.E / 1000, 2) : zahl(p.E, 0) + ' keV';
      text(p.E < 1 ? '0' : lab, x + (bw - 10) / 2, yB - hh - 6, '11px Lato, Arial', '#333', 'center');
      text(p.typ === 'alpha' ? 'α' : 'β⁻', x + (bw - 10) / 2, yB + 18, 'bold 13px Lato, Arial', g.fillStyle, 'center');
    });
    if (!liste.length) text('noch kein Teilchen', (x0 + x1) / 2, yB - 12, '12px Lato, Arial', '#999', 'center');
  }

  // ---------- Erklärtext ----------
  function erklaere() {
    const h = $('hinweis'), e = $('erklaerung');
    const sperr = S.polung === 'sperr';
    if (!sperr) {
      h.className = 'hinweis warn';
      h.textContent = S.U > 0.45
        ? 'Durchlassrichtung: Die Sperrschicht ist (fast) verschwunden. Es fließt ein großer Strom.'
        : 'Durchlassrichtung: Die Sperrschicht wird schmaler.';
    } else {
      h.className = 'hinweis';
      h.textContent = W >= K.D
        ? 'Der ganze Detektor ist Sperrschicht (ab ≈ ' + zahl(Uvoll, 0) + ' V).'
        : 'Mehr Sperrspannung ergibt eine breitere Sperrschicht.';
    }
    let t;
    if (flug) t = flug.typ === 'alpha' ? 'Ein α-Teilchen (Heliumkern) fliegt auf den Detektor zu.' : 'Ein β⁻-Teilchen (schnelles Elektron) fliegt auf den Detektor zu.';
    else if (ev && !ev.fertig) {
      const imFeld = ev.paare.some(p => p.imFeld);
      if (ev.t < 0.7) t = ev.typ === 'alpha'
        ? '<b>1. Ionisation:</b> Das α-Teilchen bleibt nach etwa 28 µm stecken und erzeugt dabei sehr viele Elektron-Loch-Paare (3,6 eV pro Paar).'
        : '<b>1. Ionisation:</b> Das β⁻-Teilchen fliegt durch den ganzen Detektor. Es erzeugt etwa 80 Paare pro µm, rund 500-mal weniger als das α-Teilchen.';
      else t = imFeld
        ? (sperr
          ? '<b>2. Trennung:</b> In der Sperrschicht trennt das Feld die Paare: Elektronen zum Pluspol, Löcher zum Minuspol. Die wandernden Ladungen erzeugen den Impuls.'
          : '<b>2. Trennung:</b> In der schmalen Rest-Sperrschicht trennt das eigene Feld des Übergangs die Paare: Elektronen zur n-Seite, Löcher zur p-Seite.')
        : '<b>Kein Feld:</b> Hier gibt es keine Sperrschicht. Elektron und Loch werden nicht getrennt und rekombinieren. Es entsteht kein Signal.';
    } else if (aenderung > 0 && sperr) {
      t = richtung > 0
        ? 'Die Spannung zieht <b>freie Elektronen</b> der n-Schicht zum Pluspol und gleich viele <b>Löcher</b> der p-Schicht zum Minuspol. Zurück bleiben ortsfeste Ionen: Die <b>Sperrschicht</b> wird breiter.'
        : 'Weniger Spannung: Elektronen fließen vom Pluspol zurück in die n-Schicht, Löcher vom Minuspol zurück in die p-Schicht und decken die Ionen wieder ab. Die <b>Sperrschicht</b> wird schmaler.';
    } else if (ev && ev.fertig) {
      const p = pulse[pulse.length - 1];
      t = p.E < 1
        ? '<b>Kein Impuls:</b> Ohne Sperrschicht werden die Ladungen nicht getrennt. In Durchlassrichtung geht das Signal außerdem im großen Strom unter.'
        : '<b>3. Signal:</b> Impulshöhe ' + (p.E >= 1000 ? zahl(p.E / 1000, 2) + ' MeV' : zahl(p.E, 0) + ' keV') + '. ' + (p.typ === 'alpha'
          ? 'Das α-Teilchen gibt seine ganze Energie ab: großer Impuls.'
          : 'Das β⁻-Teilchen fliegt durch und gibt nur wenig Energie ab: kleiner Impuls.') +
          (p.E < 0.97 * p.Edep ? ' Ein Teil der Ladung entstand außerhalb der Sperrschicht und fehlt.' : '') +
          (p.durch ? ' In Durchlassrichtung geht dieser kleine Impuls aber im großen Durchlassstrom unter.' : '');
    } else t = sperr
      ? 'In der <b>Sperrschicht</b> gibt es keine freien Ladungsträger, nur ortsfeste Ionen und ein elektrisches Feld. Schieße ein Teilchen hinein.'
      : 'In Durchlassrichtung strömen Elektronen vom Minuspol und Löcher vom Pluspol zum Übergang und rekombinieren dort paarweise: großer Strom, kaum Sperrschicht.';
    e.innerHTML = t;
  }

  // ---------- Hauptschleife ----------
  let zuletzt = performance.now();
  function frame(jetzt) {
    const dt = Math.min(0.05, (jetzt - zuletzt) / 1000); zuletzt = jetzt;
    update(dt); zeichne(); erklaere();
    requestAnimationFrame(frame);
  }
  // Voreinstellung über die Adresse, z. B. index.html?polung=durch&U=0.7&schuss=alpha&eingebettet
  const par = new URLSearchParams(location.search);
  if (par.has('eingebettet')) document.body.classList.add('eingebettet');
  if (par.get('polung') === 'durch') { const el = document.querySelector('input[name=polung][value=durch]'); el.checked = true; el.dispatchEvent(new Event('change')); }
  if (par.has('U')) uR.value = par.get('U');
  setzeU(); W = breite(); Walt = W;
  if (par.has('schuss')) { const t = par.get('schuss'); setTimeout(() => schiesse(t === 'beta' ? 'beta' : 'alpha'), 1200); }
  window.addEventListener('message', m => { // Steuerung aus der Präsentation
    const d = m.data || {};
    if (d.schuss) schiesse(d.schuss === 'beta' ? 'beta' : 'alpha');
    if (typeof d.U === 'number') { uR.value = d.U; setzeU(); }
  });
  initKetten();
  requestAnimationFrame(frame);
  window.HLD = { S, breite, pulse, schiesse };
})();
