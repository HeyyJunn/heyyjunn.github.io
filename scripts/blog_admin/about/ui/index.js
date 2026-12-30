import { createEditor, layout } from './editor.js';
import { preview } from './preview.js';
import { diff } from './diff.js';

const $ = (s) => document.querySelector(s);
const draftKey = 'heyyjunn.about.draft.v1',
  baseKey = 'heyyjunn.about.base.v1';
let files,
  records = [],
  base = JSON.parse(localStorage.getItem(baseKey) || 'null'),
  dirty = false,
  working = false,
  ready = false;
let external = false,
  savedText = '',
  draft = JSON.parse(localStorage.getItem(draftKey) || 'null'),
  autosave,
  blocked = false;
const names = { profile: 'GitHub README', blog: 'Blog About' };
const keys = Object.keys(names);
const time = (s) => new Date(s).toLocaleString('ko-KR');
const editor = createEditor(changed, () => save());
const pane = preview(
  editor,
  request,
  notify,
  () => files?.profile.branch || 'main',
);
layout(editor.view.scrollDOM, pane.viewport);

async function request(url = '', body) {
  const res = await fetch('/api/about' + url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-About': 'editor' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.headers.get('Content-Type')?.includes('application/json'))
    throw Error('관리 서버 응답을 확인하세요.');
  const value = await res.json();
  if (!res.ok || !value.ok)
    throw Error(value.message || '요청에 실패했습니다.');
  return value.data;
}
function notify(message, bad = false) {
  $('#message').hidden = !message;
  $('#message').textContent = message;
  $('#message').dataset.tone = bad ? 'bad' : '';
}
function badge(label, tone = '') {
  $('#status').textContent = label;
  $('#status').dataset.tone = tone;
}
function rememberBase(text, date = null) {
  base = { text, date };
  localStorage.setItem(baseKey, JSON.stringify(base));
}
function conflicts(f) {
  if (!f) return false;
  const p = f.profile.body,
    b = f.blog.body;
  if (p === b) return dirty && p !== editor.text && p !== files?.profile.body;
  if (!base) return Boolean(b.trim());
  return (
    (p !== base.text && b !== base.text) ||
    (dirty &&
      keys.some(
        (k) => f[k].sha !== files?.[k].sha && f[k].body !== editor.text,
      ))
  );
}
function status() {
  $('#dirty').textContent = dirty ? '● 수정됨' : '';
  if (!files) return;
  const p = files.profile.body,
    b = files.blog.body;
  $('#last').textContent = base?.date
    ? '마지막 동기화 ' + time(base.date)
    : '마지막 동기화 기록 없음';
  if (external || conflicts(files)) badge('양쪽 변경사항 충돌', 'bad');
  else if (dirty) badge('로컬 수정사항 있음');
  else if (p === b) badge('동기화 완료', 'good');
  else if (!base && !b.trim()) badge('첫 동기화 대기');
  else if (base && p === base.text) badge('Blog About 변경됨', 'bad');
  else badge('GitHub README 변경됨');
}
function save(auto = false) {
  clearTimeout(autosave);
  if (blocked) {
    notify('먼저 기존 임시 저장본을 복구하거나 원격 사용을 선택하세요.', true);
    return;
  }
  try {
    const item = {
      text: editor.text,
      date: new Date().toISOString(),
      sha: dirty && draft?.sha ? draft.sha : files?.profile.sha,
    };
    localStorage.setItem(draftKey, JSON.stringify(item));
    savedText = item.text;
    draft = item;
    $('#saved').textContent =
      (auto ? '자동 저장 ' : '임시 저장 ') +
      new Date().toLocaleTimeString('ko-KR');
    if (!auto)
      notify(
        '이 브라우저에 임시 저장했습니다. 원격 파일은 변경되지 않았습니다.',
      );
  } catch {
    notify(
      '브라우저 저장 공간이 부족합니다. 편집 내용을 복사해 보관하세요.',
      true,
    );
  }
}
function changed() {
  resolved = '';
  $('#deploy').textContent = '동기화 및 배포';
  dirty = editor.text !== files?.profile.body;
  status();
  pane.update();
  clearTimeout(autosave);
  $('#saved').textContent = '저장 대기';
  autosave = setTimeout(() => save(true), 1300);
}
function setText(text, local = false) {
  clearTimeout(autosave);
  editor.set(text);
  dirty = local && text !== files?.profile.body;
  if (!local) savedText = text;
  status();
  pane.local();
  if (local) save(true);
}
window.addEventListener('beforeunload', (e) => {
  if (editor.text !== savedText) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.addEventListener('pagehide', () => {
  if (ready && !blocked && editor.text !== savedText) save(true);
});
document.addEventListener(
  'keydown',
  (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      e.stopPropagation();
      save();
    }
  },
  true,
);
$('#save').onclick = () => save();
function busy(on) {
  working = on;
  for (const id of ['reload', 'compare', 'deploy', 'versions'])
    $('#' + id).disabled =
      on || (!files && id !== 'reload') || (blocked && id === 'deploy');
}
async function action(fn) {
  if (working) return;
  busy(true);
  try {
    await fn();
  } catch (e) {
    badge('동기화 실패', 'bad');
    notify(e.message, true);
  } finally {
    busy(false);
  }
}
let polling;
async function track(sha, attempt = 0) {
  clearTimeout(polling);
  if (!sha) return;
  try {
    const result = await request('/deployment/' + sha);
    const label = document.createElement(result.url ? 'a' : 'span');
    label.textContent = 'Pages · ' + result.state;
    if (result.url) {
      label.href = result.url;
      label.target = '_blank';
      label.rel = 'noopener';
    }
    $('#pages').replaceChildren(label);
    if (result.state.includes('중') && attempt < 40)
      polling = setTimeout(() => track(sha, attempt + 1), 15000);
  } catch {
    $('#pages').textContent = 'Pages 상태 확인 실패';
  }
}
function checkRecovery() {
  blocked = Boolean(draft && draft.text !== editor.text);
  $('#recovery').hidden = !blocked;
}
function resolveDraft() {
  blocked = false;
  $('#recovery').hidden = true;
  $('#deploy').disabled = !files;
  localStorage.removeItem(draftKey);
}
$('#restore').onclick = () => {
  resolveDraft();
  setText(draft.text, true);
  notify('임시 저장본을 복구했습니다. 원격 원본과 비교하세요.');
};
$('#dismiss').onclick = () => {
  if (!confirm('기존 임시 저장본을 지우고 GitHub 원본을 사용하시겠습니까?'))
    return;
  resolveDraft();
  draft = null;
  setText(files.profile.body);
};
$('#draft-diff').onclick = () => review('draft');
async function load(initial = false, after = false) {
  const data = await request();
  const old = files;
  const remoteChanged =
    old && keys.some((k) => old[k].sha !== data.files[k].sha);
  files = data.files;
  records = data.history;
  const synced = records.find((r) => r.complete);
  if (synced && (!base?.date || synced.date > base.date))
    rememberBase(synced.text, synced.date);
  if (!base && files.profile.body === files.blog.body)
    rememberBase(files.profile.body);
  const prior = JSON.parse(localStorage.getItem('about.lastSeen') || 'null');
  const changedRemote = prior
    ? keys.filter((k) => prior[k] !== files[k].sha)
    : [];
  localStorage.setItem(
    'about.lastSeen',
    JSON.stringify(Object.fromEntries(keys.map((k) => [k, files[k].sha]))),
  );
  const keep = dirty || (!ready && editor.text !== '');
  if (!keep && !blocked) setText(files.profile.body);
  else status();
  if (!ready) checkRecovery();
  if (!blocked && draft?.text === files.profile.body && !dirty) {
    localStorage.removeItem(draftKey);
    draft = null;
  }
  if (remoteChanged && keep && !after) {
    resolved = '';
    external = true;
    status();
  }
  if (!keep) external = false;
  ready = true;
  if (!after) {
    if (remoteChanged)
      notify(
        keep
          ? '원격 변경이 있습니다. 편집본을 유지했습니다. 비교 후 적용하세요.'
          : '최신 원격 파일을 불러왔습니다.',
      );
    else if (changedRemote.length)
      notify(
        changedRemote.map((k) => names[k]).join(' · ') +
          ' 원격 변경을 감지했습니다. 변경사항 비교에서 확인하세요.',
      );
    else if (!files.blog.body.trim())
      notify(
        '블로그 About이 비어 있습니다. GitHub README를 첫 원본으로 제안합니다.',
      );
    else notify(initial ? '' : '원격 파일을 다시 확인했습니다.');
  }
  const last = records[0];
  if (
    last &&
    !last.complete &&
    !dirty &&
    keys.some((k) => files[k].body !== last.text)
  ) {
    badge(
      Object.values(last.results).some((r) => r.commit)
        ? '일부 동기화 실패'
        : '동기화 실패',
      'bad',
    );
    if (!after)
      notify(
        '버전 · 기록에서 실패한 작업을 불러와 다시 시도할 수 있습니다.',
        true,
      );
  }
  track(records.find((r) => r.results.blog.commit)?.results.blog.commit);
}
$('#reload').onclick = () => action(() => load());
const dialog = $('#review');
let mode, target, plan, reviewFiles, projected;
function showDiff() {
  const final = mode === 'publish';
  const blogBefore = final ? reviewFiles.blog.raw : reviewFiles.blog.body;
  const blogAfter = final ? projected : target;
  const options = [
    [reviewFiles.profile.body, target],
    [blogBefore, blogAfter],
    [reviewFiles.profile.body, reviewFiles.blog.body],
  ];
  const idx = +$('#pair').value;
  diff(...options[idx]);
  const changes = keys.filter((k) =>
    k === 'blog'
      ? blogBefore !== blogAfter
      : reviewFiles.profile.body !== target,
  );
  for (const k of keys) $('#msg-' + k).disabled = !changes.includes(k);
  $('#changes').textContent =
    keys
      .map(
        (k) =>
          names[k] + ' · ' + (changes.includes(k) ? '수정 예정' : '변경 없음'),
      )
      .join('   /   ') +
    (projected !== target
      ? ' · 블로그에 GitHub 서식과 이미지·링크 보정을 적용합니다. Blog About 비교에서 확인하세요.'
      : '');
}
function review(kind, newFiles = files, token = null) {
  if (!newFiles) return;
  mode = kind;
  reviewFiles = newFiles;
  plan = token;
  target = kind === 'draft' ? draft.text : editor.text;
  const label =
    kind === 'draft'
      ? '임시 저장본'
      : kind === 'publish'
        ? '게시할 내용'
        : '에디터';
  $('#pair').replaceChildren(
    ...[
      'GitHub README → ' + label,
      'Blog About → ' + label,
      'GitHub README → Blog About',
    ].map((s, i) => new Option(s, i)),
  );
  $('#pair').value = target === newFiles.profile.body ? '1' : '0';
  $('#review-title').textContent = {
    draft: '임시 저장본 비교',
    compare: '변경사항 비교',
    resolve: '원본 선택 및 병합',
    publish: '커밋 전 최종 확인',
  }[kind];
  $('#conflict').hidden = kind !== 'resolve';
  $('#merge').hidden = true;
  $('#commit-fields').hidden = kind !== 'publish';
  $('#accept').hidden = kind === 'compare';
  $('#accept').disabled = kind === 'resolve';
  $('#accept').textContent =
    kind === 'draft'
      ? '복구'
      : kind === 'resolve'
        ? '에디터에 적용'
        : '확인 후 동기화 및 배포';
  $('#cancel').textContent = kind === 'compare' ? '닫기' : '취소';
  for (const k of keys) $('#msg-' + k).value = newFiles[k].message;
  document
    .querySelectorAll('[data-use]')
    .forEach((b) => b.classList.remove('active'));
  showDiff();
  dialog.showModal();
}
$('#pair').onchange = $('#layout').onchange = showDiff;
$('#merge').oninput = () => {
  target = $('#merge').value;
  showDiff();
};
document.querySelectorAll('[data-use]').forEach(
  (b) =>
    (b.onclick = () => {
      const key = b.dataset.use;
      document
        .querySelectorAll('[data-use]')
        .forEach((x) => x.classList.toggle('active', x === b));
      $('#merge').hidden = key !== 'merge';
      target = reviewFiles[key]?.body ?? editor.text;
      $('#merge').value = target;
      $('#accept').disabled = false;
      $('#pair').value = key === 'profile' ? '1' : '0';
      showDiff();
    }),
);
$('#compare').onclick = () => review('compare');
$('#cancel').onclick = () => dialog.close();
document
  .querySelectorAll('#about-app .close')
  .forEach((b) => (b.onclick = () => b.closest('dialog').close()));
let resolved = '';
function signature(f) {
  return JSON.stringify(keys.map((k) => [f[k].branch, f[k].sha]));
}
async function prepare() {
  badge('검사 중');
  const text = editor.text;
  const response = await request('/prepare', { text });
  if (editor.text !== text) {
    status();
    notify('검사 중 원본이 변경됐습니다. 다시 실행하세요.', true);
    return;
  }
  const fresh = response.files,
    rev = signature(fresh);
  const needChoice =
    rev !== signature(files) ||
    conflicts(fresh) ||
    (draft?.sha && draft.sha !== fresh.profile.sha && dirty) ||
    (fresh.blog.body.trim() &&
      fresh.blog.body !== fresh.profile.body &&
      fresh.blog.body !== base?.text &&
      fresh.blog.body !== text);
  const last = records[0];
  const retry =
    last &&
    !last.complete &&
    last.text === text &&
    signature(files) === rev &&
    keys.every((k) =>
      last.results[k].error
        ? last.previous[k] === fresh[k].body
        : fresh[k].body === text,
    );
  if ((needChoice || external) && resolved !== rev && !retry) {
    badge('원격 변경 확인 필요', 'bad');
    review('resolve', fresh);
    return;
  }
  status();
  projected = response.projected;
  if (fresh.profile.body === text && fresh.blog.raw === projected) {
    notify('두 원본이 일치합니다. 새 커밋이 필요 없습니다.');
    return;
  }
  review('publish', fresh, response.token);
}
$('#deploy').onclick = () => action(prepare);
$('#accept').onclick = () => {
  if (working) return;
  if (mode === 'draft') {
    dialog.close();
    $('#restore').click();
    return;
  }
  if (mode === 'resolve') {
    files = reviewFiles;
    external = false;
    resolved = signature(files);
    draft = null;
    setText(target, true);
    dialog.close();
    notify(
      '선택한 내용을 에디터에 적용했습니다. 검토 후 동기화 및 배포를 누르세요.',
    );
    return;
  }
  if (mode !== 'publish') return;
  if (
    !target.trim() &&
    !confirm('빈 문서로 기존 소개 내용을 삭제합니다. 계속하시겠습니까?')
  )
    return;
  const messages = Object.fromEntries(
    keys.map((k) => [k, $('#msg-' + k).value]),
  );
  dialog.close();
  action(async () => {
    save(true);
    badge('동기화 진행 중');
    const record = await request('/publish', {
      token: plan,
      confirmed: true,
      empty: !target.trim(),
      messages,
    });
    const summary = keys
      .map(
        (k) =>
          names[k] +
          ' · ' +
          (record.results[k].error || record.results[k].state),
      )
      .join(' / ');
    notify(summary, !record.complete);
    if (record.complete) {
      rememberBase(record.text, record.date);
      if (editor.text === record.text) {
        dirty = false;
        resolveDraft();
        draft = null;
        $('#saved').textContent = '';
      }
    }
    if (record.results.blog.commit) track(record.results.blog.commit);
    await load(false, true);
    if (!record.complete) {
      badge(
        Object.values(record.results).some((r) => r.commit)
          ? '일부 동기화 실패'
          : '동기화 실패',
        'bad',
      );
      if (editor.text === record.text)
        $('#deploy').textContent = '실패한 저장소 재시도';
    } else $('#deploy').textContent = '동기화 및 배포';
  });
};
$('#versions').onclick = () => {
  const log = $('#log');
  log.replaceChildren();
  function section(title) {
    const el = document.createElement('section');
    el.textContent = title;
    log.append(el);
    return el;
  }
  function button(el, label, text) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => {
      if (blocked) {
        alert('임시 저장본을 먼저 확인하세요.');
        return;
      }
      if (
        !confirm(
          '선택한 버전을 에디터에 복구합니다. 원격 파일은 변경되지 않습니다.',
        )
      )
        return;
      setText(text, true);
      $('#history-about').close();
    };
    el.append(b);
  }
  for (const k of keys) {
    const f = files[k],
      el = section(
        f.repo +
          ' · ' +
          f.branch +
          ' / ' +
          f.path +
          ' · ' +
          time(f.date) +
          ' · ' +
          (f.write ? '쓰기 가능' : '읽기 전용'),
      );
    const link = document.createElement('a');
    link.href = f.url;
    link.textContent = f.commit.slice(0, 7) + ' ' + f.title;
    link.target = '_blank';
    link.rel = 'noopener';
    el.append(
      document.createElement('br'),
      link,
      document.createElement('br'),
      'Blob SHA ' + f.sha,
      document.createElement('br'),
    );
    button(el, '이 원본 불러오기', f.body);
  }
  for (const r of records) {
    const el = section(
      time(r.date) +
        '  ' +
        keys
          .map(
            (k) =>
              names[k] + ' · ' + (r.results[k].error || r.results[k].state),
          )
          .join(' / '),
    );
    el.append(document.createElement('br'));
    button(el, r.complete ? '동기화 버전 복구' : '재시도할 원본 복구', r.text);
    for (const k of keys) button(el, '이전 ' + names[k], r.previous[k]);
  }
  $('#history-about').showModal();
};
pane.local();
action(async () => {
  try {
    await load(true);
  } catch (e) {
    if (draft && !editor.text) {
      setText(draft.text, true);
      e.message += ' · 로컬 임시 저장본을 복구했습니다.';
    }
    throw e;
  }
});
