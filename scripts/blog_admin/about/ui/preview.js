import { marked } from 'marked';
import { emojify } from 'node-emoji';
import DOMPurify from 'dompurify';
import morphdom from 'morphdom';
import hljs from 'highlight.js/lib/common';
import light from 'github-markdown-css/github-markdown-light.css';
import dark from 'github-markdown-css/github-markdown-dark.css';
import lightCode from 'highlight.js/styles/github.css';
import darkCode from 'highlight.js/styles/github-dark.css';

const allowed = {
  ALLOWED_TAGS:
    'p br em strong del ins s b i u small a abbr img h1 h2 h3 h4 h5 h6 ul ol li dl dt dd blockquote hr table thead tbody tfoot tr th td pre code kbd sup sub div span details summary input mark samp picture figure figcaption ruby rt'.split(
      ' ',
    ),
  ALLOWED_ATTR:
    'alt title width height align valign src href colspan rowspan open start type disabled checked class dir'.split(
      ' ',
    ),
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
  RETURN_DOM_FRAGMENT: true,
};
function resolve(raw, image, branch) {
  if (!raw) return '';
  try {
    const url = new URL(raw, 'https://github.com/');
    if (
      !['http:', 'https:', ...(image ? [] : ['mailto:'])].includes(url.protocol)
    )
      return '';
    if (/^(?:[a-z]+:|\/\/)/i.test(raw.trim())) return url.href;
    const path = url.pathname.slice(1) + url.search + url.hash;
    const base = image
      ? 'https://raw.githubusercontent.com/HeyyJunn/HeyyJunn/'
      : 'https://github.com/HeyyJunn/HeyyJunn/' +
        (raw.startsWith('#') ? 'tree/' : 'blob/');
    return (
      base +
      encodeURIComponent(branch) +
      (raw.startsWith('#') ? '' : '/') +
      path
    );
  } catch {
    return '';
  }
}
function clean(source, branch) {
  const template = document.createElement('template');
  template.innerHTML = source;
  const fragment = DOMPurify.sanitize(template.content, allowed);
  fragment.querySelectorAll('input').forEach((box) => {
    box.type = 'checkbox';
    box.disabled = true;
  });
  fragment.querySelectorAll('a').forEach((a) => {
    const url = resolve(a.getAttribute('href'), false, branch);
    if (url) {
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    } else a.removeAttribute('href');
  });
  fragment.querySelectorAll('img').forEach((img) => {
    const raw = img.getAttribute('src'),
      url = resolve(raw, true, branch);
    if (!url) {
      img.remove();
      return;
    }
    if (url.startsWith('http:')) img.dataset.http = 'true';
    img.src = url.replace(/^http:/, 'https:');
    img.referrerPolicy = 'no-referrer';
  });
  fragment.querySelectorAll('pre code').forEach((el) => {
    const lang = el.className.match(/language-([\w+-]+)/)?.[1];
    if (lang && hljs.getLanguage(lang))
      el.innerHTML = hljs.highlight(el.textContent, { language: lang }).value;
  });
  return fragment;
}

