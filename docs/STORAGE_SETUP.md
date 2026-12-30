# Private score storage: setup

There are two choices. This guide covers the first.

| Choice | Status | Best for |
|---|---|---|
| Private Google Sheet | **In use** | Testing now, or a study whose Google account UCLA approves |
| [Encrypted study server](../server/README.md) | Built, not installed | A study that must keep data on its own computer. UCLA IT must run it |

Scores go from the website to a private Google Sheet. The website can add records but cannot read them. Only people you share the Sheet with can see scores.

**Current status: connected on December 29, 2026.** Scores go to the Sheet "ACT study data" in Dr. Anderson's personal Gmail account, shared with no one else. Recording upload is off. The Participants tab is empty, so any ID is accepted.

**Use test data only for now.** Personal Gmail has no HIPAA agreement with Google. Before collecting participant data, get UCLA's approval or repeat the steps below in an approved UCLA account. To disconnect, set `storageUrl` in [`assets/config.js`](../assets/config.js) to `""`.

## Before you start

- Choose the Google account that will own the data. A UCLA Google Workspace account is preferred. Ask UCLA IT whether Google Sheets, Drive, and Apps Script are covered for your data type. A personal Gmail account has no HIPAA agreement with Google.
- Check that the approved protocol and consent form allow storage in Google Sheets, and storage of voice recordings in Google Drive if you turn that on.

## Where to see the scores

1. Sign in to Google as the account that owns the Sheet.
2. Open **ACT study data** in Google Drive.
3. Use the **Records** tab: one row for each session.
4. To download, choose **File > Download**. CSV saves only the open tab.

The Sheet's link is not written here because this page is public. Voice recordings are not in the Sheet. Rows for `TEST01` are tests, so leave them out of every analysis.

## Steps

1. Create a blank Google Sheet named "ACT study data". Do not share it with "anyone with the link".
2. In the Sheet, open **Extensions > Apps Script**. Delete what is there, paste all of [`storage/Code.gs`](../storage/Code.gs), and save. Choose the `setUp` function, press **Run**, and approve the permissions. Google warns that the app is not verified, because it is your own script, and asks for access to all Sheets and Drive files. The script uses only this Sheet and its recordings folder. Three tabs appear in the Sheet: Records, History, and Participants.
3. Press **Deploy > New deployment > Web app**. Set "Execute as" to **Me** and "Who has access" to **Anyone**. Google asks for the same permissions once more. Copy the address that ends in `/exec`. "Anyone" is needed because participants do not sign in. It allows adding records, not reading them. If UCLA's settings do not offer "Anyone", ask UCLA IT.
4. Put the address in `storageUrl` in [`assets/config.js`](../assets/config.js) and commit. To also send voice recordings to Drive, set `uploadRecordings` to `true`.
5. Take a test as `TEST01`. Check that a row appears in the Records and History tabs, then delete both.

## Limit who can submit

The address is visible in the public website code, so someone could send false records. List approved participant IDs in the Participants tab, one per row. Once the list has any ID, all others are refused. Format that column as plain text (**Format > Number > Plain text**) so IDs such as `007` keep their zeros. Use IDs that are hard to guess, such as `K7Q2M9`, not `001`.

A refused record stays in that browser and is listed as "Waiting to send" on the Session records page.

## Turn on access codes (optional)

A personal code makes it harder to send a record under someone else's ID. **Follow this order**, or participants will be able to continue without a real check.

1. Use the current script. The study's live script was updated on December 29, 2026 and already checks codes. For a new Google account, publish [`storage/Code.gs`](../storage/Code.gs) as described earlier in this guide.
2. In the Participants tab, check that cell B1 says `access_code`. It already does in the study's Sheet. Format both columns as plain text.
3. List each participant ID with its own random code of 8 or more characters. A blank code means that ID needs none.
4. Set `requireAccessCode` to `true` in [`assets/config.js`](../assets/config.js) and commit.
5. Try a wrong code, then the right one.

See [`PRIVACY_SECURITY.md`](PRIVACY_SECURITY.md) for the limits.

## What is stored

| Tab or folder | Contents |
|---|---|
| Records | One row for each test session. Later corrections update the same row. |
| History | Every version of every record, with the time received. |
| Participants | Approved participant IDs and access codes. Optional. |
| ACT recordings (private) | Drive folder with voice recordings, only if turned on. |

[`DATA_DICTIONARY.md`](DATA_DICTIONARY.md) explains the columns.

## Changing the script later

Paste the new code, then use **Deploy > Manage deployments > Edit > New version**. This keeps the same address.

## Testing status

On December 29, 2026, a Digit Span test taken as `TEST01` on the live website reached the Records and History tabs in the real Google account. The test rows were then deleted. By December 30, 2026, every test had been taken as `TEST01` on the public website, and storage accepted each score. Score corrections and recording uploads were checked only against an imitation of Google's services.

The approved ID list and access codes were checked on the live script the same day, with a temporary ID that was then removed. The right code was accepted. Wrong codes, missing codes, and unlisted IDs were refused. The website itself was tested with codes only against the imitation.
