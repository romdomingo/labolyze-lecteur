/* Lit le texte d'une étiquette Labolyze et l'affiche. Rien n'est envoyé ni enregistré. */
const $ = s => document.querySelector(s), v = $('#v'), toile = document.createElement('canvas'), cx = toile.getContext('2d', { willReadFrequently: true });
const dire = t => { $('#msg').textContent = t || ''; $('#msg').hidden = !t; };
const el = (b, t) => { const x = document.createElement(b); x.textContent = t; return x; };
const clair = t => decodeURIComponent(t.replace(/\+/g, ' '));
const montrer = brut => {
  let texte = brut; if (/^https:\/\/[^#\s]+#./.test(brut)) try { texte = clair(brut.slice(brut.indexOf('#') + 1)); } catch { /* lien quelconque : affiché tel quel */ }
  const L = texte.split(/\r?\n/).map(l => l.trim()).filter(Boolean), f = $('#fiche'), dl = el('dl', ''), titre = [], M = [['MS ', 'MS'], ['Date ', 'Date'], ['Lot ', 'Lot'], ['Récolte ', 'Récolte'], ['R ', 'Récolte'], ['Lieu ', 'Lieu'], ['Projet ', 'Projet'], ['Projets ', 'Projets'], ['Contact : ', 'Contact']];
  const connu = L.length > 1 && L.slice(1).some(l => M.some(m => l.startsWith(m[0])));
  if (!connu) texte = brut;
  if (!connu) f.replaceChildren(el('h2', 'Texte du QR code'), el('p', texte));       // pas une étiquette Labolyze : texte affiché tel quel, jamais ouvert
  else {
    L.slice(1).forEach(l => { const m = M.find(x => l.startsWith(x[0])); if (m) dl.append(el('dt', m[1]), el('dd', l.slice(m[0].length))); else titre.push(l); });
    f.replaceChildren(el('h2', L[0]), el('p', titre.join('\n')), dl);
  }
  f.hidden = false; $('#scan').textContent = 'Scanner une autre étiquette'; dire(''); scrollTo(0, 0);
};
const decoder = (src, l, h, max) => { const k = Math.min(1, max / Math.max(l, h)); toile.width = Math.round(l * k); toile.height = Math.round(h * k); cx.drawImage(src, 0, 0, toile.width, toile.height); const r = jsQR(cx.getImageData(0, 0, toile.width, toile.height).data, toile.width, toile.height); return r && r.data; };
let flux = null, essai = 0;
const arreter = () => { essai++; if (flux) flux.getTracks().forEach(t => t.stop()); flux = null; v.srcObject = null; $('#cam').hidden = $('#stop').hidden = true; $('#scan').hidden = false; };
const scanner = async () => {
  arreter(); const n = essai; dire(''); $('#fiche').hidden = true;
  if (!navigator.mediaDevices?.getUserMedia) return dire('Appareil photo indisponible ici. Utilisez « Lire une photo ».');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (n != essai) return s.getTracks().forEach(t => t.stop());
    flux = s; v.srcObject = s; $('#cam').hidden = $('#stop').hidden = false; $('#scan').hidden = true; await v.play();
  } catch (e) { if (n == essai) { arreter(); dire(e.name == 'NotAllowedError' ? 'L\'accès à l\'appareil photo est refusé. Autorisez-le dans les réglages du téléphone, ou utilisez « Lire une photo ».' : 'L\'appareil photo ne démarre pas. Utilisez « Lire une photo ».'); } return; }
  let pair = 0;
  const tour = () => {
    if (n != essai) return;
    if (v.readyState >= 2 && v.videoWidth) { const m = Math.min(v.videoWidth, v.videoHeight), c = Math.round(pair++ % 2 ? m : m * .68), t = Math.min(c, 900);       // une image sur deux : seulement le cadre, sans réduction, pour les petits QR
      toile.width = toile.height = t; cx.drawImage(v, (v.videoWidth - c) / 2, (v.videoHeight - c) / 2, c, c, 0, 0, t, t); const r = jsQR(cx.getImageData(0, 0, t, t).data, t, t); if (r && r.data) { arreter(); return montrer(r.data); } }
    setTimeout(tour, 120);
  };
  tour();
};
$('#scan').onclick = scanner; $('#stop').onclick = arreter;
$('#photo').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; arreter(); $('#fiche').hidden = true;
  const i = new Image(), u = URL.createObjectURL(f), fin = () => URL.revokeObjectURL(u);
  i.onload = () => { let r = null; for (const m of [1000, 1800, 600]) if (r = decoder(i, i.naturalWidth, i.naturalHeight, m)) break; fin(); r ? montrer(r) : dire('Aucun QR code lisible sur cette photo. Reprenez-la de plus près, bien nette.'); };
  i.onerror = () => { fin(); dire('Cette image ne peut pas être lue.'); }; i.src = u;
};
document.addEventListener('visibilitychange', () => { if (document.hidden) arreter(); });
/* Lien avec les infos après le # : elles restent dans le téléphone, un # n'est jamais transmis au serveur. */
const lien = () => { if (location.hash.length > 1) try { montrer(clair(location.hash.slice(1))); } catch { dire('Ce lien est incomplet.'); } };
addEventListener('hashchange', lien); lien();
const installe = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
/* Nouvelle version reçue : la page se recharge seule (sauf pendant un scan) */
if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!flux) location.reload(); }, { once: true });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
  $('#etat').textContent = 'Prêt : fonctionne sans internet.';
  if (!installe) $('#aide').textContent = /iPhone|iPad/.test(navigator.userAgent) ? 'Pour la garder : bouton Partager de Safari, puis « Sur l\'écran d\'accueil ». Ouvrez-la une fois depuis cette icône avant de couper internet.' : 'Pour la garder : menu du navigateur, puis « Ajouter à l\'écran d\'accueil ».';
}).catch(() => { $('#etat').textContent = 'Le mode sans internet n\'a pas pu être préparé. Rechargez la page avec internet.'; });
else $('#etat').textContent = 'Ce navigateur ne permet pas le mode sans internet.';
