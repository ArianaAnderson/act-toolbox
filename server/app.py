"""ACT study server: receives scores and recordings and keeps them encrypted.

A study can run this on its own computer instead of using a Google Sheet. It
accepts the same messages as storage/Code.gs, so the website only needs its
address in assets/config.js. Setup steps: server/README.md

WHAT IT DOES
  - /submit receives records and recordings from the website. It never sends
    stored data back.
  - Everything about a participant is encrypted before it is written to disk
    (AES-256-GCM). The key is in a separate file.
  - Staff sign in to see, download, or erase data. Each of those is logged.

WHAT IT DOES NOT DO
  - It does not provide HTTPS. A web server in front of it must.
  - It does not make a study HIPAA compliant. The institution must approve it.
  - It cannot protect data from someone who has both the disk and the key.

SETTINGS (environment variables)
  ACT_DATA_DIR    folder for the encrypted database and recordings
  ACT_KEY_FILE    file holding the encryption key. Keep it out of ACT_DATA_DIR
  ACT_ORIGIN      address of the ACT website that may send scores
  ACT_PROXY       set to 1 if a web server on this computer passes requests on
  ACT_LOCAL_TEST  set to 1 only to try it on one computer without HTTPS
"""

import base64
import csv
import hmac
import io
import json
import math
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

import click
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from flask import Flask, Response, abort, current_app, flash, g, jsonify, redirect, render_template, request, session, url_for
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import check_password_hash, generate_password_hash

# The same limits as storage/Code.gs. fullmatch is used with every pattern.
MAX_FIELDS = 120
MAX_VALUE_LENGTH = 20_000
MAX_AUDIO_LENGTH = 25_000_000  # characters of encoded audio, about 18 MB
ID_PATTERN = re.compile(r"[A-Za-z0-9_]{1,20}")
RECORD_ID_PATTERN = re.compile(r"[A-Za-z0-9-]{16,40}")
FIELD_PATTERN = re.compile(r"[a-z][a-z0-9_]{0,50}")
FILE_PATTERN = re.compile(r"[A-Za-z0-9_]{1,120}\.(wav|webm|m4a|ogg)")
AUDIO_TYPE_PATTERN = re.compile(r"audio/[A-Za-z0-9.+-]{1,40}")
FIRST_COLUMNS = ["received", "record_id", "participant", "visit", "test", "started", "status", "score", "score_source"]

# Limits on repeated attempts: how many, in how many seconds
SUBMIT_LIMIT = (240, 60)        # messages from one address
WRONG_CODE_LIMIT = (20, 600)    # wrong IDs or codes from one address
SIGN_IN_LIMIT = (8, 900)        # wrong passwords, for one name and for one address
MIN_PASSWORD = 14
SESSION_MINUTES = 30            # staff are signed out after this long without a click

# Used when a name does not exist, so the answer takes as long as a wrong password
NO_SUCH_USER = generate_password_hash(secrets.token_hex(16))

TABLES = """
CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS history (id TEXT PRIMARY KEY, record_id TEXT NOT NULL, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS recordings (id TEXT PRIMARY KEY, record_id TEXT NOT NULL, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS staff (name TEXT PRIMARY KEY, password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (number INTEGER PRIMARY KEY, time TEXT NOT NULL, staff TEXT NOT NULL, action TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (kind TEXT NOT NULL, time REAL NOT NULL);
CREATE INDEX IF NOT EXISTS attempts_kind ON attempts (kind, time);
"""


class Refused(Exception):
    """A message that storage will not accept. The text is sent to the website."""


def now():
    """The time in UTC, as 2026-12-30T21:37:00.000Z, like the website writes it."""
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


# ---- Encryption ---------------------------------------------------------------


class Vault:
    """Encrypts and decrypts with AES-256-GCM.

    `place` says where a value belongs, such as "records/<id>". It is checked on
    opening, so a value that was changed or moved to another row is refused.
    """

    def __init__(self, key):
        self.cipher = AESGCM(key)

    def seal(self, data, place):
        """Encrypt bytes. A new random start value is used each time."""
        start = os.urandom(12)
        return start + self.cipher.encrypt(start, data, place.encode())

    def open(self, sealed, place):
        """Decrypt bytes. Raises InvalidTag if anything was changed."""
        return self.cipher.decrypt(sealed[:12], sealed[12:], place.encode())

    def seal_json(self, value, place):
        return self.seal(json.dumps(value, allow_nan=False).encode(), place)

    def open_json(self, sealed, place):
        return json.loads(self.open(sealed, place))


