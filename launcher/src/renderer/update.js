// Update-Fenster: zeigt, was main/updater.ts schickt.
const $ = (id) => document.getElementById(id);

window.updater.onState((s) => {
  $('badge').textContent = `${s.badge} · v${s.version}`;
  $('title').textContent = s.title;
  $('text').textContent = s.text;
  $('notes').textContent = s.notes;
  $('notes').hidden = !s.notes || s.phase !== 'available';

  const busy = s.phase === 'downloading' || s.phase === 'installing';
  $('bar').hidden = !busy;
  $('percent').hidden = !busy;
  $('fill').style.width = `${s.percent}%`;
  $('percent').textContent = s.phase === 'installing' ? '100%' : s.percent > 0 ? `${s.percent}%` : '…';

  $('actions').hidden = busy;
  $('primary').textContent = s.primary;
  $('notes-btn').textContent = s.notesLabel;
  $('later').textContent = s.later;
  $('notes-btn').hidden = s.phase !== 'available';
  $('later').hidden = !s.later;
});

$('primary').addEventListener('click', () => window.updater.answer('update'));
$('notes-btn').addEventListener('click', () => window.updater.answer('notes'));
$('later').addEventListener('click', () => window.updater.answer('later'));
