---
name: readout
description: Turn a completed Radiant Simulation into a client-ready readout with an executive summary, findings backed by numbers and exact verbatim quotes, segment differences with their bases, and recommendations. Use when a survey has finished, or when someone asks to "write up the results", "summarise the survey", "draft the readout", or "what did the society say".
---

# Readout

Write a readout a client can read on its own. Every number has its base, every quote is exact, and every claim traces back to a Radiant result.

## Find the Simulation

1. Call `get_org_context` and use its terms: **Simulation**, **Response**, **Society**, **AI personas**, **Radiant**. Write in British English to match Radiant.
2. Find the survey:
   - If the user named it, match the name or ID against `get_project`.
   - If the conversation already names a project, call `list_runs` and take the newest run.
   - Otherwise ask which project and survey.
3. Check the run's stage in `list_runs`. If any Society isn't `complete`, say so and ask whether to wait. Results and stored insights can still change during `analysing` and `final_review`.

## Gather the evidence

Read before you write. Keep the tool results at hand; you quote from them in the readout.

1. Call `get_survey` for every question's headline result and the stored analysis.
2. Choose the 3–5 questions that answer the client's decision. For each one, call `get_question` for the full distribution, the stored overall and per-segment insights, the conversation themes and sample comments.
3. For each segment comparison that matters, call `analyze_responses` with `byView`. Use `byQuestionId` for "do people who said X also say Y". Note every group's `n`, and the groups the result lists under `smallGroups`.
4. For each finding, call `get_comments` to pick a verbatim that shows the reason behind the number. Narrow it with `choices` or `segments` so the quote matches the claim.

## Write the readout

Use this structure:

1. **Title and one-line answer.** The decision the research informs and what the Society's Responses suggest.
2. **Executive summary.** One paragraph, three to five sentences, readable on its own.
3. **Key findings.** Three to five. Each finding has:
   - the claim, in one sentence;
   - the number behind it, with its base: "41.2% would switch (n = 1,200)";
   - one verbatim quote that shows why;
   - what it means for the decision.
4. **How segments differ.** The differences that change the recommendation, each with `n` per group.
5. **Watch-outs.** Splits, soft support, high "Don't know" shares, and anything that cuts against the headline.
6. **Recommendations.** What to do next, tied to the findings. Suggest a follow-up focus group or interviews where the "why" is still thin.
7. **Method.** The Society and its persona count, the number of questions, the Simulation's date, and one sentence saying that the Responses come from AI personas that simulate the audience, not from a poll of real people.
8. **Appendix.** Every question with its headline result and its Radiant link.

## Rules for numbers and quotes

- **Give every percentage a base.** Write "n = 240" beside a segment's share. Use one decimal place, as Radiant does.
- **Flag small groups.** Mark any group under 30 Responses as "indicative" and don't build a recommendation on it alone.
- **Quote exactly.** Copy each quote character for character from a tool result. Don't fix its grammar, shorten it in the middle, or merge two comments. If a quote is too long, pick another.
- **Attribute quotes as Radiant shows them.** Use the name and title exactly as the tool returns them, or the segment ("a persona in the Gen X segment") when Radiant hides the name. Never guess or infer who a persona is based on.
- **Keep personas synthetic.** Write "personas in the Society" or "the simulated audience", never "customers said" or "people told us".
- **Claim only what the data shows.** If no question measured something, say it's untested and suggest how to test it.

## Check before you hand it over

Before you share the readout, go through it once:

1. Each quote appears word for word in a tool result from this conversation.
2. Each percentage matches `get_question` or `analyze_responses`, and has its base.
3. Each group under 30 is marked indicative.
4. Every finding answers part of the client's decision; cut the ones that don't.

## Deliver it

Deliver the readout as a document the user can keep. Where you can write files, save it as Markdown named after the survey (for example, `readout-pricing-test.md`), unless the user asks for another place or format. In chat, give the one-line answer and the three strongest findings.
