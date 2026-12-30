/* ==========================================================================
   ACT introductions: what each test measures, who made it, and why it is used
   ==========================================================================
   One entry for each test. The names (such as "digit-span") match TEST_PAGES in
   tests/tests.js. checks/about.mjs fails if a test has no introduction.

     title      name of the test
     measures   what it measures
     made       who made it, and how the ACT version differs from the original
     purpose    what it is used for
     sources    [name, web address] of the pages these facts came from

   This file does two things:
     - On a test page, it adds the introduction above the instructions.
       The test is named by ?task= or ?form= in the web address, or by
       data-test="..." on the page's <body>.
     - tests/about.html uses ABOUT_TESTS to list every introduction.

   Participants read these before a test. Never give away answers, story
   details, or list words here. Load after the page's own content.
   ========================================================================== */

const ABOUT_TESTS = {

  /* ---- Memory and thinking ------------------------------------------------- */

  "hearing-check": {
    title: "Hearing Check",
    measures: "Whether you can hear this website and whether your microphone works. It is not a medical hearing test.",
    made: "It was written for ACT.",
    purpose: "It finds sound problems before they can affect the other tests.",
    sources: []
  },
  "animal-naming": {
    title: "Animal Naming",
    measures: "How easily you can find words that belong to one category. This uses word knowledge, memory, and mental organization.",
    made: "No single person invented it. Early versions are in the Boston Diagnostic Aphasia Examination by Harold Goodglass and Edith Kaplan (1972) and the Set Test by Isaacs and Kennie (1973). Dr. Ariana Anderson wrote the ACT scoring rules.",
    purpose: "It is widely used to look for changes in language and thinking, including in dementia. ACT also counts how many answers are dogs, birds, horses, snakes, and fish.",
    sources: [["History of category fluency tests", "https://www.sciencedirect.com/science/article/pii/S0887617797000954"]]
  },
  "digit-span": {
    title: "Digit Span",
    measures: "How many numbers you can hold in mind. Repeating them forward uses attention and short-term memory. Repeating them in reverse also uses working memory.",
    made: "Joseph Jacobs, a London teacher, published the first version in 1887. It later became part of the Wechsler intelligence and memory scales. ACT uses its own numbers and a spoken computer voice.",
    purpose: "It is used to check attention and working memory.",
    sources: [["Origins of the Wechsler subtests", "https://www.psyarxiv.org/files/osf/9z8xv_v1/8/Subtest%20origins.pdf"]]
  },
  "word-list": {
    title: "Rey Auditory Verbal Learning Test (RAVLT)",
    measures: "How well you learn a list of words you hear, and how well you remember it later.",
    made: "Swiss psychologist André Rey developed it in the 1940s and 1950s from a 15-word test by his teacher, Édouard Claparède. Edith Taylor published an English version in 1959.",
    purpose: "It is used to study learning and memory, and to find memory problems.",
    sources: [["Mayo study of the Rey test", "https://www.cambridge.org/core/journals/journal-of-the-international-neuropsychological-society/article/rey-auditory-verbal-learning-test-crossvalidation-of-mayo-normative-studies-mns-demographically-corrected-norms-with-confidence-interval-estimates/70988E0C48D90A63E56D3F4C9BE3AEF5"]]
  },
  "fas": {
    title: "FAS (letter fluency)",
    measures: "How easily you can find words that start with a certain letter. This uses language, attention, and mental flexibility.",
    made: "It grew from a written word test by Louis Thurstone (1938). Arthur Benton and colleagues at the University of Iowa made the spoken version in the 1960s.",
    purpose: "It is used to check language and the planning skills called executive function.",
    sources: [["Review of letter fluency", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11363586/"]]
  },
  "story-recall": {
    title: "Story Recall",
    measures: "How much of a short story you remember right after hearing it.",
    made: "The story was written for ACT. The format is like Logical Memory, from the Wechsler Memory Scale by David Wechsler (1945), but it is not that test and its published norms do not apply.",
    purpose: "Story tests are used to check memory for everyday spoken information.",
    sources: [["Study of story recall tests", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11004933/"]]
  },
  "story-later": {
    title: "Story Recall, later",
    measures: "How much of the earlier story you still remember after a break.",
    made: "It is the second part of ACT's own Story Recall. The format is like the delayed part of Wechsler's Logical Memory, but it is not that test.",
    purpose: "Comparing the two parts shows how much was kept over time.",
    sources: [["Study of story recall tests", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11004933/"]]
  },
  "oral-trails": {
    title: "Oral Trail Making",
    measures: "How quickly you can count, and how well you can switch between numbers and letters.",
    made: "Joseph Ricker and Bradley Axelrod published the spoken version in 1994. It is based on the written Trail Making Test from the Army Individual Test Battery (1944).",
    purpose: "It checks attention and mental flexibility without needing to see or draw.",
    sources: [["Study of the Oral Trail Making Test", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2858599/"]]
  },
  "stroop": {
    title: "Stroop",
    measures: "How well you can focus on one thing and ignore something that gets in the way.",
    made: "It is named for John Ridley Stroop, an American psychologist who published it in 1935. His version was read aloud from cards. In ACT, you also answer aloud, but words appear one at a time, so the published norms for the paper test do not apply. The timing follows a spoken version scored by computer, by Terje Holmlund and others in 2023.",
    purpose: "It is used to study attention and self-control of thinking.",
    sources: [["American Psychological Association", "https://www.apa.org/research-practice/conduct-research/stroop-effect"], ["Holmlund and others, 2023", "https://doi.org/10.3390/brainsci13030442"]]
  },
  "action-fluency": {
    title: "Action Fluency",
    measures: "How easily you can think of action words, which are things people do.",
    made: "Andrea Piatt, Julie Fields, Anthony Paolo, and Alexander Tröster introduced it in 1999.",
    purpose: "It is used to check executive function, which includes planning and flexible thinking.",
    sources: [["Original 1999 study", "https://pubmed.ncbi.nlm.nih.gov/10617270/"]]
  },
  "go-no-go": {
    title: "Go/No-Go",
    measures: "How well you can hold back a response, and how steady your attention is.",
    made: "The idea goes back to Dutch scientist Franciscus Donders in 1868. Many versions exist. ACT wrote this one, so it has no norms.",
    purpose: "It is used to study impulse control and attention.",
    sources: [["Review of go/no-go tasks", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2701630/"]]
  },
  "n-back": {
    title: "2-Back",
    measures: "Working memory, which is holding information in mind and updating it as new information arrives.",
    made: "Wayne Kirchner introduced this kind of task in 1958 to study age differences. ACT wrote this version, so it has no norms.",
    purpose: "It is used in research on working memory and attention.",
    sources: [["Review of n-back tasks", "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12715002"]]
  },

  "reaction-time": {
    title: "Reaction Time",
    measures: "How quickly you respond. The first part has one square. The second part has four, so you must also choose. This is called processing speed.",
    made: "It follows the Deary-Liewald task, published by Ian Deary, David Liewald, and Jack Nissan in 2011. ACT wrote this version, so published norms do not apply.",
    purpose: "Processing speed can be slower in PTSD and other conditions, and it affects scores on other timed tests.",
    sources: [["Deary and others, 2011", "https://doi.org/10.3758/s13428-010-0024-1"]]
  },

  /* ---- Voice --------------------------------------------------------------- */

  "voice-sample": {
    title: "Voice Sample",
    measures: "How you sound when you talk freely, such as your pitch, loudness, speed, and pauses. A computer also writes down your words and estimates the emotion in them, such as happy or sad.",
    made: "It was made for ACT.",
    purpose: "Researchers are studying whether the voice can show changes in mental health. These results are experimental and cannot diagnose anything.",
    sources: [["Review of speech analysis in mental health", "https://europepmc.org/article/MED/41280186"]]
  },
  "reading": {
    title: "Reading Aloud",
    measures: "How you sound when you read, including speed and pauses.",
    made: "ACT made the task. The passage is a fable credited to Aesop.",
    purpose: "Everyone reads the same words, so voices can be compared fairly.",
    sources: [["Library of Congress, Aesop's fables", "https://read.gov/aesop/143.html"]]
  },

  /* ---- Questionnaires ------------------------------------------------------ */

  "phq-9": {
    title: "PHQ-9 (Patient Health Questionnaire)",
    measures: "Symptoms of depression over the last 2 weeks, and how strong they are.",
    made: "Robert Spitzer, Janet Williams, Kurt Kroenke, and colleagues made it, with an educational grant from Pfizer.",
    purpose: "It is used to screen for depression and follow it over time. It does not replace an interview with a clinician.",
    sources: [["PHQ and GAD-7 instructions", "https://www.phqscreeners.com/images/sites/g/files/g10016261/f/201412/instructions.pdf"]]
  },
  "gad-7": {
    title: "GAD-7 (Generalized Anxiety Disorder scale)",
    measures: "Symptoms of anxiety over the last 2 weeks, and how strong they are.",
    made: "Robert Spitzer, Kurt Kroenke, Janet Williams, and Bernd Löwe published it in 2006.",
    purpose: "It is used to screen for anxiety and follow it over time. It does not replace an interview with a clinician.",
    sources: [["PHQ and GAD-7 instructions", "https://www.phqscreeners.com/images/sites/g/files/g10016261/f/201412/instructions.pdf"]]
  },
  "pss-10": {
    title: "PSS-10 (Perceived Stress Scale)",
    measures: "How unpredictable, uncontrollable, and overloading your life has felt over the last month.",
    made: "Sheldon Cohen, Tom Kamarck, and Robin Mermelstein made the first version in 1983. Cohen and Gail Williamson published this 10-question version in 1988.",
    purpose: "It is used in research to compare stress between people or over time. It does not diagnose anything.",
    sources: [["National Cancer Institute", "https://cancercontrol.cancer.gov/brp/research/group-evaluated-measures/adopt/perceived-stress-scale"]]
  },
  "lec-5": {
    title: "LEC-5 (Life Events Checklist)",
    measures: "Which kinds of very stressful events you have been through, seen, or learned about in your life.",
    made: "Frank Weathers and colleagues at the National Center for PTSD made this version in 2013.",
    purpose: "It shows whether a person has faced events that can lead to PTSD. It has no total score.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/te-measures/life_events_checklist.asp"]]
  },
  "pcl-5": {
    title: "PCL-5 (PTSD Checklist)",
    measures: "The 20 symptoms of PTSD in the current diagnostic manual, DSM-5, and how much each one bothered you.",
    made: "Frank Weathers and colleagues at the National Center for PTSD made it in 2013.",
    purpose: "It is used to screen for PTSD and to follow symptoms during treatment. A diagnosis needs an interview.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/adult-sr/ptsd-checklist.asp"]]
  },

  "erq": {
    title: "ERQ (Emotion Regulation Questionnaire)",
    measures: "Two ways of managing emotions: changing how you think about a situation, and not showing what you feel.",
    made: "James Gross and Oliver John published it in 2003.",
    purpose: "Researchers use it to study how people manage emotions. PTSD can make this harder.",
    sources: [["About the ERQ, Carnegie Mellon University", "https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/other-psychological-measures/emotion-regulation.html"], ["Description, American Psychological Association", "https://doi.org/10.1037/t06463-000"]]
  },
  "peg": {
    title: "PEG (pain scale)",
    measures: "How strong your pain is, and how much it gets in the way of enjoying life and daily activity.",
    made: "Erin Krebs and colleagues made it in 2009. They tested it with clinic patients and veterans.",
    purpose: "It is a quick way to follow pain over time.",
    sources: [["VA pain scale", "https://www.ccdor.research.va.gov/CCDORRESEARCH/Resources/PEG_3itempainscale.pdf"], ["Original study", "https://doi.org/10.1007/s11606-009-0981-1"]]
  },
  "ucla-3": {
    title: "UCLA-3 (Three-Item Loneliness Scale)",
    measures: "How often you feel alone, left out, or cut off from other people.",
    made: "Mary Elizabeth Hughes and colleagues shortened the longer UCLA Loneliness Scale in 2004. It was made to be asked by telephone. On ACT you read it yourself.",
    purpose: "It is used in large health surveys and research.",
    sources: [["Original study", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2394670/"], ["UCLA Loneliness Scale", "https://peplau.psych.ucla.edu/loneliness/"]]
  },

  /* ---- Alcohol, drugs, and gambling ----------------------------------------- */

  "audit-c": {
    title: "AUDIT-C (alcohol)",
    measures: "How often and how much you drank in the past year.",
    made: "It is a short form of the World Health Organization's 10-question alcohol test, made for clinics by Kristen Bush and colleagues in 1998.",
    purpose: "Clinics, including the VA, use it to find drinking that may affect health.",
    sources: [["VA", "https://www.hepatitis.va.gov/alcohol/treatment/audit-c.asp"], ["Original study", "https://pubmed.ncbi.nlm.nih.gov/9738608/"]]
  },
  "taps": {
    title: "TAPS (Tobacco, Alcohol, Prescription medication, and other Substance use)",
    measures: "Which substances you have used, and whether that use may be causing problems.",
    made: "Jennifer McNeely and colleagues made it for the National Institute on Drug Abuse. They reported it in 2016.",
    purpose: "It checks many substances at once and shows which ones to talk about with a health care provider.",
    sources: [["National Institute on Drug Abuse", "https://nida.nih.gov/taps2"], ["Original study", "https://pmc.ncbi.nlm.nih.gov/articles/PMC5291717/"]]
  },
  "cudit-r": {
    title: "CUDIT-R (Cannabis Use Disorders Identification Test, Revised)",
    measures: "Whether cannabis (marijuana) use may be risky or causing problems.",
    made: "Simon Adamson and colleagues made this version in 2010.",
    purpose: "It is a screen, and can also show how serious the problem is.",
    sources: [["PhenX Toolkit", "https://www.phenxtoolkit.org/protocols/view/510310"]]
  },
  "bbgs": {
    title: "BBGS (Brief Biosocial Gambling Screen)",
    measures: "Three signs of a gambling problem in the past year.",
    made: "Researchers at the Division on Addiction, Cambridge Health Alliance, made it in 2010.",
    purpose: "It helps people decide whether to get a fuller assessment.",
    sources: [["Division on Addiction", "https://www.divisiononaddiction.org/outreach-resources/gdsd/toolkit/bbgs/"]]
  },
  "bam": {
    title: "BAM (Brief Addiction Monitor)",
    measures: "Alcohol and drug use, things that raise the risk of using, and things that support recovery, over the past 30 days.",
    made: "The Department of Veterans Affairs made it for its addiction treatment programs.",
    purpose: "It tracks progress during treatment. It is not meant to find out who has a problem.",
    sources: [["VA guide", "https://www.mentalhealth.va.gov/healthcare-providers/docs/VA_OMH_The_Brief_Addiction-Monitor_Instuctions_508.pdf"]]
  },

  /* ---- Military and veterans ----------------------------------------------- */

  "pc-ptsd-5": {
    title: "PC-PTSD-5 (Primary Care PTSD Screen)",
    measures: "Whether you have had common signs of PTSD in the past month.",
    made: "Annabel Prins and colleagues made it in 2015 for the National Center for PTSD.",
    purpose: "It is a quick screen for medical clinics. It shows who may need a fuller assessment.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/screens/pc-ptsd.asp"]]
  },
  "pcl-m": {
    title: "PCL-M (PTSD Checklist, military version)",
    measures: "17 PTSD symptoms linked to stressful military experiences.",
    made: "Frank Weathers, Brett Litz, Jennifer Huska, and Terence Keane made it at the National Center for PTSD in the early 1990s.",
    purpose: "It uses an older definition of PTSD, DSM-IV. It is here to compare with earlier military studies. The PCL-5 is the current version.",
    sources: [["National Center for PTSD handout", "https://ptsd.va.gov/professional/assessment/documents/PCL_handoutDSM4.pdf"]]
  },
  "m-ptsd": {
    title: "Mississippi Scale for Combat-Related PTSD",
    measures: "PTSD symptoms and related problems in veterans who were in combat.",
    made: "Terence Keane, Juesta Caddell, and Kathryn Taylor published it in 1988.",
    purpose: "It is used to assess combat-related PTSD and to compare with many earlier studies of veterans.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/adult-sr/mississippi-scale-m-ptsd.asp"]]
  },
  "mids": {
    title: "MIDS (Moral Injury and Distress Scale)",
    measures: "Distress after doing, failing to do, or seeing something that went against your values.",
    made: "Sonya Norman and colleagues at the National Center for PTSD made it.",
    purpose: "It is used to find moral injury, which can happen with or without PTSD.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/te-measures/mids.asp"]]
  },
  "ces": {
    title: "Combat Exposure Scale",
    measures: "How much combat you were in. It does not measure symptoms.",
    made: "Terence Keane and colleagues published it in 1989.",
    purpose: "It is used in studies of how combat affects health.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/te-measures/ces.asp"]]
  },
  "drri-2-we-sf": {
    title: "DRRI-2 Warfare Exposure, short form",
    measures: "How often you faced combat and its aftermath during your most recent deployment. It does not measure symptoms.",
    made: "Dawne Vogt, Michelle Bovin, Brian Smith, and Richard Kulka published it in 2022, at the National Center for PTSD.",
    purpose: "It is a quick way to measure warfare exposure when there is no time for the 30-question version.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/deployment/DRRI-2.asp"]]
  },
  "nsi": {
    title: "NSI (Neurobehavioral Symptom Inventory)",
    measures: "22 symptoms that can follow a mild brain injury, such as headaches, poor sleep, and trouble concentrating.",
    made: "Keith Cicerone and Kathleen Kalmar published it in 1995.",
    purpose: "The VA and the Defense Department use it to follow symptoms after a head injury. It cannot show what caused them.",
    sources: [["Encyclopedia of Clinical Neuropsychology", "https://link.springer.com/rwe/10.1007/978-3-319-57111-9_9234"]]
  },

  /* ---- Creative Forces and arts programs ----------------------------------- */

  "session-before": {
    title: "Session ratings, before",
    measures: "How you feel just before an arts session.",
    made: "It was written for ACT. The topics are based on the Creative Forces research inventory from the National Endowment for the Arts. It is not an official Creative Forces form.",
    purpose: "Your answers are compared with the ratings after the session.",
    sources: [["Creative Forces research inventory", "https://www.arts.gov/sites/default/files/Creative-Forces-Research-Inventory-Version-8.13.18.pdf"]]
  },
  "session-after": {
    title: "Session ratings, after",
    measures: "How you feel right after an arts session, using the same questions as before.",
    made: "It was written for ACT. The topics are based on the Creative Forces research inventory from the National Endowment for the Arts. It is not an official Creative Forces form.",
    purpose: "It shows what changed during the session.",
    sources: [["Creative Forces research inventory", "https://www.arts.gov/sites/default/files/Creative-Forces-Research-Inventory-Version-8.13.18.pdf"]]
  },
  "promis-29": {
    title: "PROMIS-29",
    measures: "Physical function, anxiety, depression, fatigue, sleep, social life, and pain.",
    made: "The PROMIS research network made it, with funding from the National Institutes of Health that began in 2004.",
    purpose: "It gives a broad picture of health in a form that can be compared across illnesses and studies.",
    sources: [["National Institutes of Health", "https://commonfund.nih.gov/promis"]]
  },
  "panas": {
    title: "PANAS, past week (Positive and Negative Affect Schedule)",
    measures: "Pleasant and unpleasant feelings over the past week, scored separately.",
    made: "David Watson, Lee Anna Clark, and Auke Tellegen published it in 1988.",
    purpose: "It is used in research on mood and well-being.",
    sources: [["Original 1988 study", "https://pubmed.ncbi.nlm.nih.gov/3397865/"]]
  },
  "panas-now": {
    title: "PANAS, right now (Positive and Negative Affect Schedule)",
    measures: "Pleasant and unpleasant feelings at this moment, scored separately.",
    made: "David Watson, Lee Anna Clark, and Auke Tellegen published it in 1988.",
    purpose: "It is used in research to see how mood changes, for example before and after an activity.",
    sources: [["Original 1988 study", "https://pubmed.ncbi.nlm.nih.gov/3397865/"]]
  },
  "art-talk": {
    title: "Talk About Art",
    measures: "How your voice sounds, and how much you say, when you talk about art that matters to you.",
    made: "It was written for ACT. The idea comes from Creative Forces, an arts therapy program for the military. One of its case studies looked at the words a person used during treatment.",
    purpose: "It lets an arts program compare a person with themselves over time. It is exploratory, and there are no right answers.",
    sources: [["Creative Forces case study", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7496439/"]]
  },
  "swls": {
    title: "SWLS (Satisfaction With Life Scale)",
    measures: "How satisfied you are with your life as a whole.",
    made: "Ed Diener, Robert Emmons, Randy Larsen, and Sharon Griffin published it in 1985, at the University of Illinois.",
    purpose: "It is used in research on well-being. It does not measure mood or illness.",
    sources: [["Original 1985 study", "https://pubmed.ncbi.nlm.nih.gov/16367493/"]]
  },
  "creative-forces": {
    title: "Creative Forces survey",
    measures: "Your experience with the arts, and your sense of purpose, resilience, and support.",
    made: "The National Endowment for the Arts prepared it for its Creative Forces program, which serves military and veteran communities. This is the 2023 pilot version.",
    purpose: "It is used to learn how community arts programs help the people who take part.",
    sources: [["Survey filed with the federal government", "https://www.reginfo.gov/public/do/DownloadDocument?objectID=122904702"]]
  },

  /* ---- For trained raters -------------------------------------------------- */

  "ham-a": {
    title: "HAM-A (Hamilton Anxiety Rating Scale)",
    measures: "How severe a person's anxiety is, as rated by a trained interviewer.",
    made: "Max Hamilton, a British psychiatrist, published it in 1959.",
    purpose: "It is used to follow anxiety during treatment. It was made for people already diagnosed, not to make a diagnosis.",
    sources: [["Review of Max Hamilton's scales", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11079640/"]]
  },
  "ham-d": {
    title: "HAM-D (Hamilton Depression Rating Scale)",
    measures: "How severe a person's depression is, as rated by a trained interviewer.",
    made: "Max Hamilton, a British psychiatrist, published it in 1960.",
    purpose: "It is used to follow depression during treatment. It was made for people already diagnosed, not to make a diagnosis.",
    sources: [["Review of Max Hamilton's scales", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11079640/"]]
  },
  "caps-5": {
    title: "CAPS-5 (Clinician-Administered PTSD Scale)",
    measures: "Whether a person has PTSD, and how severe it is, from a structured interview.",
    made: "Frank Weathers and colleagues at the National Center for PTSD made this version in 2013. The interview questions are not on this website. This page only records and scores the ratings.",
    purpose: "It is considered the gold standard for diagnosing PTSD.",
    sources: [["National Center for PTSD", "https://www.ptsd.va.gov/professional/assessment/adult-int/caps.asp"]]
  }
};

const ACTAbout = (function () {
  "use strict";

  // Make an element that holds some text
  function make(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }

  // The three answers and the sources, as one block. level is "h2" or "h3".
  function build(key, heading, level) {
    const about = ABOUT_TESTS[key];
    const box = document.createElement("section");
    box.className = "about";
    box.append(make(level, heading));
    for (const [label, text] of [["What it measures", about.measures], ["Who made it", about.made], ["What it is for", about.purpose]]) {
      const line = make("p", " " + text);
      line.prepend(make("strong", label + ":"));
      box.append(line);
    }
    if (about.sources.length) {
      const line = make("p", "Learn more: ");
      line.className = "hint";
      about.sources.forEach(([name, address], index) => {
        const link = make("a", name);
        link.href = address;
        link.target = "_blank";  // so a click does not lose the test
        link.rel = "noopener";
        line.append(index ? ", " : "", link);
      });
      box.append(line);
    }
    return box;
  }

  // On a test page, add the introduction under the title
  const query = new URLSearchParams(location.search);
  const key = document.body.dataset.test || query.get("task") || query.get("form");
  const lead = document.querySelector("#step-welcome .lead, #step-form .lead");
  if (lead && Object.hasOwn(ABOUT_TESTS, key || "")) lead.after(build(key, "About this test", "h2"));

  return { build };
})();
