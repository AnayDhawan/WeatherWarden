# Usability test script (W2-33, #80)

Round 1 uses the live site: https://weather-warden.vercel.app. Use a local build only if the live site is down. Test on a laptop and, for half of the people, on a phone. Five people per round, not on the team; at least two of the five should not use a weather or air quality app often. Three rounds, fifteen people in total.

## Before the session

- Ask permission to take notes. Say the notes use a code (P1 to P5), never a real name.
- Use a fresh browser window on the home page. Do not open the site first or explain it.
- Have a timer and a notes sheet ready. One person at a time.

## Spoken intro (read this, then stop talking)

> Thanks for helping. I am testing a weather website, not you. There are no right answers and nothing here is a test.
>
> I am going to read six small tasks, one at a time. Please think out loud while you try them: say what you are looking at, what you expect, and what you would do next. I cannot help or point at things during the tasks, so if you get stuck, say so and we can move on. You can stop at any time.
>
> I will write notes without your name. Is that okay? Ready?

## Tasks (read one at a time, do not explain the site first)

1. "Find out how hot it is in Mumbai right now."
2. "Is the air in Mumbai okay to go for a run? What does the number mean?"
3. "Show the temperature in Fahrenheit."
4. "Switch the page to the light theme."
5. "Find out where this information comes from."
6. "You are a developer. Find how to get this data in your own app."

If the person asks whether they are doing it right, say only: "There is no right way. What would you do next?" Do not hint, point at the screen, or name a menu.

## After each person (about two minutes)

1. "What was the most confusing thing?"
2. "What did you expect to find that was not there?"
3. "Would you come back? Why?"

## What to write down for each task

- Device: laptop or phone. Code: P1, P2, and so on.
- Result: done, struggled, or failed. Failed means they gave up or you had to help.
- Time for the task.
- Wrong clicks or hesitation.
- Exact words they said, in quotes.
- The page or control where they got stuck.

## After the round

1. Write `docs/qa/usability-round-N.md` with a table of person by task (done, struggled, failed) and the quotes. No real names.
2. Group the problems: blocked someone, slowed someone, minor.
3. File each problem as its own issue with labels `area-ui` and `usability`: what happened, how many of the five hit it, and a default fix. Link the issues from the round note.
4. Do not change the site in the middle of a round. Fixes happen between rounds; the next round uses the fixed site and new people.
5. Post a short summary comment on #80: the top five problems and how many people hit each.

## Round note template

```
# Usability round N (date)

Site: https://weather-warden.vercel.app (or local build, commit)
People: P1 ... P5. Devices: laptop/phone. No real names.

| Person | Device | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| P1 | laptop | done | done | struggled | done | failed | done |
| ... | ... | ... | ... | ... | ... | ... | ... |

## Quotes

- P1, task 3: "..."
- P2, task 6: "..."

## Problems

- Blocked: ...
- Slowed: ...
- Minor: ...
```

## Done when (this issue)

- Three rounds done, fifteen people in total.
- The three round notes are committed, with no real names.
- Every finding has an issue with a default fix.
- A summary comment on #80 gives the top five problems and how many people hit each.
