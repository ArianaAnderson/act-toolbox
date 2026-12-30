/* ==========================================================================
   CAPS-5 scoring, past month version
   ==========================================================================
   Turns the interviewer's ratings into the total, group scores, and the DSM-5
   diagnostic rule. Nothing here touches the page.

   RULES, from the scoring instructions of the official form (13 April 2018)
   and https://www.ptsd.va.gov/professional/assessment/adult-int/caps.asp
     - Total: sum of items 1 to 20, from 0 to 80. Items 29 and 30 are not in it.
     - A symptom is present when it is rated 2 or more.
     - Items 9 and 11 to 20 also need a trauma-relatedness rating of Definite or
       Probable. If it is Unlikely, the symptom is not present and is left out
       of the total.
     - Diagnosis: an event (A), at least 1 B, 1 C, 2 D, and 2 E symptoms, longer
       than 1 month (F), and distress or impairment rated 2 or more (G).
     - Dissociative subtype: a diagnosis, plus item 29 or 30 present. These are
       also asked about trauma-relatedness, so Unlikely is treated the same way.

   Weathers, Blake, Schnurr, Kaloupek, Marx, and Keane. The Clinician-
   Administered PTSD Scale for DSM-5. National Center for PTSD.
   ========================================================================== */

const CAPS5_SCORING = (function () {
  "use strict";

  // Symptom groups: first item, last item, and symptoms needed for diagnosis
  const GROUPS = {
    b: { name: "B. Intrusion", first: 1, last: 5, needed: 1 },
    c: { name: "C. Avoidance", first: 6, last: 7, needed: 1 },
    d: { name: "D. Thoughts and mood", first: 8, last: 14, needed: 2 },
    e: { name: "E. Arousal and reactivity", first: 15, last: 20, needed: 2 }
  };
  const PRESENT = 2;  // lowest rating that counts as a symptom

  // Is this item asked about trauma-relatedness? The others are about the event itself.
  const needsRelated = (number) => number === 9 || (number >= 11 && number <= 20) || number === 29 || number === 30;

  // ratings: { 1: 0 to 4, ... 30 }. related: { 9: "definite", "probable", or "unlikely", ... }
  // eventMet, delayed, and overOneMonth are true or false.
  function score({ ratings, related, eventMet, delayed, overOneMonth }) {
    // A rating as it counts, after the trauma-relatedness rule
    const counted = (number) => (needsRelated(number) && related[number] === "unlikely" ? 0 : ratings[number] || 0);
    // Severity and number of symptoms for a run of items
    const tally = (first, last) => {
      const values = [];
      for (let number = first; number <= last; number += 1) values.push(counted(number));
      return { severity: values.reduce((sum, value) => sum + value, 0), symptoms: values.filter((value) => value >= PRESENT).length };
    };

    const groups = {};
    Object.entries(GROUPS).forEach(([key, { first, last, needed }]) => {
      const result = tally(first, last);
      groups[key] = Object.assign(result, { met: result.symptoms >= needed });
    });
    const impairment = tally(23, 25);
    groups.g = Object.assign(impairment, { met: impairment.symptoms >= 1 });
    const dissociation = tally(29, 30);

    const pattern = ["b", "c", "d", "e"].every((key) => groups[key].met);
    const diagnosis = Boolean(eventMet && pattern && overOneMonth && groups.g.met);
    return {
      total: ["b", "c", "d", "e"].reduce((sum, key) => sum + groups[key].severity, 0),
      symptoms: ["b", "c", "d", "e"].reduce((sum, key) => sum + groups[key].symptoms, 0),
      groups, dissociation, pattern, diagnosis,
      dissociative: diagnosis && dissociation.symptoms >= 1,
      delayed: diagnosis && Boolean(delayed)
    };
  }

  return { GROUPS, needsRelated, score };
})();
