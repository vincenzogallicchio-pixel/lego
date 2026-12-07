'use strict';
const pptxgen = require('pptxgenjs');
const { applyTheme } = require(process.env.APPLY_THEME || '/root/.claude/skills/synced/76406e53-8696-401a-800b-a4f21056935c_df1aabef-41cc-41b7-b873-a17de0f37a25/pptx/scripts/apply_theme.js');

const THEME = {
  name: 'BIOGLOW Corso LEGO', headFontFace: 'Cambria', bodyFontFace: 'Calibri',
  colors: { dk1: '1B2A22', lt1: 'FFFFFF', dk2: '1F5139', lt2: 'EAF4E1', accent1: '3E9B4F', accent2: 'F2B632', accent3: 'A867BA', accent4: 'D9453D', accent5: '2C7DA0', accent6: '8B5E3C', hlink: '2C7DA0', folHlink: '7A5C99' },
};

function makeDeck(title, footer) {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = title; pres.author = 'Corso LEGO';
  const C = pres.SchemeColor;
  pres.defineSlideMaster({ title: 'TITOLO', background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.3, w: 8.2, h: 1.8, fontSize: 50, bold: true, color: C.background1, align: 'left', valign: 'bottom' }, text: '' } },
    { placeholder: { options: { name: 'subtitle', type: 'body', x: 0.8, y: 4.3, w: 8.2, h: 1.2, fontSize: 22, color: C.background2, align: 'left', valign: 'top' }, text: '' } } ] });
  pres.defineSlideMaster({ title: 'CONTENUTO', background: { color: C.background1 }, objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.4, w: 12.1, h: 0.9, fontSize: 36, bold: true, color: C.text2, align: 'left', valign: 'middle' }, text: '' } },
    { text: { text: footer, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 11, color: C.text2, margin: 0, isTextBox: true } } } ],
    slideNumber: { x: 12.1, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: C.text2 } });
  pres.defineSlideMaster({ title: 'CHIUSURA', background: { color: C.text2 }, objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.4, w: 12.1, h: 0.9, fontSize: 36, bold: true, color: C.background1, align: 'left', valign: 'middle' }, text: '' } } ],
    slideNumber: { x: 12.1, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: C.background2 } });
  pres.addSection({ title: 'Lezione' });
  const PAL = [C.accent1, C.accent5, C.accent3, C.accent2, C.accent4, C.accent6];
  const onGold = c => c === C.accent2;

  const card = (s, name, x, y, w, h, fill) => s.addShape(pres.ShapeType.roundRect, { objectName: name, x, y, w, h, rectRadius: 0.12, fill: { color: fill || C.background2 }, line: { color: fill || C.background2, width: 0 } });
  const dot = (s, name, x, y, d, fill, label, size, tc) => s.addText(label || '', { objectName: name, shape: pres.ShapeType.ellipse, x, y, w: d, h: d, fill: { color: fill }, color: tc || C.background1, bold: true, fontSize: size || 18, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  const line = (s, name, x1, y1, x2, y2, color, width) => { const dx = x2 - x1, dy = y2 - y1; s.addShape(pres.ShapeType.line, { objectName: name, x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(dx), h: Math.abs(dy), flipV: dx * dy < 0, line: { color, width: width || 2 } }); };
  const txt = (s, t, o) => s.addText(t, Object.assign({ margin: 0, isTextBox: true }, o));
  const slide = (t, notes, master) => { const s = pres.addSlide({ masterName: master || 'CONTENUTO', sectionTitle: 'Lezione' }); if (t) s.addText(t, { placeholder: 'title' }); if (notes) s.addNotes(notes); return s; };

  const api = { pres, C, THEME, card, dot, line, txt, PAL };


  const HEX = ['3E9B4F', 'F2B632', 'A867BA', '2C7DA0'];
  api.areas = (t, notes) => {
    const s = slide(t, notes);
    s.addChart(pres.charts.DOUGHNUT, [{ name: 'Aree', labels: ['Core Values', 'Progetto innovativo', 'Robot Design', 'Robot Game'], values: [25, 25, 25, 25] }], {
      x: 0.6, y: 1.6, w: 5.2, h: 5.0, holeSize: 52, chartColors: HEX, showLegend: false, showTitle: false, showPercent: true, showLabel: false, showValue: false,
      dataLabelColor: 'FFFFFF', dataLabelFontSize: 18, dataLabelFontBold: true, dataLabelFontFace: '+mn-lt', dataBorder: { pt: 2, color: 'FFFFFF' } });
    const aree = [['Core Values', 'Come lavoriamo insieme: rispetto, aiuto reciproco, impegno.'], ['Progetto innovativo', 'Un problema reale sulla biodiversità e una soluzione tutta nostra.'], ['Robot Design', 'Come costruiamo e programmiamo il robot, e perché.'], ['Robot Game', 'Le missioni sul campo: 2 minuti e 30 secondi di gara.']];
    aree.forEach((a, i) => {
      const y = 1.7 + i * 1.22;
      card(s, 'Area ' + a[0], 6.3, y, 6.4, 1.08);
      s.addShape(pres.ShapeType.ellipse, { objectName: 'Colore ' + a[0], x: 6.5, y: y + 0.3, w: 0.48, h: 0.48, fill: { color: HEX[i] }, line: { color: HEX[i], width: 0 } });
      txt(s, a[0], { x: 7.2, y: y + 0.08, w: 5.3, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
      txt(s, a[1], { x: 7.2, y: y + 0.5, w: 5.3, h: 0.5, fontSize: 15, color: C.text1, valign: 'top' });
    });
  };
  api.chips = (t, items, cols, note, notes) => {
    const s = slide(t, notes);
    const n = items.length, rows = Math.ceil(n / cols), gap = 0.15, w = (12.1 - (cols - 1) * gap) / cols, h = Math.min(1.0, (note ? 3.9 : 4.9) / rows - gap);
    items.forEach((m, i) => {
      const x = 0.6 + (i % cols) * (w + gap), y = 1.6 + Math.floor(i / cols) * (h + gap);
      card(s, 'Voce ' + (i + 1), x, y, w, h);
      dot(s, 'Numero ' + (i + 1), x + 0.12, y + h / 2 - 0.27, 0.54, C.accent1, String(i + 1), 15);
      txt(s, m, { x: x + 0.78, y, w: w - 0.9, h, fontSize: 15, bold: true, color: C.text1, valign: 'middle' });
    });
    if (note) { const ny = 1.6 + rows * (h + gap) + 0.15; card(s, 'Consegna', 0.6, ny, 12.1, 1.3, C.accent2); txt(s, note, { x: 0.9, y: ny, w: 11.5, h: 1.3, fontSize: 18, bold: false, color: C.text1, valign: 'middle' }); }
  };

  api.title = (t, sub, notes) => {
    const s = slide(null, notes, 'TITOLO');
    [[9.2, 1.2, 6, C.accent1, 82], [10.0, 2.0, 4.4, C.accent1, 60], [10.8, 2.8, 2.8, C.accent2, 40]].forEach(([x, y, d, col, tr], i) =>
      s.addShape(pres.ShapeType.ellipse, { objectName: 'Alone ' + (i + 1), x, y, w: d, h: d, fill: { color: col, transparency: tr }, line: { color: col, width: 0 } }));
    s.addText(t, { placeholder: 'title' }); s.addText(sub, { placeholder: 'subtitle' });
  };

  api.program = (steps, objective, notes) => {
    const n = steps.length, tot = steps.reduce((a, x) => a + x[1], 0);
    const s = slide('Cosa faremo in ' + tot + ' minuti', notes);
    const gap = 0.15, w = (12.1 - (n - 1) * gap) / n;
    let cum = 0;
    steps.forEach((st, i) => {
      const x = 0.6 + i * (w + gap), from = cum; cum += st[1];
      card(s, 'Fase ' + (i + 1), x, 2.0, w, 3.6);
      dot(s, 'Numero fase ' + (i + 1), x + w / 2 - 0.4, 2.25, 0.8, PAL[i % 6], String(i + 1), 24, onGold(PAL[i % 6]) ? C.text1 : C.background1);
      txt(s, from + '-' + cum + '′', { x: x + 0.1, y: 3.2, w: w - 0.2, h: 0.4, fontSize: 16, bold: true, color: C.text2, align: 'center' });
      txt(s, st[0], { x: x + 0.1, y: 3.65, w: w - 0.2, h: 1.0, fontSize: 18, bold: true, color: C.text1, align: 'center', valign: 'top' });
      txt(s, st[2] || '', { x: x + 0.1, y: 4.7, w: w - 0.2, h: 0.8, fontSize: 14, color: C.text1, align: 'center', valign: 'top' });
    });
    txt(s, objective, { x: 0.6, y: 6.0, w: 12.1, h: 0.6, fontSize: 18, italic: true, color: C.text2 });
  };

  // griglia di schede numerate
  api.cards = (t, items, o, notes) => {
    o = o || {};
    const s = slide(t, notes);
    const cols = o.cols || 3, n = items.length, rows = Math.ceil(n / cols), gap = 0.2;
    const areaH = (o.note ? 4.4 : 5.1), w = (12.1 - (cols - 1) * gap) / cols;
    const h = Math.min(rows === 1 ? 3.0 : 2.5, (areaH - (rows - 1) * gap) / rows);
    const totalH = rows * h + (rows - 1) * gap;
    const top = 1.6 + Math.max(0, (areaH - totalH) / 3);
    const fs = cols >= 4 ? 15 : 17;
    items.forEach((it, i) => {
      const x = 0.6 + (i % cols) * (w + gap), y = top + Math.floor(i / cols) * (h + gap), col = PAL[i % 6];
      card(s, 'Scheda ' + (i + 1), x, y, w, h);
      dot(s, 'Numero ' + (i + 1), x + 0.25, y + 0.22, 0.62, col, String(i + 1), 20, onGold(col) ? C.text1 : C.background1);
      txt(s, it[0], { x: x + 1.05, y: y + 0.15, w: w - 1.25, h: 0.76, fontSize: cols >= 4 ? 18 : 20, bold: true, fontFace: 'Cambria', color: C.text2, valign: 'middle' });
      txt(s, it[1], { x: x + 0.25, y: y + 1.05, w: w - 0.5, h: h - 1.2, fontSize: fs, color: C.text1, valign: 'top' });
    });
    if (o.note) { const ny = Math.min(6.15, top + totalH + 0.3); card(s, 'Nota', 0.6, ny, 12.1, 0.75, o.noteColor || C.accent2); txt(s, o.note, { x: 0.85, y: ny, w: 11.6, h: 0.75, fontSize: 17, bold: true, color: C.text1, valign: 'middle' }); }
  };

  // grande frase a sinistra + elenco a destra
  api.feature = (t, big, sub, items, o, notes) => {
    o = o || {};
    const s = slide(t, notes);
    card(s, 'Messaggio', 0.6, 1.7, 5.9, 4.9, o.fill || C.text2);
    txt(s, big, { x: 0.95, y: 1.95, w: 5.2, h: 2.7, fontSize: o.bigSize || 28, bold: true, fontFace: 'Cambria', color: C.background1, valign: 'top' });
    if (sub) txt(s, sub, { x: 0.95, y: 4.8, w: 5.2, h: 1.6, fontSize: 18, color: C.background2, valign: 'top' });
    const n = items.length, gap = 0.15, h = (4.9 - (n - 1) * gap) / n;
    items.forEach((it, i) => {
      const y = 1.7 + i * (h + gap), col = PAL[i % 6];
      card(s, 'Elemento ' + (i + 1), 6.8, y, 5.9, h);
      dot(s, 'Numero ' + (i + 1), 7.0, y + h / 2 - 0.3, 0.6, col, String(i + 1), 20, onGold(col) ? C.text1 : C.background1);
      txt(s, it[0], { x: 7.85, y: y + 0.08, w: 4.7, h: Math.min(0.5, h * 0.38), fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
      txt(s, it[1], { x: 7.85, y: y + 0.08 + Math.min(0.5, h * 0.38), w: 4.7, h: h - 0.16 - Math.min(0.5, h * 0.38), fontSize: 15, color: C.text1, valign: 'top' });
    });
  };

  // passi numerati a sinistra, riquadro a destra
  api.steps = (t, steps, panel, notes) => {
    const s = slide(t, notes);
    const n = steps.length, gap = Math.min(1.25, 4.9 / n);
    steps.forEach((st, i) => {
      const y = 1.7 + i * gap;
      dot(s, 'Passo ' + (i + 1), 0.6, y + 0.12, 0.6, C.accent1, String(i + 1), 20);
      txt(s, st, { x: 1.45, y, w: 5.9, h: gap - 0.1, fontSize: 17, color: C.text1, valign: 'middle' });
    });
    if (panel) {
      card(s, 'Riquadro', 7.7, 1.7, 5.0, 4.9, panel.fill || C.accent2);
      txt(s, panel.title, { x: 8.0, y: 1.95, w: 4.4, h: 0.8, fontSize: 22, bold: true, fontFace: 'Cambria', color: panel.light ? C.background1 : C.text1, valign: 'top' });
      txt(s, panel.body, { x: 8.0, y: 2.8, w: 4.4, h: 3.6, fontSize: 18, color: panel.light ? C.background2 : C.text1, valign: 'top' });
    }
  };

  // catena di passaggi con frecce
  api.flow = (t, items, o, notes) => {
    o = o || {};
    const s = slide(t, notes);
    const n = items.length, ag = 0.4, w = (12.1 - (n - 1) * ag) / n;
    items.forEach((it, i) => {
      const x = 0.6 + i * (w + ag), col = PAL[i % 6];
      card(s, 'Passaggio ' + (i + 1), x, 1.75, w, o.note ? 3.7 : 4.6);
      dot(s, 'Numero ' + (i + 1), x + w / 2 - 0.32, 1.98, 0.64, col, String(i + 1), 22, onGold(col) ? C.text1 : C.background1);
      txt(s, it[0], { x: x + 0.12, y: 2.8, w: w - 0.24, h: 0.9, fontSize: 18, bold: true, fontFace: 'Cambria', color: C.text2, align: 'center', valign: 'middle' });
      txt(s, it[1], { x: x + 0.15, y: 3.75, w: w - 0.3, h: o.note ? 1.55 : 2.5, fontSize: 15, color: C.text1, align: 'center', valign: 'top' });
      if (i < n - 1) s.addShape(pres.ShapeType.rightArrow, { objectName: 'Freccia ' + (i + 1), x: x + w + 0.04, y: 3.35, w: ag - 0.08, h: 0.4, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 } });
    });
    if (o.note) { card(s, 'Nota', 0.6, 5.7, 12.1, 0.95, C.accent2); txt(s, o.note, { x: 0.85, y: 5.7, w: 11.6, h: 0.95, fontSize: 17, bold: true, color: C.text1, valign: 'middle' }); }
  };

  api.stats = (t, items, bottom, notes) => {
    const s = slide(t, notes);
    const n = items.length, gap = 0.15, w = (12.1 - (n - 1) * gap) / n;
    items.forEach((it, i) => {
      const x = 0.6 + i * (w + gap), col = [C.accent1, C.accent5, C.accent3, C.accent4][i % 4];
      card(s, 'Dato ' + (i + 1), x, 1.7, w, 3.2);
      txt(s, it[0], { x: x + 0.1, y: 1.85, w: w - 0.2, h: 1.2, fontSize: 56, bold: true, fontFace: 'Cambria', color: col, align: 'center', valign: 'middle' });
      txt(s, it[1], { x: x + 0.2, y: 3.1, w: w - 0.4, h: 0.8, fontSize: 18, bold: true, color: C.text1, align: 'center', valign: 'top' });
      txt(s, it[2] || '', { x: x + 0.2, y: 3.95, w: w - 0.4, h: 0.8, fontSize: 14, color: C.text1, align: 'center', valign: 'top' });
    });
    if (bottom) bottom.forEach((b, i) => { const bw = (12.1 - (bottom.length - 1) * 0.2) / bottom.length, x = 0.6 + i * (bw + 0.2); card(s, 'Riquadro ' + (i + 1), x, 5.2, bw, 1.5); txt(s, [{ text: b[0], options: { bold: true, breakLine: true, color: C.text2 } }, { text: b[1], options: { color: C.text1 } }], { x: x + 0.25, y: 5.3, w: bw - 0.5, h: 1.3, fontSize: 16, valign: 'middle' }); });
  };

  api.table = (t, head, rows, note, notes, colW) => {
    const s = slide(t, notes);
    const hdr = head.map(c => ({ text: c, options: { bold: true, color: 'FFFFFF', fill: { color: '1F5139' }, fontSize: 16 } }));
    const body = rows.map((r, ri) => r.map((c, ci) => ({ text: c, options: { fontSize: 16, bold: ci === 0, color: '1B2A22', fill: { color: ri % 2 ? 'EAF4E1' : 'FFFFFF' }, valign: 'middle' } })));
    s.addTable([hdr].concat(body), { x: 0.6, y: 1.65, w: 12.1, colW: colW, border: { type: 'solid', pt: 1, color: '9BB8A4' }, margin: [0.08, 0.1, 0.08, 0.1], rowH: Math.min(0.85, 4.2 / (rows.length + 1)) });
    if (note) { card(s, 'Nota', 0.6, 5.95, 12.1, 0.8, C.accent2); txt(s, note, { x: 0.85, y: 5.95, w: 11.6, h: 0.8, fontSize: 17, bold: true, color: C.text1, valign: 'middle' }); }
  };

  api.close = (questions, next, notes) => {
    const s = slide('Cosa porto a casa', notes, 'CHIUSURA');
    questions.forEach((q, i) => {
      const n = questions.length, gap = 0.2, h = (4.5 - (n - 1) * gap) / n, y = 1.7 + i * (h + gap);
      s.addShape(pres.ShapeType.roundRect, { objectName: 'Domanda ' + (i + 1), x: 0.6, y, w: 7.2, h, rectRadius: 0.12, fill: { color: C.background1, transparency: 88 }, line: { color: C.background1, width: 0 } });
      dot(s, 'Numero domanda ' + (i + 1), 0.85, y + h / 2 - 0.35, 0.7, C.accent2, String(i + 1), 22, C.text1);
      txt(s, q, { x: 1.8, y: y + 0.05, w: 5.8, h: h - 0.1, fontSize: 18, color: C.background1, valign: 'middle' });
    });
    s.addShape(pres.ShapeType.roundRect, { objectName: 'Prossima lezione', x: 8.2, y: 1.7, w: 4.5, h: 4.5, rectRadius: 0.12, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 } });
    txt(s, 'Alla prossima volta', { x: 8.5, y: 1.9, w: 4.0, h: 0.6, fontSize: 22, bold: true, fontFace: 'Cambria', color: C.background1 });
    s.addText(next.map((t2, i) => ({ text: t2, options: { bullet: true, breakLine: i < next.length - 1 } })), { x: 8.5, y: 2.7, w: 4.0, h: 3.3, fontSize: 18, color: C.background1, paraSpaceAfter: 10, valign: 'top', margin: 0, isTextBox: true });
  };

  api.save = async file => { await pres.writeFile({ fileName: file }); await applyTheme(file, THEME); };
  return api;
}
module.exports = { makeDeck };
