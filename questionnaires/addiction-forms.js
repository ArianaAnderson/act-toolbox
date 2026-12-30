/* ==========================================================================
   Alcohol, drug, gambling, pain, and loneliness questionnaires
   ==========================================================================
   These cover problems that often come with PTSD. They add to the list in
   forms.js, which explains how a form is written. Load this file after forms.js.
   veterans/index.html explains the problems in plain words.

   SOURCES. Every form here is free to use. Items are word for word unless noted.
     AUDIT-C    Bush and others 1998. VA and Defense Department wording:
                https://www.health.mil/Reference-Center/Publications/2021/05/24/Management-of-Substance-Use-Disorders-Screening-and-Treatment-Pocket-Card
                Public domain: https://coepes.nih.gov/sites/default/files/2020-12/audit-C.pdf
                Questions 2 and 3 are skipped, and count as 0, after "Never":
                https://www.pbm.va.gov/academicDetailingService/Documents/Academic_Detailing_Educational_Material_Catalog/AUD_Provider_AD_Quick_Reference_Guide.pdf
     TAPS       McNeely and others 2016, National Institute on Drug Abuse (NIDA).
                Items: https://cde.nida.nih.gov/system/files/TAPS%20Tool%20Parts%20I%20and%20II%20V2.pdf
                Scoring: https://nida.nih.gov/taps2
                Two differences: one added question chooses between the 4-drink
                and 5-drink wording, and the box asking which other drugs were
                used is left out, so no drug names are typed in.
     CUDIT-R    Adamson and others 2010. No permission needed.
                https://www.phenxtoolkit.org/protocols/view/510310
     BAM        Brief Addiction Monitor, Continuous version (BAM-R), Department
                of Veterans Affairs. Public domain. For people in addiction
                treatment. It is not a screen.
                Items: https://www.mentalhealth.va.gov/healthcare-providers/docs/VA_OMH_BAM_Continuous_Questionnaire_508.pdf
                Scoring: https://www.mentalhealth.va.gov/healthcare-providers/docs/VA_OMH_The_Brief_Addiction-Monitor_Instuctions_508.pdf
     BBGS       Brief Biosocial Gambling Screen. Gebauer, LaBrie, and Shaffer
                2010. Free from the Division on Addiction, Cambridge Health
                Alliance: https://www.divisiononaddiction.org/outreach-resources/gdsd/toolkit/bbgs/
     PEG        Krebs and others 2009. Public domain.
                https://www.ccdor.research.va.gov/CCDORRESEARCH/Resources/PEG_3itempainscale.pdf
     UCLA-3     Hughes, Waite, Hawkley, and Cacioppo 2004, from the UCLA
                Loneliness Scale. Free for nonprofit research:
                https://peplau.psych.ucla.edu/loneliness/
                Items: https://pmc.ncbi.nlm.nih.gov/articles/PMC2394670/
                Made to be read aloud. Here the person reads it.

   PRIVACY. TAPS, CUDIT-R, and BAM ask about illegal drugs. Read "Alcohol and
   drug answers" in docs/PRIVACY_SECURITY.md before using them in a study.
   ========================================================================== */

