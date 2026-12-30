/* ==========================================================================
   Questionnaires: questions, answers, and scoring
   ==========================================================================
   Each form has:
     name          shown on the page and stored as the test name
     rater         true if a trained clinician completes it, not the participant
     lead          one line under the title
     instructions  shown in the box
     choices       answers used by every item, unless the item has its own
     items         { text, note, choices }. An answer is worth its position,
                   starting at 0. The answer NOT_ASSESSED is stored blank.
     score(values) returns { score, max, details, text, note, safety }
                     details  extra columns for the session record
                     safety   message to show at once, if needed

   SOURCES
     PCL-5  National Center for PTSD, public domain. Items are word for word.
            https://www.ptsd.va.gov/professional/assessment/adult-sr/ptsd-checklist.asp
     HAM-A  Hamilton 1959, public domain.
            https://education.parkinson.org/sites/default/files/media/2025-02/HAMILTON-ANXIETY.pdf
     HAM-D  Hamilton 1960, 17 items, public domain.
            https://files.santaclaracounty.gov/exjcpb1426/migrated/hamilton-depression-rating-scale.pdf
     CAPS-5 The interview itself is NOT here. The National Center for PTSD gives
            it to qualified professionals on request. This is only a place to
            enter ratings from an interview done with the official form.
            https://www.ptsd.va.gov/professional/assessment/adult-int/caps.asp
   ========================================================================== */

const ACT_FORMS = (function () {
  "use strict";

  const NOT_ASSESSED = "Not assessed.";
  const sum = (values) => values.reduce((total, value) => total + (value || 0), 0);
  const yesNo = (value) => (value ? "yes" : "no");

  // DSM-5 PTSD symptom groups, by item number. PCL-5 and CAPS-5 use the same.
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

  // Short topic names only. The questions and rating rules are in the official form.
  const caps5 = {
    name: "CAPS-5", rater: true,
    lead: "Enter ratings from a completed interview.",
    instructions: "This page is for entering scores only. Give the interview with the official CAPS-5 form, which qualified professionals can request from the National Center for PTSD. Then enter the severity rating for each symptom.",
    choices: ["0", "1", "2", "3", "4"],
    items: ["B1. Memories", "B2. Dreams", "B3. Flashbacks", "B4. Distress at reminders", "B5. Physical reactions to reminders",
      "C1. Avoiding thoughts", "C2. Avoiding reminders",
      "D1. Memory gaps", "D2. Negative beliefs", "D3. Blame", "D4. Negative emotions", "D5. Lost interest", "D6. Detachment", "D7. Few positive emotions",
      "E1. Irritability", "E2. Recklessness", "E3. Hypervigilance", "E4. Startle", "E5. Concentration", "E6. Sleep"].map((text) => ({ text: text })),
    score: (values) => {
      const ptsd = scorePtsd(values);
      return {
        score: sum(values), max: 80,
        details: Object.assign(ptsd.details, { symptom_pattern_met: yesNo(ptsd.enough) }),
        text: ptsd.text + " Symptom groups B to E met: " + yesNo(ptsd.enough) + ".",
        note: "A diagnosis also needs the event, duration, distress, and other parts of the interview. Those are not entered here."
      };
    }
  };

  return { NOT_ASSESSED, forms: { "pcl-5": pcl5, "ham-a": hamA, "ham-d": hamD, "caps-5": caps5 } };
})();
