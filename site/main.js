(() => {
  // Menú móvil
  const nav = document.getElementById('menu'), btn = document.querySelector('.menu');
  const toggle = (open) => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
  const isOpen = () => nav.classList.contains('open');
  btn.addEventListener('click', () => toggle(!isOpen()));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { toggle(false); btn.focus(); } });
  document.addEventListener('click', (e) => { if (isOpen() && !e.target.closest('.top')) toggle(false); });
  nav.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.top')) toggle(false); });

  // Sección activa: la que cruza la mitad de la pantalla
  const links = new Map([...nav.querySelectorAll('a[href^="#"]')].map((a) => [a.hash.slice(1), a]));
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    const a = links.get(e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }), { rootMargin: '-50% 0px -50% 0px' });
  links.forEach((a, id) => seen.observe(document.getElementById(id)));

  // Visor de capturas. Sin <dialog>, el enlace abre la imagen.
  const box = document.querySelector('dialog');
  if (!box.showModal) return;
  const stage = box.querySelector('.stage'), img = stage.querySelector('img'), pie = box.querySelector('#pie');
  let opener;
  const [size, close] = box.querySelectorAll('button');
  const full = (on, x = 0.5, y = 0.5) => {
    stage.classList.toggle('full', on);
    size.textContent = on ? 'Ajustar a la pantalla' : 'Tamaño real';
    stage.scrollTo((stage.scrollWidth - stage.clientWidth) * x, (stage.scrollHeight - stage.clientHeight) * y);
  };
  document.querySelectorAll('a.zoom').forEach((a) => a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const caption = a.closest('figure').querySelector('figcaption');
    img.src = a.href;
    img.alt = a.dataset.alt || a.querySelector('img').alt;
    pie.replaceChildren(...caption.cloneNode(true).childNodes);
    opener = a;
    box.showModal();
    full(false);
    document.body.style.overflow = 'hidden';
  }));
  img.addEventListener('click', (e) => {
    const r = img.getBoundingClientRect();
    full(!stage.classList.contains('full'), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });
  stage.addEventListener('click', (e) => { if (e.target === stage) box.close(); });
  size.addEventListener('click', () => full(!stage.classList.contains('full')));
  close.addEventListener('click', () => box.close());
  box.addEventListener('close', () => { document.body.style.overflow = ''; opener.focus(); });
})();
