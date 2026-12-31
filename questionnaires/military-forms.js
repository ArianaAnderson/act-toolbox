/* ==========================================================================
   Military and Creative Forces questionnaires
   ==========================================================================
   Adds forms to the list in forms.js, which explains how a form is written.
   Load this file after forms.js. docs/MILITARY_MEASURES.md says which programs
   use each form, and which forms were left out and why.

   SOURCES. Items are word for word unless noted.
     PCL-M      Weathers, Litz, Huska, and Keane 1994. National Center for PTSD.
                Scoring: https://www.ptsd.va.gov/professional/assessment/documents/PCL_handoutDSM4.pdf
     M-PTSD     Keane, Caddell, and Taylor 1988. National Center for PTSD.
                https://www.ptsd.va.gov/professional/assessment/adult-sr/mississippi-scale-m-ptsd.asp
                The end of item 29 is cut off in the VA file. It was taken from
                https://www.ptsd.va.gov/professional/articles/article-pdf/id11962.pdf
     CES        Keane and others 1989. National Center for PTSD.
                https://www.ptsd.va.gov/professional/assessment/te-measures/ces.asp
     DRRI-2 WE-SF  Vogt, Bovin, Smith, and Kulka 2022. National Center for PTSD.
                https://www.ptsd.va.gov/professional/assessment/deployment/DRRI-2.asp
     MIDS       Norman and others 2023. National Center for PTSD.
                https://www.ptsd.va.gov/professional/assessment/te-measures/mids.asp
                Cut score: https://pubmed.ncbi.nlm.nih.gov/38655683/
                The three boxes for describing the event are left out, so no
                identifying story is stored.
     PC-PTSD-5  Prins and others 2015. National Center for PTSD.
                https://www.ptsd.va.gov/professional/assessment/screens/pc-ptsd.asp
     NSI        Cicerone and Kalmar 1995.
                https://www.ninds.nih.gov/sites/default/files/2025-12/NSI_CRF_v4.0.docx
     SWLS       Diener, Emmons, Larsen, and Griffin 1985. Free to use with credit.
                https://labs.psychology.illinois.edu/~ediener/SWLS.html
     Creative Forces survey  2023 pilot, National Endowment for the Arts.
                https://www.reginfo.gov/public/do/DownloadDocument?objectID=122904702
                Item sources and permissions:
                https://www.reginfo.gov/public/do/DownloadDocument?objectID=153086302
     PROMIS-29  PROMIS-29 Profile v2.1, PROMIS Health Organization, copyright
                2008-2018. Items: https://research.nih.gov/sites/default/files/migrated_media/2026-09/promis-29-profile-crf.pdf
                Scoring manual, June 17, 2026, appendix 1:
                https://healthmeasures.net/pdfs/PROMIS%20Adult%20Profile%20Scoring%20Manual_17June2026.pdf
                PERMISSION NOT YET GIVEN, December 31, 2026. The request is in
                docs/requests/HEALTHMEASURES_REQUEST.md.
     PANAS      Watson, Clark, and Tellegen 1988. Copyright American
                Psychological Association.
                https://scienceofbehaviorchange.org/wp-content/uploads/2019/10/PANAS.Watson.1988.pdf
                Dr. Anderson confirmed permission to use PANAS, December 30,
                2026. Others who copy this site need their own.
     Session ratings  Topics and 0 to 10 scale from the published description.
                The official page layout was not found, so this is NOT the
                official form.
                https://www.arts.gov/sites/default/files/Creative-Forces-Research-Inventory-Version-8.13.18.pdf
   ========================================================================== */

