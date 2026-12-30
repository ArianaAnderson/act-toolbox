"""Checks the study server, including attempts to misuse it.

Run from the server folder: python3 -m unittest -v
Everything happens in a temporary folder. No real data is used.
"""

import base64
import json
import os
import re
import tempfile
import unittest
from pathlib import Path

from cryptography.exceptions import InvalidTag

import app as server

SITE = "https://arianaanderson.github.io"
PASSWORD = "correct horse battery staple"
RECORD = "0123456789abcdef-{}"


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.data = Path(self.folder.name) / "data"
        self.key = Path(self.folder.name) / "key" / "key.txt"
        self.app = server.create_app({"DATA_DIR": str(self.data), "KEY_FILE": str(self.key), "TESTING": True})
        self.cli = self.app.test_cli_runner()
        self.assertEqual(self.cli.invoke(args=["make-key"]).exit_code, 0)
        self.staff = self.app.test_client()

    def tearDown(self):
        self.folder.cleanup()

    # ---- Helpers ----

    def send(self, message, origin=SITE, client=None):
        """Send one message the way the website does."""
        return (client or self.app.test_client()).post("/submit", data=message if isinstance(message, (str, bytes)) else json.dumps(message),
                                                       headers={"Origin": origin} if origin else {}, content_type="text/plain;charset=utf-8")

    def record(self, number=1, code="", **details):
        given = dict({"record_id": RECORD.format(number), "participant": "P001", "visit": 1, "test": "FAS", "started": "2026-12-30T10:00:00.000Z", "status": "Complete", "score": 30}, **details)
        return self.send({"action": "record", "record": given, "access_code": code}).get_json()

    def audio(self, name="P001_V1_FAS_F_20261230_100000.wav", number=1, data=b"RIFF secret voice", kind="audio/wav", code=""):
        return self.send({"action": "recording", "record_id": RECORD.format(number), "name": name, "type": kind, "data": base64.b64encode(data).decode(), "access_code": code}).get_json()

    def sign_in(self, client=None, name="ariana", password=PASSWORD):
        return (client or self.staff).post("/", data={"name": name, "password": password}, base_url="https://localhost")

    def add_staff(self):
        result = self.cli.invoke(args=["add-staff", "ariana", "--password", PASSWORD])
        self.assertEqual(result.exit_code, 0, result.output)
        self.assertEqual(self.sign_in().status_code, 302)

    def get(self, address):
        return self.staff.get(address, base_url="https://localhost")

    def post(self, address, **fields):
        key = re.search(r'name="form_key" value="(\w+)"', self.get("/participants").text)[1]
        return self.staff.post(address, data=dict({"form_key": key}, **fields), base_url="https://localhost", follow_redirects=True)

    # ---- Receiving ----

    def test_records_are_added_and_corrected(self):
        self.assertEqual(self.record(), {"ok": True})
        self.assertEqual(self.record(score=31, words_counted="fish"), {"ok": True})
        self.add_staff()
        found = self.get("/records.json").get_json()
        self.assertEqual([item["score"] for item in found["records"]], [31])
        self.assertEqual([item["score"] for item in found["history"]], [30, 31])

    def test_bad_messages_are_refused(self):
        for message in ["", "not json", "[]", "null", '"text"', "[" * 100000, '{"action": "record", "record": {"score": NaN}}', b"\xff\xfe\x00", {"action": "read"}, {"action": "record"}, {"action": "record", "record": []}]:
            self.assertFalse(self.send(message).get_json()["ok"], str(message)[:50])
        for details in [{"record_id": "short"}, {"record_id": "../../etc/passwd-0000"}, {"record_id": RECORD.format(1) + "\n"}, {"record_id": 5},
                        {"participant": "Jane Doe"}, {"participant": "P001\n"}, {"participant": ["P001"]}, {"participant": None},
                        {"Bad Name": 1}, {"__proto__": 1}, {"note": {"nested": 1}}, {"note": ["list"]}, {"note": "x" * 20001}, {"note": "\ud800"},
                        {"field_" + str(i): 1 for i in range(130)}]:
            self.assertFalse(self.record(**details)["ok"], str(details)[:80])
        endless = json.dumps({"action": "record", "record": {"record_id": RECORD.format(1), "participant": "P001", "score": 0}}).replace(": 0}", ": 1e999}")
        self.assertFalse(self.send(endless).get_json()["ok"])
        self.add_staff()
        self.assertEqual(self.get("/records.json").get_json()["records"], [])

    def test_other_websites_are_refused(self):
        answer = self.send({"action": "check", "participant": "P001"}, origin="https://example.com")
        self.assertEqual(answer.status_code, 403)
        self.assertNotIn("Access-Control-Allow-Origin", answer.headers)
        answer = self.send({"action": "check", "participant": "P001"})
        self.assertEqual(answer.headers["Access-Control-Allow-Origin"], SITE)

    def test_one_person_cannot_change_anothers_record(self):
        self.record()
        self.assertFalse(self.record(participant="P002", score=0)["ok"])
        self.assertFalse(self.audio(name="P002_V1_FAS_F_20261230_100000.wav")["ok"])

    # ---- Study list and codes ----

    def test_codes(self):
        self.add_staff()
        self.assertIn("Saved.", self.post("/participants", people="P001, plum-river-81\n007").text)
        self.assertFalse(self.record()["ok"])
        self.assertFalse(self.record(code="wrong")["ok"])
        self.assertTrue(self.record(code="plum-river-81")["ok"])
        self.assertTrue(self.record(2, participant="007")["ok"])
        unlisted, wrong = self.record(3, participant="P009"), self.record(3, code="no")
        self.assertEqual(unlisted, wrong)  # neither answer says which IDs exist
        self.assertNotIn("plum-river-81", self.get("/records.json").text + self.get("/activity").text)
        for bad in ["P001, short", "Jane Doe", "P001\nP001"]:
            self.assertIn("Not saved", self.post("/participants", people=bad).text)

    def test_guessing_codes_is_stopped(self):
        self.add_staff()
        self.post("/participants", people="P001, plum-river-81")
        answers = [self.send({"action": "check", "participant": "P001", "access_code": str(i)}).status_code for i in range(25)]
        self.assertEqual(answers.count(429), 5)

    def test_flooding_is_stopped(self):
        answers = [self.send("{}").status_code for _ in range(server.SUBMIT_LIMIT[0] + 3)]
        self.assertEqual(answers.count(429), 3)

    # ---- Recordings ----

    def test_recordings(self):
        self.assertFalse(self.audio()["ok"])  # no record yet
        self.record()
        self.assertTrue(self.audio()["ok"])
        self.assertTrue(self.audio(data=b"RIFF second voice")["ok"])  # replaces the first
        self.assertEqual(len(list((self.data / "recordings").iterdir())), 1)
        for name, kind in [("../P001_V1_x.wav", "audio/wav"), ("P001_V1_x.html", "audio/wav"), ("P001_V1_x.wav\n", "audio/wav"), ("P001_V1_x.wav", "text/html"), ("P001_V1_x.wav", "audio/wav\r\nX: 1")]:
            self.assertFalse(self.audio(name=name, kind=kind)["ok"], name)
        self.add_staff()
        link = re.search(r"/recordings/\w+", self.get("/records").text)[0]
        self.assertEqual(self.get(link).data, b"RIFF second voice")
        self.assertEqual(self.get("/recordings/" + "0" * 32).status_code, 404)

    # ---- Encryption ----

    def test_nothing_readable_is_on_disk(self):
        self.record(transcript="kangaroo", participant="ZEBRA77")
        self.audio(name="ZEBRA77_V1_FAS_F_20261230_100000.wav")
        self.add_staff()
        self.post("/participants", people="ZEBRA77, plum-river-81")
        self.get("/records.csv")
        stored = b"".join(path.read_bytes() for path in self.data.rglob("*") if path.is_file())
        for secret in [b"kangaroo", b"ZEBRA77", b"secret voice", b"plum-river", b"FAS", PASSWORD.encode()]:
            self.assertNotIn(secret, stored)
        self.assertNotIn(self.key.read_bytes().strip(), stored)
        self.assertEqual(oct(self.key.stat().st_mode)[-3:], "600")
        self.assertEqual(oct((self.data / "act.db").stat().st_mode)[-3:], "600")

    def test_changed_or_moved_data_is_refused(self):
        vault = server.Vault(os.urandom(32))
        sealed = vault.seal(b"score 30", "records/a")
        self.assertEqual(vault.open(sealed, "records/a"), b"score 30")
        self.assertNotEqual(sealed, vault.seal(b"score 30", "records/a"))
        for bad, place in [(sealed[:-1] + bytes([sealed[-1] ^ 1]), "records/a"), (sealed, "records/b")]:
            with self.assertRaises(InvalidTag):
                vault.open(bad, place)

    def test_the_key_is_never_replaced(self):
        before = self.key.read_text()
        self.assertNotEqual(self.cli.invoke(args=["make-key"]).exit_code, 0)
        self.assertEqual(self.key.read_text(), before)

    # ---- Staff ----

    def test_every_staff_page_needs_sign_in(self):
        self.record()
        self.get("/")
        for rule in self.app.url_map.iter_rules():
            if rule.endpoint in ("static", "submit", "running", "sign_in"):
                continue
            address = re.sub(r"<\w+>", "x", rule.rule)
            for method in rule.methods - {"HEAD", "OPTIONS"}:
                answer = self.app.test_client().open(address, method=method, base_url="https://localhost")
                self.assertEqual((answer.status_code, answer.location), (302, "/"), address)

    def test_password_guessing_is_stopped(self):
        self.add_staff()
        guesser = self.app.test_client()
        answers = [self.sign_in(guesser, password="wrong" + str(i)).status_code for i in range(10)]
        self.assertEqual(answers, [403] * 8 + [429] * 2)
        self.assertEqual(self.sign_in(guesser).status_code, 429)
        self.assertIn("Failed sign-in", self.get("/activity").text)

    def test_unknown_names_look_the_same(self):
        self.add_staff()
        self.assertEqual(self.sign_in(self.app.test_client(), name="nobody").data, self.sign_in(self.app.test_client(), password="wrong").data)
        self.assertEqual(self.sign_in(self.app.test_client(), name="' OR 1=1 --").status_code, 403)

    def test_removed_staff_are_signed_out(self):
        self.add_staff()
        self.assertEqual(self.get("/records").status_code, 200)
        self.assertEqual(self.cli.invoke(args=["remove-staff", "ariana"]).exit_code, 0)
        self.assertEqual(self.get("/records").status_code, 302)

    def test_a_just_started_copy_accepts_a_sign_in(self):
        """gunicorn runs several copies. The first page each one opens must work."""
        self.add_staff()
        cookie = self.staff.get_cookie("act_staff").value
        settings = {"DATA_DIR": str(self.data), "KEY_FILE": str(self.key), "TESTING": True}
        fresh = server.create_app(settings).test_client()
        fresh.set_cookie("act_staff", cookie)
        self.assertEqual(fresh.get("/records", base_url="https://localhost").status_code, 200)

    def test_a_new_password_signs_out_the_old_one(self):
        self.add_staff()
        self.cli.invoke(args=["add-staff", "ariana", "--password", "another long password"])
        self.assertEqual(self.get("/records").status_code, 302)

    def test_weak_passwords_are_refused(self):
        self.assertNotEqual(self.cli.invoke(args=["add-staff", "sam", "--password", "short"]).exit_code, 0)

    def test_forms_from_other_websites_are_refused(self):
        self.add_staff()
        for address in ["/participants", "/erase", "/sign-out"]:
            self.assertEqual(self.staff.post(address, data={"people": "X"}, base_url="https://localhost").status_code, 400)

    def test_cookie_and_page_protections(self):
        self.add_staff()
        cookie = self.sign_in().headers["Set-Cookie"]
        for part in ["Secure", "HttpOnly", "SameSite=Strict"]:
            self.assertIn(part, cookie)
        headers = self.get("/records").headers
        self.assertIn("default-src 'none'", headers["Content-Security-Policy"])
        self.assertEqual(headers["Cache-Control"], "no-store")

    def test_stored_text_cannot_run(self):
        self.record(test="<script>alert(1)</script>", transcript='=HYPERLINK("http://example.com")', change=-3)
        self.add_staff()
        self.assertNotIn("<script>", self.get("/records").text)
        table = self.get("/records.csv").text
        self.assertIn("'=HYPERLINK", table)
        self.assertIn(",-3", table)  # real negative numbers are not changed

    def test_erasing_one_participant(self):
        self.record()
        self.audio()
        self.record(2, participant="P002")
        self.add_staff()
        self.assertIn("Nothing was erased", self.post("/erase", participant="P001", again="P002").text)
        self.assertIn("Erased 1 records and 1 recordings", self.post("/erase", participant="P001", again="P001").text)
        found = self.get("/records.json").get_json()
        self.assertEqual({item["participant"] for item in found["records"] + found["history"]}, {"P002"})
        self.assertEqual(list((self.data / "recordings").iterdir()), [])


if __name__ == "__main__":
    unittest.main()
