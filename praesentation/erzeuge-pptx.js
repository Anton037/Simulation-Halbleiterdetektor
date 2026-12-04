const pptxgen = require('pptxgenjs');
const { applyTheme } = require('/root/.claude/skills/synced/1c03b51b-38ce-433f-9bf5-5e454ff58fbf_c8d08eac-f4b0-4e10-8e32-56e0e3074111/pptx/scripts/apply_theme.js');
const IMG = '/home/user/sim/praesentation/';
const OUT = '/home/user/sim/praesentation/Halbleiterdetektor.pptx';
const THEME = { name: 'Halbleiterdetektor', headFontFace: 'Calibri', bodyFontFace: 'Calibri',
  colors: { dk1: '1F2733', lt1: 'FFFFFF', dk2: '141D2B', lt2: 'F3F5F8', accent1: 'E8590C', accent2: '0B8FBF',
    accent3: 'DB2828', accent4: 'C99A00', accent5: '2C55A8', accent6: '5A6576', hlink: '0B8FBF', folHlink: '2C55A8' } };
(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'Der Halbleiterdetektor';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  pres.defineSlideMaster({ title: 'Titel', background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.3, w: 11.5, h: 1.4, fontSize: 54, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 3.9, w: 11.5, h: 1.2, fontSize: 24, color: 'C9D2DE', valign: 'top', align: 'left', margin: 0 }, text: '' } },
  ] });
  pres.defineSlideMaster({ title: 'Inhalt', background: { color: C.background1 }, margin: [0.5, 0.5, 0.5, 0.5], objects: [
    { placeholder: { options: { name: 'kicker', type: 'body', x: 0.5, y: 0.35, w: 12.3, h: 0.35, fontSize: 14, bold: true, color: C.accent1, charSpacing: 2, margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.7, w: 12.3, h: 0.75, fontSize: 36, bold: true, color: C.text1, valign: 'top', align: 'left', margin: 0 }, text: '' } },
  ], slideNumber: { x: 12.4, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: '8A94A3', align: 'right' } });

  const bullets = (items, size = 18) => items.map((t, i) => ({ text: '', options: {} })) && items.flatMap((runs, i) => {
    const arr = Array.isArray(runs) ? runs : [{ text: runs }];
    return arr.map((r, k) => ({ text: r.text, options: { bold: !!r.b, color: r.c, bullet: k === 0 ? { indent: 18 } : undefined,
      breakLine: k === arr.length - 1 && i < items.length - 1, paraSpaceAfter: 10, fontSize: size } }));
  });
  const bild = (s, file, x, y, w, name) => {
    const h = w * 560 / 920;
    s.addShape(pres.shapes.RECTANGLE, { x: x - 0.04, y: y - 0.04, w: w + 0.08, h: h + 0.08, fill: { color: C.background1 }, line: { color: 'DDE2E8', width: 1 }, objectName: name + ' Rahmen' });
    s.addImage({ path: IMG + file, x, y, w, h, altText: name, objectName: name });
    return h;
  };
  const label = (s, t, x, y, color) => s.addText(t, { x, y, w: 2.4, h: 0.38, fontSize: 14, bold: true, color: 'FFFFFF', fill: { color }, align: 'center', valign: 'middle', margin: 0, isTextBox: true, objectName: 'Etikett ' + t });

  // 1 Titel
  pres.addSection({ title: 'Einstieg' });
  let s = pres.addSlide({ masterName: 'Titel', sectionTitle: 'Einstieg' });
  s.addText('Der Halbleiterdetektor', { placeholder: 'title' });
  s.addText('Wie eine Diode in Sperrrichtung α- und β⁻-Strahlung nachweist', { placeholder: 'body' });
  s.addShape(pres.shapes.OVAL, { x: 0.8, y: 1.55, w: 0.42, h: 0.42, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'Punkt α' });
  s.addShape(pres.shapes.OVAL, { x: 1.38, y: 1.64, w: 0.24, h: 0.24, fill: { color: C.accent2 }, line: { type: 'none' }, objectName: 'Punkt β' });
  s.addText('Physik-LK', { x: 0.8, y: 6.5, w: 5, h: 0.4, fontSize: 16, color: '8A94A3', margin: 0, isTextBox: true });
  s.addNotes('Thema: Funktionsprinzip eines Halbleiterdetektors für die Energiemessung von Kernstrahlung.');

  // 2 Aufbau
  pres.addSection({ title: 'Funktionsprinzip' });
  s = pres.addSlide({ masterName: 'Inhalt', sectionTitle: 'Funktionsprinzip' });
  s.addText('1 · AUFBAU', { placeholder: 'kicker' });
  s.addText('Die Diode und ihre Sperrschicht', { placeholder: 'title' });
  s.addText(bullets([
    [{ text: 'Dünne, ' }, { text: 'stark dotierte p-Schicht', b: 1 }, { text: ' (p⁺) auf schwach dotiertem ' }, { text: 'n-Silizium', b: 1 }],
    [{ text: 'n-Schicht: freie ' }, { text: 'Elektronen', b: 1, c: C.accent5 }, { text: ' und ortsfeste positive Ionen (⊕)' }],
    [{ text: 'p-Schicht: freie ' }, { text: 'Löcher', b: 1, c: C.accent3 }, { text: ' und ortsfeste negative Ionen (⊖)' }],
    [{ text: 'Am Übergang rekombinieren Elektronen und Löcher. Es bleibt die ' }, { text: 'Sperrschicht', b: 1 }, { text: ': keine freien Ladungsträger, nur Ionen und ein ' }, { text: 'elektrisches Feld', b: 1 }, { text: ' (von n nach p)' }],
  ]), { x: 0.5, y: 1.75, w: 4.6, h: 5.0, valign: 'top', margin: 0, isTextBox: true, objectName: 'Text Aufbau' });
  bild(s, '1-aufbau.png', 5.45, 1.85, 7.35, 'Simulation bei 0 V');
  s.addNotes('Simulation bei 0 V: Schon ohne Spannung gibt es eine schmale Sperrschicht (etwa 23 µm). Darunter liegen freie Elektronen neben den ⊕-Ionen, oben freie Löcher neben den ⊖-Ionen.');

  // 3 Sperrspannung
  s = pres.addSlide({ masterName: 'Inhalt', sectionTitle: 'Funktionsprinzip' });
  s.addText('2 · SPERRSPANNUNG', { placeholder: 'kicker' });
  s.addText('Mehr Spannung, breitere Sperrschicht', { placeholder: 'title' });
  s.addText(bullets([
    [{ text: 'Minuspol an p', b: 1 }, { text: ', ' }, { text: 'Pluspol an n', b: 1 }, { text: ': Die Spannung zieht freie Elektronen zum Pluspol und gleich viele Löcher zum Minuspol' }],
    [{ text: 'Zurück bleiben ortsfeste Ionen: Die Sperrschicht wird breiter. Ab etwa ' }, { text: '104 V', b: 1 }, { text: ' ist der ganze Detektor (300 µm) Sperrschicht' }],
  ]), { x: 0.5, y: 1.65, w: 12.3, h: 1.4, valign: 'top', margin: 0, isTextBox: true, objectName: 'Text Sperrspannung' });
  bild(s, '2a-10V.png', 0.55, 3.2, 5.85, 'Simulation bei 10 V');
  bild(s, '2b-120V.png', 6.95, 3.2, 5.85, 'Simulation bei 120 V');
  label(s, 'U = 10 V', 0.55, 3.2, C.accent6);
  label(s, 'U = 120 V', 6.95, 3.2, C.accent6);
  s.addNotes('Links 10 V: Sperrschicht etwa 95 µm, darunter freie Elektronen. Rechts 120 V: Der ganze Detektor ist Sperrschicht, die Elektronen sind über den Pluspol abgeflossen.');

  // 4 Nachweis
  s = pres.addSlide({ masterName: 'Inhalt', sectionTitle: 'Funktionsprinzip' });
  s.addText('3 · NACHWEIS', { placeholder: 'kicker' });
  s.addText('Vom Teilchen zum Spannungsimpuls', { placeholder: 'title' });
  const schritte = [['1', 'Ionisation', 'Das Teilchen erzeugt Elektron-Loch-Paare, im Mittel 3,6 eV pro Paar'],
    ['2', 'Trennung', 'Das Feld zieht Elektronen zum Pluspol und Löcher zum Minuspol'],
    ['3', 'Signal', 'Die wandernden Ladungen erzeugen einen Impuls. Seine Höhe ist proportional zur Energie']];
  schritte.forEach(([n, k, t], i) => {
    const y = 1.75 + i * 1.3;
    s.addShape(pres.shapes.OVAL, { x: 0.5, y, w: 0.6, h: 0.6, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'Schritt ' + n });
    s.addText(n, { x: 0.5, y, w: 0.6, h: 0.6, fontSize: 20, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText([{ text: k, options: { bold: true, fontSize: 18, breakLine: true } }, { text: t, options: { fontSize: 16 } }],
      { x: 1.3, y: y - 0.05, w: 4.4, h: 1.15, valign: 'top', margin: 0, isTextBox: true, objectName: 'Text ' + k });
  });
  s.addText([{ text: 'N = E / 3,6 eV', options: { breakLine: true } }, { text: 'Q = N · e' }],
    { x: 0.5, y: 5.75, w: 5.2, h: 1.0, fontSize: 22, bold: true, color: C.text1, fill: { color: C.background2 }, margin: [6, 14, 6, 14], valign: 'middle', isTextBox: true, objectName: 'Formel' });
  bild(s, '3a-ionisation.png', 6.25, 1.6, 4.3, 'α-Teilchen erzeugt Paare');
  bild(s, '3b-trennung.png', 8.5, 4.35, 4.3, 'Feld trennt die Paare');
  label(s, '1  Ionisation', 6.25, 1.6, C.accent1);
  label(s, '2  Trennung', 8.5, 4.35, C.accent1);
  s.addNotes('α-Teilchen bei 120 V: Es bleibt nach 28 µm stecken und erzeugt etwa 1,5 Millionen Paare. Die Elektronen (blau) driften zum Pluspol unten, die Löcher (rot) zum Minuspol oben. Rechts wächst die Impulshöhe.');

  // 5 Vergleich
  s = pres.addSlide({ masterName: 'Inhalt', sectionTitle: 'Funktionsprinzip' });
  s.addText('4 · VERGLEICH', { placeholder: 'kicker' });
  s.addText('α- und β⁻-Teilchen', { placeholder: 'title' });
  const H = { bold: true, color: '5A6576', fontSize: 16 }, A = { bold: true, color: THEME.colors.accent1, fontSize: 16 }, B = { bold: true, color: THEME.colors.accent2, fontSize: 16 }, N = { fontSize: 16 };
  const rows = [[{ text: '', options: H }, { text: 'α', options: H }, { text: 'β⁻', options: H }],
    [{ text: 'Teilchen', options: N }, { text: 'He-Kern, 2e', options: A }, { text: 'Elektron, −e', options: B }],
    [{ text: 'Reichweite in Si', options: N }, { text: '≈ 28 µm', options: A }, { text: 'fliegt durch', options: B }],
    [{ text: 'Ionisation', options: N }, { text: 'sehr dicht', options: A }, { text: 'schwach', options: B }],
    [{ text: 'Impulshöhe', options: N }, { text: '5,5 MeV (ganz)', options: A }, { text: '≈ 0,08 MeV (Teil)', options: B }]];
  s.addTable(rows, { x: 0.5, y: 1.7, w: 5.4, colW: [1.9, 1.6, 1.9], rowH: 0.48, border: { type: 'solid', pt: 0.75, color: 'E3E6EA' }, valign: 'middle', margin: [2, 6, 2, 6], objectName: 'Tabelle α β' });
  s.addText(bullets([
    [{ text: 'α bleibt stecken und gibt seine ' }, { text: 'ganze Energie', b: 1 }, { text: ' ab, β⁻ nur einen ' }, { text: 'kleinen Teil', b: 1 }],
    [{ text: 'Viele Messungen ergeben ein ' }, { text: 'Energiespektrum', b: 1 }, { text: ' (Energie-Häufigkeits-Diagramm). Ein α-Strahler zeigt scharfe Linien, an denen man das Nuklid erkennt' }],
  ], 16), { x: 0.5, y: 4.4, w: 5.4, h: 2.5, valign: 'top', margin: 0, isTextBox: true, objectName: 'Text Vergleich' });
  bild(s, '4-vergleich.png', 6.3, 1.85, 6.5, 'α- und β⁻-Impuls im Vergleich');
  s.addNotes('Erst ein α-, dann ein β⁻-Teilchen bei 120 V. Rechts die Impulshöhen: α 5,49 MeV, β⁻ etwa 85 keV.');

  // 6 Durchlass
  s = pres.addSlide({ masterName: 'Inhalt', sectionTitle: 'Funktionsprinzip' });
  s.addText('5 · GEGENPROBE', { placeholder: 'kicker' });
  s.addText('Warum nur in Sperrrichtung?', { placeholder: 'title' });
  s.addText(bullets([
    [{ text: 'In ' }, { text: 'Durchlassrichtung', b: 1 }, { text: ' verschwindet die Sperrschicht fast ganz. Elektronen und Löcher strömen zum Übergang und rekombinieren' }],
    [{ text: 'Es fließt ein großer Strom (mA). Das Signal eines Teilchens (fC) geht darin unter' }],
    [{ text: 'Ohne Feld werden die Paare nicht getrennt: ' }, { text: 'kein Impuls', b: 1 }],
  ]), { x: 0.5, y: 1.75, w: 4.6, h: 5.0, valign: 'top', margin: 0, isTextBox: true, objectName: 'Text Durchlass' });
  bild(s, '5-durchlass.png', 5.45, 1.85, 7.35, 'Simulation in Durchlassrichtung, 0,7 V');
  s.addNotes('Durchlassrichtung 0,7 V: Elektronen kommen vom Minuspol unten, Löcher vom Pluspol oben, sie treffen sich am Übergang und rekombinieren (gelbe Blitze).');

  // 7 Fazit
  pres.addSection({ title: 'Fazit' });
  s = pres.addSlide({ masterName: 'Titel', sectionTitle: 'Fazit' });
  s.addText('Fazit', { x: 0.8, y: 0.6, w: 11.5, h: 0.8, fontSize: 40, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
  const fazit = ['Eine Diode in Sperrrichtung hat eine Sperrschicht ohne freie Ladungsträger, aber mit elektrischem Feld. Sie wird mit der Spannung breiter.',
    'Ein Teilchen erzeugt dort Elektron-Loch-Paare, das Feld trennt sie, und es entsteht ein Impuls proportional zur Energie.',
    'α-Teilchen geben ihre ganze Energie ab (großer Impuls), β⁻-Teilchen nur einen Teil (kleiner Impuls).'];
  fazit.forEach((t, i) => {
    const y = 1.85 + i * 1.6;
    s.addShape(pres.shapes.OVAL, { x: 0.8, y, w: 0.7, h: 0.7, fill: { color: C.accent1 }, line: { type: 'none' }, objectName: 'Fazit ' + (i + 1) });
    s.addText(String(i + 1), { x: 0.8, y, w: 0.7, h: 0.7, fontSize: 24, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText(t, { x: 1.8, y: y - 0.1, w: 10.6, h: 1.2, fontSize: 22, color: 'E6EBF2', valign: 'top', margin: 0, isTextBox: true });
  });

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
})();
// pptxgenjs schreibt bei Absätzen aus mehreren Runs ein zweites <a:pPr> mitten in den Absatz (hebt den Aufzählungspunkt auf): entfernen
(async () => { await new Promise(r => setTimeout(r, 3000)); })();