def read_key(path):
    """The 32-byte key from its file, or a clear error."""
    try:
        key = base64.b64decode(Path(path).read_text().strip(), validate=True)
    except FileNotFoundError:
        raise SystemExit(f"No key file at {path}. Make one with: flask --app app make-key")
    except ValueError:
        key = b""
    if len(key) != 32:
        raise SystemExit(f"{path} is not an ACT key file.")
    return key


# ---- The app --------------------------------------------------------------------


def create_app(settings=None):
    """Build the server. Tests pass their own settings."""
    app = Flask(__name__)
    local = os.environ.get("ACT_LOCAL_TEST") == "1"
    app.config.update(
        DATA_DIR=os.environ.get("ACT_DATA_DIR", "act-data"),
        KEY_FILE=os.environ.get("ACT_KEY_FILE", "act-key/key.txt"),
        ORIGIN=os.environ.get("ACT_ORIGIN", "https://arianaanderson.github.io"),
        MAX_CONTENT_LENGTH=MAX_AUDIO_LENGTH + 10_000,
        PERMANENT_SESSION_LIFETIME=timedelta(minutes=SESSION_MINUTES),
        SESSION_COOKIE_NAME="act_staff",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Strict",
        SESSION_COOKIE_SECURE=not local,
    )
    app.config.update(settings or {})
    if os.environ.get("ACT_PROXY") == "1":
        # Trust one web server in front for the visitor's address and HTTPS
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

    add_commands(app)
    # The key is read on first use, so make-key can run before one exists
    app.extensions["act"] = None
    pass_on = app.wsgi_app

    def prepare_first(environ, start_response):
        # Must come before Flask reads the sign-in cookie, which needs the key
        prepare(app)
        return pass_on(environ, start_response)
    app.wsgi_app = prepare_first

    @app.before_request
    def open_storage():
        g.vault = app.extensions["act"]

    @app.teardown_appcontext
    def close_database(_error):
        connection = g.pop("database", None)
        if connection:
            connection.close()

    @app.after_request
    def protect(response):
        """Tell browsers not to store pages or run anything from elsewhere."""
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["Cache-Control"] = "no-store"
        if not local:
            response.headers["Strict-Transport-Security"] = "max-age=31536000"
        return response

    add_submit(app)
    add_staff_pages(app)
    return app


def serve():
    """What gunicorn runs. A missing key stops it at the start, not later."""
    app = create_app()
    prepare(app)
    return app


def prepare(app):
    """Read the key and create the database, once in each process."""
    if app.extensions["act"]:
        return
    key = read_key(app.config["KEY_FILE"])
    folder = Path(app.config["DATA_DIR"])
    (folder / "recordings").mkdir(parents=True, exist_ok=True, mode=0o700)
    folder.chmod(0o700)
    connection = sqlite3.connect(folder / "act.db", timeout=30)
    connection.executescript(TABLES)
    connection.close()
    (folder / "act.db").chmod(0o600)
    vault = Vault(key)
    # Staff sign-in cookies are signed with a value made from the same key
    app.secret_key = hmac.digest(key, b"ACT staff sign-in", "sha256")
    app.extensions["act"] = vault


def database():
    """This request's connection to the database."""
    if "database" not in g:
        path = Path(flask_config("DATA_DIR")) / "act.db"
        # isolation_level None: changes are grouped by hand, in changing()
        g.database = sqlite3.connect(path, timeout=30, isolation_level=None)
        g.database.execute("PRAGMA secure_delete = ON")  # overwrite erased rows
    return g.database


def flask_config(name):
    """One setting of the running server."""
    return current_app.config[name]


@contextmanager
def changing():
    """A group of changes that all happen, or none do. One group at a time."""
    connection = database()
    connection.execute("BEGIN IMMEDIATE")
    try:
        yield connection
    except BaseException:
        connection.execute("ROLLBACK")
        raise
    connection.execute("COMMIT")


# ---- Limits on repeated attempts --------------------------------------------------


