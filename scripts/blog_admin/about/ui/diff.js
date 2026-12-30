import { diffLines, diffWordsWithSpace } from 'diff';
const $ = (s) => document.querySelector(s);
function cell(row, value, cls = '') {
  const td = row.insertCell();
  td.className = cls;
  td.textContent = value;
  return td;
}
function highlight(td, a, b, removed) {
  td.textContent = '';
  for (const item of diffWordsWithSpace(a, b)) {
    if (removed ? item.added : item.removed) continue;
    const node = document.createElement(
      item.added || item.removed ? 'mark' : 'span',
    );
    node.textContent = item.value;
    td.append(node);
  }
}
export function diff(a, b) {
  const unified = $('#layout').value === 'unified',
    table = document.createElement('table');
  let left = 1,
    right = 1,
    added = 0,
    removed = 0;
  const chunks = diffLines(a, b, { timeout: 1500 });
  if (!chunks) {
    $('#diff').textContent = '변경 범위가 너무 큽니다. 문서를 나눠 비교하세요.';
    $('#accept').disabled = true;
    return;
  }
  const lines = (c) => c.value.replace(/\n$/, '').split('\n');
  function row(l, r, type) {
    const tr = table.insertRow(),
      x = l !== undefined,
      y = r !== undefined;
    cell(tr, x ? left++ : '', 'num');
    if (unified) {
      cell(tr, y ? right++ : '', 'num');
      cell(
        tr,
        (type === 'del' ? '− ' : type === 'add' ? '+ ' : '  ') + (l ?? r),
        type,
      );
    } else {
      const first = cell(tr, l ?? '', type && x ? 'del' : '');
      cell(tr, y ? right++ : '', 'num');
      const second = cell(tr, r ?? '', type && y ? 'add' : '');
      if (type && x && y && l.length + r.length < 5000) {
        highlight(first, l, r, true);
        highlight(second, l, r, false);
      }
    }
  }
  for (let i = 0; i < chunks.length; i++) {
    const item = chunks[i];
    if (!item.removed && !item.added) {
      lines(item).forEach((s) => row(s, s, ''));
      continue;
    }
    const before = item.removed ? lines(item) : [],
      after = item.added
        ? lines(item)
        : chunks[i + 1]?.added
          ? lines(chunks[++i])
          : [];
    added += after.length;
    removed += before.length;
    if (unified) {
      before.forEach((s) => row(s, undefined, 'del'));
      after.forEach((s) => row(undefined, s, 'add'));
    } else
      for (let j = 0; j < Math.max(before.length, after.length); j++)
        row(before[j], after[j], 'changed');
  }
  $('#delta').textContent = `+${added}  −${removed}`;
  $('#diff').replaceChildren(table);
  if (a === b) $('#diff').textContent = '변경 사항이 없습니다.';
}
