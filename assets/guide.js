(() => {
  const checklist = document.querySelector('#find-checklist');
  if (!checklist) return;

  const controls = [...checklist.querySelectorAll('[data-find-slot]')];
  const rows = [...checklist.querySelectorAll('.find-row')].map((element) => ({
    element,
    slots: [...element.querySelectorAll('[data-find-slot]')],
  }));
  const status = checklist.querySelector('#checklist-count');
  const help = checklist.querySelector('#checklist-help');
  const progress = checklist.querySelector('#checklist-progress');
  const filter = checklist.querySelector('#find-filter');
  const viewStatus = checklist.querySelector('#find-view-status');
  const listHeader = checklist.querySelector('.find-list-header');
  const storageKey = 'every-last-grain-lot-edge-finds-v1';
  let saved = [];
  let missingOnly = false;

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

  function updateFilter() {
    const active = document.activeElement;
    const remaining = controls.filter((control) => !control.checked);
    for (const { element, slots } of rows) {
      element.hidden = missingOnly && slots.every((slot) => slot.checked);
    }
    filter.setAttribute('aria-pressed', String(missingOnly));
    listHeader.hidden = missingOnly && remaining.length === 0;
    const summary = remaining.length ? `${remaining.length} remaining.` : 'All 14 finds are marked.';
    viewStatus.textContent = missingOnly ? summary : '';
    if (controls.includes(active) && active.closest('.find-row').hidden) {
      const next = controls.slice(controls.indexOf(active) + 1).find((control) => !control.checked);
      (next || remaining[0] || filter).focus();
    }
  }

  updateCount(controls.filter((control) => control.checked));
  filter.hidden = false;
  filter.addEventListener('click', () => {
    missingOnly = !missingOnly;
    updateFilter();
  });

  window.addEventListener('hashchange', () => {
    const linkedRow = rows.find(({ element }) => `#${element.id}` === location.hash)?.element;
    if (linkedRow?.hidden) {
      missingOnly = false;
      updateFilter();
      linkedRow.scrollIntoView();
    }
  });

  checklist.addEventListener('change', () => {
    const marked = controls.filter((control) => control.checked);
    updateCount(marked);
    updateFilter();
    try {
      localStorage.setItem(storageKey, JSON.stringify(marked.map((control) => control.dataset.findSlot)));
    } catch {
      reportStorageUnavailable();
    }
  });
})();