def too_many(kind, limit):
    """Have there been this many attempts of this kind lately?"""
    count, seconds = limit
    found = database().execute("SELECT COUNT(*) FROM attempts WHERE kind = ? AND time > ?", (kind, time.time() - seconds))
    return found.fetchone()[0] >= count


def note_attempt(kind):
    """Remember one attempt, and forget those more than an hour old."""
    with changing() as connection:
        connection.execute("DELETE FROM attempts WHERE time < ?", (time.time() - 3600,))
        connection.execute("INSERT INTO attempts VALUES (?, ?)", (kind, time.time()))


# ---- Messages from the website ------------------------------------------------------


def add_submit(app):
    """The one address the website uses."""

    @app.after_request
    def allow_website(response):
        # Lets the ACT website, and no other, read the short answer
        if request.path == "/submit":
            response.headers["Vary"] = "Origin"
            if request.headers.get("Origin") == app.config["ORIGIN"]:
                response.headers["Access-Control-Allow-Origin"] = app.config["ORIGIN"]
        return response

    @app.get("/submit")
    def running():
        return jsonify(ok=True, message="ACT study storage is running.")

    @app.post("/submit")
    def submit():
        # Browsers always say which website sent a message like this one
        origin = request.headers.get("Origin")
        if origin and origin != app.config["ORIGIN"]:
            return jsonify(ok=False, error="This website may not send scores here"), 403
        # Too many: not JSON, so the website keeps the record and tries again
        # instead of telling the person their code is wrong.
        sender = "submit " + str(request.remote_addr)
        wrong = "code " + str(request.remote_addr)
        if too_many(sender, SUBMIT_LIMIT) or too_many(wrong, WRONG_CODE_LIMIT):
            return Response("Too many requests. Try again later.", 429, mimetype="text/plain")
        note_attempt(sender)
        try:
            message = read_message()
            action = message.get("action")
            if action == "record":
                save_record(message.get("record"), message.get("access_code"))
            elif action == "recording":
                save_recording(message)
            elif action == "check":
                check_participant(message.get("participant"), message.get("access_code"))
            else:
                raise Refused("Unknown request")
        except Refused as error:
            if error.args[0].startswith("This participant ID"):
                note_attempt(wrong)
            return jsonify(ok=False, error=str(error))
        return jsonify(ok=True)


def read_message():
    """The message as a dictionary. Values such as NaN are not real JSON."""
    def refuse(_text):
        raise ValueError
    try:
        message = json.loads(request.get_data(), parse_constant=refuse)
    except (ValueError, RecursionError):
        raise Refused("Not a valid message")
    if not isinstance(message, dict):
        raise Refused("Not a valid message")
    return message


def matches(pattern, value):
    """Is this text, and does all of it fit the pattern?"""
    return isinstance(value, str) and pattern.fullmatch(value) is not None


def is_text(value):
    """Can this be written to a file? Half of a character pair cannot."""
    try:
        value.encode("utf8")
        return True
    except UnicodeEncodeError:
        return False


def participants():
    """The study list: { ID: code }. Empty means any ID is accepted."""
    row = database().execute("SELECT data FROM settings WHERE id = 'participants'").fetchone()
    return g.vault.open_json(row[0], "settings/participants") if row else {}


def check_participant(person, code):
    """Refuse an ID, or a code, that is not on the study list.

    A wrong ID and a wrong code give the same message, so nobody can use this
    to find out which IDs exist.
    """
    if not matches(ID_PATTERN, person):
        raise Refused("Invalid participant ID")
    people = participants()
    if not people:
        return
    expected = people.get(person)
    given = code.strip() if isinstance(code, str) else ""
    if expected is None or (expected and not hmac.compare_digest(expected.encode(), given.encode("utf8", "replace"))):
        raise Refused("This participant ID and access code are not on the study list")


def find_record(record_id):
    """One stored record, or None."""
    row = database().execute("SELECT data FROM records WHERE id = ?", (record_id,)).fetchone()
    return g.vault.open_json(row[0], "records/" + record_id) if row else None


