/* ==========================================================================
   Questionnaires: questions, answers, and scoring
   ==========================================================================
   Each form has:
     name          shown on the page and stored as the test name
     rater         true if a trained clinician completes it, not the participant
     lead          one line under the title
     instructions  shown in the box
     choices       answers used by every item, unless the item has its own
     multiple      true if several answers may be chosen. The last answer then
                   clears the others, and each value is a list of positions
     first         what the first answer is worth. 0 unless given. Later
                   answers count up by 1
     plain         true to hide the numbers beside the answers
     stacked       true for one answer per line, false for a row of answers
     scale         true for a 0 to 10 row of small buttons
     items         { text, note, choices, optional, label, heading, show, number,
                   plain, stacked, scale, first, descending }.
                   NOT_ASSESSED is stored blank.
                     optional  function (values), true when it may be skipped
                     label     used in place of the item's place in the list
                     heading   shown above the item, to begin a new part
                     show      function (values), true when it should be asked
                     number    asks for a whole number from 0 to this limit
                     descending  true when the first answer is worth the most
                     worth     what each answer is worth, when they do not count up by 1
     score(values) returns { score, max, details, text, note, safety }
                     details  extra columns for the session record
                     safety   message for the finished screen, if needed

   SOURCES
     PCL-5  National Center for PTSD, public domain. Items are word for word.
            https://www.ptsd.va.gov/professional/assessment/adult-sr/ptsd-checklist.asp
     PHQ-9, GAD-7  Free to copy and display. Items are word for word.
            https://www.phqscreeners.com/select-screener
            Ranges: https://www.phqscreeners.com/images/sites/g/files/g10016261/f/201412/instructions.pdf
     LEC-5  Standard version, National Center for PTSD, public domain.
            https://www.ptsd.va.gov/professional/assessment/te-measures/life_events_checklist.asp
     HAM-A  Hamilton 1959, public domain.
            https://education.parkinson.org/sites/default/files/media/2025-02/HAMILTON-ANXIETY.pdf
     HAM-D  Hamilton 1960, 17 items, public domain.
            https://files.santaclaracounty.gov/exjcpb1426/migrated/hamilton-depression-rating-scale.pdf
     PSS-10 Perceived Stress Scale, Cohen and Williamson 1988. Copyrighted. Free
            for nonprofit academic research. The authors ask each study to
            request permission, at no charge. Commercial use needs a license.
            Dr. Anderson confirmed permission for this study, December 30, 2026.
            https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/index.html
            Scoring: https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/stress-measures/perceived-stress.html
     ERQ    Emotion Regulation Questionnaire, Gross and John 2003. The authors hold
            the copyright. Free for noncommercial research with a citation. Items,
            order, and scoring:
            https://ascpractice.camden.gov.uk/media/3094/emotional-regulation-questionnaire-erq.pdf
            The two scores are averages, with no total:
            https://www.cmu.edu/common-cold-project/measures-by-study/psychological-and-social-constructs/other-psychological-measures/emotion-regulation.html
     Military and Creative Forces forms are in military-forms.js.
     Alcohol, drug, gambling, pain, and loneliness forms are in addiction-forms.js.
     The CAPS-5 has its own folder: ../caps-5/
   ========================================================================== */

