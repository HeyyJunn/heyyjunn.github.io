import base64
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from flask import Flask

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from blog_admin.about import create_blueprint, github
from blog_admin.about.rendering import RenderCheck, blog_body, split_blog, validate

real_put = github.put
FRONT = "---\r\n# comment\r\nicon: fas fa-info-circle\r\norder: 3\r\n---\r\n"
TEXT = '<!-- original -->\n한글  \n\n<div align="left">Hello</div>\n'


class AboutTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "history.json"
        self.content = {"blog": FRONT + "\n", "profile": "old"}
        self.sha = {"profile": "p0", "blog": "b0"}
        self.writes = []
        self.rejected = set()

        def fake_read(key):
            return {
                "sha": self.sha[key],
                "branch": "main",
                "content": self.content[key],
                "write": True,
            }

        def fake_put(key, file, text, message):
            if key in self.rejected:
                raise github.Problem("denied")
            self.assertEqual(file["sha"], self.sha[key])
            self.writes.append((key, message))
            self.content[key] = text
            self.sha[key] += "1"
            return self.sha[key]

        for name, fn in [
            ("github.read", fake_read),
            ("github.put", fake_put),
            ("build", lambda *args: ""),
        ]:
            mock = patch("blog_admin.about." + name, fn)
            mock.start()
            self.addCleanup(mock.stop)
        app = Flask(__name__)
        app.testing = True
        app.register_blueprint(
            create_blueprint(None, type("Tasks", (), {"busy": False}), self.path)
        )
        self.client = app.test_client()

    def post(self, action, **kw):
        return self.client.post(
            "/api/about/" + action, json=kw, headers={"X-About": "editor"}
        )

    def plan(self, text=TEXT):
        return self.post("prepare", text=text).json["data"]["token"]

    def publish(self, **kwargs):
        return self.post("publish", token=self.plan(), confirmed=True, **kwargs).json[
            "data"
        ]

    def test_load_read_only_preserve_front(self):
        data = self.client.get("/api/about").json["data"]
        self.assertEqual(data["files"]["blog"]["front"], FRONT)
        self.assertEqual(data["files"]["profile"]["body"], "old")
        self.assertEqual(self.writes, [])
        self.assertFalse(self.path.exists())

    def test_both_and_repeated_noop(self):
        result = self.publish()
        self.assertTrue(result["complete"])
        self.assertEqual(
            self.content, {"profile": TEXT, "blog": FRONT + blog_body(TEXT)}
        )
        self.assertEqual(self.writes, [(k, v[2]) for k, v in github.FILES.items()])
        self.publish()
        self.assertEqual(len(self.writes), 2)

    def test_only_blog(self):
        self.content["profile"] = TEXT
        self.publish(messages={"blog": "my message"})
        self.assertEqual(self.writes, [("blog", "my message")])

    def test_conflict_invalidates_confirmation(self):
        token = self.plan()
        self.sha["blog"] = "external"
        self.assertEqual(
            self.post("publish", token=token, confirmed=True).status_code, 409
        )
        self.assertEqual(
            self.post("publish", token=token, confirmed=True).status_code, 400
        )
        self.assertFalse(self.writes)

    def test_partial_failure_retry_and_history(self):
        for key in ("profile", "blog"):
            self.rejected = {key}
            target = TEXT + key
            data = self.post("publish", token=self.plan(target), confirmed=True).json[
                "data"
            ]
            self.assertFalse(data["complete"])
            self.assertIn("error", data["results"][key])
            self.rejected.clear()
            self.writes.clear()
            data = self.post("publish", token=self.plan(target), confirmed=True).json[
                "data"
            ]
            self.assertTrue(data["complete"])
            self.assertEqual([k for k, _ in self.writes], [key])
        self.assertEqual(len(self.client.get("/api/about").json["data"]["history"]), 4)

    def test_empty_and_unconfirmed_rejected(self):
        self.assertEqual(
            self.post("publish", token=self.plan("  "), confirmed=True).status_code, 400
        )
        self.assertEqual(self.post("publish", token=self.plan()).status_code, 400)
        self.assertEqual(
            self.client.post("/api/about/publish", json={}).status_code, 403
        )
        self.assertFalse(self.writes)

    def test_invalid_source(self):
        for text in [
            "<script>alert(1)</script>",
            "{{site.data}}",
            "{% include a %}",
            "```py\n",
            "<!--",
        ]:
            with self.assertRaises(github.Problem):
                validate(text)
        with self.assertRaises(github.Problem):
            split_blog("missing yaml")
        validate(TEXT)

    def test_projection_does_not_rewrite_profile_or_repeat(self):
        source = (
            '<img src="https://img.shields.io/badge/java-000000" height="25">\n'
            '<!-- <img src="hidden"> -->\n'
            "![badge](http://mazassumnida.wtf/api)\n[local](doc.md)\n"
            "```md\n[example](relative)\n```\n"
        )
        projected = blog_body(source)
        self.assertIn('alt="java"', projected)
        self.assertIn('<!-- <img src="hidden"> -->', projected)
        self.assertIn("https://mazassumnida.wtf/", projected)
        self.assertIn("blob/main/doc.md", projected)
        self.assertIn("[example](relative)", projected)
        self.assertEqual(blog_body(projected), projected)
        self.post("publish", token=self.plan(source), confirmed=True)
        self.assertEqual(self.content, {"profile": source, "blog": FRONT + projected})
        self.writes.clear()
        self.post("publish", token=self.plan(source), confirmed=True)
        self.assertFalse(self.writes)
        self.content["profile"] = "edited"
        loaded = self.client.get("/api/about").json["data"]
        self.assertEqual(loaded["files"]["blog"]["body"], source)

    def test_blog_github_formatting_is_scoped_and_not_copied_to_readme(self):
        source = 'one<br>\ntwo\n<a href="https://example.org/">\n  <img src="badge.png" height="25"></a>'
        output = blog_body(source)
        self.assertIn("one<br>two", output)
        self.assertIn('"><img', output)
        self.assertIn("#main-wrapper article .content", output)
        self.assertEqual(blog_body(output), output)
        self.assertEqual(blog_body(""), "")
        self.post("publish", token=self.plan(source), confirmed=True)
        self.assertEqual(self.content["profile"], source)
        self.assertEqual(self.content["blog"], FRONT + output)
        self.assertEqual(
            self.client.get("/api/about").json["data"]["files"]["blog"]["body"], source
        )
        with self.assertRaises(github.Problem):
            validate("<style>body{display:none}</style>")

    def test_rendered_unsafe_attributes(self):
        for html in ['<a href="java&#115;cript:alert(1)">', '<img onerror="alert(1)">']:
            with self.assertRaises(github.Problem):
                RenderCheck().feed(html)

    def test_deploy_not_just_commit(self):
        run = [
            {
                "id": 1,
                "status": "completed",
                "conclusion": "success",
                "html_url": "https://github.com/",
            }
        ]
        with patch.object(
            github, "api", side_effect=[{"workflow_runs": run}, {"jobs": []}]
        ):
            self.assertEqual(github.deployment("x")["state"], "배포 실패")

    def test_update_bound_to_file_branch_sha(self):
        with patch.object(
            github, "api", return_value={"commit": {"sha": "abc"}}
        ) as api:
            real_put("profile", {"branch": "master", "sha": "prev"}, TEXT, "test")
        path, method, body = api.call_args.args
        self.assertEqual(path, "repos/HeyyJunn/HeyyJunn/contents/README.md")
        self.assertEqual(
            (method, body["sha"], body["branch"]), ("PUT", "prev", "master")
        )
        self.assertEqual(base64.b64decode(body["content"]).decode(), TEXT)