def save_record(record, code):
    """Check a record, then add it or replace the version already stored."""
    if not isinstance(record, dict) or not matches(RECORD_ID_PATTERN, record.get("record_id")):
        raise Refused("Missing record ID")
    check_participant(record.get("participant"), code)
    if len(record) > MAX_FIELDS:
        raise Refused("Too many fields")
    for name, value in record.items():
        if not matches(FIELD_PATTERN, name):
            raise Refused("Unexpected field name")
        if not isinstance(value, (str, int, float, bool, type(None))):
            raise Refused("Unexpected kind of value")
        if len(str(value)) > MAX_VALUE_LENGTH:
            raise Refused("A value is too long")
        # Endless numbers, and broken characters, would stop later downloads
        if isinstance(value, float) and not math.isfinite(value) or not is_text(str(value)):
            raise Refused("Unexpected kind of value")
    record_id = record["record_id"]
    stored = dict(record, received=now())
    with changing() as connection:
        earlier = find_record(record_id)
        # One person's code must not be able to change another person's record
        if earlier and earlier["participant"] != record["participant"]:
            raise Refused("This record belongs to another participant")
        connection.execute("INSERT OR REPLACE INTO records VALUES (?, ?)",
                           (record_id, g.vault.seal_json(stored, "records/" + record_id)))
        version = secrets.token_hex(16)
        connection.execute("INSERT INTO history VALUES (?, ?, ?)",
                           (version, record_id, g.vault.seal_json(stored, "history/" + version)))


def save_recording(message):
    """Check a voice recording, then store it encrypted, beside its record."""
    record_id, name = message.get("record_id"), message.get("name")
    if not matches(RECORD_ID_PATTERN, record_id):
        raise Refused("Missing record ID")
    if not matches(FILE_PATTERN, name):
        raise Refused("Invalid file name")
    # File names begin with the ID, for example P001_V1_FAS_F_...
    person = re.split(r"_V\d+_", name)[0]
    check_participant(person, message.get("access_code"))
    kind = str(message.get("type")).split(";")[0]
    data = message.get("data")
    if not matches(AUDIO_TYPE_PATTERN, kind) or not isinstance(data, str) or len(data) > MAX_AUDIO_LENGTH:
        raise Refused("Invalid recording")
    try:
        audio = base64.b64decode(data, validate=True)
    except ValueError:
        raise Refused("Invalid recording")
    # Only accept audio for a record that already exists, from the same person
    record = find_record(record_id)
    if not record or record["participant"] != person:
        raise Refused("No matching record")

    file_id = secrets.token_hex(16)
    path = recording_path(file_id)
    path.write_bytes(g.vault.seal(audio, "recordings/" + file_id))
    path.chmod(0o600)
    replaced = []
    try:
        with changing() as connection:
            # Sending the same file again replaces it
            for old_id, sealed in connection.execute("SELECT id, data FROM recordings WHERE record_id = ?", (record_id,)).fetchall():
                if g.vault.open_json(sealed, "recording-details/" + old_id)["name"] == name:
                    connection.execute("DELETE FROM recordings WHERE id = ?", (old_id,))
                    replaced.append(old_id)
            connection.execute("INSERT INTO recordings VALUES (?, ?, ?)", (file_id, record_id, g.vault.seal_json(
                {"name": name, "type": kind, "received": now()}, "recording-details/" + file_id)))
    except BaseException:
        path.unlink(missing_ok=True)
        raise
    for old_id in replaced:
        recording_path(old_id).unlink(missing_ok=True)


def recording_path(file_id):
    """Where an encrypted recording is kept. The name says nothing about it."""
    return Path(flask_config("DATA_DIR")) / "recordings" / (file_id + ".enc")


# ---- Staff pages ---------------------------------------------------------------------


def log(action, name=None):
    """Add a line to the activity log."""
    with changing() as connection:
        connection.execute("INSERT INTO audit (time, staff, action) VALUES (?, ?, ?)", (now(), name or session["name"], action))


def all_records():
    """Every record, newest first."""
    rows = database().execute("SELECT id, data FROM records").fetchall()
    return sorted((g.vault.open_json(data, "records/" + key) for key, data in rows), key=lambda item: item["received"], reverse=True)


def all_recordings():
    """Details of the recordings for each record: { record_id: [details] }."""
    found = {}
    for file_id, record_id, data in database().execute("SELECT id, record_id, data FROM recordings"):
        found.setdefault(record_id, []).append(dict(g.vault.open_json(data, "recording-details/" + file_id), id=file_id))
    return found


