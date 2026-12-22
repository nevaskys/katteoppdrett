// Draws a SummaryDoc as an A4 PDF. Loaded on demand so the PDF library stays out of the main bundle.
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { summaryDate, SummaryDoc, SummaryKittenSection } from './ownerSummary';

export interface SummaryPhoto { dataUrl: string; width: number; height: number }

const LEFT = 15;
const RIGHT = 195;
const WIDTH = RIGHT - LEFT;
const BOTTOM = 280;
const ACCENT: [number, number, number] = [118, 100, 168];

/** The built-in PDF fonts cover Western European letters only. */
export const pdfText = (value: string) => value
  .replace(/[\u2013\u2014\u2212]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
  .replace(/\u2026/g, '...').replace(/\u2022/g, '-').replace(/[^\n\x20-\x7E\u00A1-\u00FF]/g, '');

export function buildSummaryPdf(summary: SummaryDoc, photos: Record<string, SummaryPhoto | undefined> = {}): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;
  const room = (height: number) => { if (y + height > BOTTOM) { doc.addPage(); y = 18; } };
  const heading = (text: string, size = 12) => {
    room(16);
    y += 2;
    doc.setFont('helvetica', 'bold').setFontSize(size).setTextColor(40);
    doc.text(pdfText(text), LEFT, y);
    y += size >= 14 ? 3 : 2;
    doc.setDrawColor(...ACCENT).setLineWidth(0.4).line(LEFT, y, RIGHT, y);
    y += 5;
  };
  const paragraph = (text: string, indent = 0) => {
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(40);
    for (const line of doc.splitTextToSize(pdfText(text), WIDTH - indent) as string[]) { room(5); doc.text(line, LEFT + indent, y); y += 4.6; }
  };
  const facts = (rows: [string, string][], width = WIDTH) => {
    if (!rows.length) return;
    autoTable(doc, {
      startY: y, theme: 'plain', margin: { left: LEFT, right: 210 - LEFT - width, bottom: 17 }, tableWidth: width,
      styles: { fontSize: 10, cellPadding: { top: 0.8, bottom: 0.8, left: 0, right: 2 }, textColor: 40 },
      columnStyles: { 0: { cellWidth: 38, textColor: 110 } },
      body: rows.map(([l, v]) => [pdfText(l), pdfText(v)]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  };
  const table = (head: string[], body: string[][], columnStyles = {}) => {
    autoTable(doc, {
      startY: y, theme: 'grid', margin: { left: LEFT, right: 210 - RIGHT, bottom: 17 },
      styles: { fontSize: 9, cellPadding: 1.4, textColor: 40, lineColor: 210, lineWidth: 0.1 },
      headStyles: { fillColor: ACCENT, textColor: 255, fontStyle: 'bold' }, columnStyles,
      head: [head.map(pdfText)], body: body.map((r) => r.map(pdfText)),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  };

  const chart = (k: SummaryKittenSection) => {
    const points = k.weights ?? [];
    if (points.length < 2) return;
    const height = 48;
    room(height + 12);
    const day = (iso: string) => Date.parse(`${iso}T12:00:00Z`) / 86400000;
    const x0 = day(points[0].date);
    const span = Math.max(1, day(points[points.length - 1].date) - x0);
    const step = [50, 100, 200, 250, 500, 1000].find((s) => Math.max(...points.map((p) => p.weight)) / s <= 5) ?? 2000;
    const top = Math.ceil(Math.max(...points.map((p) => p.weight)) / step) * step;
    const left = LEFT + 12;
    const px = (iso: string) => left + ((day(iso) - x0) / span) * (RIGHT - left);
    const py = (w: number) => y + height - (w / top) * height;
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(110).setLineWidth(0.1).setDrawColor(215);
    for (let w = 0; w <= top; w += step) { doc.line(left, py(w), RIGHT, py(w)); doc.text(`${w} g`, left - 1.5, py(w) + 1, { align: 'right' }); }
    doc.setDrawColor(k.color).setLineWidth(0.6);
    points.slice(1).forEach((p, i) => doc.line(px(points[i].date), py(points[i].weight), px(p.date), py(p.weight)));
    doc.setFillColor(k.color);
    if (points.length <= 40) points.forEach((p) => doc.circle(px(p.date), py(p.weight), 0.6, 'F'));
    doc.text(summaryDate(points[0].date), left, y + height + 4);
    doc.text(summaryDate(points[points.length - 1].date), RIGHT, y + height + 4, { align: 'right' });
    y += height + 10;
  };

  const kittenSection = (k: SummaryKittenSection) => {
    heading(summary.single ? 'Om kattungen' : k.name, summary.single ? 12 : 14);
    const photo = photos[k.id];
    const start = y;
    facts(k.facts, photo ? WIDTH - 60 : WIDTH);
    if (photo) {
      const scale = Math.min(55 / photo.width, 55 / photo.height);
      const w = photo.width * scale;
      const h = photo.height * scale;
      doc.addImage(photo.dataUrl, 'JPEG', RIGHT - w, start - 1, w, h);
      y = Math.max(y, start + h + 4);
    }
    if (k.weights) {
      heading('Vektutvikling');
      chart(k);
      const cells = k.weights.map((p) => [summaryDate(p.date), `${p.weight} g${p.time ? ` kl. ${p.time}` : ''}`]);
      const perColumn = Math.ceil(cells.length / 4);
      const rows = Array.from({ length: perColumn }, (_, r) => [0, 1, 2, 3].flatMap((c) => cells[c * perColumn + r] ?? ['', '']));
      table(['Dato', 'Vekt', 'Dato', 'Vekt', 'Dato', 'Vekt', 'Dato', 'Vekt'], rows);
    }
    if (k.care) {
      heading('Ormkur, vaksiner og annen oppfølging');
      if (k.care.length) table(['Dato', 'Type', 'Beskrivelse'], k.care.map((c) => [c.date, c.type, c.text]), { 0: { cellWidth: 24 }, 1: { cellWidth: 36 } });
      else { paragraph('Ingenting registrert.'); y += 3; }
    }
    if (k.notes.length) {
      heading('Notater');
      table(['Dato', 'Notat'], k.notes.map((n) => [n.date, n.text]), { 0: { cellWidth: 24 } });
    }
  };

  // Title block
  doc.setFont('helvetica', 'bold').setFontSize(20).setTextColor(...ACCENT);
  doc.text('Sammendrag til ny eier', LEFT, y);
  y += 8;
  doc.setFontSize(13).setTextColor(40);
  doc.text(pdfText(summary.subject), LEFT, y);
  y += 6;
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(110);
  doc.text(pdfText([...summary.breeder, `Utskrevet ${summary.generated}`].join('  ·  ').replace(/·/g, '|')), LEFT, y, { maxWidth: WIDTH });
  y += 9;

  if (!summary.single) { heading('Kullet'); facts(summary.facts); }
  if (summary.single && summary.kittens[0]) kittenSection(summary.kittens[0]);

  if (summary.parents.length) {
    heading('Foreldre');
    for (const p of summary.parents) {
      room(12);
      doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(40);
      doc.text(pdfText(`${p.role}: ${p.name}`), LEFT, y);
      y += 5;
      facts(p.facts);
      if (p.health.length) {
        doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(110);
        room(6); doc.text('Helserapporter', LEFT, y); y += 4.5;
        p.health.forEach((line) => paragraph(`- ${line}`));
        y += 3;
      }
    }
  }

  if (!summary.single) {
    if (summary.kittens.length) {
      heading('Kattungene');
      const value = (k: SummaryKittenSection, label: string) => k.facts.find((f) => f[0] === label)?.[1] ?? '';
      table(['Navn', 'Kjønn', 'Pelsfarge', 'Fødselsvekt', 'Siste vekt'],
        summary.kittens.map((k) => [k.name, value(k, 'Kjønn'), value(k, 'Pelsfarge'), value(k, 'Fødselsvekt'), value(k, 'Siste vekt')]));
    }
    for (const k of summary.kittens) { doc.addPage(); y = 18; kittenSection(k); }
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(130);
    doc.text(pdfText(`${summary.subject} | Opplysningene er registrert av oppdretter`), LEFT, 289);
    doc.text(`Side ${i} av ${pages}`, RIGHT, 289, { align: 'right' });
  }
  return doc.output('blob');
}
