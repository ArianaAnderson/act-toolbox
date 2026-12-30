# Contributing to ACT

Researchers, clinicians, and programmers can help improve ACT.

> **Never post participant information.** Issues here are public. Do not include recordings, transcripts, scores, study IDs, names, or pictures that show them. Make up an example instead.

## Ways to help

| You want to | Do this |
|---|---|
| Report a problem | [Open an issue](https://github.com/ArianaAnderson/act-toolbox/issues/new/choose) and choose "Something is not working" |
| Suggest a test or a change | Choose "Suggest a test or change" |
| Report a security problem | Follow [`SECURITY.md`](SECURITY.md). Do not open a public issue |
| Change the code | Read the next section, then open a pull request |

The study team is small, so there is no promised reply time. ACT cannot give medical advice or crisis help. In the United States, call or text 988 in a crisis.

## Changing the code

**ACT is not open source.** Read the [terms of use](LICENSE.md), and open an issue before doing much work. Permission to suggest a change is not permission to use ACT in your own project.

1. Read ["Adding a test"](README.md#adding-a-test) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
2. Keep the style: plain HTML, CSS, and JavaScript, no build step, and comments that explain why.
3. **Do not change Animal Naming scoring** without Dr. Anderson's approval.
4. For a published test, give its source and show that its use is allowed.
5. Run the checks in [`checks/`](checks/README.md), and add one for anything new.
6. Update the README tables, `docs/DATA_DICTIONARY.md`, and `CHANGELOG.md`.

## How changes are decided

Dr. Anderson approves changes. Changes to scoring need a source or data to support them, and are written in the changelog so studies know which scores can be compared.
