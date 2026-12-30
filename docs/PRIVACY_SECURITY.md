# Privacy and security

This describes what the software does. It is not a HIPAA certification. UCLA must approve the setup before participant data is collected.

## Where information goes

| Information | Where it goes |
|---|---|
| Voice recording | Stays in the browser until saved. A file chosen for scoring also stays there. Sent to the study's Google Drive only if `uploadRecordings` is on |
| Words, scores, answers | This browser, and the study's private Google Sheet, in Dr. Anderson's personal Gmail account for now |
| Speech, emotion, and scoring models | Downloaded to the browser. Audio is not sent to them |
| Fonts, speech software, models | Come from Google Fonts, jsDelivr, and Hugging Face, which see the visitor's internet address. The voice emotion models come from this website, and the model for emotion in the words from Hugging Face |

The spoken instructions use the browser's own voice. Some browsers create that voice on their own servers. Only the test wording is sent, never answers.

## Protections in place

- Study codes only, with a permanent random ID for each session
- Encrypted connections (HTTPS) to the website and to Google
- Storage accepts records but never sends any back
- Access to scores is controlled by who the Google Sheet is shared with
- Optional list of approved participant IDs
- Optional personal access codes, off for now. A code is checked by storage and is never placed in a score record
- Checks on field names, sizes, and file types. Submitted text cannot run as a formula
- Every version of a record is kept in the History tab
- An [encrypted study server](../server/README.md) is ready to replace the Google Sheet, but not installed. It adds encryption on disk, staff sign-in, limits on repeated tries, an activity log, and erasing one participant
- `.gitignore` blocks common recording and score files from this public repository

## Known limits

- **Storage is in a personal Gmail account**, which has no HIPAA agreement with Google. Use test data only until UCLA approves it.
- **The storage script can reach all Sheets and Drive files in that account**, because Google offers no narrower choice for it. Its code uses only the study Sheet and recordings folder.
- **No participant login.** Access codes are off, so an ID is not proof of identity. Someone who knows the storage address and an approved ID could send a false record.
- **Access codes are a light check, not a full login.** They are plain text in the Participants tab, and in the browser until a record is sent. Nothing limits wrong attempts, so use random codes of 8 or more characters. If storage cannot be reached, the person may continue, and storage checks the code before saving. Codes control what storage accepts; anyone can still open the public test pages.
- **No usage limit on storage.** The address is public, so it could be flooded with false records.
- **Records in the browser are not encrypted.** Anyone using the same browser can open them. Delete them after use on shared computers.
- **A voice can identify a person**, even with a coded file name. Free speech may also contain names.
- The page loads outside software. A problem at those providers could affect it.

## Alcohol and drug answers

TAPS, CUDIT-R, and BAM ask about illegal drugs. If these answers were linked to a person, they could harm that person's job, benefits, or legal standing. **Use only test answers while scores go to a personal Gmail account.**

A [Certificate of Confidentiality](https://grants.nih.gov/policy-and-compliance/policy-topics/human-subjects/coc/for-research-not-funded-by-nih) from NIH helps protect research answers like these. Studies not funded by NIH can apply, and NIH decides. Ask the UCLA IRB whether this study needs one.

In Talk About Art and Voice Sample, people may say names or describe events. The words are stored with the score.

## Before collecting participant data

- [ ] UCLA IT confirms the Google account and services are allowed for this data
- [ ] Protocol and consent cover the storage used, voice recordings, and emotion estimates
- [ ] Approved ID list is filled in, with IDs that are hard to guess
- [ ] Google Sheet and Drive folder are shared only with study staff, with two-step sign-in
- [ ] Safety plan names who reviews PHQ-9, Mississippi Scale, PCL-5, HAM-D, and alcohol and drug answers, and how soon
- [ ] UCLA IRB has decided whether a Certificate of Confidentiality is needed before drug questions are used
- [ ] UCLA security review is done

## Tests done so far

Against an imitation of Google's services: malformed requests, unapproved IDs, unexpected field names, and recordings with no matching record were refused. Formula text stayed text, and `007` kept its zeros. With access codes on, wrong and missing codes were refused, a correct code was accepted, and a record made offline was sent later with its code. The ID list and codes were then checked on the live Google script, with the same results. 

On December 30, 2026, `checks/security.mjs` was added. It looks for passwords, keys, recordings, and databases in the public files, for stored text that could run as code, and for connections to unexpected websites. The study server has 22 checks of its own, covering misuse such as guessing passwords, changing another person's record, moving encrypted data, and forged forms.

**These are the developer's own checks.** No outside security review or penetration test has been done.