(function () {
  "use strict";

  const { sum, yesNo, forms } = ACT_FORMS;
  // Turns a list of sentences into items
  const asItems = (texts) => texts.map((text) => ({ text: text }));
  // The answers to items first to last, counting from 1
  const part = (values, first, last) => values.slice(first - 1, last);
  // Average, rounded to two decimals
  const mean = (values) => Math.round(100 * sum(values) / values.length) / 100;
  // The label for a total. Each range is [lowest total, label], highest first.
  const rangeOf = (total, ranges) => ranges.find(([lowest]) => total >= lowest)[1];

  /* ---- PTSD ----------------------------------------------------------------- */

  // PCL-M, military PTSD symptoms under the older DSM-IV rules
  forms["pcl-m"] = {
    name: "PCL-M", first: 1,
    lead: "17 questions about the past month. This takes about 5 minutes.",
    instructions: "Below is a list of problems and complaints that veterans sometimes have in response to stressful military experiences. Please read each one carefully, then choose one of the answers to indicate how much you have been bothered by that problem in the past month.",
    choices: ["Not at all", "A little bit", "Moderately", "Quite a bit", "Extremely"],
    items: asItems([
      "Repeated, disturbing memories, thoughts, or images of a stressful military experience?",
      "Repeated, disturbing dreams of a stressful military experience?",
      "Suddenly acting or feeling as if a stressful military experience were happening again (as if you were reliving it)?",
      "Feeling very upset when something reminded you of a stressful military experience?",
      "Having physical reactions (e.g., heart pounding, trouble breathing, sweating) when something reminded you of a stressful military experience?",
      "Avoiding thinking about or talking about a stressful military experience or avoiding having feelings related to it?",
      "Avoiding activities or situations because they reminded you of a stressful military experience?",
      "Trouble remembering important parts of a stressful military experience?",
      "Loss of interest in activities that you used to enjoy?",
      "Feeling distant or cut off from other people?",
      "Feeling emotionally numb or being unable to have loving feelings for those close to you?",
      "Feeling as if your future will somehow be cut short?",
      "Trouble falling or staying asleep?",
      "Feeling irritable or having angry outbursts?",
      "Having difficulty concentrating?",
      "Being \u201csuper-alert\u201d or watchful or on guard?",
      "Feeling jumpy or easily startled?"
    ]),
    score: (values) => {
      // How many items in a group are rated Moderately (3) or higher
      const count = (first, last) => part(values, first, last).filter((value) => value >= 3).length;
      const pattern = count(1, 5) >= 1 && count(6, 12) >= 3 && count(13, 17) >= 2;
      const details = { reliving: sum(part(values, 1, 5)), avoidance_numbing: sum(part(values, 6, 12)), arousal: sum(part(values, 13, 17)), symptom_pattern_met: yesNo(pattern) };
      return {
        score: sum(values), max: 85, details: details,
        text: "Lowest possible is 17. Reliving " + details.reliving + ", avoidance and numbing " + details.avoidance_numbing + ", arousal " + details.arousal + ". DSM-IV symptom pattern met: " + yesNo(pattern) + ".",
        note: "Suggested cut points depend on the setting: 30 to 35 for general screening, 36 to 44 for specialized clinics such as brain injury or pain, and 45 to 50 for mental health clinics. This older form follows DSM-IV. Its scores cannot be swapped with PCL-5 scores. This is not a diagnosis."
      };
    }
  };

  // Mississippi Scale. The answer words differ from item to item, as printed.
  const TRUE_SLIGHT = ["Not at all true", "Slightly true", "Somewhat true", "Very true", "Extremely true"];
  const TRUE_FREQUENT = ["Never true", "Rarely true", "Sometimes true", "Frequently true", "Very frequently true"];
  const TRUE_RARE = ["Not at all true", "Rarely true", "Somewhat true", "Very true", "Extremely true"];
  const FREQUENT = ["Never", "Rarely", "Sometimes", "Frequently", "Very frequently"];
  const ALMOST_ALWAYS = ["Never", "Rarely", "Sometimes", "Frequently", "Almost always"];
  // These describe doing well, so their answers count in reverse.
  const MISSISSIPPI_REVERSED = [2, 6, 11, 17, 19, 22, 24, 27, 30, 34];

  forms["m-ptsd"] = {
    name: "M-PTSD", first: 1, stacked: false,
    lead: "Mississippi Scale. 35 statements, for veterans. This takes about 10 to 15 minutes. You can stop at any time.",
    instructions: "Please choose the answer that best describes how you feel about each statement. The answer words change from one statement to the next.",
    items: [
      ["Before I entered the military, I had more close friends than I have now.", TRUE_SLIGHT],
      ["I do not feel guilt over things that I did in the military.", ["Never true", "Rarely true", "Sometimes true", "Usually true", "Always true"]],
      ["If someone pushes me too far, I am likely to become violent.", ["Very unlikely", "Unlikely", "Somewhat unlikely", "Very likely", "Extremely likely"]],
      ["If something happens that reminds me of the military, I become very distressed and upset.", FREQUENT],
      ["The people who know me best are afraid of me.", TRUE_FREQUENT],
      ["I am able to get emotionally close to others.", FREQUENT],
      ["I have nightmares of experiences in the military that really happened.", FREQUENT],
      ["When I think of some of the things that I did in the military, I wish I were dead.", TRUE_FREQUENT],
      ["It seems as if I have no feelings.", ["Not at all true", "Rarely true", "Sometimes true", "Frequently true", "Very frequently true"]],
      ["Lately, I have felt like killing myself.", TRUE_SLIGHT],
      ["I fall asleep, stay asleep and awaken only when the alarm goes off.", FREQUENT],
      ["I wonder why I am still alive when others died in the military.", FREQUENT],
      ["Being in certain situations makes me feel as though I am back in the military.", FREQUENT],
      ["My dreams at night are so real that I waken in a cold sweat and force myself to stay awake.", FREQUENT],
      ["I feel like I cannot go on.", ["Not at all true", "Rarely true", "Sometimes true", "Very true", "Almost always true"]],
      ["I do not laugh or cry at the same things other people do.", TRUE_RARE],
      ["I still enjoy doing many things that I used to enjoy.", ["Never true", "Rarely true", "Sometimes true", "Very true", "Always true"]],
      ["Daydreams are very real and frightening.", TRUE_FREQUENT],
      ["I have found it easy to keep a job since my separation from the military.", TRUE_SLIGHT],
      ["I have trouble concentrating on tasks.", TRUE_FREQUENT],
      ["I have cried for no good reason.", FREQUENT],
      ["I enjoy the company of others.", FREQUENT],
      ["I am frightened by my urges.", FREQUENT],
      ["I fall asleep easily at night.", FREQUENT],
      ["Unexpected noises make me jump.", FREQUENT],
      ["No one understands how I feel, not even my family.", TRUE_RARE],
      ["I am an easy-going, even-tempered person.", ["Never", "Rarely", "Sometimes", "Usually", "Very much so"]],
      ["I feel there are certain things that I did in the military that I can never tell anyone, because no one would ever understand.", ["Not at all true", "Slightly true", "Somewhat true", "True", "Very true"]],
      ["There have been times when I used alcohol (or other drugs) to help me sleep or to make me forget about things that happened while I was in the service.", ["Never", "Infrequently", "Sometimes", "Frequently", "Very frequently"]],
      ["I feel comfortable when I am in a crowd.", ["Never", "Rarely", "Sometimes", "Usually", "Always"]],
      ["I lose my cool and explode over minor everyday things.", FREQUENT],
      ["I am afraid to go to sleep at night.", ALMOST_ALWAYS],
      ["I try to stay away from anything that will remind me of things which happened while I was in the military.", ALMOST_ALWAYS],
      ["My memory is as good as it ever was.", ["Not at all true", "Rarely true", "Somewhat true", "Usually true", "Almost always true"]],
      ["I have a hard time expressing my feelings, even to the people I care about.", ["Not at all true", "Rarely true", "Sometimes true", "Frequently true", "Almost always true"]]
    ].map(([text, choices]) => ({ text: text, choices: choices, stacked: choices.includes("Infrequently") ? true : undefined })),  // that word is too wide for a row
    score: (values) => {
      // Any answer above the lowest on these three items shows the safety message.
      const details = { wish_dead_item: values[7], suicide_item: values[9], cannot_go_on_item: values[14] };
      return {
        score: sum(values.map((value, i) => (MISSISSIPPI_REVERSED.includes(i + 1) ? 6 - value : value))), max: 175,
        details: details,
        text: "Lowest possible is 35. Wish I were dead (item 8): " + values[7] + " of 5. Felt like killing myself (item 10): " + values[9] + " of 5. Cannot go on (item 15): " + values[14] + " of 5.",
        note: "In the original study, average scores were 130 for veterans with PTSD, 86 for psychiatric patients without PTSD, and 76 for well-adjusted veterans. This scale follows DSM-III. It is not a diagnosis.",
        safety: Object.values(details).some((value) => value > 1) ? "Some of your answers suggest you may be having thoughts of death or suicide, or feeling that you cannot go on. You do not have to face this alone. Please tell the study team now. This page does not alert anyone for you. In the United States, call 988 at any time for free crisis support. Veterans and service members can call 988 and press 1, or text 838255. If you might act on these thoughts, call 911 or go to the nearest emergency room." : ""
      };
    }
  };

  // PC-PTSD-5, a short screen. "No" to the first question ends it with a score of 0.
  const hadEvent = (values) => values[0] === 1;
  forms["pc-ptsd-5"] = {
    name: "PC-PTSD-5", plain: true,
    lead: "A short screen with up to 6 yes or no questions. This takes about 2 minutes.",
    instructions: "Sometimes things happen to people that are unusually or especially frightening, horrible, or traumatic. For example: a serious accident or fire; a physical or sexual assault or abuse; an earthquake or flood; a war; seeing someone be killed or seriously injured; having a loved one die through homicide or suicide.",
    choices: ["No", "Yes"],
    items: [{ text: "Have you ever experienced this kind of event?", label: "Event" }].concat([
      "Had nightmares about the event(s) or thought about the event(s) when you did not want to?",
      "Tried hard not to think about the event(s) or went out of your way to avoid situations that reminded you of the event(s)?",
      "Been constantly on guard, watchful, or easily startled?",
      "Felt numb or detached from people, activities, or your surroundings?",
      "Felt guilty or unable to stop blaming yourself or others for the event(s) or any problems the event(s) may have caused?"
    ].map((text, i) => ({ text: text, label: String(i + 1), show: hadEvent, heading: i ? "" : "In the past month, have you\u2026" }))),
    score: (values) => {
      const total = sum(values.slice(1));
      return {
        score: total, max: 5,
        details: { trauma_reported: yesNo(hadEvent(values)), at_or_above_4: yesNo(total >= 4) },
        text: "Traumatic event reported: " + yesNo(hadEvent(values)) + ". At or above 4: " + yesNo(total >= 4) + ".",
        note: "The National Center for PTSD found 4 worked best overall and for men, but missed many women with PTSD. Consider a lower cut point for women. A positive screen needs a full assessment."
      };
    }
  };

  /* ---- Combat and deployment -------------------------------------------------- */

  // Combat Exposure Scale. Items have different weights, set by the scoring sheet.
  const CES_WEIGHTS = [2, 1, 2, 1, 1, 2, 2];
  forms.ces = {
    name: "CES", first: 1, stacked: false,
    lead: "Combat Exposure Scale. 7 questions about combat. This takes about 3 minutes. You can stop at any time.",
    instructions: "Please choose the answer that best describes your experience.",
    items: [
      ["Did you ever go on combat patrols or have other dangerous duty?", ["No", "1-3 times", "4-12 times", "13-50 times", "51+ times"]],
      ["Were you ever under enemy fire?", ["Never", "<1 month", "1-3 months", "4-6 months", "7+ months"]],
      ["Were you ever surrounded by the enemy?", ["No", "1-2 times", "3-12 times", "13-25 times", "26+ times"]],
      ["What percentage of the soldiers in your unit were killed (KIA), wounded or missing in action (MIA)?", ["None", "1-25%", "26-50%", "51-75%", "76% or more"]],
      ["How often did you fire rounds at the enemy?", ["Never", "1-2 times", "3-12 times", "13-50 times", "51+ times"]],
      ["How often did you see someone hit by incoming or outgoing rounds?", ["Never", "1-2 times", "3-12 times", "13-50 times", "51+ times"]],
      ["How often were you in danger of being injured or killed (i.e., being pinned down, overrun, ambushed, near miss, etc.)?", ["Never", "1-2 times", "3-12 times", "13-50 times", "51+ times"]]
    ].map(([text, choices]) => ({ text: text, choices: choices })),
    score: (values) => {
      // Subtract 1 from each answer, then weight it. Items 3 and 4 stop at 3.
      const total = sum(values.map((value, i) => Math.min(value - 1, i === 2 || i === 3 ? 3 : 4) * CES_WEIGHTS[i]));
      const range = rangeOf(total, [[33, "Heavy"], [25, "Moderate to heavy"], [17, "Moderate"], [9, "Light to moderate"], [0, "Light"]]);
      return {
        score: total, max: 41, details: { exposure_range: range }, text: "Combat exposure: " + range.toLowerCase() + ".",
        note: "Ranges start at 9, 17, 25, and 33. This measures exposure, not symptoms."
      };
    }
  };

  // DRRI-2 Warfare Exposure, Short Form
  forms["drri-2-we-sf"] = {
    name: "DRRI-2 WE-SF", first: 1,
    lead: "9 questions about your most recent deployment. This takes about 2 minutes. You can stop at any time.",
    instructions: "The statements below are about your warfare experiences during your most recent deployment. As used in these statements, the term \u201cunit\u201d refers to those you lived and worked with on a daily basis during deployment. Please choose a response for each item to indicate how often you experienced the circumstances.",
    choices: ["Never", "Once or twice", "Several times over entire deployment", "A few times each month", "A few times each week", "Daily or almost daily"],
    items: asItems([
      "I saw the bodies of dead enemy combatants.",
      "I encountered land or water mines, booby traps, or roadside bombs (for example, IEDs).",
      "I saw refugees who had lost their homes or belongings.",
      "I fired my weapon at enemy combatants.",
      "I saw civilians after they had been severely wounded or disfigured.",
      "I was involved in searching and/or disarming potential enemy combatants.",
      "I went on combat patrols or missions.",
      "I personally witnessed someone from my unit or an ally unit being seriously wounded or killed.",
      "I was exposed to hostile incoming fire."
    ].map((text) => "During deployment\u2026 " + text)),
    score: (values) => ({
      score: sum(values), max: 54, details: {}, text: "Lowest possible is 9.",
      note: "Higher means more exposure to warfare. There are no cut points. This measures exposure, not symptoms."
    })
  };

  /* ---- Moral injury ------------------------------------------------------------ */

  // MIDS. Part Two is asked only if any Part One answer is above 0.
  const MIDS_CHOICES = ["Not at all", "A little", "Moderately", "Quite a bit", "Extremely"];
  const anyExposure = (values) => part(values, 1, 6).some((value) => value > 0);
  forms.mids = {
    name: "MIDS",
    lead: "Moral Injury and Distress Scale. Up to 27 questions. This takes about 5 to 10 minutes. You can stop at any time.",
    instructions: "People sometimes experience, witness, or learn about situations that go against their deeply held moral beliefs and values. They may: 1) act against their morals and values by doing something, 2) fail to do something, or 3) witness others commit highly unethical acts.\n\nFor example, healthcare workers or first responders may have to make decisions that affect the wellbeing or survival of others or cannot do enough to save someone, parents may make ethically-challenging decisions that end up hurting their children, military service members may cause harm or fail to protect others during war, drivers may get in an accident where others are hurt, border patrol or police may receive orders that contradict their morals/values (e.g., hurting others based on race or immigration status), people may witness others or even their leaders take part in acts that get others hurt or killed.\n\nPlease think about whether you have ever done something, failed to do something, or witnessed an event that went against your own deeply held morals or values. We are focused here on major events that significantly impacted your life rather than smaller scale experiences, such as hurting someone by telling a white lie. Indicate below how much the following statements are true for you.\n\nDo not type or say what the event was.",
    choices: MIDS_CHOICES,
    items: [
      ["1", "I acted in ways that violated my own morals or values."],
      ["1a", "I am bothered by what I did."],
      ["2", "I violated my own morals or values by failing to do something I should have done."],
      ["2a", "I am bothered by what I did not do."],
      ["3", "I saw things that violated my own morals or values."],
      ["3a", "I am bothered by what I saw."]
    ].map(([label, text]) => ({ label: "Part 1, " + label, text: text })).concat([
      { label: "How often", text: "How often did this event or series of events occur?", choices: ["1 time", "A few times", "Often", "Very often"], plain: true, show: anyExposure,
        heading: "Pick the event or series of events, from the list above, that is most troubling to you or that you think about the most." },
      { label: "Years ago", text: "How long ago did the event(s) occur? Years:", number: 100, show: anyExposure },
      { label: "Months ago", text: "And months:", number: 11, show: anyExposure }
    ], [
      "I think about how I should have been able to do more.",
      "I have withdrawn from others more often.",
      "I feel guilty.",
      "I doubt my own judgement.",
      "I do not feel like I deserve to be happy.",
      "I self-sabotage things in my life more often (relationships, things at work).",
      "I feel helpless.",
      "My life feels like it has less purpose.",
      "I am worried that bad things will happen to me or my loved ones.",
      "I have punished myself.",
      "I feel disgusted.",
      "I do not seek support because I feel like I do not deserve it.",
      "I do not seek support because I worry others would not understand.",
      "I feel betrayed by leaders or institutions.",
      "I feel powerless.",
      "I should not be forgiven.",
      "My spirituality/faith is no longer a source of comfort.",
      "I do not take good care of myself."
    ].map((text, i) => ({
      label: "Part 2, " + (i + 1), text: text, show: anyExposure,
      heading: i ? "" : "Keeping the most distressing event(s) and their impact on your life in mind, indicate how true each of the following statements was for you over the last month: Because of what I did, failed to do, or witnessed that went against my morals and values\u2026"
    }))),
    score: (values) => {
      const total = sum(values.slice(9));  // Part Two only. 0 when it was not asked
      const asked = anyExposure(values);
      return {
        score: total, max: 72,
        details: {
          acted: values[0] + values[1], failed_to_act: values[2] + values[3], witnessed: values[4] + values[5],
          moral_event_reported: yesNo(asked), event_frequency: asked ? ["1 time", "A few times", "Often", "Very often"][values[6]] : "",
          years_since_event: values[7] ?? "", months_since_event: values[8] ?? "", at_or_above_27: yesNo(total >= 27)
        },
        text: "Morally distressing event reported: " + yesNo(asked) + ". At or above 27: " + yesNo(total >= 27) + ".",
        note: "The authors recommend a cut score of 27 for moral injury that affects health or daily life. Moral injury is not a diagnosis."
      };
    }
  };

  /* ---- Brain injury symptoms ------------------------------------------------------ */

  // NSI. The three groups are the ones listed on the source form.
  const NSI_GROUPS = { somatic_sensory: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12], affective: [4, 17, 18, 19, 20, 21, 22], cognitive: [13, 14, 15, 16] };
  forms.nsi = {
    name: "NSI",
    lead: "Neurobehavioral Symptom Inventory. 22 symptoms over the last 2 weeks. This takes about 5 minutes.",
    instructions: "Please rate the following symptoms with regard to how much they have disturbed you IN THE LAST 2 WEEKS. The purpose of this inventory is to track symptoms over time.\n\n0 = None: Rarely if ever present; not a problem at all.\n1 = Mild: Occasionally present, but it does not disrupt my activities; I can usually continue what I\u2019m doing; doesn\u2019t really concern me.\n2 = Moderate: Often present, occasionally disrupts my activities; I can usually continue what I\u2019m doing with some effort; I feel somewhat concerned.\n3 = Severe: Frequently present and disrupts activities; I can only do things that are fairly simple or take little effort; I feel I need help.\n4 = Very severe: Almost always present and I have been unable to perform at work, school or home due to this problem; I probably cannot function without help.",
    choices: ["None", "Mild", "Moderate", "Severe", "Very severe"],
    items: asItems([
      "Feeling dizzy", "Loss of balance", "Poor coordination, clumsy", "Headaches", "Nausea",
      "Vision problems, blurring, trouble seeing", "Sensitivity to light", "Hearing difficulty", "Sensitivity to noise",
      "Numbness or tingling on parts of my body", "Change in taste and/or smell", "Loss of appetite, or increased appetite",
      "Poor concentration, can\u2019t pay attention, easily distracted", "Forgetfulness, can\u2019t remember things", "Difficulty making decisions",
      "Slowed thinking, difficulty getting organized, can\u2019t finish things", "Fatigue, loss of energy, getting tired easily",
      "Difficulty falling or staying asleep", "Feeling anxious or tense", "Feeling depressed or sad", "Irritability, easily annoyed",
      "Poor frustration tolerance, feeling easily overwhelmed by things"
    ]),
    score: (values) => {
      const details = {};
      Object.entries(NSI_GROUPS).forEach(([group, items]) => { details[group] = sum(items.map((number) => values[number - 1])); });
      return {
        score: sum(values), max: 88, details: details,
        text: "Body and senses " + details.somatic_sensory + " of 44, mood and energy " + details.affective + " of 28, thinking " + details.cognitive + " of 16.",
        note: "Use this to follow the same person over time. It has no cut point here and does not show whether someone had a brain injury."
      };
    }
  };

  /* ---- Well-being and arts programs ------------------------------------------------- */

  // Satisfaction With Life Scale
  forms.swls = {
    name: "SWLS", first: 1,
    lead: "Satisfaction With Life Scale. 5 statements. This takes about 1 minute.",
    instructions: "Below are five statements that you may agree or disagree with. Indicate your agreement with each item. Please be open and honest in your responding.",
    choices: ["Strongly disagree", "Disagree", "Slightly disagree", "Neither agree nor disagree", "Slightly agree", "Agree", "Strongly agree"],
    items: asItems([
      "In most ways my life is close to my ideal.",
      "The conditions of my life are excellent.",
      "I am satisfied with my life.",
      "So far I have gotten the important things I want in life.",
      "If I could live my life over, I would change almost nothing."
    ]),
    score: (values) => {
      const total = sum(values);
      const range = rangeOf(total, [[31, "Extremely satisfied"], [26, "Satisfied"], [21, "Slightly satisfied"], [20, "Neutral"], [15, "Slightly dissatisfied"], [10, "Dissatisfied"], [5, "Extremely dissatisfied"]]);
      return { score: total, max: 35, details: { satisfaction_range: range }, text: "Lowest possible is 5. Range: " + range.toLowerCase() + ".", note: "Higher means more satisfied with life." };
    }
  };

  // PROMIS-29. Seven topics with 4 items each, then one pain rating. Each topic
  // is added up (4 to 20) and turned into a T-score with the table in the
  // scoring manual. T-scores average 50 in the US general population, and
  // every 10 points is one standard deviation.
  const HOW_OFTEN = ["Never", "Rarely", "Sometimes", "Often", "Always"];
  const HOW_USUAL = ["Never", "Rarely", "Sometimes", "Usually", "Always"];
  const HOW_MUCH = ["Not at all", "A little bit", "Somewhat", "Quite a bit", "Very much"];
  const PAST_WEEK = "in the past 7 days\u2026";
  // table: the T-score for a total of 4, then 5, and so on up to 20
  const PROMIS_TOPICS = [
    { column: "physical_function_t", name: "Physical function",
      table: [22.5, 26.6, 28.9, 30.5, 31.9, 33.2, 34.4, 35.6, 36.7, 37.9, 39.2, 40.5, 41.9, 43.5, 45.5, 48.3, 57.0],
      choices: ["Without any difficulty", "With a little difficulty", "With some difficulty", "With much difficulty", "Unable to do"], descending: true,
      items: ["Are you able to do chores such as vacuuming or yard work?", "Are you able to go up and down stairs at a normal pace?",
        "Are you able to go for a walk of at least 15 minutes?", "Are you able to run errands and shop?"] },
    { column: "anxiety_t", name: "Anxiety", when: PAST_WEEK,
      table: [40.3, 48.0, 51.2, 53.7, 55.8, 57.7, 59.5, 61.4, 63.4, 65.3, 67.3, 69.3, 71.2, 73.3, 75.4, 77.9, 81.6],
      choices: HOW_OFTEN,
      items: ["I felt fearful", "I found it hard to focus on anything other than my anxiety", "My worries overwhelmed me", "I felt uneasy"] },
    { column: "depression_t", name: "Depression", when: PAST_WEEK,
      table: [41.0, 49.0, 51.8, 53.9, 55.7, 57.3, 58.9, 60.5, 62.2, 63.9, 65.7, 67.5, 69.4, 71.2, 73.3, 75.7, 79.4],
      choices: HOW_OFTEN,
      items: ["I felt worthless", "I felt helpless", "I felt depressed", "I felt hopeless"] },
    { column: "fatigue_t", name: "Fatigue", when: "during the past 7 days\u2026",
      table: [33.7, 39.7, 43.1, 46.0, 48.6, 51.0, 53.1, 55.1, 57.0, 58.8, 60.7, 62.7, 64.6, 66.7, 69.0, 71.6, 75.8],
      choices: HOW_MUCH,
      items: ["I feel fatigued", "I have trouble starting things because I am tired", "How run-down did you feel on average?", "How fatigued were you on average?"] },
    { column: "sleep_disturbance_t", name: "Sleep disturbance", when: PAST_WEEK,
      table: [32.0, 37.5, 41.1, 43.8, 46.2, 48.4, 50.5, 52.4, 54.3, 56.1, 57.9, 59.8, 61.7, 63.8, 66.0, 68.8, 73.3],
      choices: HOW_MUCH,
      // The first two describe good sleep, so their first answer is worth the most.
      items: [{ text: "My sleep quality was", choices: ["Very poor", "Poor", "Fair", "Good", "Very good"], descending: true },
        { text: "My sleep was refreshing.", descending: true }, "I had a problem with my sleep", "I had difficulty falling asleep"] },
    { column: "social_participation_t", name: "Ability to participate in social roles and activities",
      table: [27.5, 31.8, 34.0, 35.7, 37.3, 38.8, 40.5, 42.3, 44.2, 46.2, 48.1, 50.0, 51.9, 53.7, 55.8, 58.3, 64.2],
      choices: HOW_USUAL, descending: true,
      items: ["I have trouble doing all of my regular leisure activities with others", "I have trouble doing all of the family activities that I want to do",
        "I have trouble doing all of my usual work (include work at home)", "I have trouble doing all of the activities with friends that I want to do"] },
    { column: "pain_interference_t", name: "Pain interference", when: PAST_WEEK,
      table: [41.6, 49.6, 52.0, 53.9, 55.6, 57.1, 58.5, 59.9, 61.2, 62.5, 63.8, 65.2, 66.6, 68.0, 69.7, 71.6, 75.6],
      choices: HOW_MUCH,
      items: ["How much did pain interfere with your day to day activities?", "How much did pain interfere with work around the home?",
        "How much did pain interfere with your ability to participate in social activities?", "How much did pain interfere with your household chores?"] }
  ];
  forms["promis-29"] = {
    name: "PROMIS-29", first: 1, plain: true, stacked: false,
    lead: "PROMIS-29 Profile v2.1. 29 questions about health and daily life. This takes about 5 minutes.",
    instructions: "Please respond to each question or statement by choosing one answer.",
    choices: HOW_MUCH,
    items: PROMIS_TOPICS.flatMap((topic) => topic.items.map((item, i) => Object.assign(
      { choices: topic.choices, descending: topic.descending, heading: i === 0 ? topic.name + (topic.when ? ": " + topic.when : "") : "" },
      typeof item === "string" ? { text: item } : item
    ))).concat({
      text: "How would you rate your pain on average?", note: "0 = no pain, 10 = worst pain imaginable", heading: "Pain intensity: " + PAST_WEEK,
      choices: Array.from({ length: 11 }, (_, number) => String(number)), first: 0, scale: true
    }),
    score: (values) => {
      const details = {};
      // Topic 0 is items 1 to 4, topic 1 is items 5 to 8, and so on.
      PROMIS_TOPICS.forEach((topic, i) => { details[topic.column] = topic.table[sum(values.slice(4 * i, 4 * i + 4)) - 4]; });
      details.pain_intensity = values[28];
      return {
        score: "", max: "", details: details,
        text: "T-scores: " + PROMIS_TOPICS.map((topic) => topic.name.toLowerCase() + " " + details[topic.column]).join(", ") + ". Pain intensity " + values[28] + " of 10.",
        note: "50 is average for the US general population, and 10 points is one standard deviation. Higher means more of what is named: better for physical function and social roles, worse for the others. There is no total."
      };
    }
  };

  // PANAS, 20 feelings. The two forms differ only in the time they ask about.
  const PANAS_WORDS = ["Interested", "Distressed", "Excited", "Upset", "Strong", "Guilty", "Scared", "Hostile", "Enthusiastic", "Proud",
    "Irritable", "Alert", "Ashamed", "Inspired", "Nervous", "Determined", "Attentive", "Jittery", "Active", "Afraid"];
  const PANAS_POSITIVE = [1, 3, 5, 9, 10, 12, 14, 16, 17, 19];  // the other ten are negative
  [["panas", "PANAS past week", "you have felt this way during the past week"],
    ["panas-now", "PANAS right now", "you feel this way right now, that is, at the present moment"]].forEach(([key, name, time]) => {
    forms[key] = {
      name: name, first: 1,
      lead: "20 words about feelings. This takes about 3 minutes.",
      instructions: "This scale consists of a number of words that describe different feelings and emotions. Read each item and then mark the appropriate answer for that word. Indicate to what extent " + time + ".",
      choices: ["Very slightly or not at all", "A little", "Moderately", "Quite a bit", "Extremely"],
      items: asItems(PANAS_WORDS),
      score: (values) => {
        const positive = sum(values.filter((_, i) => PANAS_POSITIVE.includes(i + 1)));
        const negative = sum(values) - positive;
        return {
          score: "", max: "", details: { positive_affect: positive, negative_affect: negative },
          text: "Positive affect " + positive + ", negative affect " + negative + ". Each runs from 10 to 50.",
          note: "The two scores are separate and are not added together. Higher means more of that kind of feeling. There are no cut points."
        };
      }
    };
  });

  // Session ratings. The before and after forms are the same apart from the name.
  // [column in the record, words on the page, what 0 means, what 10 means]
  const SESSION_TOPICS = [
    ["pain", "Pain"], ["stress", "Stress"], ["anxiety", "Anxiety"], ["fatigue", "Fatigue"], ["worries", "Worries"],
    ["physical_tension", "Physical tension"], ["sadness", "Sadness"], ["anger", "Anger"],
    ["ability_to_focus", "Ability to focus", "very poor", "very good"], ["well_being", "Overall well-being", "very poor", "very good"]
  ];
  ["before", "after"].forEach((when) => {
    forms["session-" + when] = {
      name: "Session ratings " + when, scale: true, plain: true,
      lead: "10 quick ratings, " + (when === "before" ? "just before" : "right after") + " an art, music, or other therapy session. This takes about 1 minute.",
      instructions: "Rate how you feel right now, from 0 to 10. Read what 0 and 10 mean for each one, because the last two are different.",
      choices: Array.from({ length: 11 }, (_, number) => String(number)),
      items: SESSION_TOPICS.map(([, text, low, high]) => ({ text: text, note: "0 = " + (low || "none") + ", 10 = " + (high || "worst possible") })),
      score: (values) => ({
        score: "", max: "",
        details: Object.fromEntries(SESSION_TOPICS.map(([column], i) => [column, values[i]])),
        text: SESSION_TOPICS.map(([, text], i) => text + " " + values[i]).join(", ") + ".",
        note: "There is no total. Compare each rating before and after the same session. For the first eight, lower is better. For focus and well-being, higher is better."
      })
    };
  });

  // Creative Forces Participant Outcomes Survey, without the questions about
  // age, race, gender, and military role. Those would add identifying details.
  const AGREE_4 = ["Strongly disagree", "Disagree", "Agree", "Strongly agree"];
  const HOURS = ["Less than 1 hour total", "1 to 3 hours total", "4 to 5 hours total", "6 to 9 hours total", "10 or more hours total", "There have been no activities for me to be involved in during the past 30 days"];
  const TOOK_PART = ["Very often", "Often", "Occasionally", "Rarely", "Never", "I attended no meetings or events in the past 30 days", "The group held no meetings or events in the past 30 days"];
  forms["creative-forces"] = {
    name: "Creative Forces survey", first: 1,
    lead: "Questions about the arts, your life, and support from others. This takes about 10 minutes. You can stop at any time.",
    instructions: "This is the pilot version of the Creative Forces Participant Outcomes Survey from the National Endowment for the Arts. Choose one answer for each question.",
    choices: ["Strongly disagree", "Disagree", "Mixed or neither agree nor disagree", "Agree", "Strongly agree"],
    items: [
      { label: "I-1", text: "How would you rate your quality of life?", choices: ["Very poor", "Poor", "Neither poor nor good", "Good", "Very good"], heading: "Your health and well-being" },
      { label: "I-2", text: "How satisfied are you with your health?", choices: ["Very dissatisfied", "Dissatisfied", "Neither satisfied nor dissatisfied", "Satisfied", "Very satisfied"], stacked: true },
      { label: "II-1", text: "In the past 30 days, approximately how many total hours have you been involved in any of your group\u2019s activities (including events or meetings)?", choices: HOURS, plain: true, stacked: true, heading: "Taking part" },
      { label: "II-2", text: "When I attended meetings or events in the past 30 days, I took part in the activities.", choices: TOOK_PART, plain: true, stacked: true }
    ].concat([
      ["1a", "Through arts engagement, I: Understand myself better."],
      ["1b", "Through arts engagement, I: Understand the things that matter most to me."],
      ["1c", "Through arts engagement, I: Feel understood by others."],
      ["1d", "Through arts engagement, I: Understand others better."],
      ["1e", "Through arts engagement, I: Feel more connected to the civilian community."],
      ["1f", "Through arts engagement, I: Feel connected to the civilian community."],
      ["1g", "Through arts engagement, I: I am able to take chances in a safe, supportive environment."],
      ["1h", "Through arts engagement, I: Learn and improve creative skills."],
      ["2", "Arts engagement improves my physical health."],
      ["3", "Arts engagement has a positive effect on my relationships with family or close friends."],
      ["4", "I enjoy getting lost in the process of engaging with the arts."],
      ["5", "My concentration improves when I\u2019m fully absorbed in the arts."],
      ["6", "Being absorbed in the arts enables me to clarify thoughts or ideas I didn\u2019t fully understand before."],
      ["7", "I am optimistic and hopeful about the future."],
      ["8", "I am grateful for people or opportunities in my life."],
      ["9", "I am proud of myself."],
      ["10", "I am kind and understanding towards myself when I am going through a hard time."],
      ["11", "I am open minded to trying new experiences."],
      ["12", "I approach life with excitement and energy."],
      ["13", "I have purpose in my life."],
      ["14", "I have personal goals that I am working on achieving."],
      ["15", "I have a sense of direction in my life."],
      ["16", "I am working towards a common goal with other people."],
      ["17", "I feel part of something bigger than myself."],
      ["18", "My role in my family, work, or community is a positive source of self-worth and connection to others."],
      ["19", "I put time and effort into helping others."],
      ["20", "I feel a sense of belonging to a larger community."],
      ["21", "I feel connected to my local community."],
      ["22", "I participate in leadership activities that increase my sense of purpose."],
      ["23", "I participate in community service activities that increase my sense of purpose."],
      ["24", "I feel like a leader in my community."],
      ["25", "I tend to bounce back quickly after hard times."],
      ["26", "I have a hard time making it through stressful events."],
      ["27", "It does not take me long to recover from a stressful event."],
      ["28", "It is hard for me to snap back when something bad happens."],
      ["29", "I usually come through difficult times with little trouble."],
      ["30", "I tend to take a long time to get over set-backs in my life."],
      ["31", "There are people I can depend on to help me if I really need it."],
      ["32", "I have close relationships that provide me with a sense of emotional security and well-being."],
      ["33", "There is someone I could talk to about important decisions in my life."],
      ["34", "I have relationships where my competence and skill are recognized."],
      ["35", "I feel part of a group of people who share my attitudes and beliefs."],
      ["36", "There are people I can count on in an emergency."]
    ].map(([label, text]) => ({
      label: "III-" + label, text: text, choices: Number(label) >= 31 ? AGREE_4 : undefined,
      heading: label === "1a" ? "The arts and you. Arts engagement refers to a range of receptive to participatory arts engagement including attending, viewing or listening to works of art, as well as performing or making art. Examples include watching a performance, viewing an exhibition, painting a picture, writing or performing a song, etc."
        : label === "31" ? "For the next 6 questions, there are only four rating choices for assessing the quality of your close relationships and how well you feel supported." : ""
    }))),
    score: (values) => {
      // Positions in the list: 1-4 sections I and II, 5-17 arts, 18-29 purpose,
      // 30-35 citizenship, 36-41 resilience, 42-47 support.
      const percent = (answers) => Math.round(250 * (sum(answers) / answers.length - 1)) / 10;  // 1 to 5 becomes 0 to 100
      const details = {
        quality_of_life: values[0], health_satisfaction: values[1], activity_hours: HOURS[values[2] - 1], took_part: TOOK_PART[values[3] - 1],
        arts_benefit_mean: mean(part(values, 5, 17)), sense_of_purpose: percent(part(values, 18, 29)), engaged_citizenship: percent(part(values, 30, 35)),
        // Every second resilience item is worded in reverse
        resilience_mean: mean(part(values, 36, 41).map((value, i) => (i % 2 ? 6 - value : value))),
        social_support: sum(part(values, 42, 47))
      };
      return {
        score: "", max: "", details: details,
        text: "Arts benefit " + details.arts_benefit_mean + " of 5. Sense of purpose " + details.sense_of_purpose + " of 100. Engaged citizenship " + details.engaged_citizenship + " of 100. Resilience " + details.resilience_mean + " of 5. Social support " + details.social_support + " of 24. Quality of life " + details.quality_of_life + " of 5. Satisfaction with health " + details.health_satisfaction + " of 5.",
        note: "The survey has no single total. Higher is better on every part. Credits: Enriched Life Scale, Team Red, White & Blue (2017), Tampa, Florida; Brief Resilience Scale, Smith and others (2008); Social Provisions Scale, Cutrona and Russell (1987); WHOQOL-BREF, World Health Organization."
      };
    }
  };
})();
