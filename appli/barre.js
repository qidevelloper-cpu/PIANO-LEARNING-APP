// Barre de lecture du bas : elle se plie toute seule quand la musique joue, ou à volonté avec sa flèche.
const Barre = ({ $, joue }) => {
  const ATTENTE = 4000, JOUER = '[data-a=gtout],[data-a=mjouer],[data-a=hjouer],[data-a=njouer]', BOUCLE = '[data-a=xboucle],[data-a=hboucle],[data-a=nboucle]'; let pliee = false, seule = false, depuis = 0, jouait = false;
  const barre = () => $('.x-lecteur') || $('#m-lecteur'), ic = d => `<svg class="i" aria-hidden="true" viewBox="0 0 22 22"><path d="${d}"/></svg>`;
  const BAS = ic('M5 8l6 6 6-6'), HAUT = ic('M5 14l6-6 6 6'), PAUSE = ic('M8 5v12M14 5v12'), LIRE = ic('M7 4l10 7-10 7z'), TOURNE = ic('M4 10a5 5 0 015-5h8M14 2l3 3-3 3M18 12a5 5 0 01-5 5H5M8 20l-3-3 3-3');
  let vu = '';
  function montrer() {
    const b = barre(), m = $('#mini-barre'), pli = !!b && pliee; document.body.classList.toggle('pliee', pli); m.hidden = !pli; if (b && !b.querySelector('.plier')) b.insertAdjacentHTML('beforeend', `<button class="plier" data-a="barre" data-v="1" aria-label="Plier la barre">${BAS}</button>`); if (!pli) { vu = ''; return; }
    const on = joue(), t = b.querySelector('.m-val b').textContent, tourne = b.querySelector(BOUCLE)?.getAttribute('aria-pressed'), cle = `${on}${t}${tourne}`; if (cle === vu) return; vu = cle;
    m.innerHTML = `<button class="p" data-a="barrelire" aria-label="${on ? 'Arrêter' : 'Écouter'}">${on ? PAUSE : LIRE}</button>${tourne ? `<button data-a="barreboucle" aria-pressed="${tourne}" aria-label="En boucle">${TOURNE}</button>` : ''}<button data-a="barre" data-v="0" aria-label="Vitesse ${t}, ouvrir la barre">${t}</button><button class="o" data-a="barre" data-v="0" aria-label="Ouvrir la barre">${HAUT}</button>`;
  }
  // 4 secondes sans toucher la barre, pendant la musique : elle se plie. Elle se rouvre à l'arrêt, sauf si l'élève l'a pliée lui-même.
  function suivre() { const on = !!barre() && joue(); if (on && !jouait) depuis = Date.now(); if (!on && seule) pliee = seule = false; jouait = on; if (on && !pliee && Date.now() - depuis > ATTENTE) pliee = seule = true; montrer(); }
  const cliquer = s => { barre()?.querySelector(s)?.click(); vu = ''; montrer(); };
  const actions = { barre: v => { pliee = v === '1'; seule = false; depuis = Date.now(); montrer(); }, barrelire: () => cliquer(JOUER), barreboucle: () => cliquer(BOUCLE) };
  function demarrer() { document.addEventListener('pointerdown', e => { if (e.target.closest('.x-lecteur,#m-lecteur')) depuis = Date.now(); }); setInterval(suivre, 300); montrer(); }
  return { actions, montrer, demarrer };
};
