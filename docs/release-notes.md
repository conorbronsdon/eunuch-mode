# Release notes

## Unreleased

- **Answers fit the question.** Follow-ups are asked to stay around 40–100 words instead of filling 200, "less silk" is now shorter as well as plainer, exits vary in form, and honorifics have to be earned. Before and after: [recorded run](../evals/runs/2026-12-30-claude-length.md).
- **Court mod:** "turn off eunuch mode", "stop eunuch mode" and "don't use eunuch mode" now adjourn the court; they used to convene it. "Don't drop the bit" and questions about vim's normal mode no longer adjourn it.
- **Decree cards** no longer drop symbols the font lacks. `€500` prints as "EUR 500" (it was "500") and `½` as "1/2" (it was "12"). Anything still left out is named in a warning.

## v1.4.0: The court poet, and the plot

Two opt-in modes for the court mod. Both are off by default; the canned court is unchanged.

**Generative mode** (`/court generative on`, or `EUNUCH_MODE_GENERATIVE=1`). Sonnet writes fresh spinner lines while the adviser thinks between actions, through Claude Code's own `$.model.complete` (billed to your session, no key handled). Each request carries only the kind of action, the tool name, a file extension and a command verb; never a path, an argument, file contents or a prompt. Guards: one call per 4 seconds, 100 per session (`/court generative status` shows the count), 40 output tokens, a 3-second timeout, and an instant canned fallback. The agent never waits on it. Measured: about 350 input and 20 output tokens per call. From a live run: "Weighing the matter in the Hall of Quiet Counsel", "Consulting the Keeper of Scrolls on Pythonic matters", "Unrolling the sealed scroll for Their Radiance".

**Treachery mode** (`/court treachery on`). He stays fawning to your face while a hidden Ledger of Grievances logs your force-pushes, `rm -rf`s, `--no-verify`s, skipped tests, failing runs, giant diffs, Friday deploys and reverts. A plot meter fills; his pose escalates (side-eye, a small black book, a hooded figure, a candle); at 10/10 he attempts a coup, which always fails ("The coup has been postponed due to a merge conflict"). `/court ledger` reads the grievances aloud. The plotting is purely cosmetic: he schemes; he cannot act. The tests scan the mod for any call that could act and find none.

Tests: 30 runtime and 168 pure.

## v1.3.1: Narrow terminals

The court mod no longer cuts off the adviser's punchline in a narrow terminal: the stage direction and the closing line now wrap inside the band instead of truncating (at 40 columns, "[accepts the credit g…" became "[accepts the credit graciously]"). Also: a tighter demo GIF and promo cuts that open on the adviser mid-scribble.

## v1.3.0: The court mod

The adviser now has a body, on your screen.

**A Claude Code mod** (`eunuch-mode-court`, installed with `/plugin`). While eunuch mode is on:

- **The adviser** stands above your prompt in half-block pixel art: bald, heavy-lidded, smirking, in the claret robe from the launch film. He bows while tools run, scribbles on a scroll for edits, whispers while the model thinks, side-eyes a failed command, panics at `git push --force` or `rm -rf`, and finishes with a smug bow.
- **The palace spinner** narrates each action: "Dispatching the palace guards", "Amending the royal scroll", "The royal food taster samples the code", "Bribing the borrow checker". About 250 curated lines, extended by the court roster, so no line repeats until several hundred have been spoken. No model calls.
- **The crown:** `👑 Court in session` in the status line.

It follows the skill: "eunuch mode" convenes the court and "drop the bit" adjourns it. `/court on|off|always|skill|never` overrides that. It never blocks or changes a tool call, a prompt or the model's output.

```text
/plugin marketplace add conorbronsdon/eunuch-mode
/plugin install eunuch-mode-court@eunuch-mode
/reload-plugins
```

Needs Claude Code 2.1.287 or later. Tested with `claude plugin validate`, 15 runtime tests (`claude plugin test`) and 104 pure tests in CI. It was recorded in a real terminal session; the desktop app is untested. The skill itself is unchanged apart from its version number, and the mod is optional.

## v1.2.0: The court expands

The court has hired staff.

**Rival viziers.** Say "convene the rival viziers" and the Grand Vizier argues for your bold plan, the Royal Treasurer argues against it, and the adviser rules: yes, no or yes-if, with a next step. From the recorded run, on microservices before a Series A:

> *Grand Vizier:* "Velocity, Treasurer!" *Treasurer:* "Yes. Microservices cost you velocity."

**Decree cards.** After a clear ruling, an agent that can run shell commands offers once: "Shall I have the scribes prepare a decree card?" Yes renders a PNG with a red wax seal and an APPROVED, DEFERRED or TO THE DUNGEON stamp (Python + Pillow, bundled OFL font). Two real cards from the run are attached.

**Eighteen easter eggs.** Each fires once per conversation, and only on a genuine trigger. Try `git push --force` ("High treason, sire! The palace guards have been summoned."), a Friday deploy ("The court astrologers forbid it, sire. Mercury is in staging."), or asking for a 5% raise. Near misses (raising a Python exception) stay quiet, and the full advice always follows.

**A court roster.** About fifty ministries, offices and honorifics, so the gags vary and never repeat within a conversation.

**Also:** "vizier mode" as a politer alias; commit-message decrees on request (one `Decreed-by:` trailer, nothing else); one optional ASCII prop in Full court; and code identifiers stay plain.

**Evals.** 36 cases, including seven easter eggs each tested against a near miss, and a verbatim recorded run on Claude Opus 5.5. CI now renders sample decree cards.

**Three feature videos** (16:9 and 9:16 attached): High Treason, Rival Viziers and The Decree Card. Every line is from the recorded run. Music: "Trouble in the Garden" by Augmentality (CC0); sound effects by Kenney (CC0).

The skill folder grows from about 20 KB to about 110 KB, mostly the card font.

## v1.0.0

Eunuch Mode v1.0.0 turns an Agent Skills-compatible assistant into a fictional palace adviser.

- Explicit invocation and exit; less silk, full court, and sealed memorandum styles.
- Courtly flattery paired with candid recommendations.
- Nine reusable evaluation cases and one recorded five-turn trial.
- Reproducible illustrative GIF, social card, and a 22-second launch video.

This is prompt guidance, not enforced behavior or an authorization system.
