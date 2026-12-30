"""Only these two files are writable. Credentials stay in the gh process."""

import base64
import json
import shutil
import subprocess
from urllib.parse import urlencode

FILES = {
    "profile": ("HeyyJunn/HeyyJunn", "README.md", "docs: update profile README"),
    "blog": (
        "HeyyJunn/heyyjunn.github.io",
        "_tabs/about.md",
        "docs: sync about page with GitHub profile",
    ),
}


class Problem(Exception):
    pass


def api(path, method="GET", payload=None, raw=False):
    gh = shutil.which("gh")
    if not gh:
        raise Problem("GitHub CLI를 설치하고 gh auth login을 실행하세요.")
    cmd = [gh, "api", "--hostname", "github.com", "--method", method, path]
    if payload is not None:
        cmd += ["--input", "-"]
    try:
        result = subprocess.run(
            cmd,
            input=json.dumps(payload) if payload is not None else None,
            text=True,
            capture_output=True,
            check=False,
            timeout=30,
        )
    except (OSError, subprocess.TimeoutExpired):
        raise Problem(
            "GitHub 응답 지연 · 새로고침으로 반영 여부를 먼저 확인하세요."
        ) from None
    if result.returncode:
        reason = (result.stderr + result.stdout).lower()
        for keys, message in [
            (
                ("rate limit", "429"),
                "GitHub API 요청 한도에 도달했습니다. 잠시 후 다시 확인하세요.",
            ),
            (
                ("401", "auth login", "bad credentials"),
                "GitHub 로그인이 만료됐습니다. gh auth login으로 다시 연결하세요.",
            ),
            (
                ("409", "422"),
                "파일 버전이 변경되었거나 요청이 거부됐습니다. 다시 비교하세요.",
            ),
            (
                ("403", "404"),
                "저장소 접근 권한, 파일 경로, 브랜치 보호 규칙을 확인하세요.",
            ),
        ]:
            if any(key in reason for key in keys):
                raise Problem(message)
        raise Problem(
            "GitHub 요청에 실패했습니다. 연결 상태를 확인하고 다시 비교하세요."
        )
    return result.stdout if raw else json.loads(result.stdout)


def read(key):
    repo, path, message = FILES[key]
    root = "repos/" + repo
    meta = api(root)
    branch = meta["default_branch"]
    commit = api(
        root + "/commits?" + urlencode({"sha": branch, "path": path, "per_page": 1})
    )[0]
    file = api(root + "/contents/" + path + "?ref=" + commit["sha"])
    return {
        "repo": repo,
        "path": path,
        "branch": branch,
        "message": message,
        "sha": file["sha"],
        "write": meta.get("permissions", {}).get("push", False),
        "content": base64.b64decode(file["content"]).decode("utf-8"),
        "date": commit["commit"]["committer"]["date"],
        "commit": commit["sha"],
        "title": commit["commit"]["message"].split("\n")[0],
        "url": commit["html_url"],
    }


def put(key, file, text, message):
    repo, path, _ = FILES[key]
    result = api(
        f"repos/{repo}/contents/{path}",
        "PUT",
        {
            "sha": file["sha"],
            "branch": file["branch"],
            "message": message,
            "content": base64.b64encode(text.encode()).decode(),
        },
    )
    return result["commit"]["sha"]


def markdown(text):
    return api(
        "markdown",
        "POST",
        {"text": text, "mode": "gfm", "context": FILES["profile"][0]},
        True,
    )


def deployment(sha):
    repo = FILES["blog"][0]
    runs = api(
        f"repos/{repo}/actions/workflows/pages-deploy.yml/runs?event=push&head_sha={sha}"
    )["workflow_runs"]
    if not runs:
        return {"state": "배포 대기 중"}
    run = runs[0]
    state = "배포 진행 중"
    if run["status"] == "completed":
        jobs = api(f"repos/{repo}/actions/runs/{run['id']}/jobs")["jobs"]
        ok = any(j["name"] == "deploy" and j["conclusion"] == "success" for j in jobs)
        state = "배포 완료" if ok and run["conclusion"] == "success" else "배포 실패"
    return {"state": state, "url": run["html_url"]}
