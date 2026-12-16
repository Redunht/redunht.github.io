// Terminal window for the simulated shells. Output is written as plain text only.
import { h } from '../lib/dom.js';
import { execute, promptFor } from './cli.js';

const BANNER = {
  cmd: 'Microsoft Windows [Simulated]\nSimulated Command Prompt. Nothing here touches your computer. Type help.\n',
  ps: 'Windows PowerShell [Simulated]\nSimulated PowerShell. Nothing here touches your computer. Type Get-Help.\n'
};

export function createTerminal({ getMachine, shell = 'cmd', admin = false, onRun } = {}) {
  let currentShell = shell;
  let isAdmin = admin;
  let recall = [];
  let index = 0;

  const out = h('div', { class: 'term-out', role: 'log', 'aria-live': 'polite', tabindex: '0', 'aria-label': 'Terminal output' });
  const prompt = h('span', { class: 'prompt', 'aria-hidden': 'true' });
  const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: '300', 'aria-label': 'Command input', 'data-k': 'term-input' });
  input.className = 'term-input';
  const form = h('form', { class: 'term-line' }, prompt, input, h('button', { class: 'btn small', type: 'submit' }, 'Run'));
  const el = h('div', { class: 'term' }, out, form);

  const write = (text, className) => {
    out.append(h('div', { class: className }, text));
    while (out.childElementCount > 300) out.firstChild.remove();
    out.scrollTop = out.scrollHeight;
  };
  const refresh = () => {
    el.classList.toggle('ps', currentShell === 'ps');
    prompt.textContent = promptFor(getMachine(), currentShell);
  };
  const reset = () => {
    out.replaceChildren();
    recall = [];
    index = 0;
    const m = getMachine();
    m.mode = null;
    m.pending = null;
    write(BANNER[currentShell] + (isAdmin ? '(Running as administrator)\n' : ''));
    refresh();
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    const line = input.value;
    input.value = '';
    if (line.trim()) { recall.push(line); index = recall.length; }
    const m = getMachine();
    write(`${promptFor(m, currentShell)} ${line}`, 'cmd-echo');
    const result = execute(m, line, { shell: currentShell, admin: isAdmin });
    if (result.clear) out.replaceChildren();
    else if (result.out) write(result.out, result.ok ? undefined : 'err');
    refresh();
    onRun?.(line, result);
  });

  input.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    index = Math.max(0, Math.min(recall.length, index + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = recall[index] || '';
  });
  out.addEventListener('click', () => { if (!window.getSelection()?.toString()) input.focus(); });

  reset();
  return {
    el,
    input,
    reset,
    refresh,
    write,
    get shell() { return currentShell; },
    get admin() { return isAdmin; },
    setShell(next) { currentShell = next; reset(); },
    setAdmin(next) { isAdmin = next; reset(); },
    clearInput() { input.value = ''; }
  };
}
