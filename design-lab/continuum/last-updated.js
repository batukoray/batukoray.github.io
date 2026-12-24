(() => {
  const dateLabel = document.getElementById('last-updated-date');
  if (!dateLabel) return;

  // Retain the homepage's existing latest-public-commit date behavior.
  fetch('https://api.github.com/repos/batukoray/batukoray.github.io/commits?sha=main&per_page=1', {
    headers: { Accept: 'application/vnd.github+json' }
  })
    .then(response => response.ok ? response.json() : null)
    .then(commits => {
      const timestamp = commits?.[0]?.commit?.committer?.date;
      if (!timestamp) return;
      const date = new Date(timestamp);
      if (!Number.isFinite(date.getTime())) return;
      dateLabel.textContent = new Intl.DateTimeFormat('en', {
        month: 'long', year: 'numeric', timeZone: 'UTC'
      }).format(date);
    })
    .catch(() => {});
})();
