const state = { snapshot: null, selected: new Set(), taskTimer: null };
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function showNotice(message, bad = false) {
  const box = $('#notice');
  box.textContent = message;
  box.classList.remove('hidden', 'bad');
  if (bad) box.classList.add('bad');
  setTimeout(() => box.classList.add('hidden'), 6000);
}
async function api(url, options = {}) {
  const multipart = options.body instanceof FormData;
  const response = await fetch(url, {
    ...options,
    headers: multipart
      ? {}
      : { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await response.json();
  if (!response.ok || !data.ok)
    throw new Error([data.message, data.detail].filter(Boolean).join(' '));
  return data;
}
function pageName() {
  return (
    {
      '/': 'dashboard',
      '/posts': 'posts',
      '/sync': 'sync',
      '/checks': 'checks',
      '/preview': 'preview',
      '/settings': 'settings',
      '/history': 'history',
    }[location.pathname] || 'dashboard'
  );
}
const paths = {
  person: 'M16 8a4 4 0 11-8 0 4 4 0 018 0M4 21v-2a6 6 0 016-6h4a6 6 0 016 6v2',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  file: 'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5',
  sync: 'M3 10a9 9 0 0116-4l2 2m0-5v5h-5M21 14a9 9 0 01-16 4l-2-2m0 5v-5h5',
  monitor: 'M2 4h20v13H2zM12 17v4m-5 0h10',
  check: 'M22 11v1a10 10 0 11-7-9M8 11l4 4 10-11',
  time: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M12 6v6l4 2',
  gear: 'M3 6h5m4 0h9M3 18h10m4 0h4M8 3h4v6H8zm5 12h4v6h-4z',
  external: 'M14 3h7v7m0-7L10 14M10 4H4v16h16v-6',
  cloud: 'M6 19a5 5 0 010-10 7 7 0 0113 1 4.5 4.5 0 010 9H6z',
  play: 'M6 3l14 9-14 9z',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  hidden: 'M3 3l18 18M8 6q8-4 14 6l-3 4M5 8l-3 4q6 10 15 6',
};
function icon(key) {
  return `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`;
}
function card(key, label, value) {
  return `<article class="card"><span>${icon(key)}${label}</span><strong>${value}</strong></article>`;
}
function escapeHtml(value) {
  const node = document.createElement('div');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function deployment(github) {
  const recent = github.recent;
  clearTimeout(state.remoteTimer);
  if (
    recent &&
    recent.status !== 'completed' &&
    ['dashboard', 'sync'].includes(pageName())
  ) {
    state.remoteTimer = setTimeout(async () => {
      try {
        const next = (await api('/api/deployment')).data;
        state.snapshot.github = next;
        if (next.recent?.status === 'completed') await loadStatus(true);
        else deployment(next);
      } catch (error) {
        showNotice(error.message, true);
      }
    }, 15000);
  }
  const active = github.automatic;
  const auto =
    (!github.available && active !== false) || active == null
      ? '상태 미확인'
      : active
        ? '자동 실행 켜짐'
        : '자동 실행 꺼짐';
  $('.auto-label').textContent = auto;
  $('#remote-help').textContent =
    auto +
    ' · ' +
    (github.message || '연결을 확인하세요.') +
    (recent
      ? ' · #' +
        recent.number +
        ' ' +
        (recent.status !== 'completed'
          ? '진행 중'
          : recent.conclusion === 'success'
            ? '성공'
            : recent.conclusion === 'failure'
              ? '실패'
              : '종료')
      : '');
  const failed = recent?.conclusion === 'failure';
  const lastSync = github.runs?.find(r => ['schedule','workflow_dispatch'].includes(r.event));
  const syncFailed = lastSync?.conclusion === 'failure';
  if (syncFailed) {
    $('#remote-help').textContent +=
      ' · Velog 원격 실행 #' + lastSync.number + ' 실패';
  }
  const remote = $('#sync [data-task="remote-sync"]');
  remote.textContent = syncFailed ? 'GitHub에서 다시 시도' : 'GitHub에서 동기화 및 배포';
  remote.classList.toggle('primary', !syncFailed);
  $('#remote-help').nextElementSibling.textContent = syncFailed
    ? 'GitHub에서 다시 시도하면 같은 오류가 날 수 있습니다. 아래에서 이 Mac에 글을 저장한 뒤 게시하세요. 예약 실행 설정은 유지됩니다.'
    : '예약 실행은 Mac이 꺼져 있어도 GitHub에서 글을 가져옵니다. 변경 사항이 있으면 검사 후 배포합니다.';
  $('#sync a.button-link').href = recent?.url || 'https://github.com/HeyyJunn/heyyjunn.github.io/actions';
  $('#dashboard [data-task="remote-sync"]').lastChild.textContent = syncFailed ? 'GitHub에서 재시도' : 'GitHub에서 실행';

  $('#hero-title').textContent = failed
    ? '최근 실행에 실패했어요'
    : recent?.status === 'completed' && recent.conclusion === 'success'
      ? '최근 실행을 마쳤어요'
      : recent && recent.status !== 'completed'
        ? '워크플로 실행 중'
        : 'GitHub Actions 자동 배포';
  $('#hero-description').textContent = failed
    ? 'GitHub 로그를 확인하거나 이 Mac에서 글을 가져와 게시하세요.'
    : syncFailed && recent?.event === 'push'
      ? '푸시 배포와 Velog 자동 수집은 별도입니다. 최근 원격 수집은 실패했습니다.'
      : $('#remote-help').textContent;
  $('#runs').innerHTML =
    (github.runs || [])
      .map((r) => {
        const label =
          {
            success: '성공',
            failure: '실패',
            cancelled: '취소',
            skipped: '건너뜀',
          }[r.conclusion] ||
          { queued: '대기', completed: '종료' }[r.status] ||
          '진행 중';
        const date = new Date(r.createdAt).toLocaleString('ko-KR', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        return `<a class="row" target="_blank" rel="noopener" href="${escapeHtml(r.url)}"><span class="badge ${r.conclusion}">${label}</span><b>#${Number(r.number)}</b> ${{ schedule: '예약', workflow_dispatch: '수동', push: '푸시' }[r.event] || '기타'}<time>${date} ↗</time></a>`;
      })
      .join('') || '<p>실행 기록을 불러올 수 없습니다.</p>';
  $$('[data-remote]').forEach(
    (x) => (x.disabled = state.busy || !github.available),
  );
}
async function loadStatus(refresh = false) {
  const requestId = state.requestId = (state.requestId || 0) + 1;
  state.refreshing = true;
  $('#pull-button').disabled = true;
  $('#pull-button').textContent = '확인 중…';
  const loading = $('#loading');
  loading.classList.remove('hidden');
  loading.textContent = 'Velog와 GitHub에서 최신 정보를 가져오는 중…';
  try {
    const snapshot = (
      await api('/api/status' + (refresh ? '?refresh=1' : ''))
    ).data;
    if (requestId !== state.requestId) return;
    state.snapshot = snapshot;
    loading.classList.add('hidden');
  } catch (error) {
    if (requestId !== state.requestId) return;
    state.snapshot = {
      posts: [],
      offline: true,
      github: await api('/api/deployment')
        .then((r) => r.data)
        .catch(() => ({})),
    };
    if (requestId !== state.requestId) return;
    loading.innerHTML =
      'Velog에서 글을 읽지 못했습니다. <button data-retry>다시 시도</button>';
    $('[data-retry]').onclick = () => loadStatus(true);
  }
  state.refreshing = false;
  renderAll();
}
function renderAll() {
  const s = state.snapshot,
    c = s.counts || {},
    git = s.git || {},
    github = s.github || {};
  const pending = s.posts.filter((p) =>
    ['IMPORT', 'UPDATE', 'ERROR'].includes(p.action),
  );
  const value = (v) => (s.offline ? '–' : Number(v || 0));
  $('#cards').innerHTML =
    card('file', 'Velog 전체', value(s.total)) +
    card('check', '로컬 게시글', value(s.published)) +
    card(
      'sync',
      '새 글 · 수정',
      value(pending.filter((p) => p.action !== 'ERROR').length),
    ) +
    card('hidden', '숨긴 글', value(c['GitHub에서 숨김']));
  $('#pending').innerHTML =
    pending
      .slice(0, 5)
      .map(
        (p) =>
          `<button class="row" data-detail="${p.id}"><span class="badge ${p.action.toLowerCase()}">${{ IMPORT: '신규', UPDATE: '수정', ERROR: '오류' }[p.action]}</span><b>${escapeHtml(p.title)}</b></button>`,
      )
      .join('') ||
    `<p>${s.offline ? '목록을 확인할 수 없습니다.' : '로컬에 반영할 새 글이나 수정 사항이 없습니다.'}</p>`;
  $('#connections').innerHTML = [
    ['Velog', s.inventory_complete ? '연결됨' : '확인 필요'],
    [
      'RSS 보조 피드',
      s.offline ? '미확인' : s.rss_count == null ? '사용 불가' : '연결됨',
    ],
    ['Git', git.label || '미확인'],
  ]
    .map(([a, b]) => `<div>${a} <b>${escapeHtml(b)}</b></div>`)
    .join('');
  $('#initial-note').textContent = s.offline
    ? 'Velog 연결을 확인하세요.'
    : `로컬 기준 새 글 ${value(c['새로 등록 예정'])}개, 수정 ${value(c['수정 예정'])}개 · 이 단계는 로컬에만 저장합니다.`;
  deployment(github);
  renderGit(git);
  renderPosts();
  $$('[data-task]').forEach((x) => (x.disabled = taskDisabled(x, state.busy)));

  if (location.hash === '#local' && pageName() === 'sync')
    $('#local').scrollIntoView({ block: 'nearest' });
}
function renderGit(git) {
  const changes = Array.isArray(git.changes) ? git.changes : [],
    unrelated = Array.isArray(git.unrelated_changes)
      ? git.unrelated_changes
      : [];
  const suffix = changes.length
    ? ` 로컬 파일 변경 ${changes.length}개${unrelated.length ? `, 자동 반영 제외 ${unrelated.length}개` : ''}.`
    : '';
  $('#git-summary').textContent =
    `${git.label || 'GitHub 상태를 확인할 수 없음'} — ${git.message || '네트워크와 저장소 설정을 확인해 주세요.'}${suffix}`;
  $('#git-changes').textContent = changes.length
    ? changes.join('\n')
    : '변경 사항 없음';
  const save = $('#local [data-task="sync"]');
  const publish = $('#publish-button');
  const counts = state.snapshot.counts || {};
  const pending = (counts['새로 등록 예정'] || 0) + (counts['수정 예정'] || 0);
  save.classList.toggle('primary', pending > 0 && !git.can_pull);
  save.textContent = pending ? '이 Mac에 ' + pending + '개 저장' : '로컬에 저장';
  $('#local [data-task="dry-run"]').textContent = '미리보기만';
  const pull = $('#pull-button');
  pull.textContent = git.can_pull ? '최신 상태 가져오기' : '최신 상태 다시 확인';
  pull.classList.toggle('primary', Boolean(git.can_pull));
  if (git.fetch_ok && git.branch === 'main' && git.relation === 'current') {
    $('#git-summary').textContent = 'GitHub와 같은 버전입니다. 가져올 변경이 없습니다.' + suffix;
  } else if (git.relation === 'behind' && git.dirty) {
    $('#git-summary').textContent = 'GitHub에 새 커밋이 있습니다. 먼저 Mac의 변경 파일을 검토해 주세요.';
  } else if (!git.fetch_ok) {
    $('#git-summary').textContent = '저장소 상태를 확인하지 못했습니다. 다시 확인해 주세요.';
  }
  if (!state.snapshot.offline && !pending && !counts['오류']) {
    $('#initial-note').textContent = 'Velog에서 새로 가져올 글이나 수정된 글이 없습니다.';
  }
  publish.classList.toggle('primary', Boolean(git.can_publish));
  publish.textContent = '검사 후 공개 배포';
  publish.parentElement.querySelector('p').textContent = git.can_publish
    ? '변경 파일을 확인하고 게시하세요. 검사 후 main에 올리면 자동 배포가 시작됩니다.'
    : git.relation === 'behind' ? '먼저 1단계에서 최신 상태를 가져오세요.'
    : git.relation !== 'current' || !git.fetch_ok || unrelated.length || git.branch !== 'main'
      ? '저장소 상태와 변경 파일을 확인하세요.'
      : pending ? '2단계에서 이 Mac에 저장하면 게시 버튼이 활성화됩니다. 미리보기는 파일을 저장하지 않습니다.'
        : '게시할 로컬 변경 사항이 없습니다.';
  $('#local').dataset.relation = git.relation || 'unavailable';
  $('#publish-button').disabled = !git.can_publish;
}
function renderPosts() {
  const posts = Array.isArray(state.snapshot.posts) ? state.snapshot.posts : [],
    statuses = [...new Set(posts.map((p) => p.status))],
    series = [...new Set(posts.map((p) => p.series).filter(Boolean))].sort();
  $('#status-filter').innerHTML =
    '<option value="">상태 전체</option>' +
    statuses.map((x) => `<option>${escapeHtml(x)}</option>`).join('') +
    (posts.some((p) => p.attention) ? '<option>확인 필요</option>' : '');
  $('#series-filter').innerHTML =
    '<option value="">시리즈 전체</option>' +
    series.map((x) => `<option>${escapeHtml(x)}</option>`).join('');
  filterPosts();
}
function filterPosts() {
  if (!state.snapshot) return;
  const query = $('#search').value.trim().toLowerCase(),
    status = $('#status-filter').value,
    series = $('#series-filter').value;
  const posts = (state.snapshot.posts || []).filter(
    (p) =>
      (!query ||
        String(p.title || '')
          .toLowerCase()
          .includes(query)) &&
      (!status ||
        (status === '확인 필요' ? p.attention : p.status === status)) &&
      (!series || p.series === series),
  );
  $('#post-rows').innerHTML = posts
    .map(
      (p) =>
        `<tr data-id="${p.id}" data-action="${p.action}"><td><input class="post-check" type="checkbox" ${state.selected.has(p.id) ? 'checked' : ''}></td><td>${p.number}</td><td><span class="badge ${String(p.action || 'error').toLowerCase()}">${escapeHtml(p.status)}</span></td><td><button class="title-button" data-detail="${p.id}">${escapeHtml(p.title)}</button></td><td>${escapeHtml(p.series || '없음')}<span class="subtext">${escapeHtml((p.categories || []).join(' / ') || '카테고리 없음')}</span></td><td>${String(p.published_at || '').slice(0, 10)}</td><td>${Number(p.image_count || 0)}개</td><td>${p.attention ? '<span class="warn">확인 필요</span>' : '없음'}</td><td><button data-detail="${p.id}">상세 보기</button></td></tr>`,
    )
    .join('');
  if (!posts.length)
    $('#post-rows').innerHTML =
      '<tr><td colspan="9">표시할 게시물이 없습니다.</td></tr>';
  bindRows();
  updateBulk();
}
function bindRows() {
  $$('.post-check').forEach(
    (box) =>
      (box.onchange = () => {
        const id = box.closest('tr').dataset.id;
        box.checked ? state.selected.add(id) : state.selected.delete(id);
        updateBulk();
      }),
  );
  $$('[data-detail]').forEach(
    (button) => (button.onclick = () => showDetail(button.dataset.detail)),
  );
}
function updateBulk() {
  const selected = state.snapshot
    ? state.snapshot.posts.filter((p) => state.selected.has(p.id))
    : [];
  $('.bulk').classList.toggle('hidden', !selected.length);
  $('#selected-count').textContent = selected.length;
  const boxes = $$('.post-check');
  $('#select-all').checked = boxes.length > 0 && boxes.every((x) => x.checked);
  $('#select-all').indeterminate =
    !$('#select-all').checked && boxes.some((x) => x.checked);
  const actions = selected.map((p) => p.action);
  $('#exclude-selected').disabled =
    !selected.length || actions.some((x) => x !== 'IMPORT');
  $('#unexclude-selected').disabled =
    !selected.length || actions.some((x) => x !== 'EXCLUDED');
  $('#hide-selected').disabled =
    !selected.length ||
    actions.some((x) => !['UNCHANGED', 'UPDATE'].includes(x));
  $('#unhide-selected').disabled =
    !selected.length || actions.some((x) => x !== 'HIDDEN');
}
function thumbnailDetail(p) {
  const preview = p.thumbnail_preview_url
    ? `<img class="thumbnail-preview" src="${escapeHtml(p.thumbnail_preview_url)}" alt="${escapeHtml(p.title)}">`
    : '<p class="thumbnail-empty">미리보기 이미지가 없습니다.</p>';
  let source = '없음',
    note = '',
    controls = '';
  if (p.thumbnail_source === 'velog') {
    source = 'Velog에서 설정한 미리보기 이미지';
    note = '<p class="info-inline">Velog 미리보기가 항상 우선 사용됩니다.</p>';
    if (p.thumbnail_override_exists)
      note +=
        '<p class="subtext">저장된 GitHub 직접 지정 이미지는 현재 비활성 상태이며, Velog 이미지가 제거되면 다시 사용됩니다.</p><button class="danger" data-thumbnail-remove>비활성 직접 지정 이미지 제거</button>';
  } else {
    source =
      p.thumbnail_source === 'override'
        ? 'GitHub 블로그에서 직접 지정한 이미지'
        : '없음';
    controls = `<label class="thumbnail-upload">${p.thumbnail_source === 'override' ? '이미지 변경' : '이미지 직접 지정'}<input id="thumbnail-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"></label>${p.thumbnail_override_exists ? '<button class="danger" data-thumbnail-remove>직접 지정한 이미지 제거</button>' : ''}`;
  }
  return `<section class="thumbnail-panel"><h3>미리보기 이미지</h3>${preview}<dl><dt>출처</dt><dd>${source}</dd><dt>Velog 원본 URL</dt><dd>${p.velog_thumbnail_url ? escapeHtml(p.velog_thumbnail_url) : '없음'}</dd><dt>로컬 배포 경로</dt><dd>${escapeHtml(p.thumbnail_path || '동기화 후 생성 / 없음')}</dd><dt>GitHub 직접 지정 파일</dt><dd>${p.thumbnail_override_exists ? '있음' : '없음'}</dd></dl>${note}${controls}</section>`;
}
async function uploadThumbnail(id, file) {
  const form = new FormData();
  form.append('thumbnail', file);
  try {
    const data = await api(`/api/posts/${id}/thumbnail-override`, {
      method: 'POST',
      body: form,
    });
    showNotice(data.message);
    $('#detail-dialog').close();
    await loadStatus(true);
    showDetail(id);
  } catch (error) {
    showNotice(error.message, true);
  }
}
async function removeThumbnail(id) {
  if (
    !(await ask(
      '직접 지정한 이미지 제거',
      '저장된 GitHub 블로그 전용 미리보기 이미지를 제거하시겠습니까?',
      '이미지 제거',
    ))
  )
    return;
  try {
    const data = await api(`/api/posts/${id}/thumbnail-override`, {
      method: 'DELETE',
      body: JSON.stringify({ confirmed: true }),
    });
    showNotice(data.message);
    $('#detail-dialog').close();
    await loadStatus(true);
    showDetail(id);
  } catch (error) {
    showNotice(error.message, true);
  }
}
function showDetail(id) {
  const p = (state.snapshot.posts || []).find((x) => x.id === id);
  if (!p) return;
  let action = '';
  if (p.action === 'IMPORT')
    action =
      '<button data-detail-action="exclude">GitHub에 가져오지 않기</button>';
  if (p.action === 'EXCLUDED')
    action = '<button data-detail-action="unexclude">제외 해제</button>';
  if (['UNCHANGED', 'UPDATE'].includes(p.action))
    action =
      '<button class="danger" data-detail-action="hide">사이트에서 숨기기</button>';
  if (p.action === 'HIDDEN')
    action = '<button data-detail-action="unhide">숨김 해제</button>';
  $('#detail-content').innerHTML =
    `<h2>${escapeHtml(p.title)}</h2><p><span class="badge ${p.action.toLowerCase()}">${escapeHtml(p.status)}</span></p><dl><dt>UUID</dt><dd>${p.id}</dd><dt>Velog slug</dt><dd>${escapeHtml(p.slug)}</dd><dt>Velog 주소</dt><dd>${escapeHtml(p.source_url)}</dd><dt>시리즈</dt><dd>${escapeHtml(p.series || '없음')}</dd><dt>GitHub 카테고리</dt><dd>${escapeHtml((p.categories || []).join(' / ') || '없음')}</dd><dt>게시일</dt><dd>${escapeHtml(p.published_at)}</dd><dt>수정일</dt><dd>${escapeHtml(p.updated_at)}</dd><dt>본문 이미지 + 미리보기 이미지</dt><dd>${Number(p.image_count || 0)}개</dd><dt>예정 Markdown 경로</dt><dd>${escapeHtml(p.post_path || '없음')}</dd><dt>동기화 결과</dt><dd>${escapeHtml(p.status)}</dd></dl>${thumbnailDetail(p)}${(p.warnings || []).map((x) => `<p class="warn">${escapeHtml(x)}</p>`).join('')}<p><a class="button-link" href="${escapeHtml(p.source_url)}" target="_blank" rel="noopener">Velog에서 보기</a>${p.github_url ? `<a class="button-link" href="${escapeHtml(p.github_url)}" target="_blank" rel="noopener">GitHub 글 보기</a>` : ''}${action}</p>`;
  const actionButton = $('[data-detail-action]');
  if (actionButton)
    actionButton.onclick = async () => {
      $('#detail-dialog').close();
      state.selected = new Set([id]);
      await bulk(actionButton.dataset.detailAction);
    };
  const file = $('#thumbnail-file');
  if (file)
    file.onchange = () => {
      if (file.files && file.files[0]) uploadThumbnail(id, file.files[0]);
    };
  const remove = $('[data-thumbnail-remove]');
  if (remove) remove.onclick = () => removeThumbnail(id);
  $('#detail-dialog').showModal();
}
function ask(title, message, button = '계속') {
  return new Promise((resolve) => {
    $('#confirm-title').textContent = title;
    $('#confirm-message').innerHTML = message;
    $('#confirm-ok').textContent = button;
    const dialog = $('#confirm-dialog');
    dialog.oncancel = () => resolve(false);
    dialog.showModal();
    $('#confirm-cancel').onclick = () => {
      dialog.close();
      resolve(false);
    };
    $('#confirm-ok').onclick = () => {
      dialog.close();
      resolve(true);
    };
  });
}
async function mutate(kind, confirmed = false) {
  const posts = [...state.selected];
  if (!posts.length) return;
  try {
    const data = await api(`/api/posts/${kind}`, {
      method: 'POST',
      body: JSON.stringify({ posts, confirmed }),
    });
    showNotice(data.message);
    state.selected.clear();
    await loadStatus(true);
  } catch (error) {
    showNotice(error.message, true);
  }
}
async function bulk(kind) {
  const count = state.selected.size;
  if (kind === 'exclude') {
    if (
      !(await ask(
        '선택한 글 가져오지 않기',
        `선택한 ${count}개 글을 GitHub 가져오기 대상에서 제외하시겠습니까?`,
        '가져오지 않기',
      ))
    )
      return;
    return mutate(kind, true);
  }
  if (kind === 'hide') {
    if (
      !(await ask(
        '사이트에서 숨기기',
        'GitHub Pages 게시물과 공개 이미지 artifact에서 내립니다.<br>Velog 원문과 Git history에서 완전히 삭제하는 기능은 아닙니다.',
        '사이트에서 숨기기',
      ))
    )
      return;
    return mutate(kind, true);
  }
  return mutate(kind);
}
async function startTask(kind) {
  let confirmed = false;
  if (kind === 'sync') {
    if (!state.snapshot) return;
    const c = (state.snapshot.counts || {})['새로 등록 예정'] || 0,
      mb = (Number(state.snapshot.image_bytes || 0) / 1048576).toFixed(1);
    confirmed = await ask(
      '이 Mac에 저장하기',
      `새 글 ${c}개와 수정한 글 ${state.snapshot.counts['수정 예정'] || 0}개를 이 Mac에 저장합니다. 아직 배포하지 않습니다.<br>이미지도 함께 저장되며 약 ${mb}MB가 추가될 수 있습니다.<br><br>계속하시겠습니까?`,
      '이 Mac에 저장',
    );
    if (!confirmed) return;
  }
  if (kind === 'pull') {
    if (!state.snapshot?.git?.can_pull) {
      await loadStatus(true);
      showNotice($('#git-summary').textContent, !state.snapshot?.git?.fetch_ok);
      return;
    }
    confirmed = await ask(
      '최신 상태 가져오기',
      '작업 폴더가 깨끗하고 origin/main이 앞선 경우에만 fast-forward합니다.<br>자동 merge, stash, reset은 실행하지 않습니다.',
      '최신 상태 가져오기',
    );
    if (!confirmed) return;
  }
  if (kind === 'publish') {
    confirmed = await ask(
      'GitHub에 반영하기',
      '관리 대상 변경만 전체 검사 후 commit하고 일반 push합니다.<br>다른 파일은 자동으로 포함하지 않습니다.',
      '검사 후 반영',
    );
    if (!confirmed) return;
  }
  if (kind === 'remote-sync') {
    confirmed = await ask(
      'GitHub Actions에서 지금 동기화',
      'GitHub에서 Velog 변경을 확인하고 변경이 있으면 배포합니다. 로컬에만 저장한 파일은 포함되지 않습니다.',
      '원격 동기화 시작',
    );
    if (!confirmed) return;
  }
  try {
    await api(`/api/tasks/${kind}`, {
      method: 'POST',
      body: JSON.stringify({ confirmed }),
    });
    state.busy = true;
    $('#task-panel').classList.remove('hidden');
    $('#task-panel').scrollIntoView({ block: 'center' });
    pollTask();
  } catch (error) {
    showNotice(error.message, true);
  }
}
function taskDisabled(button, busy) {
  const github = (state.snapshot && state.snapshot.github) || {};
  const git = (state.snapshot && state.snapshot.git) || {};
  if (busy) return true;
  if (button.dataset.task === 'sync')
    return (
      !git.fetch_ok ||
      git.branch !== 'main' ||
      !['current', 'ahead'].includes(git.relation)
    );
  if (button.hasAttribute('data-remote')) return !github.available;
  if (button.dataset.task === 'pull') return state.refreshing || !state.snapshot;
  if (button.dataset.task === 'publish') return !git.can_publish;
  return false;
}
async function pollTask() {
  clearTimeout(state.taskTimer);
  try {
    const response = await api('/api/tasks/current'),
      task = response.data;
    const finished = state.busy && !response.busy;
    state.busy = response.busy;
    if (finished && ['dashboard', 'posts', 'sync'].includes(pageName()))
      await loadStatus(true);
    if (task) {
      $('#task-panel').classList.remove('hidden');
      $('#task-title').textContent = task.title;
      $('#task-stage').textContent = task.ok && task.name.startsWith('GitHub Actions')
        ? '요청 접수 완료 · 실제 성공 여부는 Actions 실행 결과에서 확인하세요.'
        : task.stage;
      $('#task-summary').textContent = task.summary || '';
      $('#task-output').textContent = task.output || '';
    }
    $$('[data-task]').forEach(
      (x) => (x.disabled = taskDisabled(x, response.busy)),
    );
    if (response.busy) state.taskTimer = setTimeout(pollTask, 900);
    else loadHistory();
  } catch (error) {
    showNotice(error.message, true);
  }
}
async function loadConfig() {
  try {
    const c = (await api('/api/config')).data;
    $('#settings-form button[type=submit]').disabled = false;
    $('#username').textContent = `@${c.username}`;
    $('#import-after').value = c.import_after;
    $('#excluded-ids').textContent =
      (c.exclude_post_ids || []).join('\n') || '없음';
    $('#hidden-ids').textContent =
      (c.hidden_post_ids || []).join('\n') || '없음';
    $('#mapping-rows').innerHTML = '';
    Object.entries(c.series_category_map || {}).forEach(([s, v]) =>
      addMapping(s, v[0] || '', v[1] || ''),
    );
  } catch (error) {
    showNotice(error.message, true);
  }
}
function addMapping(series = '', first = '', second = '') {
  const row = document.createElement('div');
  row.className = 'mapping-row';
  row.innerHTML = `<input class="map-series" placeholder="Velog 시리즈" value="${escapeHtml(series)}"><input class="map-first" placeholder="상위 또는 단일 카테고리" value="${escapeHtml(first)}"><input class="map-second" placeholder="두 번째 카테고리(선택)" value="${escapeHtml(second)}"><button type="button">삭제</button>`;
  row.querySelector('button').onclick = () => row.remove();
  $('#mapping-rows').append(row);
}
async function saveSettings(event) {
  event.preventDefault();
  const mapping = {};
  $$('.mapping-row').forEach((row) => {
    const s = row.querySelector('.map-series').value.trim(),
      values = [
        row.querySelector('.map-first').value.trim(),
        row.querySelector('.map-second').value.trim(),
      ].filter(Boolean);
    if (s) mapping[s] = values;
  });
  try {
    const data = await api('/api/settings', {
      method: 'POST',
      body: JSON.stringify({
        import_after: $('#import-after').value,
        series_category_map: mapping,
      }),
    });
    showNotice(data.message);
    await loadConfig();
  } catch (error) {
    showNotice(error.message, true);
  }
}
async function loadHistory() {
  try {
    const values = (await api('/api/tasks/history')).data;
    $('#history-list').innerHTML = values.length
      ? values
          .map(
            (x) =>
              `<article class="panel history-item"><h2>${escapeHtml(x.title)}</h2><p>${escapeHtml(x.summary)}</p><span class="subtext">${escapeHtml(x.started_at)} · ${escapeHtml(x.state)}</span><details><summary>자세한 로그 보기</summary><pre>${escapeHtml(x.output)}</pre></details></article>`,
          )
          .join('')
      : '<article class="panel"><p>아직 실행한 작업이 없습니다.</p></article>';
  } catch (error) {
    showNotice(error.message, true);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  $$('[data-icon]').forEach((x) => (x.innerHTML = icon(x.dataset.icon)));
  if (location.pathname === '/about') return;
  $('#' + pageName()).classList.remove('hidden');
  $$('[data-refresh]').forEach((x) => (x.onclick = () => loadStatus(true)));
  ['search', 'status-filter', 'series-filter'].forEach(
    (id) => ($(`#${id}`).oninput = filterPosts),
  );
  $('#select-all').onchange = (e) => {
    $$('.post-check').forEach((box) => {
      box.checked = e.target.checked;
      const id = box.closest('tr').dataset.id;
      box.checked ? state.selected.add(id) : state.selected.delete(id);
    });
    updateBulk();
  };
  $('#exclude-selected').onclick = () => bulk('exclude');
  $('#unexclude-selected').onclick = () => bulk('unexclude');
  $('#hide-selected').onclick = () => bulk('hide');
  $('#unhide-selected').onclick = () => bulk('unhide');
  $$('[data-task]').forEach(
    (x) => (x.onclick = () => startTask(x.dataset.task)),
  );
  $('#detail-dialog .close').onclick = () => $('#detail-dialog').close();
  $('#add-mapping').onclick = () => addMapping();
  $('#settings-form').onsubmit = saveSettings;
  if (pageName() === 'settings') loadConfig();
  if (['dashboard', 'posts', 'sync'].includes(pageName())) loadStatus();
  else $('#loading').classList.add('hidden');
  pollTask();
});
