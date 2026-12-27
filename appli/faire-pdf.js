// Fabrique un PDF A4 à partir d'un chant : titre, sections, accords au-dessus des paroles. Aucune bibliothèque.
const FairePdf = (() => {
  // Largeur des lettres de la police Helvetica (normale, grasse), code 32 à 255.
  const LARGEURS = [`278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 278 222 556 333 1000 556 556 333 1000 667 333 1000 278 611 278 278 222 222 333 333 350 556 1000 333 1000 500 333 944 278 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500`, `278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 278 278 556 500 1000 556 556 333 1000 667 333 1000 278 611 278 278 278 278 500 500 350 556 1000 333 1000 556 333 944 278 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556`].map(t => t.split(' ').map(Number));
  // Les 32 signes que le PDF range autrement que le web.
  const SIGNES = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153, 'Œ': 140, 'œ': 156, 'Ÿ': 159, 'š': 154, 'ž': 158 };
  const propre = s => String(s).normalize('NFC').replace(/♯/g, '#').replace(/♭/g, 'b').replace(/\s/g, ' '), codes = s => [...propre(s)].map(c => { const n = c.codePointAt(0); return SIGNES[c] || (n >= 32 && n < 127 || n > 159 && n < 256 ? n : 63); });
  const large = (s, t, gras = 0) => codes(s).reduce((x, n) => x + LARGEURS[gras][n - 32], 0) * t / 1000, chaine = s => '(' + codes(s).map(n => n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : n > 126 ? '\\' + n.toString(8).padStart(3, '0') : String.fromCharCode(n)).join('') + ')';
  const HAUT = 800, BAS = 56, GAUCHE = 48, DROITE = 547, NOIR = '0 0 0', VIOLET = '.38 .16 .62', GRIS = '.35 .35 .4';

  // chant : { titre, notes }, sous : ligne sous le titre, degre(symbole) : chiffre romain ou ''.
  function chant({ titre, notes }, { sous = '', degre = () => '', section = () => false } = {}) {
    const pages = [[]]; let y = HAUT; const ecrire = (s, x, t, gras = 0, c = NOIR) => { if (s) pages.at(-1).push(`${c} rg BT /F${gras + 1} ${t} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td ${chaine(s)} Tj ET`); }, place = n => { if (y - n < BAS) { pages.push([]); y = HAUT; } };
    const couper = (s, t, gras) => { const r = ['']; for (const m of propre(s).split(' ')) { const e = r.at(-1) ? r.at(-1) + ' ' + m : m; if (r.at(-1) && large(e, t, gras) > DROITE - GAUCHE) r.push(m); else r[r.length - 1] = e; } return r; };
    for (const l of couper(titre, 20, 1)) { ecrire(l, GAUCHE, 20, 1); y -= 24; } if (sous) { ecrire(sous, GAUCHE, 11, 0, GRIS); y -= 14; } y -= 12;
    for (const brut of String(notes).split('\n')) {
      const l = brut.trim(); if (!l) { y -= 9; continue; }
      if (section(l)) { place(60); y -= 6; ecrire(l, GAUCHE, 13, 1); y -= 20; continue; }
      if (!l.includes('[')) { for (const m of couper(l, 12, 0)) { place(16); ecrire(m, GAUCHE, 12); y -= 16; } y -= 3; continue; }
      // Chaque morceau : un accord et les paroles qui le suivent. Une ligne trop longue continue en dessous.
      const bouts = l.split(/(?=\[)/).map(p => { const m = /^\[([^\]]{1,24})\]([\s\S]*)$/.exec(p); return m ? { a: m[1], d: degre(m[1]), t: m[2] } : { a: '', d: '', t: p }; }), rangs = [[]]; let x = GAUCHE, libre = 0; // libre : fin de l'accord d'avant.
      for (const b of bouts) for (const [i, mots] of (b.t.match(/\S+\s*|\s+/g) || ['']).entries()) { const a = i ? '' : b.a, d = i ? '' : b.d, long = a ? large(a, 11, 1) + (d ? large(d, 8.5) + 3 : 0) + 8 : 0; if (a) x = Math.max(x, libre); if (x + Math.max(large(mots, 12), long) > DROITE && rangs.at(-1).length) { rangs.push([]); x = GAUCHE; } rangs.at(-1).push({ a, d, t: mots, x }); if (a) libre = x + long; x += large(mots, 12); }
      for (const r of rangs) { const paroles = r.some(b => b.t.trim()), accords = r.some(b => b.a); place(34); if (accords) { for (const b of r) if (b.a) { ecrire(b.a, b.x, 11, 1, VIOLET); ecrire(b.d, b.x + large(b.a, 11, 1) + 2, 8.5, 0, GRIS); } y -= 14; } if (paroles) { for (const b of r) ecrire(b.t.trimEnd(), b.x, 12); y -= 15; } y -= 5; }
    }
    return fichier(pages.map((p, i) => [...p, `${GRIS} rg BT /F1 9 Tf ${GAUCHE} 34 Td ${chaine(`Piano learning, page ${i + 1} sur ${pages.length}`)} Tj ET`].join('\n')), titre);
  }
  function fichier(pages, titre) {
    const o = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`, ...['Helvetica', 'Helvetica-Bold'].map(f => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`), `<< /Title ${chaine(titre)} /Creator (Piano learning) >>`];
    pages.forEach((p, i) => o.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${p.length} >>\nstream\n${p}\nendstream`));
    let s = '%PDF-1.4\n'; const de = o.map((x, i) => { const n = s.length; s += `${i + 1} 0 obj\n${x}\nendobj\n`; return n; }), table = s.length;
    s += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${de.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${o.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${table}\n%%EOF`; return Uint8Array.from(s, c => c.charCodeAt(0));
  }
  return { chant, large };
})();
if (typeof module !== 'undefined') module.exports = FairePdf;
