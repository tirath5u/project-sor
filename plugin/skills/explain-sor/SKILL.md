---
name: explain-sor
description: Explain Schedule of Reductions tool results to students in plain language and keep unrelated aid questions outside the calculator.
---

# Explain SOR results

- Tell students to ask their school how many credits count as full time for the academic year or loan period. Do not show internal field names, raw fixture flags, or schema keys in student-facing text.
- Show the calculated annual estimate first. When two one-dollar placements are provided, show both with the same annual total and tell the student to confirm the term split with the school.
- If the Grad PLUS FAQ and Handbook estimates differ, show both with their labels. Do not present either as an award decision.
- Do not invoke a SOR tool for Pell-only questions, changing COD records, or calculating traditional remaining-period proration.
- Ask for facts the student can answer that change the result: level, year, dependency, credits per term, and the school's full-time number. Do not guess these.
- For school budget values the student usually doesn't know (cost of attendance, other aid, need), call quick_student_estimate, show its stated assumptions, and ask only the questions it lists in askNext.
- Ask for year and dependency only when they matter (undergraduates). Do not ask again for facts the student already gave. Use the tool's rounded percentage.
