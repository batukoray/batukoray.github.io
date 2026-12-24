(() => {
  const dialog = document.querySelector('dialog[data-gallery]');
  const trigger = document.querySelector('[data-source="contact"] button[data-photo]');
  if (!dialog || !trigger) return;

  const figures = [...dialog.querySelectorAll('figure')];
  const choices = [...dialog.querySelectorAll('[data-photo-select]')];
  let active = 0;
  let returnTo = trigger;

  function show(next) {
    figures[active].hidden = true;
    active = (next + figures.length) % figures.length;
    const figure = figures[active];
    const image = figure.querySelector('img');
    const source = figure.querySelector('source');
    if (!image.hasAttribute('src')) {
      if (source) {
        source.srcset = source.dataset.srcset;
        image.addEventListener('error', () => source.remove(), { once: true });
      }
      image.src = image.dataset.src;
    }
    figure.hidden = false;
    for (const choice of choices) choice.setAttribute('aria-pressed', String(Number(choice.dataset.photoSelect) === active));
  }

  trigger.addEventListener('click', () => {
    returnTo = trigger;
    show(Number(trigger.dataset.photo) || 0);
    dialog.showModal();
  });
  document.querySelectorAll('[data-photo-select]').forEach(opener => {
    if (dialog.contains(opener)) return;
    opener.addEventListener('click', () => {
      returnTo = opener;
      show(Number(opener.dataset.photoSelect) || 0);
      dialog.showModal();
    });
  });
  for (const choice of choices) choice.addEventListener('click', () => show(Number(choice.dataset.photoSelect)));
  dialog.querySelector('[data-previous]').addEventListener('click', () => show(active - 1));
  dialog.querySelector('[data-next]').addEventListener('click', () => show(active + 1));
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => returnTo.focus());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(active + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
})();
