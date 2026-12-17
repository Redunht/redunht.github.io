// Saves Core 1 results in this browser for the Core 1 dashboard. Used by the practice exam and PBQ pages.
// Same storage format as core2/assets/js/lib/store.js; failures are ignored so the pages always keep working.
window.core1Progress = (() => {
  const KEY = 'aplus.core1.v1';
  const part = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  function update(change) {
    try {
      let data = {};
      try { data = part(JSON.parse(localStorage.getItem(KEY))); } catch { /* damaged data: start again */ }
      change(data);
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch { /* storage unavailable */ }
  }
  return {
    answer: (id, correct) => update(d => { d.answers = { ...part(d.answers), [id]: Boolean(correct) }; }),
    pbq: (id, passed) => update(d => {
      const all = part(d.pbq);
      const old = part(all[id]);
      d.pbq = { ...all, [id]: { best: passed || old.solved ? 100 : 0, attempts: (old.attempts || 0) + 1, solved: Boolean(passed || old.solved), at: Date.now() } };
    })
  };
})();
