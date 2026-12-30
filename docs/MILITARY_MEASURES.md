# Military and Creative Forces measures

Creative Forces: NEA Military Healing Arts Network has two parts, and they measure different things:

- **Clinical programs** give art, music, and dance therapy at military and veterans' medical centers.
- **Community programs** are arts groups funded by grants.

This guide uses published papers and government documents. It was written in December 2026. No program was contacted, so sites may use other forms.

## What Creative Forces programs use

| Program | Assessments | Source |
|---|---|---|
| National Intrepid Center of Excellence (NICoE), Walter Reed, at admission, discharge, and 1, 3, and 6 months | PCL-M, PHQ-9, GAD-7, NSI, SWLS, Epworth Sleepiness Scale, HIT-6 | [Outcome study](https://pubmed.ncbi.nlm.nih.gov/33536993/) |
| Art therapy research at NICoE | PCL-M, PHQ-9, GAD-7 | [Art therapy study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6009636/) |
| Music therapy group | PCL-M, GAD-7 | [Music therapy paper](https://academic.oup.com/mtp/article/38/2/167/5813537) |
| A later study | PCL-5, 35 or more to join | [Study paper](https://www.nature.com/articles/s41598-024-57128-5.pdf) |
| Clinical toolkit | Session forms, symptom ratings before and after, PROMIS, PANAS | [Toolkit paper](https://academic.oup.com/mtp/article/36/2/195/4945362) |
| Therapy sessions | Ten ratings, 0 to 10, before and after | [Research inventory](https://www.arts.gov/sites/default/files/Creative-Forces-Research-Inventory-Version-8.13.18.pdf) |
| Community programs | Participant Outcomes Survey, 2023 pilot | [Survey](https://www.reginfo.gov/public/do/DownloadDocument?objectID=122904702) |

NICoE's list describes its whole treatment program, not only its arts therapies.

## What is on the website

| Form | Why it was added | Score |
|---|---|---|
| PCL-5, PHQ-9, GAD-7 | Used by the programs. Already here | See the [data dictionary](DATA_DICTIONARY.md) |
| PCL-M | Used by the programs. Military wording | 17 to 85. [Cut points depend on the setting](https://www.ptsd.va.gov/professional/assessment/documents/PCL_handoutDSM4.pdf) |
| NSI | Used by NICoE | 0 to 88, [three groups](https://www.ninds.nih.gov/sites/default/files/2025-12/NSI_CRF_v4.0.docx) |
| SWLS | Used by NICoE | 5 to 35, [published ranges](https://labs.psychology.illinois.edu/~ediener/SWLS.html) |
| Session ratings, before and after | Based on the ten ratings described in the [research inventory](https://www.arts.gov/sites/default/files/Creative-Forces-Research-Inventory-Version-8.13.18.pdf). **Not the official layout** | Each rating separately |
| Creative Forces survey | The community programs' [pilot survey](https://www.reginfo.gov/public/do/DownloadDocument?objectID=122904702), without age, race, gender, and military role. A later version may exist | Each part separately. [Where its questions came from](https://www.reginfo.gov/public/do/DownloadDocument?objectID=153086302) |

**Military measures added beyond Creative Forces.** The sources above do not show these programs using them. All are offered by the [National Center for PTSD](https://www.ptsd.va.gov/professional/assessment/list_measures.asp).

| Form | Measures | Score |
|---|---|---|
| [PC-PTSD-5](https://www.ptsd.va.gov/professional/assessment/screens/pc-ptsd.asp) | Short PTSD screen, not only for the military | 0 to 5. Flag at 4; consider lower for women |
| [Mississippi Scale](https://www.ptsd.va.gov/professional/assessment/adult-sr/mississippi-scale-m-ptsd.asp) | Combat-related PTSD in veterans | 35 to 175. Ten items reversed |
| [MIDS](https://www.ptsd.va.gov/professional/assessment/te-measures/mids.asp) | Moral injury | 0 to 72. [Cut score 27](https://pubmed.ncbi.nlm.nih.gov/38655683/) |
| [CES](https://www.ptsd.va.gov/professional/assessment/te-measures/ces.asp) | Combat exposure | 0 to 41, weighted |
| [DRRI-2 Warfare Exposure, short](https://www.ptsd.va.gov/professional/assessment/deployment/DRRI-2.asp) | Exposure in the most recent deployment | 9 to 54. No cut point |

Added December 30, 2026. Dr. Anderson states that she has permission for both. Keep that permission on file: [PROMIS terms require written approval for web portals](https://healthmeasures.net/wp-content/uploads/2026/11/Terms-of-Use_HM_approved_Updated-Copyright-Notices.pdf), and this repository is public.

| Form | Measures | Score |
|---|---|---|
| PROMIS-29 | Seven areas of health, and pain | A T score for each area, where 50 is the average of the reference group, and pain from 0 to 10. For anxiety, depression, fatigue, sleep, and pain, higher is worse. For physical function and social life, higher is better |
| PANAS, past week or right now | Pleasant and unpleasant feelings | Two scores, each 10 to 50 |

The published toolkit does not say which PROMIS form it used, so PROMIS-29 was chosen for its breadth. Two PANAS time frames are offered: past week for change over time, right now for change within a session.

## Which to choose

- **PTSD, new study: PCL-5.** It follows the current diagnosis. [It has no military version](https://link.springer.com/article/10.1007/s12207-014-9191-1).
- **PTSD, comparing with older Creative Forces data: PCL-M.** It follows the older DSM-IV. PCL-M and PCL-5 scores are not interchangeable.
- **PTSD diagnosis: CAPS-5 interview**, by a trained interviewer.
- **Exposure: CES or DRRI-2.** These count experiences, not symptoms. One is usually enough.
- **Moral injury: MIDS.**
- **Change within one session: session ratings.** Change over weeks: PCL-5, PHQ-9, GAD-7.

The Mississippi Scale is written for people who have left the military. Item 19 does not suit active-duty service members.

## Safety

Mississippi Scale items 8, 10, and 15 ask about death, suicide, and not being able to go on. PHQ-9 item 9 asks about suicide. The website shows a crisis message but alerts nobody. Name a person to check these answers before using either form at home.

## Left out

| Measure | Why | What is needed |
|---|---|---|
| Epworth Sleepiness Scale | [Needs a license](https://eprovide.mapi-trust.org/instruments/epworth-sleepiness-scale), and [electronic versions need an agreement](https://epworthsleepinessscale.com/licenses/) | License |
| HIT-6 | [Generally needs a license, with prior approval for electronic use](https://doi.org/10.1177/03331024261506173) | License from QualityMetric |

Questions and scoring are in `questionnaires/military-forms.js`.