export function preview(editor, request, notify, branch) {
  const $ = (s) => document.querySelector(s),
    shadow = $('#preview').attachShadow({ mode: 'open' });
  shadow.innerHTML =
    '<style></style><div class="viewport"><article></article></div>';
  const style = shadow.querySelector('style'),
    viewport = shadow.querySelector('.viewport'),
    body = shadow.querySelector('article');
  let tab = 'profile',
    night = false,
    fixed = false,
    timer,
    generation = 0,
    verified = false;
  function css() {
    style.textContent =
      (night ? dark : light) +
      (night ? darkCode : lightCode) +
      `
   :host{display:block;height:100%;min-height:0;word-break:normal;letter-spacing:normal;font-family:-apple-system,system-ui,"Segoe UI",sans-serif;background:${night ? '#0d1117' : 'white'};color:${night ? '#e6edf3' : '#1f2328'}}
   .viewport{height:100%;overflow:auto;overscroll-behavior:contain}
   article{box-sizing:content-box;padding:24px;width:${fixed ? '846px' : 'auto'};margin:auto;overflow-wrap:anywhere}
   article.markdown-body{font:400 14px/21px -apple-system,system-ui,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif;margin:auto}
   article.markdown-body hr{height:2px;margin:24px 0} article img{max-width:100%} article img:not([height]){height:auto}
   article input[type=checkbox]{margin-right:.45em}
   article li:has(>input[type=checkbox]){list-style:none}
   article table{display:block;overflow:auto}
   article p[align=center],article div[align=center]{text-align:center}
   article pre{overflow:auto}
   article p:has(>br:only-child){margin:0}
   `;
    $('#preview').setAttribute('data-mode', night ? 'dark' : 'light');
    $('#dark').textContent = night ? '☀' : '☾';
    $('#width').textContent = fixed ? '846px' : '패널 폭';
  }
  function imageNotes() {
    const images = [...body.querySelectorAll('img')],
      msg = [];
    if (images.some((i) => i.dataset.http))
      msg.push('HTTP 이미지는 미리보기에서만 HTTPS로 요청합니다.');
    const failed = images
      .filter((i) => i.complete && !i.naturalWidth)
      .map((i) => new URL(i.src).hostname);
    if (failed.length)
      msg.push(
        '이미지 연결 실패 · ' +
          [...new Set(failed)].join(', ') +
          ' (서비스 또는 네트워크 확인)',
      );
    $('#image-note').hidden = !msg.length;
    $('#image-note').textContent = msg.join(' ');
  }
  viewport.addEventListener('error', imageNotes, true);
  viewport.addEventListener('load', imageNotes, true);
  function render(source, live = true) {
    const top = viewport.scrollTop;
    const next = document.createElement('article');
    next.className = 'markdown-body';
    next.append(clean(source, branch()));
    if (live) {
      const nodes = document.createTreeWalker(next, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode()) {
        const node = nodes.currentNode;
        if (!node.parentElement.closest('code,pre'))
          node.data = emojify(node.data);
      }
    }
    morphdom(body, next, {
      onBeforeElUpdated: (from, to) => {
        if (from.tagName === 'DETAILS' && from.open) to.open = true;
        return !from.isEqualNode(to);
      },
    });
    viewport.scrollTop = top;
    imageNotes();
    verified = !live;
    $('#render-label').textContent = live
      ? tab === 'blog'
        ? 'GitHub 스타일 · 블로그 본문'
        : '로컬 GFM'
      : tab === 'blog'
        ? 'Jekyll 본문 · GitHub 스타일'
        : 'GitHub API 결과';
    $('#verify').textContent = verified
      ? '로컬 보기'
      : tab === 'blog'
        ? 'Jekyll 빌드 확인'
        : 'GitHub 렌더링 확인';
  }
  function local() {
    clearTimeout(timer);
    generation++;
    const md = marked.parse(editor.text, { gfm: true });
    render(md);
  }
  $('#verify').onclick = async () => {
    clearTimeout(timer);
    if (verified) return local();
    if (
      tab === 'profile' &&
      !confirm(
        '현재 원본을 GitHub Markdown API로 보내 렌더링합니다. 파일은 저장하지 않습니다.',
      )
    )
      return;
    const id = ++generation;
    $('#verify').disabled = true;
    try {
      const html = await request('/render', { target: tab, text: editor.text });
      if (id === generation) render(html, false);
    } catch (e) {
      notify(e.message, true);
    } finally {
      $('#verify').disabled = false;
    }
  };
  $('#dark').onclick = () => {
    night = !night;
    css();
  };
  $('#width').onclick = () => {
    fixed = !fixed;
    css();
  };
  document.querySelectorAll('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        tab = b.dataset.tab;
        document
          .querySelectorAll('[data-tab]')
          .forEach((t) => (t.ariaPressed = String(t === b)));
        css();
        local();
      }),
  );
  css();
  return {
    viewport,
    local,
    update() {
      clearTimeout(timer);
      generation++;
      const run = () => {
        if (editor.view.composing) timer = setTimeout(run, 200);
        else local();
      };
      timer = setTimeout(run, 200);
    },
  };
}