def safe_cell(value):
    """Stops text from running as a formula when a CSV opens in a spreadsheet."""
    return "'" + value if isinstance(value, str) and value[:1] in tuple("=+-@\t\r") else value


def download(text, name, kind):
    """Send text as a file to save."""
    return Response(text, mimetype=kind, headers={"Content-Disposition": f"attachment; filename={name}"})


def add_staff_pages(app):
    """Sign-in, and everything behind it."""

    @app.before_request
    def require_staff():
        if request.endpoint in ("running", "submit", "sign_in", "static", None):
            return None
        # Checked against the database each time, so removing someone, or
        # changing a password, signs them out at once
        row = database().execute("SELECT password FROM staff WHERE name = ?", (session.get("name", ""),)).fetchone()
        if not row or not hmac.compare_digest(session.get("stamp", ""), stamp(row[0])):
            session.clear()
            return redirect(url_for("sign_in"))
        # Every form carries a secret that another website cannot know
        if request.method == "POST" and not hmac.compare_digest(session["form_key"], request.form.get("form_key", "")):
            abort(400, "This page was open too long. Go back, reload, and try again.")
        return None

    def stamp(password):
        """A short value that changes when the password does."""
        return hmac.digest(app.secret_key, password.encode(), "sha256").hex()

    @app.route("/", methods=["GET", "POST"])
    def sign_in():
        if request.method == "GET":
            return render_template("sign-in.html")
        name = request.form.get("name", "")[:40]
        limits = ["sign-in name " + name, "sign-in address " + str(request.remote_addr)]
        if any(too_many(kind, SIGN_IN_LIMIT) for kind in limits):
            return render_template("sign-in.html", problem="Too many tries. Wait 15 minutes."), 429
        # Counted before checking, so many tries at the same moment also count
        for kind in limits:
            note_attempt(kind)
        row = database().execute("SELECT password FROM staff WHERE name = ?", (name,)).fetchone()
        right = check_password_hash(row[0] if row else NO_SUCH_USER, request.form.get("password", "")[:200])
        if not row or not right:
            log("Failed sign-in", name if row else "(unknown name)")
            return render_template("sign-in.html", problem="That name and password do not match."), 403
        with changing() as connection:
            connection.executemany("DELETE FROM attempts WHERE kind = ?", [(kind,) for kind in limits])
        session.clear()
        session.permanent = True
        session.update(name=name, stamp=stamp(row[0]), form_key=secrets.token_hex(16))
        log("Signed in")
        return redirect(url_for("records"))

    @app.post("/sign-out")
    def sign_out():
        log("Signed out")
        session.clear()
        return redirect(url_for("sign_in"))

    @app.get("/records")
    def records():
        found = all_records()
        log("Viewed the records list")
        return render_template("records.html", records=found, recordings=all_recordings())

    @app.get("/records.csv")
    def records_csv():
        found = all_records()
        columns = list(dict.fromkeys(FIRST_COLUMNS + [name for record in found for name in record]))
        text = io.StringIO()
        writer = csv.writer(text)
        writer.writerow(columns)
        writer.writerows([safe_cell(record.get(name)) for name in columns] for record in found)
        log(f"Downloaded {len(found)} records as CSV")
        return download("\ufeff" + text.getvalue(), "ACT_records.csv", "text/csv")

    @app.get("/records.json")
    def records_json():
        """Every version of every record, exactly as it was sent."""
        rows = database().execute("SELECT id, data FROM history").fetchall()
        versions = sorted((g.vault.open_json(data, "history/" + key) for key, data in rows), key=lambda item: item["received"])
        log(f"Downloaded {len(versions)} record versions as JSON")
        return download(json.dumps({"created": now(), "records": all_records(), "history": versions}, indent=2), "ACT_records.json", "application/json")

    @app.get("/recordings/<file_id>")
    def recording(file_id):
        row = database().execute("SELECT data FROM recordings WHERE id = ?", (file_id,)).fetchone()
        if not row:
            abort(404)
        details = g.vault.open_json(row[0], "recording-details/" + file_id)
        audio = g.vault.open(recording_path(file_id).read_bytes(), "recordings/" + file_id)
        log("Downloaded recording " + details["name"])
        return download(audio, details["name"], details["type"])

    @app.route("/participants", methods=["GET", "POST"])
    def participant_list():
        text = "\n".join(person + (", " + code if code else "") for person, code in participants().items())
        if request.method == "POST":
            text = request.form.get("people", "")
            people = {}
            for line in filter(str.strip, text.splitlines()):
                person, _, code = (piece.strip() for piece in line.partition(","))
                if not matches(ID_PATTERN, person) or person in people or (code and len(code) < 8):
                    flash("Not saved. Check this line: " + line.strip()[:80])
                    return render_template("participants.html", people=text), 400
                people[person] = code
            with changing() as connection:
                connection.execute("INSERT OR REPLACE INTO settings VALUES ('participants', ?)",
                                   (g.vault.seal_json(people, "settings/participants"),))
            log(f"Changed the participant list to {len(people)} IDs")
            flash("Saved.")
            return redirect(url_for("participant_list"))
        return render_template("participants.html", people=text)

    @app.post("/erase")
    def erase():
        """Remove everything about one participant, for someone who withdraws."""
        person = request.form.get("participant", "").strip()
        if not matches(ID_PATTERN, person) or person != request.form.get("again", "").strip():
            flash("Nothing was erased. Type the same ID in both boxes.")
            return redirect(url_for("participant_list"))
        files = []
        with changing() as connection:
            chosen = [record["record_id"] for record in all_records() if record["participant"] == person]
            for record_id in chosen:
                files += [row[0] for row in connection.execute("SELECT id FROM recordings WHERE record_id = ?", (record_id,))]
                connection.execute("DELETE FROM recordings WHERE record_id = ?", (record_id,))
                connection.execute("DELETE FROM history WHERE record_id = ?", (record_id,))
                connection.execute("DELETE FROM records WHERE id = ?", (record_id,))
        for file_id in files:
            recording_path(file_id).unlink(missing_ok=True)
        log(f"Erased {len(chosen)} records and {len(files)} recordings for one participant")
        flash(f"Erased {len(chosen)} records and {len(files)} recordings. Backups are not changed.")
        return redirect(url_for("participant_list"))

    @app.get("/activity")
    def activity():
        rows = database().execute("SELECT time, staff, action FROM audit ORDER BY number DESC LIMIT 500").fetchall()
        return render_template("activity.html", rows=rows)

    @app.errorhandler(InvalidTag)
    def damaged(_error):
        return "Stored data could not be opened. The key is wrong, or the data was changed.", 500


