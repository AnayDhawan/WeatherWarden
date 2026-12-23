# Verdict sources: WBGT bands (W1-16)

Exact thresholds, where each was read, and when. Nothing here is recalled from memory. A scheme gets wired into the code only when its numbers are on this page.

Read on 2026-12-23. The code is `web/src/lib/heat/bands.ts` (`SINGAPORE_NEA_SCHEME`, `wbgtSchemeFor`); the band applies to the estimated WBGT in the sun (`wbgt.sunC`).

## 1. Singapore, general population, prolonged outdoor activity (wired)

- Document: "Manage heat stress when outdoors", Heat stress advisory for general population for prolonged outdoor activities, issued by NEA (the page names www.nea.gov.sg), dated June 2026, one page (a poster).
- URL: https://www.weather.gov.sg/wp-content/uploads/2026/06/Manage-HeatStress-Eng_updated.pdf (PDF created 2026-06-12, text read directly from the PDF).
- The table, as printed:

| Level | WBGT (degrees C) |
|---|---|
| Low Heat Stress | below 31 |
| Moderate Heat Stress | 31 up to but not including 33 |
| High Heat Stress | 33 and above |

- Printed advice per level (activity, action, attire) is the agency's words and is not copied into the site; the verdict wording waits for the owner's copy.
- Limits stated on the page: for the general public planning prolonged outdoor activities; people who are ill, elderly, children, pregnant or newly arrived from cooler climates "should exercise greater caution"; workers follow Ministry of Manpower guidance, students their schools, and the SAF and Home Team are excluded.
- Wired for: `singapore` only. It is one country's advisory, so Mumbai, Berlin and the rest stay `unclassified` until a scheme for them is transcribed.

## 2. NIOSH 2016 (read, a formula, not a band scheme: not wired)

- Document: NIOSH, "Criteria for a Recommended Standard: Occupational Exposure to Heat and Hot Environments", DHHS (NIOSH) Publication 2016-106, "Revised Criteria 2016", 192 pages.
- Read from the Internet Archive copy of https://www.cdc.gov/niosh/docs/2016-106/pdfs/2016-106.pdf (cdc.gov refused automated access with HTTP 403 on 2026-12-23). Section 8.1, printed page 92 (PDF page 125).
- As printed, M is metabolic rate in watts:
  - RAL (recommended alert limit, unacclimatized workers) [degrees C-WBGT] = 59.9 - 14.1 log10 M
  - REL (recommended exposure limit, acclimatized workers) [degrees C-WBGT] = 56.7 - 11.5 log10 M
- Worked values, computed here from those equations (not printed in the document): M = 180 W gives RAL 28.1 and REL 30.8; M = 300 W gives 25.0 and 28.2; M = 415 W gives 23.0 and 26.6.
- The document also gives the limits as curves for 60, 45, 30 and 15 minutes of work an hour (Figures 8-1 and 8-2); those curves are not transcribed.
- Why it is not wired: it answers "how hot may this worker, doing this work, acclimatized or not, stay in it", which needs a metabolic rate the site does not have. It is not a public three-band advisory.

## 3. ACGIH TLV and Action Limit (not transcribed)

- The ACGIH Heat Stress and Strain TLV for acclimatized workers and Action Limit for unacclimatized workers are copyrighted. OSHA's Technical Manual, Section III, Chapter 4 says so: "The information regarding application of the ACGIH Heat Stress and Strain TLV is copyrighted by ACGIH and is not publicly available" (read in the Internet Archive copy of https://www.osha.gov/otm/section-3-health-hazards/chapter-4, 2026-12-23; osha.gov refused automated access).
- NIOSH 2016 says its limits are "similar to those of other national and international standards" and describes the ACGIH approach, but prints no ACGIH table.
- No ACGIH number is used anywhere. A person with the ACGIH documentation can add it here with the page.

## 4. ISO 7243 (not transcribed)

- ISO 7243 (hot environments, estimation of heat stress on working man, based on the WBGT index) is a paid standard. NIOSH 2016 section 8.6.1.1 describes its method and its assumptions (healthy worker, summer work clothing of about 0.6 clo, WBGT from air temperature, natural wet bulb and globe temperature) and prints no reference values.
- No ISO 7243 number is used anywhere. A person with the standard can add its reference WBGT table here with the page and the edition.

## Where the sources disagree, or cannot be compared

- Singapore (advisory, three bands, 31 and 33) and NIOSH (occupational limits that fall with workload) answer different questions. The numbers overlap: the REL for 180 W is 30.8, close to Singapore's 31 for "Moderate", and the REL for 300 W is 28.2, well below it. They are not in conflict, and they are not interchangeable.
- ACGIH and ISO 7243 cannot be compared with anything here, because their tables are not public.
- Singapore's document does not say whether its WBGT is the sun or the shade value. NEA's WBGT is measured outdoors, in the open, and Singapore's warning levels are for outdoor activity, so the band is applied to the sun value. If NEA says otherwise, change `estimateWbgt` to band the other value.
- The site's WBGT is estimated (Liljegren, `liljegren/1`), not measured, and is unvalidated against NEA's station network. A band on an estimate keeps the label "estimated" in the snapshot (`wbgt.kind`).

## Not yet transcribed (for later verdict work)

WHO UV index bands, wind gust bands, AirNow sensitive-group guidance. None is used in code.
