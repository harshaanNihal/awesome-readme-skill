# Mode: check only (`--check`)

Use it when the user has a README and wants to know what in it is wrong, or whether it can be trusted. The user may not want anything to move yet, so this mode changes nothing: no edit, no commit, no branch, no pull request. Do not fix even a typo. The value is a complete list the user can read before deciding.

1. List the README's claims, and hold each one against the code that `look.mjs` printed, by the checklist below. The leads are only what a script can see: wrong defaults, counts, exit codes, file writes and descriptions are found by reading.
2. **Run what is safe to run**, in the scratch copy, in one command, and open the pictures of step 3 in the same turn: the tests, `--help`, each example command of the README, and the error case. The repo stays untouched. Nothing to run: say so.
3. **Look at the layout.** The look rendered the README offline and lists the pictures to open. Without `--offline`, the default check of `references/render-check.md` is closer to GitHub, but it sends the README text to GitHub: run it only if the user agreed. List layout problems and fix none.
   The checklist's area 12 covers images. A retake always uses `--out <scratch folder>`, so committed images are never overwritten.
4. Keep the network rule (Hard rules) and never use real personal data.
5. Return a report with these parts, and nothing said twice:
   - **Wrong statements,** one table, the most misleading one first, not in line order. Every row has all four, because the owner corrects the README from this table alone:
     1. the README's line number and its own words, quoted
     2. what is true
     3. the proof, as file and line. For something that doesn't exist, the place that shows it: the line that reads the options, the folder that lacks the file
     4. the new wording, ready to paste
     The same mistake on several lines is one row with every line quoted. A missing thing is a row of its own, even when the correction of another row would fix it too.
   - **Not confirmed:** each statement with what you tried, and what this run could not see: versions you didn't run, and in the render the "NOT checked" line about remote images. For an `--offline` run also say that the default check was not run and that syntax colours, emoji and remote images were not seen. So this part is never "none" when a limit exists.
   - **Layout problems** from the render, and which render mode you used.
   - **Totals:** checked, wrong, unconfirmed, counted by the rule in step 1 of "How to check" in the checklist. Of the confirmed claims, say how many you confirmed by running something and how many by reading only.
   - **Code problems** you noticed, listed separately. They are not README errors.
   Before you send it, go down the table once: a row without a quote or without a file and line is not finished.
6. End by offering to apply the corrections. If the user accepts, apply them, run stage 4 again, then stage 6 (`references/full-run.md`).