(function () {
  "use strict";

  const { sum, yesNo, forms } = ACT_FORMS;
  const YES_NO = ["No", "Yes"];

  // Where to get help. SAMHSA is the federal substance use agency:
  // https://www.samhsa.gov/find-help/helplines/national-helpline
  const HELP = "This is not a diagnosis. If alcohol or drugs worry you, SAMHSA's helpline is free, private, and open day and night: 1-800-662-4357.";
  // https://www.niaaa.nih.gov/publications/brochures-and-fact-sheets/treatment-alcohol-problems-finding-and-getting-help
  const STOPPING = " If you drink heavily, talk with a doctor before you stop. Stopping suddenly can be dangerous.";

  /* ---- AUDIT-C: alcohol ------------------------------------------------------ */

  // Questions 2 and 3 are asked only if the first answer is above "Never"
  const drinks = (values) => values[0] > 0;

  forms["audit-c"] = {
    name: "AUDIT-C", plain: true,
    lead: "Up to 3 questions about alcohol. This takes about 1 minute.",
    instructions: "Think about the past year. One drink is about a 12-ounce beer, a 5-ounce glass of wine, or a single shot of liquor.",
    items: [
      { text: "How often did you have a drink containing alcohol in the past year?", choices: ["Never", "Monthly or less", "2-4 times per month", "2-3 times per week", "4 or more times per week"] },
      { text: "On days in the past year when you drank alcohol how many drinks did you typically drink?", show: drinks, choices: ["0, 1, or 2", "3 or 4", "5 or 6", "7-9", "10 or more"] },
      { text: "How often did you have 6 or more drinks on an occasion in the past year?", show: drinks, choices: ["Never", "Less than monthly", "Monthly", "Weekly", "Daily or almost daily"] }
    ],
    score: (values) => {
      const total = sum(values);
      // Points from the first question alone usually mean low-risk drinking
      const firstOnly = total >= 3 && total === values[0];
      return {
        score: total, max: 12,
        details: { at_or_above_3: yesNo(total >= 3), at_or_above_4: yesNo(total >= 4), at_or_above_5: yesNo(total >= 5) },
        text: "Drinking that may affect health is flagged at 4 or more for men and 3 or more for women.",
        note: (firstOnly ? "All of these points came from how often you drink, not how much, so this may be low-risk drinking. " : "") + HELP + STOPPING
      };
    }
  };

  /* ---- TAPS: tobacco, alcohol, and drugs --------------------------------------- */

  // Part 1 answers, in the printed order. Never is worth 0.
  const HOW_OFTEN = ["Daily or almost daily", "Weekly", "Monthly", "Less than monthly", "Never"];
  const DRINK = "One standard drink is about 1 small glass of wine (5 oz), 1 beer (12 oz), or 1 single shot of liquor.";
  const YEAR = "In the PAST 12 MONTHS, how often have you ";
  const RECENT = "In the PAST 3 MONTHS, ";

  // Each item has an id, so the rules below can name it instead of counting.
  const TAPS_ITEMS = [
    { id: "tobacco", label: "1-1", heading: "Part 1: the past 12 months", descending: true, choices: HOW_OFTEN, text: YEAR + "used any tobacco product (for example, cigarettes, e-cigarettes, cigars, pipes, or smokeless tobacco)?" },
    { id: "limit", label: "Alcohol question", choices: ["5 or more drinks, for men", "4 or more drinks, for women"], text: "Which alcohol question should you be asked?", note: "The number of drinks is different for men and women." },
    { id: "five", label: "1-2", descending: true, choices: HOW_OFTEN, text: YEAR + "had 5 or more drinks containing alcohol in one day?", note: DRINK, when: (at) => at("limit") === 0 },
    { id: "four", label: "1-3", descending: true, choices: HOW_OFTEN, text: YEAR + "had 4 or more drinks containing alcohol in one day?", note: DRINK, when: (at) => at("limit") === 1 },
    { id: "drugs", label: "1-4", descending: true, choices: HOW_OFTEN, text: YEAR + "used any drugs including marijuana, cocaine or crack, heroin, methamphetamine (crystal meth), hallucinogens, ecstasy/MDMA?" },
    { id: "medicine", label: "1-5", descending: true, choices: HOW_OFTEN, text: YEAR + "used any prescription medications just for the feeling, more than prescribed or that were not prescribed for you?", note: "Prescription medications that may be used this way include: opiate pain relievers (for example, OxyContin, Vicodin, Percocet, Methadone), medications for anxiety or sleeping (for example, Xanax, Ativan, Klonopin), and medications for ADHD (for example, Adderall or Ritalin)." }
  ];
  // Part 2. [column, number, question, follow-up questions, part 1 items that lead to it]
  const TAPS_PART_2 = [
    ["tobacco", 1, "did you smoke a cigarette containing tobacco?", ["did you usually smoke more than 10 cigarettes each day?", "did you usually smoke within 30 minutes after waking?"], ["tobacco"]],
    ["alcohol", 2, "did you have a drink containing alcohol?", null, ["five", "four"]],
    ["marijuana", 3, "did you use marijuana (hash, weed)?", ["have you had a strong desire or urge to use marijuana at least once a week or more often?", "has anyone expressed concern about your use of marijuana?"], ["drugs"]],
    ["stimulants", 4, "did you use cocaine, crack, or methamphetamine (crystal meth)?", ["did you use cocaine, crack, or methamphetamine (crystal meth) at least once a week or more often?", "has anyone expressed concern about your use of cocaine, crack, or methamphetamine (crystal meth)?"], ["drugs"]],
    ["heroin", 5, "did you use heroin?", ["have you tried and failed to control, cut down or stop using heroin?", "has anyone expressed concern about your use of heroin?"], ["drugs"]],
    ["opioids", 6, "did you use a prescription opiate pain reliever (for example, Percocet, Vicodin) not as prescribed or that was not prescribed for you?", ["have you tried and failed to control, cut down or stop using an opiate pain reliever?", "has anyone expressed concern about your use of an opiate pain reliever?"], ["medicine"]],
    ["sedatives", 7, "did you use a medication for anxiety or sleep (for example, Xanax, Ativan, or Klonopin) not as prescribed or that was not prescribed for you?", ["have you had a strong desire or urge to use medications for anxiety or sleep at least once a week or more often?", "has anyone expressed concern about your use of medication for anxiety or sleep?"], ["medicine"]],
    ["adhd_medicine", 8, "did you use a medication for ADHD (for example, Adderall, Ritalin) not as prescribed or that was not prescribed for you?", ["did you use a medication for ADHD (for example, Adderall, Ritalin) at least once a week or more often?", "has anyone expressed concern about your use of a medication for ADHD (for example, Adderall or Ritalin)?"], ["medicine"]],
    ["other_drug", 9, "did you use any other illegal or recreational drug (for example, ecstasy/molly, GHB, poppers, LSD, mushrooms, special K, bath salts, synthetic marijuana (\u2018spice\u2019), whip-its, etc.)?", [], ["drugs"]]
  ];
  // Column names in words, for the last page
  const TAPS_NAMES = { tobacco: "Tobacco", alcohol: "Alcohol", marijuana: "Marijuana", stimulants: "Cocaine or methamphetamine", heroin: "Heroin", opioids: "Opioid pain medicine", sedatives: "Anxiety or sleep medicine", adhd_medicine: "ADHD medicine", other_drug: "Other drug" };

  TAPS_PART_2.forEach(([column, number, question, more, from]) => {
    // Asked only if a part 1 answer for this kind of substance was above Never
    const used = (at) => from.some((id) => at(id) > 0);
    // Follow-up questions are asked only after "Yes"
    const said = (at) => used(at) && at(column + "-main") === 1;
    const add = (id, label, text, when, note) => TAPS_ITEMS.push({ id: column + "-" + id, group: column, label: "2-" + number + label, text: RECENT + text, choices: YES_NO, when: when, note: note });
    add("main", "", question, used);
    if (column === "alcohol") {
      // Only one of the first two is asked, so alcohol has at most 4 points
      add("a", "a", "did you have 4 or more drinks containing alcohol in a day?", (at) => said(at) && at("limit") === 1, DRINK);
      add("b", "b", "did you have 5 or more drinks containing alcohol in a day?", (at) => said(at) && at("limit") === 0, DRINK);
      add("c", "c", "have you tried and failed to control, cut down or stop drinking?", said);
      add("d", "d", "has anyone expressed concern about your drinking?", said);
    } else more.forEach((text, i) => add("ab"[i], "ab"[i], text, said));
  });

  // Gives the answer to the item with this id
  const tapsReader = (values) => (id) => values[TAPS_ITEMS.findIndex((item) => item.id === id)];
  TAPS_ITEMS.forEach((item) => { if (item.when) item.show = (values) => item.when(tapsReader(values)); });

  forms.taps = {
    name: "TAPS", plain: true,
    lead: "Tobacco, alcohol, and drugs. 5 questions, then a few more about anything you use. This takes about 3 minutes.",
    instructions: "Part 1 asks about the past 12 months. Part 2 asks about the past 3 months, and only about things you said you used in part 1.\n\nYour answers are saved with your study ID.",
    items: TAPS_ITEMS,
    score: (values) => {
      // One point for each Yes in part 2
      const details = {};
      TAPS_PART_2.forEach(([column]) => { details["taps_" + column] = sum(values.filter((value, i) => TAPS_ITEMS[i].group === column)); });
      const found = TAPS_PART_2.map(([column]) => [TAPS_NAMES[column], details["taps_" + column]]).filter(([, points]) => points > 0);
      return {
        score: "", max: "", details: details,
        text: found.length ? found.map(([name, points]) => name + ": " + points).join(". ") + "." : "No points for any substance in the past 3 months.",
        note: "Each substance has its own points. 1 suggests problem use and 2 or more suggests higher risk. There is no total. The 2-point level has been shown to work well only for tobacco, alcohol, and marijuana. Go over the result with a health care provider. " + HELP + STOPPING
      };
    }
  };

  /* ---- CUDIT-R: cannabis --------------------------------------------------------- */

  const usedCannabis = (values) => values[0] === 1;
  const OFTEN = ["Never", "Less than monthly", "Monthly", "Weekly", "Daily or almost daily"];

  forms["cudit-r"] = {
    name: "CUDIT-R", plain: true,
    lead: "Up to 9 questions about cannabis (marijuana). This takes about 2 minutes.",
    instructions: "Choose the answer that is most correct for you in relation to your cannabis use over the past six months.",
    items: [{ label: "Use", text: "Have you used any cannabis over the past six months?", choices: YES_NO }].concat([
      ["How often do you use cannabis?", ["Never", "Monthly or less", "2-4 times a month", "2-3 times a week", "4 or more times a week"]],
      ["How many hours were you \u201cstoned\u201d on a typical day when you had been using cannabis?", ["Less than 1", "1 or 2", "3 or 4", "5 or 6", "7 or more"]],
      ["How often during the past 6 months did you find that you were not able to stop using cannabis once you had started?", OFTEN],
      ["How often during the past 6 months did you fail to do what was normally expected from you because of using cannabis?", OFTEN],
      ["How often in the past 6 months have you devoted a great deal of your time to getting, using, or recovering from cannabis?", OFTEN],
      ["How often in the past 6 months have you had a problem with your memory or concentration after using cannabis?", OFTEN],
      ["How often do you use cannabis in situations that could be physically hazardous, such as driving, operating machinery, or caring for children?", OFTEN],
      // The last question is worth 0, 2, or 4
      ["Have you ever thought about cutting down, or stopping, your use of cannabis?", ["Never", "Yes, but not in the past 6 months", "Yes, during the past 6 months"], [0, 2, 4]]
    ].map(([text, choices, worth], i) => ({ label: String(i + 1), text: text, choices: choices, worth: worth, show: usedCannabis }))),
    score: (values) => {
      // Without use in the past 6 months, nothing else is asked and the score is 0
      if (!usedCannabis(values)) return { score: 0, max: 32, details: { cannabis_used: "no", at_or_above_8: "no", at_or_above_12: "no" }, text: "No cannabis use in the past 6 months.", note: "" };
      const total = sum(values.slice(1));
      return {
        score: total, max: 32, details: { cannabis_used: "yes", at_or_above_8: yesNo(total >= 8), at_or_above_12: yesNo(total >= 12) },
        text: "8 or more suggests risky use. 12 or more suggests a possible cannabis use disorder.",
        note: HELP
      };
    }
  };

  /* ---- BAM: progress in addiction treatment ----------------------------------------- */

  const DAYS = 30;                       // most days in every "how many days" answer
  const BAM_WORTH = [0, 8, 15, 22, 30];  // points for the five answers in words
  const HOW_MUCH = ["Not at all", "Slightly", "Moderately", "Considerably", "Extremely"];
  const MONTH = "In the past 30 days, ";
  const usedDrugs = (values) => values[5] > 0;  // item 6
  const inWords = (text, choices) => ({ text: text, choices: choices || HOW_MUCH, worth: BAM_WORTH });
  const inDays = (text, more) => Object.assign({ text: MONTH + text, number: DAYS }, more);

  const BAM_ITEMS = [
    inWords(MONTH + "how would you say your physical health has been?", ["Excellent", "Very good", "Good", "Fair", "Poor"]),
    inDays("how many nights did you have trouble falling asleep or staying asleep?"),
    inDays("how many days have you felt depressed, anxious, angry or very upset throughout most of the day?"),
    inDays("how many days did you drink ANY alcohol?"),
    inDays("how many days did you have at least 5 drinks (if you are a man) or at least 4 drinks (if you are a woman)?", { show: (values) => values[3] > 0, note: "One drink is considered one shot of hard liquor (1.5 oz.) or 12-ounce can/bottle of beer or 5-ounce glass of wine." }),
    inDays("how many days did you use any illegal or street drugs or abuse any prescription medications?")
  ].map((item, i) => Object.assign(item, { label: String(i + 1) })).concat([
    // Item 7 has seven parts, asked only if item 6 is above 0
    "Marijuana (cannabis, pot, weed)?",
    "Sedatives and/or Tranquilizers (benzos, Valium, Xanax, Ativan, Ambien, barbs, Phenobarbital, downers, etc.)?",
    "Cocaine and/or Crack?",
    "Other Stimulants (amphetamine, methamphetamine, Dexedrine, Ritalin, Adderall, speed, crystal meth, ice, etc.)?",
    "Opiates (Heroin, Morphine, Dilaudid, Demerol, Oxycontin, oxy, codeine (Tylenol 2,3,4), Percocet, Vicodin, Fentanyl, etc.)?",
    "Inhalants (glues, adhesives, nail polish remover, paint thinner, etc.)?",
    "Other drugs (steroids, non-prescription sleep and diet pills, Benadryl, Ephedra, other over-the-counter or unknown medications)?"
  ].map((text, i) => ({ label: "7" + "ABCDEFG"[i], text: text, number: DAYS, show: usedDrugs, heading: i ? "" : "In the past 30 days, how many days did you use any of the following drugs:" })), [
    Object.assign(inWords(MONTH + "how much were you bothered by cravings or urges to drink alcohol or use drugs?"), { heading: "The past 30 days, continued" }),
    inWords("How confident are you that you will NOT use alcohol and drugs in the next 30 days?"),
    inDays("how many days did you attend self-help meetings like AA or NA to support your recovery?"),
    inDays("how many days were you in any situations or with any people that might put you at an increased risk for using alcohol or drugs (i.e., around risky \u201cpeople, places or things\u201d)?"),
    inWords("Does your religion or spirituality help support your recovery?"),
    inDays("how many days did you spend much of the time at work, school, or doing volunteer work?"),
    { text: "Do you have enough income (from legal sources) to pay for necessities such as housing, transportation, food and clothing for yourself and your dependents?", choices: YES_NO, worth: [0, 30] },
    inWords(MONTH + "how much have you been bothered by arguments or problems getting along with any family members or friends?"),
    inDays("how many days did you contact or spend time with any family members or friends who are supportive of your recovery?"),
    inWords("How satisfied are you with your progress toward achieving your recovery goals?")
  ].map((item, i) => Object.assign(item, { label: String(i + 8) })));

  forms.bam = {
    name: "BAM", plain: true,
    lead: "Brief Addiction Monitor. For people in treatment for alcohol or drug problems. This takes about 5 minutes.",
    instructions: "This is a standard set of questions about several areas of your life such as your health, alcohol and drug use, etc.\n\nThe questions generally ask about the past 30 days. Please consider each question and answer as accurately as possible. Where there is a box, enter a number of days from 0 to 30.",
    items: BAM_ITEMS,
    score: (values) => {
      // Adds the items with these printed numbers
      const add = (...labels) => sum(labels.map((label) => values[BAM_ITEMS.findIndex((item) => item.label === String(label))]));
      const details = { bam_risk: add(1, 2, 3, 8, 11, 15), bam_protective: add(9, 10, 12, 13, 14, 16), bam_use: add(4, 5, 6) };
      return {
        score: "", max: "", details: details,
        text: "Risk " + details.bam_risk + " out of 180, lower is better. Protective " + details.bam_protective + " out of 180, higher is better. Alcohol and drug use " + details.bam_use + " out of 90, lower is better.",
        note: "This tracks progress during treatment. It does not find out who has a problem, and it has no total or cut points. Compare a person with their own earlier answers. " + HELP + STOPPING
      };
    }
  };

  /* ---- BBGS: gambling ------------------------------------------------------------------ */

  forms.bbgs = {
    name: "BBGS", plain: true, choices: YES_NO,
    lead: "Brief Biosocial Gambling Screen. 3 yes or no questions. This takes less than 1 minute.",
    instructions: "Gambling includes betting on sports, casino games, lotteries, and online games played for money. If you have not gambled in the past 12 months, answer No.",
    items: [
      { text: "During the past 12 months, have you become restless, irritable or anxious when trying to stop/cut down on gambling?" },
      { text: "During the past 12 months, have you tried to keep your family or friends from knowing how much you gambled?" },
      { text: "During the past 12 months did you have such financial trouble as a result of your gambling that you had to get help with living expenses from family, friends or welfare?" }
    ],
    score: (values) => {
      const total = sum(values);
      return {
        score: total, max: 3, details: { gambling_screen_positive: yesNo(total > 0) },
        text: "Number of Yes answers. Any Yes means a fuller assessment is a good idea.",
        // https://www.ncpgambling.org/news/1-800-my-reset-announcement/
        note: "This is not a diagnosis. If gambling worries you, the National Problem Gambling Helpline is free, private, and open day and night: 1-800-697-3738 (1-800-MY-RESET)."
      };
    }
  };

  /* ---- PEG: pain -------------------------------------------------------------------------- */

  forms.peg = {
    name: "PEG", scale: true,
    choices: Array.from({ length: 11 }, (_, i) => String(i)),
    lead: "3 ratings about pain in the past week. This takes less than 1 minute.",
    instructions: "Choose a number from 0 to 10 for each question. If you had no pain, choose 0.",
    items: [
      { text: "What number best describes your pain on average in the past week?", note: "0 is \u201cno pain\u201d and 10 is \u201cpain as bad as you can imagine.\u201d" },
      { text: "What number best describes how, during the past week, pain has interfered with your enjoyment of life?", note: "0 is \u201cdoes not interfere at all\u201d and 10 is \u201ccompletely interferes.\u201d" },
      { text: "What number best describes how, during the past week, pain has interfered with your general activity?", note: "0 is \u201cdoes not interfere at all\u201d and 10 is \u201ccompletely interferes.\u201d" }
    ],
    // The average of the three answers, to one decimal
    score: (values) => ({
      score: Math.round(10 * sum(values) / 3) / 10, max: 10,
      details: { pain_average: values[0], pain_enjoyment: values[1], pain_activity: values[2] },
      text: "Average of the three ratings. Higher means more pain.",
      note: "Use this to follow pain over time. It is not a diagnosis."
    })
  };

  /* ---- UCLA-3: loneliness -------------------------------------------------------------------- */

  forms["ucla-3"] = {
    name: "UCLA-3", first: 1, plain: true, choices: ["Hardly ever", "Some of the time", "Often"],
    lead: "Three-Item Loneliness Scale. This takes less than 1 minute.",
    instructions: "The next questions are about how you feel about different aspects of your life. For each one, choose how often you feel that way.",
    items: [
      { text: "How often do you feel that you lack companionship?" },
      { text: "How often do you feel left out?" },
      { text: "How often do you feel isolated from others?" }
    ],
    score: (values) => {
      const total = sum(values);
      return {
        score: total, max: 9, details: { at_or_above_6: yesNo(total >= 6) },
        text: "Lowest possible is 3. Higher means more loneliness.",
        // https://healthyagingnc.com/wp-content/uploads/2025/03/Three-item-UCLA-Loneliness-Scale.pdf
        note: "Some researchers have grouped 6 to 9 as lonely. This is not a diagnosis."
      };
    }
  };
})();
