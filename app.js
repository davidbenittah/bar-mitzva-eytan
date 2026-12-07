// Scénario d'Eytan : chaque image de référence s'agrandit dans la page, depuis sa place, et y retourne
// (clic, Échap, bouton Fermer ou retour du navigateur).
(() => {
  const vue = document.querySelector('.vue');
  if (!vue) return;
  const grande = vue.querySelector('.vue-img');
  const legende = vue.querySelector('.vue-legende');
  const fermer = vue.querySelector('.vue-fermer');
  const lent = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DUREE = lent ? 1 : 480;
  const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const FOND = 'rgba(255, 255, 255, 0.97)';
  let source = null;
  let ouverte = false;

  const vers = (cadre, depuis) =>
    `translate(${cadre.left - depuis.left}px, ${cadre.top - depuis.top}px) scale(${cadre.width / depuis.width}, ${cadre.height / depuis.height})`;

  async function ouvrir(image) {
    if (ouverte) return;
    ouverte = true;
    source = image;
    grande.src = image.currentSrc || image.src;
    grande.alt = image.alt;
    legende.textContent = image.dataset.legende || '';
    vue.hidden = false;
    document.documentElement.classList.add('vue-ouverte');
    try { await grande.decode(); } catch (e) { /* l'image s'affiche quand même */ }
    const depart = image.getBoundingClientRect();
    const arrivee = grande.getBoundingClientRect();
    image.style.visibility = 'hidden';
    grande.animate([{ transform: vers(depart, arrivee) }, { transform: 'none' }], { duration: DUREE, easing: COURBE });
    vue.animate([{ backgroundColor: 'rgba(255, 255, 255, 0)' }, { backgroundColor: FOND }], { duration: DUREE, easing: 'ease-out', fill: 'forwards' });
    for (const el of [legende, fermer]) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUREE * 0.6, delay: DUREE * 0.4, fill: 'backwards' });
    }
    history.pushState({ vue: true }, '');
    fermer.focus({ preventScroll: true });
  }

  function refermer() {
    if (!ouverte) return;
    ouverte = false;
    const depuis = grande.getBoundingClientRect();
    const cible = source.getBoundingClientRect();
    const duree = DUREE * 0.85;
    const retour = grande.animate([{ transform: 'none' }, { transform: vers(cible, depuis) }], { duration: duree, easing: COURBE, fill: 'forwards' });
    vue.animate([{ backgroundColor: FOND }, { backgroundColor: 'rgba(255, 255, 255, 0)' }], { duration: duree, easing: 'ease-in', fill: 'forwards' });
    for (const el of [legende, fermer]) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duree * 0.4, fill: 'forwards' });
    retour.finished.then(() => {
      source.style.visibility = '';
      vue.hidden = true;
      for (const el of [grande, vue, legende, fermer]) el.getAnimations().forEach((a) => a.cancel());
      document.documentElement.classList.remove('vue-ouverte');
      source.focus({ preventScroll: true });
    });
  }

  for (const image of document.querySelectorAll('img.zoom')) {
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', `Agrandir : ${image.alt}`);
    image.addEventListener('click', () => ouvrir(image));
    image.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(image); }
    });
  }

  vue.addEventListener('click', () => { if (ouverte) history.back(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ouverte) history.back(); });
  window.addEventListener('popstate', () => { if (ouverte) refermer(); });
})();
