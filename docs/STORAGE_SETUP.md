# Private score storage: setup

Scores go from the website to a private Google Sheet. The website can add records but cannot read them. Only people you share the Sheet with can see scores.

**Current status: not connected.** Until step 4 is done, scores stay in each participant's browser.

## Before you start

- Choose the Google account that will own the data. A UCLA Google Workspace account is preferred. Ask UCLA IT whether Google Sheets, Drive, and Apps Script are covered for your data type. A personal Gmail account has no HIPAA agreement with Google.
- Check that the approved protocol and consent form allow storage in Google Sheets, and storage of voice recordings in Google Drive if you turn that on.

## Steps

1. Create a blank Google Sheet named "ACT study data". Do not share it with "anyone with the link".
2. In the Sheet, open **Extensions > Apps Script**. Delete what is there, paste all of [`storage/Code.gs`](../storage/Code.gs), and save. Choose the `setUp` function, press **Run**, and approve the permissions. Three tabs appear in the Sheet: Records, History, and Participants.
3. Press **Deploy > New deployment > Web app**. Set "Execute as" to **Me** and "Who has access" to **Anyone**. Copy the address that ends in `/exec`. "Anyone" is needed because participants do not sign in. It allows adding records, not reading them. If UCLA's settings do not offer "Anyone", ask UCLA IT.
4. Put the address in `storageUrl` in [`assets/config.js`](../assets/config.js) and commit. To also send voice recordings to Drive, set `uploadRecordings` to `true`.
5. Take a test as `TEST01`. Check that a row appears in the Records tab, then delete it.

## Limit who can submit

The address is visible in the public website code, so someone could send false records. List approved participant IDs in the Participants tab, one per row. Once the list has any ID, all others are refused. Format that column as plain text (**Format > Number > Plain text**) so IDs such as `007` keep their zeros. Use IDs that are hard to guess, such as `K7Q2M9`, not `001`.

A refused record stays in that browser and is listed as "Waiting to send" on the Session records page.

## What is stored

| Tab or folder | Contents |
|---|---|
| Records | One row for each test session. Later corrections update the same row. |
| History | Every version of every record, with the time received. |
| Participants | Approved participant IDs. Optional. |
| ACT recordings (private) | Drive folder with voice recordings, only if turned on. |

[`DATA_DICTIONARY.md`](DATA_DICTIONARY.md) explains the columns.

## Changing the script later

Paste the new code, then use **Deploy > Manage deployments > Edit > New version**. This keeps the same address.

## Testing status

`Code.gs` was tested against an imitation of Google's services. It has not yet run in a real Google account.
