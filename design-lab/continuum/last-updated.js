(() => {
  const dateLabel = document.getElementById('last-updated-date');
  if (!dateLabel) return;

  // Use the current page's deployment timestamp without requesting commit metadata.
  fetch(location.href, { method: 'HEAD', cache: 'no-cache' })
    .then(response => response.ok ? response.headers.get('Last-Modified') : null)
    .then(timestamp => {
      if (!timestamp) return;
      const date = new Date(timestamp);
      if (!Number.isFinite(date.getTime())) return;
      dateLabel.textContent = new Intl.DateTimeFormat('en', {
        month: 'long', year: 'numeric', timeZone: 'UTC'
      }).format(date);
    })
    .catch(() => {});
})();