# ---- Commands, typed on the server ---------------------------------------------------------


def add_commands(app):
    """make-key, add-staff, and remove-staff."""

    @app.cli.command("make-key")
    def make_key():
        """Create the encryption key. Never replaces one that exists."""
        path = Path(app.config["KEY_FILE"])
        path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        try:
            handle = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        except FileExistsError:
            raise SystemExit(f"{path} already exists. Replacing it would make stored data unreadable.")
        with os.fdopen(handle, "w") as file:
            file.write(base64.b64encode(os.urandom(32)).decode() + "\n")
        click.echo(f"Key saved in {path}. Keep a copy in a safe place, apart from the data. Without it, nothing can be read.")

    @app.cli.command("add-staff")
    @click.argument("name")
    @click.password_option()
    def add_staff(name, password):
        """Add a staff member, or change their password."""
        if not matches(re.compile(r"[A-Za-z0-9_.@-]{1,40}"), name):
            raise SystemExit("Use letters, numbers, and . _ @ - in names.")
        if len(password) < MIN_PASSWORD:
            raise SystemExit(f"Use {MIN_PASSWORD} or more characters. Several unrelated words work well.")
        prepare(app)
        with changing() as connection:
            connection.execute("INSERT OR REPLACE INTO staff VALUES (?, ?)", (name, generate_password_hash(password)))
        log("Added, or changed the password of, " + name, "(server)")
        click.echo("Saved.")

    @app.cli.command("remove-staff")
    @click.argument("name")
    def remove_staff(name):
        """Remove a staff member. They are signed out at once."""
        prepare(app)
        with changing() as connection:
            removed = connection.execute("DELETE FROM staff WHERE name = ?", (name,)).rowcount
        if not removed:
            raise SystemExit("No such name.")
        log("Removed " + name, "(server)")
        click.echo("Removed.")
