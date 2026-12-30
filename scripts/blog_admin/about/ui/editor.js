import { basicSetup } from 'codemirror';
import { EditorView, keymap } from '@codemirror/view';
import { EditorState, Prec, EditorSelection } from '@codemirror/state';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { html } from '@codemirror/lang-html';
import { openSearchPanel } from '@codemirror/search';

const tools = [
  ['H1', '제목 1', '# '],
  ['H2', '제목 2', '## '],
  ['H3', '제목 3', '### '],
  ['𝐁', '굵게', '**', '**'],
  ['𝑰', '기울임', '*', '*'],
  ['S̶', '취소선', '~~', '~~'],
  ['‹›', '인라인 코드', '`', '`'],
  ['{ }', '코드 블록', '\n```\n', '\n```\n'],
  ['↗', '링크', '[', '](https://)'],
  ['▣', '이미지', '![', '](https://)'],
  ['▦', '표', '\n| ', ' | 열 2 |\n| --- | --- |\n| 내용 | 내용 |\n'],
  ['❞', '인용', '> '],
  ['1.', '번호 목록', '1. '],
  ['•', '글머리 목록', '- '],
  ['―', '구분선', '', '\n\n---\n\n'],
  ['<!', 'HTML 주석', '<!-- ', ' -->'],
  ['◈', '배지', '![', '](https://img.shields.io/badge/label-value-blue)'],
];
export function createEditor(onChange, save) {
  const $ = (s) => document.querySelector(s);
  function wrap(index) {
    const [, label, start, end] = tools[index];
    const tr = view.state.changeByRange((range) => {
      const selected = view.state.sliceDoc(range.from, range.to);
      const insert =
        end === undefined
          ? selected
              .split('\n')
              .map((s, i) => (index === 12 ? i + 1 + '. ' : start) + s)
              .join('\n')
          : start +
            (selected || ([8, 9, 10, 16].includes(index) ? label : '')) +
            end;
      return {
        changes: { from: range.from, to: range.to, insert },
        range: EditorSelection.cursor(
          range.from + insert.length - (selected ? 0 : (end || '').length),
        ),
      };
    });
    view.dispatch(tr);
    view.focus();
    return true;
  }
  const keys = [
    ['s', save],
    ['b', () => wrap(3)],
    ['i', () => wrap(4)],
    ['k', () => wrap(8)],
    ['f', openSearchPanel],
  ].map(([key, run]) => ({
    key: 'Mod-' + key,
    run: (v) => {
      run(v);
      return true;
    },
  }));
  function stats(v) {
    const doc = v.state.doc,
      pos = v.state.selection.main.head,
      line = doc.lineAt(pos);
    $('#cursor').textContent = `${line.number}행 ${pos - line.from + 1}열`;
    $('#length').textContent =
      `${doc.lines}줄 · ${doc.length.toLocaleString()}자`;
  }
  const extensions = [
    Prec.high(keymap.of(keys)),
    basicSetup,
    markdown({
      base: markdownLanguage,
      htmlTagLanguage: html(),
      pasteURLAsLink: false,
    }),
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({
      'aria-label': 'README Markdown 원본',
      spellcheck: 'false',
    }),
    EditorView.updateListener.of((u) => {
      if (u.selectionSet || u.docChanged) stats(u.view);
      if (u.docChanged) onChange();
    }),
  ];
  const view = new EditorView({ parent: $('#editor'), extensions });
  stats(view);
  $('#search').onclick = () => openSearchPanel(view);
  const buttons = tools.map(([icon, label], i) => {
    const b = document.createElement('button');
    b.title = label;
    b.ariaLabel = label;
    b.textContent = icon;
    b.onmousedown = (e) => e.preventDefault();
    b.onclick = () => {
      wrap(i);
      $('#extra').hidden = true;
    };
    return b;
  });
  new ResizeObserver(() => {
    const fit = Math.floor(($('#toolbar').clientWidth - 54) / 32);
    buttons.forEach((b, i) => $(i < fit ? '#tools' : '#extra').append(b));
    $('#more').hidden = fit >= buttons.length;
  }).observe($('#toolbar'));
  $('#more').onclick = () => ($('#extra').hidden = !$('#extra').hidden);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#toolbar')) $('#extra').hidden = true;
  });
  return {
    view,
    get text() {
      return view.state.sliceDoc();
    },
    set(text) {
      const eol = text.includes('\r\n') ? '\r\n' : '\n';
      view.setState(
        EditorState.create({
          doc: text,
          extensions: [...extensions, EditorState.lineSeparator.of(eol)],
        }),
      );
      stats(view);
    },
  };
}

export function layout(editor, preview) {
  const $ = (s) => document.querySelector(s),
    app = $('#about-app'),
    bar = $('#divider'),
    space = $('.workspace');
  function ratio(n) {
    n = Math.min(75, Math.max(25, n));
    space.style.setProperty('--ratio', `calc(${n}% - ${(7 * n) / 100}px)`);
    bar.ariaValueNow = String(Math.round(n));
    localStorage.setItem('about.ratio', n);
  }
  ratio(Number(localStorage.getItem('about.ratio')) || 50);
  bar.onpointerdown = (e) => bar.setPointerCapture(e.pointerId);
  bar.onpointermove = (e) => {
    if (bar.hasPointerCapture(e.pointerId))
      ratio(
        (100 * (e.clientX - space.getBoundingClientRect().left - 3.5)) /
          (space.clientWidth - 7),
      );
  };
  bar.ondblclick = () => ratio(50);
  bar.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ratio(+bar.ariaValueNow + (e.key === 'ArrowLeft' ? -5 : 5));
  };
  const mobile = matchMedia('(max-width:850px)');
  function setMode(mode) {
    app.dataset.view = mode;
    if (mode !== 'split') app.dataset.mobile = mode;
    for (const b of app.querySelectorAll('button[data-view]'))
      b.ariaPressed = String(
        b.dataset.view === (mobile.matches ? app.dataset.mobile : mode),
      );
  }
  app
    .querySelectorAll('button[data-view]')
    .forEach((b) => (b.onclick = () => setMode(b.dataset.view)));
  mobile.onchange = () => setMode('split');
  setMode('split');
  $('#full').onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    try {
      await app.requestFullscreen();
    } catch {
      app.classList.toggle('expanded');
    }
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') app.classList.remove('expanded');
  });
  const toggle = $('#scroll');
  toggle.onclick = () =>
    (toggle.ariaPressed = String(toggle.ariaPressed !== 'true'));
  let syncing;
  for (const [a, b] of [
    [editor, preview],
    [preview, editor],
  ])
    a.addEventListener('scroll', () => {
      if (
        syncing === a ||
        toggle.ariaPressed !== 'true' ||
        !a.clientHeight ||
        !b.clientHeight ||
        a.scrollHeight <= a.clientHeight
      )
        return;
      syncing = b;
      b.scrollTop =
        (a.scrollTop / (a.scrollHeight - a.clientHeight)) *
        (b.scrollHeight - b.clientHeight);
      requestAnimationFrame(() => {
        syncing = null;
      });
    });
}
