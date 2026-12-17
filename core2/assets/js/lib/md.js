// Minimal Markdown renderer for the study notes. Builds DOM nodes, so content is never parsed as HTML.
// Supports: ### headings, paragraphs, - and 1. lists (one nesting level), tables, fenced code,
// ```flow and ```zones diagrams, > callouts, **bold**, `code`, [links](https://...) and links to other pages of the course.
import { h } from './dom.js';

export function inline(text) {
  const nodes = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+|[\w-]+\.html(?:#[\w.-]*)?)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1] !== undefined) nodes.push(h('strong', {}, inline(m[1])));
    else if (m[2] !== undefined) nodes.push(h('code', {}, m[2]));
    else if (m[4].startsWith('http')) nodes.push(h('a', { href: m[4], target: '_blank', rel: 'noopener noreferrer' }, m[3]));
    else nodes.push(h('a', { href: m[4] }, m[3]));
    last = re.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const cells = row => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));

export function markdown(source) {
  const lines = source.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const isBlockStart = l => /^(```|###? |> |\||\s*([-*]|\d+\.) )/.test(l);

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const body = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i]);
      i++;
      if (lang === 'flow') out.push(h('ol', { class: 'flow' }, body.filter(Boolean).map(s => h('li', {}, h('span', {}, inline(s))))));
      else if (lang === 'zones') {
        // "Name: item, item" per line, drawn as stacked boxes.
        out.push(h('div', { class: 'zones' }, body.filter(Boolean).map(line => {
          const at = line.indexOf(':');
          return h('div', { class: 'zone' }, h('strong', {}, line.slice(0, at)), h('div', {}, line.slice(at + 1).split(',').map(t => h('span', {}, inline(t.trim())))));
        })));
      } else out.push(h('pre', {}, h('code', {}, body.join('\n'))));
      continue;
    }

    if (/^### /.test(line)) { out.push(h('h4', {}, inline(line.slice(4)))); i++; continue; }

    if (line.startsWith('> ')) {
      const body = [];
      for (; i < lines.length && lines[i].startsWith('>'); i++) body.push(lines[i].replace(/^>\s?/, ''));
      out.push(h('div', { class: 'callout' }, inline(body.join(' '))));
      continue;
    }

    if (line.startsWith('|')) {
      const rows = [];
      for (; i < lines.length && lines[i].startsWith('|'); i++) rows.push(lines[i]);
      const [head, , ...body] = rows;
      out.push(h('div', { class: 'table-wrap' }, h('table', {},
        h('thead', {}, h('tr', {}, cells(head).map(c => h('th', { scope: 'col' }, inline(c))))),
        h('tbody', {}, body.map(r => h('tr', {}, cells(r).map(c => h('td', {}, inline(c))))))
      )));
      continue;
    }

    const item = /^(\s*)([-*]|\d+\.) (.*)$/.exec(line);
    if (item) {
      const list = h(/\d/.test(item[2]) ? 'ol' : 'ul', {});
      let lastLi = null;
      let sub = null;
      for (; i < lines.length; i++) {
        const m = /^(\s*)([-*]|\d+\.) (.*)$/.exec(lines[i]);
        if (!m) break;
        if (m[1].length >= 2 && lastLi) {
          if (!sub) { sub = h(/\d/.test(m[2]) ? 'ol' : 'ul', {}); lastLi.append(sub); }
          sub.append(h('li', {}, inline(m[3])));
        } else {
          if (/\d/.test(m[2]) !== (list.tagName === 'OL')) break;
          lastLi = h('li', {}, inline(m[3]));
          sub = null;
          list.append(lastLi);
        }
      }
      out.push(list);
      continue;
    }

    const para = [line];
    for (i++; i < lines.length && lines[i].trim() && !isBlockStart(lines[i]); i++) para.push(lines[i]);
    out.push(h('p', {}, inline(para.join(' '))));
  }
  return out;
}

// Splits a domain notes file into objectives ("# 1.1 Title") and their sections ("## Name").
export function parseNotes(source) {
  const objectives = [];
  let current = null;
  let section = null;
  let fenced = false;
  for (const line of source.replace(/\r/g, '').split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    const obj = !fenced && /^# (\d+\.\d+)\s+(.*)$/.exec(line);
    const sec = !fenced && /^## (.*)$/.exec(line);
    if (obj) {
      current = { id: obj[1], title: obj[2].trim(), sections: [] };
      objectives.push(current);
      section = null;
    } else if (sec && current) {
      section = { title: sec[1].trim(), body: '' };
      current.sections.push(section);
    } else if (section) {
      section.body += `${line}\n`;
    }
  }
  return objectives;
}
