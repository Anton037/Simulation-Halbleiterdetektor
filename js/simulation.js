/* Halbleiterdetektor – Simulation
 * Modell: p⁺n-Detektor wie in der Praxis: sehr dünne, hoch dotierte p⁺-Schicht (Eintrittsfenster) oben
 * auf 300 µm schwach dotiertem n-Silizium. Die Raumladungszone wächst vom Übergang (y = 0) nach unten in die n-Schicht.
 * Längen in µm, Zeiten in ns, Spannungen in V, Energien in keV.
 */
(() => {
  'use strict';

  // ---------------- Physikalische Konstanten ----------------
  const K = {
    e: 1.602e-19,          // Elementarladung in C
    eps: 11.7 * 8.854e-12, // Permittivität von Silizium in F/m
    N: 1.5e18,             // Donatordichte N_D der n-Schicht in m^-3 (1,5·10^12 cm^-3); N_A der p⁺-Schicht ≫ N_D
    D: 300,                // Detektordicke in µm
    Ubi: 0.6,              // Diffusionsspannung in V
    Epaar: 3.6,            // Energie pro Elektron-Loch-Paar in eV
    mu_e: 0.135, mu_h: 0.048,      // Beweglichkeiten in m²/(V s)
    vsat_e: 1.0e5, vsat_h: 0.8e5,  // Sättigungsgeschwindigkeiten in m/s
    Dn: 3.5, Dp: 1.24,     // Diffusionskonstanten in µm²/ns
    tau: 25,               // (verkürzte) Lebensdauer in der neutralen Schicht in ns
    Is: 1e-12, UT: 0.02585,// Sättigungsstrom, Temperaturspannung
    alphaE: 5486,          // keV (Am-241)
    alphaR: 28,            // Reichweite in Si in µm
    breite: 280            // dargestellte Breite in µm
  };
  // Spannung (inkl. U_D), ab der der Detektor voll verarmt ist
  const Ufd = K.e * K.N * Math.pow(K.D * 1e-6, 2) / (2 * K.eps);

  // ---------------- Zustand ----------------
  const S = {
    polung: 'sperr', U: 120, zeitlupe: 6,
    feld: true, ionen: true, traeger: true, pause: false,
    auto: false, autoTyp: 'alpha', rate: 1, autoAkku: 0,
    schwelle: 20, bereich: 'auto'
  };
  let M = modell();
  const fluege = [], ereignisse = [], blitze = [], strom = [];
  const spektrum = [];
  let zaehler = 0, teilchen = 0, letztes = null, lauf = 0; // lauf: erhöht sich bei „Löschen“
  let tReal = 0;

  // ---------------- Hilfsfunktionen ----------------
  function gauss() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  const energie = kev => kev >= 1000 ? zahl(kev / 1000, 2) + ' MeV' : zahl(kev, 0) + ' keV';
  const zahl = (x, d = 1) => x.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
  const hoch = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sci(x, d = 2) {
    if (x === 0) return '0';
    const ex = Math.floor(Math.log10(Math.abs(x)));
    if (ex >= -2 && ex <= 3) return zahl(x, ex >= 2 ? 0 : d);
    const m = x / Math.pow(10, ex);
    return zahl(m, d) + '·10' + String(ex).split('').map(c => hoch[c]).join('');
  }
  function stromText(I) {
    const a = Math.abs(I);
    const einh = [[1, 'A'], [1e-3, 'mA'], [1e-6, 'µA'], [1e-9, 'nA'], [1e-12, 'pA']];
    for (const [f, n] of einh) if (a >= f) return zahl(I / f, a / f < 10 ? 2 : 1) + ' ' + n;
    return zahl(I / 1e-12, 2) + ' pA';
  }

  // ---------------- Modell des pn-Übergangs ----------------
  function modell() {
    const Utot = S.polung === 'sperr' ? K.Ubi + S.U : Math.max(K.Ubi - S.U, 0.01);
    const Wcalc = Math.sqrt(2 * K.eps * Utot / (K.e * K.N)) * 1e6; // µm, p⁺n: W = √(2ε(U_D+U)/(e N_D))
    const voll = Wcalc >= K.D;
    const W = voll ? K.D : Wcalc;
    const oben = 0, unten = W; // Zone beginnt direkt am Übergang unter der p⁺-Schicht
    const Emax = voll ? 2 * Ufd / K.D + (Utot - Ufd) / K.D : 2 * Utot / W; // V/µm, am Übergang (y = 0)
    const I = S.polung === 'sperr'
      ? -1e-9 * (0.2 + W / K.D)                  // Sperrstrom (Erzeugung im Volumen)
      : K.Is * (Math.exp(S.U / K.UT) - 1);       // Shockley-Gleichung
    const sigma = Math.sqrt(2.5 * 2.5 + Math.pow(5e4 * Math.sqrt(Math.abs(I)), 2)); // Rauschen in keV
    return { Utot, W, voll, oben, unten, Emax, I, sigma };
  }
  function feld(y) { // Betrag der Feldstärke in V/µm, Richtung: von n (unten) nach p⁺ (oben)
    // linear abfallend (konstante Raumladung der Donator-Ionen), Maximum am Übergang
    if (!M.voll) return y >= 0 && y < M.W ? M.Emax * (1 - y / M.W) : 0;
    return 2 * Ufd / K.D * (1 - y / K.D) + (M.Utot - Ufd) / K.D;
  }
  function geschw(E, mu, vsat) { // µm/ns
    const v = mu * E * 1e6;
    return v / (1 + v / vsat) / 1000;
  }
  const inZone = y => M.voll || y <= M.unten;

  // ---------------- Zeichenfläche ----------------
  const cv = document.getElementById('detektor');
  const ctx = cv.getContext('2d');
  const CW = 760, CH = 660;
  const X0 = 150, Y0 = 172, SK = 1.45; // Pixel pro µm
  const px = x => X0 + x * SK, py = y => Y0 + y * SK;
  const QX = K.breite / 2, QY = -95; // Präparat
  function hidpi(c, w, h) {
    const r = window.devicePixelRatio || 1;
    c.width = w * r; c.height = h * r;
    const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
    return g;
  }
  hidpi(cv, CW, CH);
  const oszi = document.getElementById('oszi');
  const octx = hidpi(oszi, 560, 240);
  const spk = document.getElementById('spektrum');
  const sctx = hidpi(spk, 560, 240);

  // Gitter aus Dotieratomen: jedes hat ein ortsfestes Ion und (außerhalb der Zone) einen freien Ladungsträger
  const gitter = [];
  for (let y = 15; y < K.D; y += 30) for (let x = 20; x < K.breite; x += 30) {
    gitter.push({ x, y, p: false, a: 1, ph1: Math.random() * 6.3, ph2: Math.random() * 6.3,
      f1: 0.6 + Math.random(), f2: 0.6 + Math.random() });
  }

  // ---------------- Teilchen ----------------
  function schiesse(typ) {
    const ex = QX + (Math.random() - 0.5) * 120;
    fluege.push({ typ, ex, p: 0, lauf });
    teilchen++;
  }

  function paar(ev, x, y, w) {
    if (y < 0 || y > K.D) return;
    ev.traeger.push({ x, y, k: 'e', w, st: 'live', a: 1 });
    ev.traeger.push({ x, y, k: 'h', w, st: 'live', a: 1 });
  }

  function erzeugeEreignis(f) {
    const dir = { x: 0, y: 1 }; // Spur im Detektor senkrecht (Teilchen trifft senkrecht auf)
    const ev = { typ: f.typ, lauf: f.lauf, t: 0, Q: 0, qbin: new Float32Array(700), rausch: new Float32Array(700),
      traeger: [], spur: [], spurP: 0, alter: 0, fertig: false, Nerz: 0, sigma: M.sigma, Emess: null };
    for (let i = 0; i < ev.rausch.length; i++) ev.rausch[i] = gauss();
    if (f.typ === 'alpha') {
      const R = K.alphaR, n = 60, w = K.alphaE * 1000 / K.Epaar / n;
      ev.spur = [{ x: f.ex, y: 0 }, { x: f.ex + dir.x * R, y: dir.y * R }];
      for (let i = 0; i < n; i++) {
        // Energieverlust nach Geiger: Restenergie ~ (Restreichweite)^(2/3) => Bragg-Peak am Ende
        const u = (i + Math.random()) / n;
        const s = R * (1 - Math.pow(1 - u, 1.5));
        paar(ev, f.ex + gauss() * 0.8, dir.y * s, w);
      }
      ev.Nerz = n * w;
    } else {
      const w = 1500, L = 8;
      let x = f.ex, y = 0, ang = Math.atan2(dir.x, dir.y);
      ev.spur.push({ x, y });
      // Landau-Fluktuation des Energieverlusts, einmal pro Teilchen gewürfelt (Moyal-Näherung):
      // λ = −ln(Z²) mit Z normalverteilt; wahrscheinlichster Wert 76 Paare/µm (≈ 82 keV für 300 µm),
      // Halbwertsbreite ≈ 30 %, langer Ausläufer zu hohen Energien (seltene harte Stöße)
      const z = gauss(), lam = Math.min(20, -Math.log(z * z + 1e-12));
      const proUm = 76 * (1 + 0.09 * lam);
      while (y < K.D && x > 0 && x < K.breite && ev.spur.length < 200) {
        // Vielfachstreuung zur besseren Übersicht weggelassen: gerade Spur
        if (Math.cos(ang) < 0.2) ang = Math.sign(ang) * Math.acos(0.2);
        let nx = x + Math.sin(ang) * L, ny = y + Math.cos(ang) * L, fr = 1;
        if (ny > K.D) { fr = (K.D - y) / (ny - y); nx = x + (nx - x) * fr; ny = K.D; }
        if (nx < 0 || nx > K.breite) { const rand = nx < 0 ? 0 : K.breite; const f2 = (rand - x) / (nx - x); fr *= f2; nx = rand; ny = y + (ny - y) * f2; }
        const paare = proUm * (0.9 + 0.2 * Math.random()) * L * fr;
        ev.Nerz += paare;
        let nd = paare / w;
        nd = Math.floor(nd) + (Math.random() < nd % 1 ? 1 : 0);
        for (let i = 0; i < nd; i++) {
          const t = Math.random();
          paar(ev, x + (nx - x) * t + gauss() * 0.8, y + (ny - y) * t, w);
        }
        x = nx; y = ny;
        ev.spur.push({ x, y });
      }
      // Gewichte so anpassen, dass die gezeichneten Punkte genau die erzeugte Ladung tragen
      if (ev.traeger.length) { const f = ev.Nerz / (ev.traeger.length / 2 * w); for (const c of ev.traeger) c.w *= f; }
      ev.austritt = { x: x + Math.sin(ang) * 70, y: y + Math.cos(ang) * 70 };
    }
    ereignisse.push(ev);
    letztes = ev;
  }

  function schritt(ev, dt) {
    const bin = Math.min(ev.qbin.length - 1, Math.floor(ev.t / 0.1));
    let lebend = 0;
    for (const c of ev.traeger) {
      if (c.st !== 'live') continue;
      if (inZone(c.y)) {
        // Drift im Feld: Elektronen nach unten (n-Seite, +), Löcher nach oben (p-Seite, −)
        const E = Math.max(feld(c.y), 0.08 * M.Emax);
        let weg;
        if (c.k === 'e') {
          const v = geschw(E, K.mu_e, K.vsat_e), grenze = M.voll ? K.D : M.unten;
          weg = Math.min(v * dt, grenze - c.y); c.y += weg;
          if (c.y >= grenze - 1e-9) c.st = 'gesammelt';
        } else {
          const v = geschw(E, K.mu_h, K.vsat_h), grenze = 0; // Löcher erreichen die p⁺-Schicht
          weg = Math.min(v * dt, c.y - grenze); c.y -= weg;
          if (c.y <= grenze + 1e-9) c.st = 'gesammelt';
        }
        // Influenz (Satz von Ramo): dq = q · Weg / Breite der Zone
        const dq = c.w * Math.max(weg, 0) / M.W;
        ev.Q += dq; ev.qbin[bin] += dq;
      } else {
        // neutrale n-Schicht: Elektronen sind Majoritätsträger, Löcher Minoritätsträger
        const majoritaet = c.k === 'e';
        if (majoritaet) { c.st = 'aufgenommen'; continue; }
        // Minoritätsträger: Diffusion (Zufallsbewegung) und Rekombination
        const s = Math.sqrt(2 * (c.k === 'e' ? K.Dn : K.Dp) * dt);
        c.x += gauss() * s; c.y += gauss() * s;
        if (c.y < 0) c.y = -c.y;
        if (c.y > K.D) c.y = 2 * K.D - c.y;
        if (Math.random() < dt / K.tau) {
          c.st = 'rekombiniert';
          if (blitze.length < 300) blitze.push({ x: c.x, y: c.y, a: 1 });
        }
      }
      if (c.x < 0) c.x = -c.x; else if (c.x > K.breite) c.x = 2 * K.breite - c.x;
      if (c.st === 'live') lebend++;
    }
    ev.t += dt;
    if (lebend === 0 || ev.t > 70) abschliessen(ev);
  }

  function abschliessen(ev) {
    for (const c of ev.traeger) if (c.st === 'live') c.st = 'rekombiniert';
    ev.fertig = true;
    ev.Emess = Math.max(0, ev.Q * K.Epaar / 1000 + gauss() * ev.sigma);
    if (ev.lauf !== lauf) return; // vor dem Löschen geschossen
    spektrum.push({ E: ev.Emess, typ: ev.typ });
    if (ev.Emess > S.schwelle) zaehler++;
    zeigeZaehler();
  }

  // ---------------- Aktualisierung ----------------
  function update(dt) {
    M = modell();
    if (S.auto) {
      S.autoAkku += dt * S.rate;
      while (S.autoAkku >= 1) {
        S.autoAkku -= 1 + (Math.random() - 0.5) * 0.6;
        const typ = S.autoTyp === 'mix' ? (Math.random() < 0.5 ? 'alpha' : 'beta') : S.autoTyp;
        schiesse(typ);
      }
    }
    for (const g of gitter) {
      const ziel = inZone(g.y) ? 0 : 1;
      g.a += (ziel - g.a) * Math.min(1, dt * 4);
    }
    // Durchlassrichtung: Ladungsträger strömen über den Übergang und rekombinieren
    if (S.polung === 'durch' && M.I > 1e-7) {
      const r = Math.min(60, 8 * Math.log10(M.I / 1e-7) + 4);
      if (Math.random() < r * dt) strom.push({ k: 'h', x: Math.random() * K.breite, y: 0, ende: 10 + Math.random() * 50 });
      if (Math.random() < r * dt) strom.push({ k: 'e', x: Math.random() * K.breite, y: K.D, ende: 10 + Math.random() * 50 });
    }
    const vS = 30 + 25 * Math.log10(Math.max(1, M.I / 1e-7));
    for (let i = strom.length - 1; i >= 0; i--) {
      const s = strom[i];
      s.x += gauss() * 0.8;
      if (s.k === 'h') s.y += vS * dt; else s.y -= vS * dt;
      if ((s.k === 'h' && s.y >= s.ende) || (s.k === 'e' && s.y <= s.ende) || S.polung === 'sperr') {
        if (S.polung === 'durch') blitze.push({ x: s.x, y: s.y, a: 1 });
        strom.splice(i, 1);
      }
    }
    for (let i = fluege.length - 1; i >= 0; i--) {
      fluege[i].p += dt / 0.35;
      if (fluege[i].p >= 1) { erzeugeEreignis(fluege[i]); fluege.splice(i, 1); }
    }
    const dtSim = dt * S.zeitlupe;
    for (let i = ereignisse.length - 1; i >= 0; i--) {
      const ev = ereignisse[i];
      ev.alter += dt;
      if (ev.spurP < 1) { ev.spurP = Math.min(1, ev.spurP + dt / 0.25); continue; }
      if (!ev.fertig) {
        const n = Math.ceil(dtSim / 0.02);
        for (let k = 0; k < n && !ev.fertig; k++) schritt(ev, dtSim / n);
      }
      let sichtbar = false;
      for (const c of ev.traeger) {
        if (c.st !== 'live') c.a -= dt * (c.st === 'aufgenommen' ? 2.5 : 1.5);
        if (c.a > 0) sichtbar = true;
      }
      if (ev.fertig && !sichtbar && ev.alter > 6) ereignisse.splice(i, 1);
    }
    for (let i = blitze.length - 1; i >= 0; i--) { blitze[i].a -= dt * 2; if (blitze[i].a <= 0) blitze.splice(i, 1); }
  }

  // ---------------- Zeichnen: Detektor ----------------
  function pfeil(g, x1, y1, x2, y2, kopf) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1);
    g.beginPath(); g.moveTo(x2, y2);
    g.lineTo(x2 - kopf * Math.cos(a - 0.45), y2 - kopf * Math.sin(a - 0.45));
    g.lineTo(x2 - kopf * Math.cos(a + 0.45), y2 - kopf * Math.sin(a + 0.45));
    g.closePath(); g.fill();
  }

  function zeichneDetektor() {
    const g = ctx;
    g.clearRect(0, 0, CW, CH);
    g.fillStyle = '#fbfcfe'; g.fillRect(0, 0, CW, CH);
    const xl = px(0), xr = px(K.breite), yt = py(0), yb = py(K.D);
    const zo = M.voll ? 0 : M.oben, zu = M.voll ? K.D : M.unten;

    // Schichten
    g.fillStyle = '#dfe8fa'; g.fillRect(xl, yt, xr - xl, yb - yt);
    g.fillStyle = 'rgba(255, 244, 196, 0.85)'; g.fillRect(xl, py(zo), xr - xl, py(zu) - py(zo));
    g.strokeStyle = '#b59b2a'; g.setLineDash([5, 4]); g.lineWidth = 1;
    if (!M.voll) { g.beginPath(); g.moveTo(xl, py(zu)); g.lineTo(xr, py(zu)); g.stroke(); }
    g.setLineDash([]);
    // p⁺-Schicht (real < 1 µm, hier vergrößert): Löcher und an der Grenze die negativen Akzeptor-Ionen,
    // deren Ladung die positiven Donator-Ionen der Raumladungszone ausgleicht
    const pp = 12;
    g.fillStyle = '#f3c9c9'; g.fillRect(xl, yt - pp, xr - xl, pp);
    if (S.traeger) {
      g.strokeStyle = '#d77'; g.lineWidth = 1.3;
      for (let x = 20; x < K.breite; x += 30) { g.beginPath(); g.arc(px(x) + 12, yt - pp + 4, 2.6, 0, 6.3); g.stroke(); }
    }
    if (S.ionen) {
      const nIon = Math.max(3, Math.min(18, Math.round(Math.sqrt(M.Utot) * 1.6))); // gleiche Gesamtladung wie die Donator-Ionen der Zone
      g.fillStyle = '#c05a5a';
      for (let i = 0; i < nIon; i++) {
        const X = xl + (xr - xl) * (i + 0.5) / nIon;
        g.fillRect(X - 3, yt - 5, 6, 4); g.fillStyle = '#fff'; g.fillRect(X - 2, yt - 3.5, 4, 1); g.fillStyle = '#c05a5a';
      }
    }
    if (S.ionen && S.polung === 'sperr') {
      g.fillStyle = '#b03a3a'; g.font = '11px Lato, Arial, sans-serif'; g.textAlign = 'left';
      g.fillText('▬ Akzeptor-Ionen (−): Gegenladung zu allen ⊕ der Zone', xl, yt - pp - 24);
    }
    g.strokeStyle = '#999'; g.lineWidth = 1; g.beginPath(); g.moveTo(xl, yt); g.lineTo(xr, yt); g.stroke();

    // Ionen und Ladungsträger
    const t = tReal;
    for (const s of gitter) {
      const X = px(s.x), Y = py(s.y), z = inZone(s.y);
      if (S.ionen) { // ortsfestes Donator-Ion: Kreis mit Plus
        g.globalAlpha = z ? 1 : 0.35;
        g.strokeStyle = '#4a6fb5'; g.lineWidth = 1.6;
        g.beginPath(); g.arc(X, Y, 7, 0, 6.3); g.stroke();
        g.beginPath(); g.moveTo(X - 4, Y); g.lineTo(X + 4, Y); g.moveTo(X, Y - 4); g.lineTo(X, Y + 4); g.stroke();
      }
      if (S.traeger && s.a > 0.02) { // freies Elektron daneben (nur in der neutralen n-Schicht)
        g.globalAlpha = s.a * 0.8;
        let cy = Y + 2 * Math.sin(t * s.f1 + s.ph1);
        if (s.a < 0.98) cy += (1 - s.a) * 14; // beim Wachsen der Zone zur Plus-Elektrode weggezogen
        g.fillStyle = '#8fb0e8'; g.beginPath(); g.arc(X + 12, cy + 8, 3.5, 0, 6.3); g.fill();
      }
    }
    g.globalAlpha = 1;
    // Durchlassstrom
    for (const s of strom) {
      if (s.k === 'h') { g.strokeStyle = '#d95b5b'; g.lineWidth = 1.8; g.beginPath(); g.arc(px(s.x), py(s.y), 3.2, 0, 6.3); g.stroke(); }
      else { g.fillStyle = '#4f7fd6'; g.beginPath(); g.arc(px(s.x), py(s.y), 2.8, 0, 6.3); g.fill(); }
    }

    // Feldpfeile (E zeigt von + nach −, also von der n- zur p-Seite: nach oben)
    if (S.feld && M.W > 3) {
      g.strokeStyle = '#c7a400'; g.fillStyle = '#c7a400'; g.lineWidth = 2;
      for (let y = zo + 15; y < zu - 4; y += 30) {
        const len = 8 + 18 * feld(y) / M.Emax;
        for (let x = 35; x < K.breite; x += 60) pfeil(g, px(x), py(y) + len / 2, px(x), py(y) - len / 2, 7);
      }
    }

    // Spuren und erzeugte Ladungsträger
    for (const ev of ereignisse) {
      const a = Math.max(0.12, 1 - ev.alter / 5);
      g.globalAlpha = a;
      const n = ev.spur.length, m = Math.max(2, Math.ceil(n * ev.spurP));
      g.strokeStyle = ev.typ === 'alpha' ? '#e8590c' : '#0b8fbf';
      g.lineWidth = ev.typ === 'alpha' ? 5 : 2;
      g.beginPath(); g.moveTo(px(ev.spur[0].x), py(ev.spur[0].y));
      for (let i = 1; i < m; i++) g.lineTo(px(ev.spur[i].x), py(ev.spur[i].y));
      if (ev.typ === 'beta' && ev.spurP >= 1 && ev.austritt) g.lineTo(px(ev.austritt.x), py(ev.austritt.y));
      g.stroke();
      g.globalAlpha = 1;
      if (ev.spurP < 1) continue;
      for (const c of ev.traeger) {
        if (c.a <= 0) continue;
        g.globalAlpha = Math.max(0, Math.min(1, c.a));
        if (c.k === 'e') { g.fillStyle = '#0b5bff'; g.beginPath(); g.arc(px(c.x) - 4, py(c.y), 3.2, 0, 6.3); g.fill(); }
        else { g.strokeStyle = '#e0261b'; g.lineWidth = 2; g.beginPath(); g.arc(px(c.x) + 4, py(c.y), 3.4, 0, 6.3); g.stroke(); }
      }
      g.globalAlpha = 1;
    }
    for (const b of blitze) {
      g.globalAlpha = b.a * 0.7; g.fillStyle = '#ffb000';
      g.beginPath(); g.arc(px(b.x), py(b.y), 2 + (1 - b.a) * 5, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1;

    // Elektroden
    g.fillStyle = '#b8962e'; g.fillRect(xl, yt - pp - 6, xr - xl, 6); g.fillRect(xl, yb, xr - xl, 6);
    g.strokeStyle = '#333'; g.lineWidth = 1; g.strokeRect(xl, yt - pp, xr - xl, yb - yt + pp);

    // Präparat und fliegende Teilchen
    const qx = px(QX), qy = py(QY);
    g.fillStyle = '#555'; g.fillRect(qx - 95, qy - 16, 190, 12);
    g.fillStyle = '#8a8a8a'; g.fillRect(qx - 88, qy - 5, 176, 5);
    g.fillStyle = '#333'; g.font = '13px Lato, Arial, sans-serif'; g.textAlign = 'left';
    g.fillText('radioaktives Präparat', qx + 102, qy - 4);
    for (const f of fluege) {
      const x = f.ex, y = QY + (0 - QY) * f.p;
      const xa = f.ex, ya = QY + (0 - QY) * Math.max(0, f.p - 0.15);
      g.strokeStyle = f.typ === 'alpha' ? 'rgba(232,89,12,.5)' : 'rgba(11,143,191,.5)';
      g.lineWidth = f.typ === 'alpha' ? 4 : 2;
      g.beginPath(); g.moveTo(px(xa), py(ya)); g.lineTo(px(x), py(y)); g.stroke();
      g.fillStyle = f.typ === 'alpha' ? '#e8590c' : '#0b8fbf';
      g.beginPath(); g.arc(px(x), py(y), f.typ === 'alpha' ? 6 : 3.5, 0, 6.3); g.fill();
      g.font = 'bold 14px Lato, Arial, sans-serif';
      g.fillText(f.typ === 'alpha' ? 'α' : 'β⁻', px(x) + 9, py(y) + 4);
    }

    // Beschriftung links
    g.font = '13px Lato, Arial, sans-serif'; g.fillStyle = '#333'; g.textAlign = 'right';
    g.strokeStyle = '#666';
    for (let d = 0; d <= K.D; d += 100) {
      g.beginPath(); g.moveTo(xl - 6, py(d)); g.lineTo(xl, py(d)); g.stroke();
      g.fillStyle = '#777'; g.fillText(d + ' µm', xl - 9, py(d) + 4);
    }
    g.textAlign = 'left'; g.font = 'bold 14px Lato, Arial, sans-serif';
    g.fillStyle = '#b03a3a';
    g.fillText('p⁺-Schicht', 8, yt - 8);
    g.font = '11px Lato, Arial, sans-serif'; g.fillText('hoch dotiert,', 8, yt + 6); g.fillText('vergrößert', 8, yt + 18);
    g.font = 'bold 14px Lato, Arial, sans-serif'; g.fillStyle = '#2f5aa8';
    if (!M.voll && K.D - zu > 22) g.fillText('n-Schicht', 8, py((zu + K.D) / 2) + 5);
    else g.fillText('n-Schicht', 8, yb - 4);
    // Klammer für Raumladungszone
    g.strokeStyle = '#a08300'; g.lineWidth = 2;
    const bx = 88;
    g.beginPath(); g.moveTo(bx + 6, py(zo)); g.lineTo(bx, py(zo)); g.lineTo(bx, py(zu)); g.lineTo(bx + 6, py(zu)); g.stroke();
    g.fillStyle = '#7d6600'; g.font = '12px Lato, Arial, sans-serif';
    const zy = Math.max(py(zu / 2), yt + 46);
    g.fillText('Raum-', 8, zy - 14); g.fillText('ladungs-', 8, zy); g.fillText('zone', 8, zy + 14);
    g.font = 'bold 12px Lato, Arial, sans-serif';
    g.fillText('W = ' + zahl(M.W, M.W < 10 ? 1 : 0) + ' µm', 8, zy + 32);

    // Stromkreis rechts
    const wx = 640, yA = yt - pp - 3, yB = yb + 3;
    g.strokeStyle = '#333'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(xr, yA); g.lineTo(wx, yA); g.lineTo(wx, yA + 120 - 10); g.stroke();
    g.beginPath(); g.moveTo(wx, yA + 120 + 10); g.lineTo(wx, yB); g.lineTo(xr, yB); g.stroke();
    // Batterie: langer Strich = Pluspol
    const sperr = S.polung === 'sperr';
    const yb1 = yA + 110, yb2 = yA + 130;
    g.lineWidth = 3;
    const lang = (y) => { g.beginPath(); g.moveTo(wx - 18, y); g.lineTo(wx + 18, y); g.stroke(); };
    const kurz = (y) => { g.lineWidth = 6; g.beginPath(); g.moveTo(wx - 9, y); g.lineTo(wx + 9, y); g.stroke(); g.lineWidth = 3; };
    if (sperr) { kurz(yb1); lang(yb2); } else { lang(yb1); kurz(yb2); }
    g.font = 'bold 15px Lato, Arial, sans-serif'; g.fillStyle = '#c62828';
    g.fillText(sperr ? '−' : '+', wx + 24, yb1 + 5); g.fillText(sperr ? '+' : '−', wx + 24, yb2 + 8);
    g.fillStyle = '#333'; g.font = '13px Lato, Arial, sans-serif';
    g.fillText('U = ' + (sperr ? zahl(S.U, 0) : zahl(S.U, 2)) + ' V', wx + 40, yb1 + 14);
    // Abgriff zum Verstärker
    const ky = yA + 262;
    g.lineWidth = 2; g.strokeStyle = '#333'; g.fillStyle = '#333';
    g.beginPath(); g.arc(wx, ky, 3, 0, 6.3); g.fill();
    g.beginPath(); g.moveTo(wx, ky); g.lineTo(wx + 20, ky); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(wx + 20, ky - 14, 76, 28); g.strokeRect(wx + 20, ky - 14, 76, 28);
    g.fillStyle = '#333'; g.font = '11px Lato, Arial, sans-serif'; g.textAlign = 'center';
    g.fillText('Verstärker', wx + 58, ky - 1); g.fillText('→ Oszi', wx + 58, ky + 11); g.textAlign = 'left';
    // Strommessung
    g.font = '12px Lato, Arial, sans-serif';
    g.fillText('I = ' + stromText(Math.abs(M.I)), wx + 14, yA + 60);
    // Polaritaet an den Elektroden
    g.font = 'bold 13px Lato, Arial, sans-serif';
    g.fillStyle = '#555';
    g.fillText('Elektrode (' + (sperr ? '−' : '+') + ')', xr - 110, yt - pp - 12);
    g.fillText('Elektrode (' + (sperr ? '+' : '−') + ')', xr - 110, yb + 22);
  }

  // ---------------- Oszilloskop ----------------
  function zeichneOszi() {
    const g = octx, W = 560, H = 240, l = 46, r = 10, o = 14, u = 28;
    g.fillStyle = '#0d1a12'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#1f3a28'; g.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { const x = l + (W - l - r) * i / 10; g.beginPath(); g.moveTo(x, o); g.lineTo(x, H - u); g.stroke(); }
    for (let i = 0; i <= 4; i++) { const y = o + (H - o - u) * i / 4; g.beginPath(); g.moveTo(l, y); g.lineTo(W - r, y); g.stroke(); }
    g.fillStyle = '#8fbf9c'; g.font = '11px Lato, Arial, sans-serif'; g.textAlign = 'center';
    const T = 20;
    for (let i = 0; i <= 10; i += 2) g.fillText((T * i / 10) + ' ns', l + (W - l - r) * i / 10, H - 10);
    g.textAlign = 'left';
    const ev = letztes;
    if (!ev || ev.spurP < 1) { g.fillStyle = '#8fbf9c'; g.fillText('wartet auf Teilchen …', l + 10, o + 18); return; }
    const nb = Math.min(T / 0.1, ev.qbin.length);
    const tEnde = ev.fertig ? T : Math.min(T, ev.t);
    const sigE = ev.sigma * 1000 / K.Epaar; // Rauschen in Elementarladungen
    let qmax = 1, imax = 1, q = 0;
    const qs = [], is = [];
    for (let i = 0; i < nb; i++) {
      q += ev.qbin[i];
      const qn = q + ev.rausch[i] * sigE;
      const ii = ev.qbin[i] / 0.1 + ev.rausch[(i * 7) % 700] * sigE * 0.4;
      qs.push(qn); is.push(ii);
      qmax = Math.max(qmax, Math.abs(qn)); imax = Math.max(imax, Math.abs(ii));
    }
    const bx = i => l + (W - l - r) * (i * 0.1) / T;
    const yb = H - u - 8, hoehe = H - o - u - 20;
    const zeige = Math.floor(tEnde / 0.1);
    g.lineWidth = 1.6;
    g.strokeStyle = '#56f08a'; g.beginPath();
    for (let i = 0; i < zeige && i < nb; i++) { const y = yb - is[i] / imax * hoehe; i ? g.lineTo(bx(i), y) : g.moveTo(bx(i), y); }
    g.stroke();
    g.strokeStyle = '#ffd84a'; g.beginPath();
    for (let i = 0; i < zeige && i < nb; i++) { const y = yb - qs[i] / qmax * hoehe; i ? g.lineTo(bx(i), y) : g.moveTo(bx(i), y); }
    g.stroke();
    g.fillStyle = '#56f08a'; g.fillText('Strom i(t), max ' + zahl(imax * K.e / 1e-9 * 1e6, 1) + ' µA', l + 8, o + 14);
    g.fillStyle = '#ffd84a'; g.fillText('Ladung Q(t) am Vorverstärker, max ' + zahl(qmax * K.e * 1e15, 1) + ' fC', l + 8, o + 30);
  }

  // ---------------- Spektrum ----------------
  function zeichneSpektrum() {
    const g = sctx, W = 560, H = 240, l = 40, r = 12, o = 12, u = 34;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    let Emax = S.bereich === 'auto' ? (spektrum.some(s => s.E > 250) ? 6000 : 250) : +S.bereich;
    const nb = 100, bw = Emax / nb;
    const ha = new Array(nb).fill(0), hb = new Array(nb).fill(0);
    for (const s of spektrum) {
      const i = Math.floor(s.E / bw);
      if (i >= 0 && i < nb) (s.typ === 'alpha' ? ha : hb)[i]++;
    }
    let m = 1; for (let i = 0; i < nb; i++) m = Math.max(m, ha[i] + hb[i]);
    const breite = (W - l - r) / nb, hoehe = H - o - u;
    for (let i = 0; i < nb; i++) {
      const x = l + i * breite, h1 = hb[i] / m * hoehe, h2 = ha[i] / m * hoehe;
      g.fillStyle = '#0b8fbf'; g.fillRect(x, H - u - h1, breite - 0.5, h1);
      g.fillStyle = '#e8590c'; g.fillRect(x, H - u - h1 - h2, breite - 0.5, h2);
    }
    g.strokeStyle = '#333'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(l, o); g.lineTo(l, H - u); g.lineTo(W - r, H - u); g.stroke();
    g.fillStyle = '#444'; g.font = '11px Lato, Arial, sans-serif'; g.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const x = l + (W - l - r) * i / 5;
      g.beginPath(); g.moveTo(x, H - u); g.lineTo(x, H - u + 4); g.stroke();
      g.fillText(zahl(Emax * i / 5, 0), x, H - u + 15);
    }
    g.fillText('gemessene Energie in keV', (W + l) / 2, H - 4);
    g.textAlign = 'right';
    g.fillText(m, l - 5, o + 8); g.fillText('0', l - 5, H - u);
    g.save(); g.translate(12, (o + H - u) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center';
    g.fillText('Anzahl', 0, 0); g.restore();
    // Schwelle
    if (S.schwelle <= Emax) {
      const x = l + (W - l - r) * S.schwelle / Emax;
      g.strokeStyle = '#d32f2f'; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(x, o); g.lineTo(x, H - u); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#d32f2f'; g.textAlign = 'left'; g.fillText('Schwelle', x + 4, o + 10);
    }
    g.textAlign = 'right'; g.fillStyle = '#e8590c'; g.fillText('■ α', W - r - 40, o + 10);
    g.fillStyle = '#0b8fbf'; g.fillText('■ β⁻', W - r, o + 10);
    g.textAlign = 'left';
  }

  // ---------------- Textanzeigen ----------------
  const $ = id => document.getElementById(id);
  function zeigeWerte() {
    $('wW').textContent = zahl(M.W, M.W < 10 ? 1 : 0) + ' µm' + (M.voll ? ' (voll)' : '');
    $('wE').textContent = zahl(M.Emax * 10, M.Emax < 1 ? 2 : 1) + ' kV/cm';
    $('wUv').textContent = zahl(Ufd - K.Ubi, 0) + ' V';
    $('wI').textContent = stromText(Math.abs(M.I));
    const h = $('hinweis');
    $('schritt2').innerHTML = S.polung === 'durch'
      ? '<b>Trennung:</b> In Durchlassrichtung gibt es fast kein Feld. Die Paare werden kaum getrennt und rekombinieren, der Rest geht im großen Durchlassstrom unter.'
      : '<b>Trennung:</b> Nur in der Raumladungszone trennt das Feld die Paare: Elektronen zur n-Seite (+), Löcher zur p-Seite (−).';
    if (S.polung === 'durch') {
      h.className = 'hinweis warn';
      h.textContent = M.I > 1e-5
        ? 'Durchlassrichtung: großer Strom, die Zone ist praktisch verschwunden. Teilchensignale gehen im Rauschen unter.'
        : 'Durchlassrichtung: Die Raumladungszone wird schmaler. Ab etwa 0,5 V fließt ein großer Strom.';
    } else {
      h.className = 'hinweis';
      h.textContent = M.voll
        ? 'Der Detektor ist voll verarmt: Das ganze Volumen ist empfindlich.'
        : (M.W < K.alphaR
          ? 'Die Zone ist dünner als die Reichweite der α-Teilchen (28 µm). Ein Teil ihrer Ladung geht verloren.'
          : 'Sperrrichtung: Die Raumladungszone wächst mit √U. Weil die p⁺-Schicht sehr viel stärker dotiert ist, wächst sie fast nur in die n-Schicht.');
    }
  }
  function zeigePuls() {
    const ev = letztes;
    if (!ev) return;
    const name = ev.typ === 'alpha' ? 'α-Teilchen' : 'β⁻-Teilchen';
    let t = '<b>' + name + '</b>: erzeugt ' + sci(ev.Nerz, 2) + ' Elektron-Loch-Paare (' +
      energie(ev.Nerz * K.Epaar / 1000) + ' abgegeben).';
    if (ev.fertig) {
      const eff = ev.Nerz > 0 ? ev.Q / ev.Nerz * 100 : 0;
      t += ' Gesammelt: Q = ' + zahl(ev.Q * K.e * 1e15, 1) + ' fC (' + zahl(eff, 0) + ' %), gemessen <b>' + energie(ev.Emess) + '</b>.';
    } else t += ' Ladungen werden gesammelt …';
    $('pulsinfo').innerHTML = t;
  }
  function zeigeSchritt() { // welcher Schritt des Nachweises gerade läuft
    const n = fluege.length ? 1 : (letztes && !letztes.fertig ? 2 : (letztes ? 3 : 0));
    document.querySelectorAll('#schritte li').forEach((li, i) => {
      li.classList.toggle('aktiv', i + 1 === n); li.classList.toggle('erledigt', i + 1 < n);
    });
  }
  function zeigeZaehler() {
    $('zaehler').innerHTML = 'Zähler: <b>' + zaehler + '</b> Impulse über der Schwelle, ' + spektrum.length + ' Teilchen registriert (' + teilchen + ' geschossen).';
  }

  // ---------------- Bedienelemente ----------------
  const uR = $('uRegler');
  function setzeU() {
    S.U = +uR.value;
    fuelle(uR);
  }
  uR.addEventListener('input', setzeU);
  document.querySelectorAll('input[name=polung]').forEach(r => r.addEventListener('change', () => {
    S.polung = document.querySelector('input[name=polung]:checked').value;
    const sp = S.polung === 'sperr';
    const [mx, st, v, ticks] = sp ? [150, 1, 120, [0, 50, 100, 150]] : [0.8, 0.01, 0.3, [0, 0.2, 0.4, 0.6, 0.8]];
    for (const el of [uR, $('uZahl')]) { el.min = 0; el.max = mx; el.step = st; }
    uR.value = v; $('uZahl').value = v;
    $('uSkala').innerHTML = ticks.map(t => '<span>' + zahl(t, sp ? 0 : 1) + '</span>').join('');
    setzeU();
  }));
  $('btnAlpha').addEventListener('click', () => schiesse('alpha'));
  $('btnBeta').addEventListener('click', () => schiesse('beta'));
  $('auto').addEventListener('change', e => { S.auto = e.target.checked; });
  $('autoTyp').addEventListener('change', e => { S.autoTyp = e.target.value; });
  $('rate').addEventListener('input', e => { S.rate = +e.target.value; });
  $('zeitlupe').addEventListener('input', e => { S.zeitlupe = +e.target.value; });
  $('zFeld').addEventListener('change', e => { S.feld = e.target.checked; });
  $('zIonen').addEventListener('change', e => { S.ionen = e.target.checked; });
  $('zTraeger').addEventListener('change', e => { S.traeger = e.target.checked; });
  $('simAn').addEventListener('change', e => { S.pause = !e.target.checked; });
  $('bereich').addEventListener('change', e => { S.bereich = e.target.value; });
  $('schwelle').addEventListener('input', e => {
    S.schwelle = +e.target.value;
    zaehler = spektrum.filter(s => s.E > S.schwelle).length; zeigeZaehler();
  });
  $('btnReset').addEventListener('click', () => { spektrum.length = 0; zaehler = 0; teilchen = 0; lauf++; zeigeZaehler(); });

  // ---------------- Oberfläche: Regler, Fenster, Seitenleiste ----------------
  function fuelle(r) { // farbiger Anteil der Reglerspur
    r.style.setProperty('--anteil', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
  }
  document.querySelectorAll('.zahlfeld[data-fuer]').forEach(z => {
    const r = $(z.dataset.fuer);
    r.addEventListener('input', () => { z.value = r.value; fuelle(r); });
    z.addEventListener('change', () => {
      const v = Math.min(+r.max, Math.max(+r.min, +z.value || 0));
      r.value = v; z.value = r.value;
      r.dispatchEvent(new Event('input'));
    });
    fuelle(r);
  });
  const panel = $('wertePanel');
  $('zWerte').addEventListener('change', e => { panel.hidden = !e.target.checked; });
  $('btnWerte').addEventListener('click', () => { $('zWerte').click(); });
  document.querySelectorAll('[data-zeige]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-zeige]').forEach(x => {
      x.classList.toggle('aktiv', x === b); $(x.dataset.zeige).hidden = x !== b;
    });
  }));
  $('btnTheorie').addEventListener('click', () => $('dlgTheorie').showModal());
  $('btnVersuche').addEventListener('click', () => $('dlgVersuche').showModal());
  document.querySelectorAll('[data-schliessen]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  document.querySelectorAll('#reiter button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('#reiter button, .tab').forEach(x => x.classList.remove('aktiv'));
    b.classList.add('aktiv'); $(b.dataset.tab).classList.add('aktiv');
  }));
  $('btnAlles').addEventListener('click', () => { // alle Bedienelemente auf Startwerte
    const p = document.querySelector('input[name=polung][value=sperr]');
    if (!p.checked) { p.checked = true; p.dispatchEvent(new Event('change')); }
    document.querySelectorAll('#leiste input, #leiste select').forEach(el => {
      if (el.name === 'polung') return;
      if (el.type === 'checkbox') { if (el.checked !== el.defaultChecked) { el.checked = el.defaultChecked; el.dispatchEvent(new Event('change')); } }
      else if (el.tagName === 'SELECT') { el.selectedIndex = 0; el.dispatchEvent(new Event('change')); }
      else if (el.type === 'range') { el.value = el.defaultValue; el.dispatchEvent(new Event('input')); }
    });
    fluege.length = 0; ereignisse.length = 0; blitze.length = 0; letztes = null;
    $('pulsinfo').textContent = 'Schieße ein α- oder β⁻-Teilchen auf den Detektor.';
    $('btnReset').click();
  });

  // ---------------- Hauptschleife ----------------
  let zuletzt = performance.now(), textTakt = 0;
  function frame(jetzt) {
    const dt = Math.min(0.05, (jetzt - zuletzt) / 1000);
    zuletzt = jetzt;
    if (!S.pause) { tReal += dt; update(dt); }
    zeichneDetektor();
    zeichneOszi();
    zeichneSpektrum();
    textTakt -= dt;
    if (textTakt <= 0) { zeigeWerte(); zeigePuls(); zeigeSchritt(); zeigeZaehler(); textTakt = 0.15; }
    requestAnimationFrame(frame);
  }
  setzeU(); zeigeZaehler();
  requestAnimationFrame(frame);

  // für Tests in der Konsole
  window.HLD = { K, S, modell: () => M, spektrum, schiesse };
})();
