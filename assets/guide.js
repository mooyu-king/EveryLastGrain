(() => {
  const checklist = document.querySelector('#find-checklist');
  if (!checklist) return;

  const controls = [...checklist.querySelectorAll('[data-find-slot]')];
  const status = document.querySelector('#checklist-count');
  const help = document.querySelector('#checklist-help');
  const progress = document.querySelector('#checklist-progress');
  const storageKey = 'every-last-grain-lot-edge-finds-v1';
  let saved = [];

  function reportStorageUnavailable() {
    help.textContent = 'Your marks are available on this page until you leave it.';
  }

  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(stored)) saved = stored;
  } catch (error) {
    if (!(error instanceof SyntaxError)) reportStorageUnavailable();
  }
  for (const control of controls) control.checked = saved.includes(control.dataset.findSlot);

  function updateCount(marked) {
    status.textContent = `${marked.length} of ${controls.length} marked`;
    progress.value = marked.length;
  }

  updateCount(controls.filter((control) => control.checked));
  checklist.addEventListener('change', () => {
    const marked = controls.filter((control) => control.checked);
    updateCount(marked);
    try {
      localStorage.setItem(storageKey, JSON.stringify(marked.map((control) => control.dataset.findSlot)));
    } catch {
      reportStorageUnavailable();
    }
  });
})();
