"""Profile and About editor. Only the confirmed publish route performs writes."""

import json
import os
import re
import secrets
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path

from flask import Blueprint, jsonify, render_template, request

from . import github
from .github import FILES, Problem
from .rendering import blog_body, build, remove_profile_style, split_blog, validate


def now():
    return datetime.now(UTC).isoformat(timespec="seconds")


def snapshot(records=()):
    with ThreadPoolExecutor(max_workers=2) as pool:
        files = dict(zip(FILES, pool.map(github.read, FILES)))
    blog = files["blog"]
    blog["front"], blog["body"] = split_blog(blog["content"])
    files["profile"]["body"] = files["profile"]["content"]
    blog["raw"] = blog["body"]
    blog["body"] = remove_profile_style(blog["raw"])
    # Compare logical Markdown, including after an external README edit.
    for original in [files["profile"]["body"], *(r["text"] for r in records)]:
        if blog["raw"] == blog_body(original, files["profile"]["branch"]):
            blog["body"] = original
            break
    return files


def revisions(files):
    return {key: [file["branch"], file["sha"]] for key, file in files.items()}


def publish(files, text, messages):
    results = {}
    for key, file in files.items():
        desired = (
            text if key == "profile" else blog_body(text, files["profile"]["branch"])
        )
        if file.get("raw", file["body"]) == desired:
            results[key] = {"state": "변경 없음"}
            continue
        try:
            if not file["write"]:
                raise Problem("이 저장소에 쓰기 권한이 없습니다.")
            message = str(messages.get(key) or "").strip() or FILES[key][2]
            commit = github.put(key, file, file.get("front", "") + desired, message)
            results[key] = {"state": "커밋 완료", "commit": commit}
        except Problem as exc:
            results[key] = {"state": "실패", "error": str(exc)}
    return results


def create_blueprint(service, tasks, storage=None):
    bp = Blueprint("about", __name__)
    path = storage or Path.home() / ".local/share/githubio/about-history.json"
    lock = threading.Lock()
    plans = {}

    def history():
        return json.loads(path.read_text()) if path.exists() else []

    @bp.after_request
    def protect(response):
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src https:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
        )
        return response

    @bp.errorhandler(Problem)
    def failure(exc):
        return jsonify(ok=False, message=str(exc)), 400

    @bp.before_request
    def guard():
        if request.method == "POST" and (
            not request.is_json or request.headers.get("X-About") != "editor"
        ):
            return jsonify(ok=False, message="관리 화면에서 요청하세요."), 403

    @bp.get("/about")
    def editor():
        return render_template("index.html")

    @bp.get("/api/about")
    def read():
        records = history()
        return jsonify(ok=True, data={"files": snapshot(records), "history": records})

    @bp.get("/api/about/deployment/<sha>")
    def deployment(sha):
        if not re.fullmatch("[a-f0-9]{40}", sha):
            raise Problem("잘못된 커밋입니다.")
        return jsonify(ok=True, data=github.deployment(sha))

    @bp.post("/api/about/render")
    def render():
        data = request.get_json()
        text = data["text"]
        if data["target"] == "profile":
            return jsonify(ok=True, data=github.markdown(text))
        validate(text)
        front, _ = split_blog(github.read("blog")["content"])
        return jsonify(
            ok=True,
            data=build(
                service, front + blog_body(text, github.read("profile")["branch"])
            ),
        )

    @bp.post("/api/about/prepare")
    def prepare():
        text = request.get_json()["text"]
        validate(text)
        files = snapshot(history())
        projected = blog_body(text, files["profile"]["branch"])
        if files["blog"]["raw"] != projected:
            build(service, files["blog"]["front"] + projected)
        token = secrets.token_urlsafe()
        with lock:
            for key in list(plans):
                if plans[key][0] < time.monotonic() or len(plans) >= 8:
                    del plans[key]
            plans[token] = (time.monotonic() + 600, revisions(files), text)
        return jsonify(
            ok=True, data={"files": files, "token": token, "projected": projected}
        )

    @bp.post("/api/about/publish")
    def sync():
        data = request.get_json()
        if tasks.busy or not lock.acquire(blocking=False):
            return jsonify(ok=False, message="다른 작업이 진행 중입니다."), 409
        try:
            plan = plans.pop(data.get("token"), None)
            if (
                not plan
                or plan[0] < time.monotonic()
                or data.get("confirmed") is not True
            ):
                raise Problem("변경 사항을 다시 검토하고 확인하세요.")
            _, expected, text = plan
            if not text.strip() and data.get("empty") is not True:
                raise Problem("빈 문서로 교체하려면 추가 확인이 필요합니다.")
            files = snapshot(history())
            if revisions(files) != expected:
                return jsonify(
                    ok=False,
                    message="확인 중 원격 파일이 변경됐습니다. 다시 비교하세요.",
                ), 409
            records = history()
            path.parent.mkdir(parents=True, exist_ok=True)
            temp = path.with_suffix(".tmp")
            results = publish(files, text, data.get("messages", {}))
            record = {
                "date": now(),
                "results": results,
                "text": text,
                "previous": {k: f["body"] for k, f in files.items()},
                "complete": all("error" not in v for v in results.values()),
            }
            records.insert(0, record)
            with open(temp, "w", encoding="utf-8") as file:
                os.chmod(temp, 0o600)
                json.dump(records[:20], file, ensure_ascii=False)
            temp.replace(path)
            return jsonify(ok=True, data=record)
        finally:
            lock.release()

    return bp
