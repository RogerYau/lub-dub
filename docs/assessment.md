# Exam and targeted revision · 0.13.0

Practice retains two immediate-feedback topic rounds. They share the original local progress store with exams. The library now has 80 assessment questions covering the 33 simulated study cases, including 20 additional questions covering OSCE-style audio-only listening, clinical vignettes, PR and RR interpretation, conduction and representative twelve-lead patterns.

## Set up an exam

Open Practice and choose **Exam & targeted revision**. Choose:

- Mixed topics, heart sounds or ECGs.
- All question types, identification, clinical cases or mechanism.
- An optional skill such as audio-only recognition, conduction and intervals or multi-lead patterns.
- All eligible questions, with unseen prioritised, or only previously missed questions.
- 5, 10, 20, 30 or all eligible questions. The start button displays the actual count.
- An untimed session or a 1, 5, 10, 20 or 30-minute deadline.

Within each priority group mixed sets interleave topics where both are available. Answer options are shuffled. The active exam shows only the prompt, media, options and answered state. Use the numbered navigation buttons to revisit or edit answers. The optional time limit is based on a wall-clock deadline and continues when the dialog is closed or the tab is backgrounded. If a browser suspends execution, the session finalises immediately when resumed after the deadline. Exiting to All topics during a session requires confirming discard.

## Media

Audio uses the same synthesiser as the explorer with distinct assessment variants and the shared practice speed setting. Clinical listening prompts can select the teaching site mix without revealing the diagnosis. A basic ECG question displays an illustrative rhythm strip. Regional morphology questions display twelve schematic leads with the same heartbeat and common relative amplitude scale, and allow individual lead enlargement.

The interval exercises show a one-beat PR strip or two-beat rate strip with the time spacing labelled. When reviewing answers, the highlighted region represents the measured interval from the generated events. Rate calculation uses the separation of R peaks. The display is schematic and no physical screen ruler is required.

The clinical-only questions provide textual findings when a fully supported multi-lead stimulus is outside the available simulations. Clinical reading is linked after checking or submitting the question.

## Results and targeted revision

Submit the session when ready. The results show correct, answered, unanswered and score counts, plus breakdowns by topic and skill. The review list exposes the answer, rationale, comparison and references. Inspect in lesson returns to the appropriate teaching case; Return to quiz reopens the same review. Retry missed uses the incorrect and unanswered questions from the session with alternate simulated variants.

Only answered items from submitted sessions update the stored attempts. Unanswered items count as zero in the session score and can be retried. The existing `lubdub.practice.v1` key and question IDs are preserved. An unfinished discarded exam does not update progress. A reload ends the current exam. If browser storage is blocked, progress remains available in the active app session.

The ECGs and sound stimuli are synthetic teaching examples, and the question bank has not had independent clinical or learner validation. The app is designed for revision and formative self-assessment.