const ACT_FORMS = (function () {
  "use strict";

  const NOT_ASSESSED = "Not assessed.";
  // Adds the answers. Blank ones ("not assessed") count as 0
  const sum = (values) => values.reduce((total, value) => total + (value || 0), 0);
  // true or false as a word, for the stored record
  const yesNo = (value) => (value ? "yes" : "no");

  // DSM-5 PTSD symptom groups, by item number in the PCL-5.
  const GROUPS = { b: [1, 5], c: [6, 7], d: [8, 14], e: [15, 20] };
  const NEEDED = { b: 1, c: 1, d: 2, e: 2 };  // symptoms needed in each group

  // Group totals, and whether enough items are rated 2 or more in every group.
  function scorePtsd(values) {
    const details = {};
    let enough = true;
    Object.entries(GROUPS).forEach(([group, [first, last]]) => {
      const items = values.slice(first - 1, last);
      details["cluster_" + group] = sum(items);
      if (items.filter((value) => value >= 2).length < NEEDED[group]) enough = false;
    });
    const text = "Groups: intrusion " + details.cluster_b + ", avoidance " + details.cluster_c +
      ", mood and thinking " + details.cluster_d + ", arousal " + details.cluster_e + ".";
    return { details, enough, text };
  }

  // PCL-5, PTSD symptoms in the past month, answered by the participant
  const pcl5 = {
    name: "PCL-5",
    lead: "20 questions about the past month. This takes about 5 to 10 minutes.",
    instructions: "Below is a list of problems that people sometimes have in response to a very stressful experience. Keeping your worst event in mind, please read each problem carefully and then select one of the answers to indicate how much you have been bothered by that problem in the past month. Do not type or say what the event was.",
    choices: ["Not at all", "A little bit", "Moderately", "Quite a bit", "Extremely"],
    items: [
      "Repeated, disturbing, and unwanted memories of the stressful experience?",
      "Repeated, disturbing dreams of the stressful experience?",
      "Suddenly feeling or acting as if the stressful experience were actually happening again (as if you were actually back there reliving it)?",
      "Feeling very upset when something reminded you of the stressful experience?",
      "Having strong physical reactions when something reminded you of the stressful experience (for example, heart pounding, trouble breathing, sweating)?",
      "Avoiding memories, thoughts, or feelings related to the stressful experience?",
      "Avoiding external reminders of the stressful experience (for example, people, places, conversations, activities, objects, or situations)?",
      "Trouble remembering important parts of the stressful experience?",
      "Having strong negative beliefs about yourself, other people, or the world (for example, having thoughts such as: I am bad, there is something seriously wrong with me, no one can be trusted, the world is completely dangerous)?",
      "Blaming yourself or someone else for the stressful experience or what happened after it?",
      "Having strong negative feelings such as fear, horror, anger, guilt, or shame?",
      "Loss of interest in activities that you used to enjoy?",
      "Feeling distant or cut off from other people?",
      "Trouble experiencing positive feelings (for example, being unable to feel happiness or have loving feelings for people close to you)?",
      "Irritable behavior, angry outbursts, or acting aggressively?",
      "Taking too many risks or doing things that could cause you harm?",
      "Being \u201csuperalert\u201d or watchful or on guard?",
      "Feeling jumpy or easily startled?",
      "Having difficulty concentrating?",
      "Trouble falling or staying asleep?"
    ].map((text) => ({ text: text })),
    score: (values) => {
      const ptsd = scorePtsd(values);
      const total = sum(values);
      return {
        score: total, max: 80,
        details: Object.assign(ptsd.details, { symptom_pattern_met: yesNo(ptsd.enough), at_or_above_31: yesNo(total >= 31) }),
        text: ptsd.text + " DSM-5 symptom pattern met: " + yesNo(ptsd.enough) + ". At or above 31: " + yesNo(total >= 31) + ".",
        note: "A total of 31 to 33 or higher suggests probable PTSD. The symptom pattern counts items answered Moderately or higher. Neither is a diagnosis, which needs a clinical interview."
      };
    }
  };

  // Attributed as the authors ask: developed by Drs. Robert L. Spitzer, Janet
  // B.W. Williams, Kurt Kroenke and colleagues, with a grant from Pfizer Inc.
  const PHQ_CHOICES = ["Not at all", "Several days", "More than half the days", "Nearly every day"];
  const PHQ_INSTRUCTIONS = "Over the last 2 weeks, how often have you been bothered by any of the following problems?";

  // PHQ-9, depression. Items 1 to 9 are scored. Item 9 asks about self-harm, so
  // any answer above "Not at all" shows a safety message on the finished screen.
  const phq9 = {
    name: "PHQ-9",
    lead: "Questions about your mood over the last 2 weeks. This takes about 3 minutes.",
    instructions: PHQ_INSTRUCTIONS,
    choices: PHQ_CHOICES,
    items: [
      "Little interest or pleasure in doing things",
      "Feeling down, depressed, or hopeless",
      "Trouble falling or staying asleep, or sleeping too much",
      "Feeling tired or having little energy",
      "Poor appetite or overeating",
      "Feeling bad about yourself \u2014 or that you are a failure or have let yourself or your family down",
      "Trouble concentrating on things, such as reading the newspaper or watching television",
      "Moving or speaking so slowly that other people could have noticed? Or the opposite \u2014 being so fidgety or restless that you have been moving around a lot more than usual",
      "Thoughts that you would be better off dead or of hurting yourself in some way"
    ].map((text) => ({ text: text })).concat({
      // Not part of the score, and may be skipped when there were no problems.
      text: "If you checked off any problems, how difficult have these problems made it for you to do your work, take care of things at home, or get along with other people?",
      choices: ["Not difficult at all", "Somewhat difficult", "Very difficult", "Extremely difficult"],
      optional: (values) => values.slice(0, 9).every((value) => value === 0)
    }),
    score: (values) => {
      const total = sum(values.slice(0, 9));
      const range = ["None or minimal", "Mild", "Moderate", "Moderately severe", "Severe"][Math.min(4, Math.floor(total / 5))];
      return {
        score: total, max: 27,
        details: { severity_range: range, self_harm_item: values[8], difficulty_item: values[9] ?? "" },
        text: "Range: " + range.toLowerCase() + ". Self-harm item: " + values[8] + " of 3.",
        note: "Published ranges start at 5, 10, 15, and 20. A score of 10 or more is a flag for a possible condition, not a diagnosis.",
        safety: values[8] > 0 ? "You said you have had thoughts of being better off dead or of hurting yourself. You do not have to face this alone. Please tell the study team now. This page does not alert anyone for you. In the United States, you can call or text 988 at any time for free crisis support. If you might act on these thoughts, call 911 or go to the nearest emergency room." : ""
      };
    }
  };

  // GAD-7, worry and anxiety, by the same authors as the PHQ-9
  const gad7 = {
    name: "GAD-7",
    lead: "7 questions about worry over the last 2 weeks. This takes about 2 minutes.",
    instructions: PHQ_INSTRUCTIONS,
    choices: PHQ_CHOICES,
    items: [
      "Feeling nervous, anxious, or on edge",
      "Not being able to stop or control worrying",
      "Worrying too much about different things",
      "Trouble relaxing",
      "Being so restless that it\u2019s hard to sit still",
      "Becoming easily annoyed or irritable",
      "Feeling afraid as if something awful might happen"
    ].map((text) => ({ text: text })),
    score: (values) => {
      const total = sum(values);
      const range = ["Minimal", "Mild", "Moderate", "Severe"][Math.min(3, Math.floor(total / 5))];
      return {
        score: total, max: 21, details: { severity_range: range }, text: "Range: " + range.toLowerCase() + ".",
        note: "Published ranges start at 5, 10, and 15. A score of 10 or more is a flag for a possible condition, not a diagnosis."
      };
    }
  };

  // PSS-10, how stressful life has felt in the past month. Items 4, 5, 7, and 8
  // describe coping well, so their answers count in reverse.
  const PSS_REVERSED = [4, 5, 7, 8];
  const pss10 = {
    name: "PSS-10",
    lead: "Perceived Stress Scale. 10 questions about the last month. This takes about 3 minutes.",
    instructions: "The questions in this scale ask you about your feelings and thoughts during the last month. In each case, please indicate how often you felt or thought a certain way.",
    choices: ["Never", "Almost never", "Sometimes", "Fairly often", "Very often"],
    items: [
      "In the last month, how often have you been upset because of something that happened unexpectedly?",
      "In the last month, how often have you felt that you were unable to control the important things in your life?",
      "In the last month, how often have you felt nervous and \u201cstressed\u201d?",
      "In the last month, how often have you felt confident about your ability to handle your personal problems?",
      "In the last month, how often have you felt that things were going your way?",
      "In the last month, how often have you found that you could not cope with all the things that you had to do?",
      "In the last month, how often have you been able to control irritations in your life?",
      "In the last month, how often have you felt that you were on top of things?",
      "In the last month, how often have you been angered because of things that were outside of your control?",
      "In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?"
    ].map((text) => ({ text: text })),
    score: (values) => ({
      score: sum(values.map((value, i) => (PSS_REVERSED.includes(i + 1) ? 4 - value : value))), max: 40,
      details: {},
      text: "Higher means more perceived stress.",
      note: "The authors set no cutoffs. Compare within your own sample, or with the same person's other visits. This is not a diagnosis."
    })
  };

  // Two averages and no total. The authors ask that the item order not change.
  const ERQ_SUPPRESSION = [2, 4, 6, 9];  // every other item is reappraisal
  const erq = {
    name: "ERQ", first: 1,
    lead: "Emotion Regulation Questionnaire. 10 statements. This takes about 3 minutes.",
    instructions: "We would like to ask you some questions about your emotional life, in particular, how you control (that is, regulate and manage) your emotions. The questions involve two distinct aspects of your emotional life. One is your emotional experience, or what you feel like inside. The other is your emotional expression, or how you show your emotions in the way you talk, gesture, or behave. Some of the following questions may seem similar to one another, but they differ in important ways.",
    choices: ["Strongly disagree", "2", "3", "Neutral", "5", "6", "Strongly agree"],
    items: [
      "When I want to feel more positive emotion (such as joy or amusement), I change what I\u2019m thinking about.",
      "I keep my emotions to myself.",
      "When I want to feel less negative emotion (such as sadness or anger), I change what I\u2019m thinking about.",
      "When I am feeling positive emotions, I am careful not to express them.",
      "When I\u2019m faced with a stressful situation, I make myself think about it in a way that helps me stay calm.",
      "I control my emotions by not expressing them.",
      "When I want to feel more positive emotion, I change the way I\u2019m thinking about the situation.",
      "I control my emotions by changing the way I think about the situation I\u2019m in.",
      "When I am feeling negative emotions, I make sure not to express them.",
      "When I want to feel less negative emotion, I change the way I\u2019m thinking about the situation."
    ].map((text) => ({ text: text })),
    score: (values) => {
      const suppression = sum(values.filter((value, i) => ERQ_SUPPRESSION.includes(i + 1))) / 4;
      const reappraisal = Number((sum(values.filter((value, i) => !ERQ_SUPPRESSION.includes(i + 1))) / 6).toFixed(2));
      return {
        score: "",
        details: { reappraisal_mean: reappraisal, suppression_mean: suppression },
        text: "Changing how you think (reappraisal): " + reappraisal + " of 7. Not showing feelings (suppression): " + suppression + " of 7.",
        note: "Higher means the strategy is used more. There is no total score, and there are no cutoffs. This is not a diagnosis."
      };
    }
  };

  // Several answers may be chosen for each event, except "Doesn't apply",
  // which clears the others. Each value is a list of answer positions.
  const lec5 = {
    name: "LEC-5", multiple: true,
    lead: "17 kinds of stressful events. This takes about 5 minutes. You can stop at any time.",
    instructions: "Listed below are a number of difficult or stressful things that sometimes happen to people. For each event check one or more of the boxes to indicate that: (a) it happened to you personally; (b) you witnessed it happen to someone else; (c) you learned about it happening to a close family member or close friend; (d) you were exposed to it as part of your job (for example, paramedic, police, military, or other first responder); (e) you\u2019re not sure if it fits; or (f) it doesn\u2019t apply to you. Be sure to consider your entire life (growing up as well as adulthood) as you go through the list of events.",
    choices: ["Happened to me", "Witnessed it", "Learned about it", "Part of my job", "Not sure", "Doesn\u2019t apply"],
    items: [
      "Natural disaster (for example, flood, hurricane, tornado, earthquake)",
      "Fire or explosion",
      "Transportation accident (for example, car accident, boat accident, train wreck, plane crash)",
      "Serious accident at work, home, or during recreational activity",
      "Exposure to toxic substance (for example, dangerous chemicals, radiation)",
      "Physical assault (for example, being attacked, hit, slapped, kicked, beaten up)",
      "Assault with a weapon (for example, being shot, stabbed, threatened with a knife, gun, bomb)",
      "Sexual assault (rape, attempted rape, made to perform any type of sexual act through force or threat of harm)",
      "Other unwanted or uncomfortable sexual experience",
      "Combat or exposure to a war-zone (in the military or as a civilian)",
      "Captivity (for example, being kidnapped, abducted, held hostage, prisoner of war)",
      "Life-threatening illness or injury",
      "Severe human suffering",
      "Sudden violent death (for example, homicide, suicide)",
      "Sudden accidental death",
      "Serious injury, harm, or death you caused to someone else",
      "Any other very stressful event or experience"
    ].map((text) => ({ text: text })),
    score: (values) => {
      // How many events have this answer. 0 is "Happened to me".
      const count = (position) => values.filter((answers) => answers.includes(position)).length;
      return {
        score: "", max: "",
        details: { events_happened: count(0), events_witnessed: count(1), events_learned: count(2), events_job: count(3), events_not_sure: count(4) },
        text: "Kinds of events. Happened: " + count(0) + ". Witnessed: " + count(1) + ". Learned about: " + count(2) + ". Part of job: " + count(3) + ". Not sure: " + count(4) + ".",
        note: "The LEC-5 has no total score. These counts are descriptive. They do not show whether an event meets the definition of trauma, which needs an interview."
      };
    }
  };

  // HAM-A, anxiety, completed by a trained rater. Each item is [name, description].
  const hamA = {
    name: "HAM-A", rater: true,
    lead: "Hamilton Anxiety Rating Scale. 14 items.",
    instructions: "Below is a list of phrases that describe certain feelings that people have. Rate the patient by finding the answer which best describes the extent to which he or she has these conditions.",
    choices: ["Not present", "Mild", "Moderate", "Severe", "Very severe"],
    items: [
      ["Anxious mood", "Worries, anticipation of the worst, fearful anticipation, irritability."],
      ["Tension", "Feelings of tension, fatigability, startle response, moved to tears easily, trembling, feelings of restlessness, inability to relax."],
      ["Fears", "Of dark, of strangers, of being left alone, of animals, of traffic, of crowds."],
      ["Insomnia", "Difficulty in falling asleep, broken sleep, unsatisfying sleep and fatigue on waking, dreams, nightmares, night terrors."],
      ["Intellectual", "Difficulty in concentration, poor memory."],
      ["Depressed mood", "Loss of interest, lack of pleasure in hobbies, depression, early waking, diurnal swing."],
      ["Somatic (muscular)", "Pains and aches, twitching, stiffness, myoclonic jerks, grinding of teeth, unsteady voice, increased muscular tone."],
      ["Somatic (sensory)", "Tinnitus, blurring of vision, hot and cold flushes, feelings of weakness, pricking sensation."],
      ["Cardiovascular symptoms", "Tachycardia, palpitations, pain in chest, throbbing of vessels, fainting feelings, missing beat."],
      ["Respiratory symptoms", "Pressure or constriction in chest, choking feelings, sighing, dyspnea."],
      ["Gastrointestinal symptoms", "Difficulty in swallowing, wind, abdominal pain, burning sensations, abdominal fullness, nausea, vomiting, borborygmi, looseness of bowels, loss of weight, constipation."],
      ["Genitourinary symptoms", "Frequency of micturition, urgency of micturition, amenorrhea, menorrhagia, development of frigidity, premature ejaculation, loss of libido, impotence."],
      ["Autonomic symptoms", "Dry mouth, flushing, pallor, tendency to sweat, giddiness, tension headache, raising of hair."],
      ["Behavior at interview", "Fidgeting, restlessness or pacing, tremor of hands, furrowed brow, strained face, sighing or rapid respiration, facial pallor, swallowing, etc."]
    ].map(([text, note]) => ({ text: text, note: note })),
    score: (values) => {
      // Psychic anxiety is items 1 to 6 and 14. Somatic anxiety is items 7 to 13.
      const somatic = sum(values.slice(6, 13));
      const psychic = sum(values) - somatic;
      return {
        score: psychic + somatic, max: 56,
        details: { psychic_anxiety: psychic, somatic_anxiety: somatic },
        text: "Psychic anxiety " + psychic + ", somatic anxiety " + somatic + ".",
        note: "Published ranges: 17 or less is mild, 18 to 24 is mild to moderate, 25 to 30 is moderate to severe."
      };
    }
  };

  // HAM-D, depression, completed by a trained rater. Each item is
  // [name, description, answers], because every item has its own answers.
  const hamD = {
    name: "HAM-D", rater: true,
    lead: "Hamilton Depression Rating Scale. 17 items, about the past week.",
    instructions: "Complete the scale based on a structured interview. For each item, select the one cue which best characterizes the patient.",
    items: [
      ["Depressed mood", "Sadness, hopeless, helpless, worthless.", ["Absent.", "These feeling states indicated only on questioning.", "These feeling states spontaneously reported verbally.", "Communicates feeling states non-verbally, i.e. through facial expression, posture, voice and tendency to weep.", "Patient reports virtually only these feeling states in his/her spontaneous verbal and non-verbal communication."]],
      ["Feelings of guilt", "", ["Absent.", "Self reproach, feels he/she has let people down.", "Ideas of guilt or rumination over past errors or sinful deeds.", "Present illness is a punishment. Delusions of guilt.", "Hears accusatory or denunciatory voices and/or experiences threatening visual hallucinations."]],
      ["Suicide", "", ["Absent.", "Feels life is not worth living.", "Wishes he/she were dead or any thoughts of possible death to self.", "Ideas or gestures of suicide.", "Attempts at suicide (any serious attempt rate 4)."]],
      ["Insomnia: early in the night", "", ["No difficulty falling asleep.", "Complains of occasional difficulty falling asleep, i.e. more than 1/2 hour.", "Complains of nightly difficulty falling asleep."]],
      ["Insomnia: middle of the night", "", ["No difficulty.", "Patient complains of being restless and disturbed during the night.", "Waking during the night \u2013 any getting out of bed rates 2 (except for purposes of voiding)."]],
      ["Insomnia: early hours of the morning", "", ["No difficulty.", "Waking in early hours of the morning but goes back to sleep.", "Unable to fall asleep again if he/she gets out of bed."]],
      ["Work and activities", "", ["No difficulty.", "Thoughts and feelings of incapacity, fatigue or weakness related to activities, work or hobbies.", "Loss of interest in activity, hobbies or work \u2013 either directly reported by the patient or indirect in listlessness, indecision and vacillation (feels he/she has to push self to work or activities).", "Decrease in actual time spent in activities or decrease in productivity. Rate 3 if the patient does not spend at least three hours a day in activities (job or hobbies) excluding routine chores.", "Stopped working because of present illness. Rate 4 if patient engages in no activities except routine chores, or if patient fails to perform routine chores unassisted."]],
      ["Retardation", "Slowness of thought and speech, impaired ability to concentrate, decreased motor activity.", ["Normal speech and thought.", "Slight retardation during the interview.", "Obvious retardation during the interview.", "Interview difficult.", "Complete stupor."]],
      ["Agitation", "", ["None.", "Fidgetiness.", "Playing with hands, hair, etc.", "Moving about, can\u2019t sit still.", "Hand wringing, nail biting, hair-pulling, biting of lips."]],
      ["Anxiety psychic", "", ["No difficulty.", "Subjective tension and irritability.", "Worrying about minor matters.", "Apprehensive attitude apparent in face or speech.", "Fears expressed without questioning."]],
      ["Anxiety somatic", "Physiological concomitants of anxiety, such as: gastro-intestinal \u2013 dry mouth, wind, indigestion, diarrhea, cramps, belching; cardio-vascular \u2013 palpitations, headaches; respiratory \u2013 hyperventilation, sighing; urinary frequency; sweating.", ["Absent.", "Mild.", "Moderate.", "Severe.", "Incapacitating."]],
      ["Somatic symptoms, gastro-intestinal", "", ["None.", "Loss of appetite but eating without staff encouragement. Heavy feelings in abdomen.", "Difficulty eating without staff urging. Requests or requires laxatives or medication for bowels or medication for gastro-intestinal symptoms."]],
      ["General somatic symptoms", "", ["None.", "Heaviness in limbs, back or head. Backaches, headaches, muscle aches. Loss of energy and fatigability.", "Any clear-cut symptom rates 2."]],
      ["Genital symptoms", "Symptoms such as loss of libido, menstrual disturbances.", ["Absent.", "Mild.", "Severe."]],
      ["Hypochondriasis", "", ["Not present.", "Self-absorption (bodily).", "Preoccupation with health.", "Frequent complaints, requests for help, etc.", "Hypochondriacal delusions."]],
      ["Loss of weight", "Rate from the patient\u2019s report, or from weekly measurements.", ["No weight loss, or less than 1 lb in a week.", "Probable weight loss associated with present illness, or more than 1 lb in a week.", "Definite (according to patient) weight loss, or more than 2 lb in a week.", NOT_ASSESSED]],
      ["Insight", "", ["Acknowledges being depressed and ill.", "Acknowledges illness but attributes cause to bad food, climate, overwork, virus, need for rest, etc.", "Denies being ill at all."]]
    ].map(([text, note, choices]) => ({ text: text, note: note, choices: choices })),
    score: (values) => ({
      score: sum(values), max: 52,
      details: { suicide_item: values[2] },
      text: "Suicide item: " + values[2] + " of 4.",
      note: "0 to 7 is generally accepted as the normal range. 20 or higher indicates at least moderate severity.",
      safety: values[2] > 0 ? "The suicide item is above 0. Follow the study's safety plan now, before the participant leaves. In the United States, call or text 988 for crisis support, or 911 in an emergency." : ""
    })
  };

  // sum and yesNo are also used by military-forms.js
  return { NOT_ASSESSED, sum, yesNo, forms: { "pcl-5": pcl5, "phq-9": phq9, "gad-7": gad7, "lec-5": lec5, "ham-a": hamA, "ham-d": hamD, "pss-10": pss10, "erq": erq } };
})();
