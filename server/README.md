# ACT study server (optional)

Lets a study keep scores and voice recordings on its own computer, encrypted, instead of in a Google Sheet. The proposal calls this the home server.

**Status: built and tested by the developer. Not installed anywhere.** ACT uses the Google Sheet until someone installs this and changes one setting. UCLA must approve and run it before it holds participant data. It is not HIPAA certified.

## What it does

- Accepts the same messages as `storage/Code.gs`, so the website needs only a new address
- Encrypts scores, transcripts, recordings, and the participant list before writing them to disk (AES-256-GCM)
- Gives staff a sign-in page to view records, download CSV, JSON, or recordings, and set participant IDs and access codes
- Erases everything about one participant, for someone who withdraws
- Logs every sign-in, view, download, change, and erasure
- Limits repeated wrong passwords, wrong codes, and floods of messages

## Files

| File | Purpose |
|---|---|
| `app.py` | The whole server: receiving, encryption, sign-in, downloads, and commands. |
| `test_app.py` | 22 checks, including attempts to misuse it. |
| `requirements.txt` | The three Python packages it needs, with fixed versions. |
| `templates/base.html` | The frame shared by every staff page. |
| `templates/sign-in.html` | Staff sign-in. |
| `templates/records.html` | List of records and recordings, with downloads. |
| `templates/participants.html` | Participant IDs and codes, and erasing one participant. |
| `templates/activity.html` | The activity log. |
| `static/staff.css` | How the staff pages look. |

## Try it on one computer

Needs Python 3. Use made-up data only.

```bash
cd server
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
export ACT_LOCAL_TEST=1              # allows sign-in without HTTPS. Never on a real server
flask --app app make-key
flask --app app add-staff ariana     # asks for a password of 14 or more characters
flask --app app run --port 8001
```

Open `http://localhost:8001`. The data goes in `act-data/` and the key in `act-key/`. Git ignores both.

## Install it for a study

This is a job for the institution's IT staff.

1. Use a server the institution has approved, with an encrypted disk and automatic updates.
2. Make an account that runs only this program. Install the packages as shown earlier.
3. Set the settings in the next table. Keep the key outside the data folder.
4. Run `make-key` and `add-staff` as that account.
5. Start it: `gunicorn --workers 2 --threads 8 --bind 127.0.0.1:8000 "app:serve()"`. Keep `--threads`, or idle connections can block everyone. Set it to restart by itself.
6. Put a web server such as nginx in front, with a real HTTPS certificate. It must set `X-Forwarded-For` to the visitor's address and `X-Forwarded-Proto` to `https`, replacing anything the visitor sent. Allow messages of at least 26 MB if recordings are used.
7. In `assets/config.js`, set `storageUrl` to `https://your-server/submit`. To send recordings too, set `uploadRecordings` to `true`, only if the protocol and consent form allow it.
8. Sign in, list the participants, and take one test with a listed test ID. Check that it appears.

| Setting | Meaning |
|---|---|
| `ACT_DATA_DIR` | Folder for the encrypted database and recordings |
| `ACT_KEY_FILE` | File that holds the key |
| `ACT_ORIGIN` | Address of the website that may send scores, with no slash at the end. Starts as `https://arianaanderson.github.io` |
| `ACT_PROXY` | `1` when a web server in front passes requests on. Leave unset otherwise, or visitors could fake their address |
| `ACT_LOCAL_TEST` | `1` only to try it on one computer |

If the server is on a private network, participants at home cannot reach it, and some browsers ask permission or block it.

## Backups and the key

- **If the key is lost, the data cannot be recovered by anyone.** Keep a copy somewhere safe.
- **Keep that copy apart from the data backups.** Someone with both can read everything.
- Back up the data folder while the server is stopped, or use SQLite's own backup command for `act.db`.
- Erasing a participant does not change old backups.

## Staff accounts

Run `flask --app app add-staff NAME` again to change a password, or `remove-staff NAME` to end access. Either one signs that person out at once. Everyone who can sign in can do everything.

## Run the checks

```bash
python3 -m unittest                       # in this folder
cd ../checks && node server.mjs chromium  # the website and server together
```

## Known limits

- No two-step sign-in. Put it behind the institution's own sign-in or VPN for staff if possible.
- No tool to change the encryption key.
- Not encrypted: staff names, times, random record numbers, recent visitors' internet addresses (those over an hour old are removed when the next message arrives), and the activity log, which names downloaded recordings and so shows study IDs.
- Someone who controls the running server can read the data.
- Every page view opens all records. This suits a study of hundreds of people, not hundreds of thousands of records.
- No outside security review has been done.
