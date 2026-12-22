# Tasks

Each task has two files with the same number and short name:

- `015-headline-forms.md` is the specification, with the sections of [TEMPLATE.md](TEMPLATE.md).
- `015-headline-forms.report.md` is the report, with the sections of [REPORT-TEMPLATE.md](REPORT-TEMPLATE.md). Another agent reads it to find out if the task is correct.

The folder of a task gives its status:

| Folder | Status |
| --- | --- |
| `todo/` | Agreed, not started |
| `in-progress/` | Work started, or a criterion does not pass and the owner did not close the task |
| `done/` | Closed: all criteria pass, or the task is superseded or cancelled. The report is complete |

Use a task for each change to files. Skip it for a question, a read, or a one-line fix.

Keep the specification and its report in the same folder.
Move the files with `git mv`. If a file is not tracked yet, use `mv`.

## New task

1. Take the next free number across `todo/`, `in-progress/` and `done/`. Do not use a number again.
2. Copy [TEMPLATE.md](TEMPLATE.md) to `todo/NNN-short-name.md`.
3. Write a goal with one concrete instance.
4. Write each criterion in `Done when` as a check that passes or fails without a person.

An agent creates a task file only after the owner agrees to the task.
Make a new task only for a separate goal. For a related change, extend the existing task.

## Work on a task

1. Read the specification and the code that it touches.
2. Fill the `Plan` section before the first change. If the section exists, do not write a new plan. Compare it with the current code, and record out-of-date steps in the report.
3. Move the specification to `in-progress/`.
4. Do the work until all criteria in `Done when` pass.
5. Copy [REPORT-TEMPLATE.md](REPORT-TEMPLATE.md) to `NNN-short-name.report.md` next to the specification. Fill all sections except `Review`.
6. Give the specification, the report draft and the diff to a reviewer with a fresh context, not a fork of the session. The reviewer changes no files.
7. Fix each confirmed finding and run the checks again. Record each finding in the `Review` section. Do maximum two review rounds. Then give the open findings to the owner.
8. Move both files to `done/`.

Keep the task files in the same commit as the change. For a closed task, commit the moved files alone.

## Extend a task

If the owner extends an existing task, do these steps:

1. Add a dated line under `Changes` in the specification.
2. Update the scope and the criteria.
3. If the task is in `done/`, move both files back to `in-progress/`.
4. When the new criteria pass, update the report and move both files to `done/`.

## Close a task without the result

If the owner cancels a task, or other work supersedes it, do these steps:

1. Add a line below the title of the specification: `YYYY-MM-DD Closed · superseded by NNN: reason` or `YYYY-MM-DD Closed · cancelled: reason`.
2. Copy [REPORT-TEMPLATE.md](REPORT-TEMPLATE.md) and set `Outcome`.
3. In `Summary`, write the reason, the replacement task or document, and the parts that are still relevant.
4. Write "None" in each section that does not apply.
5. Move both files to `done/`.

Keep the original specification below the line for reference.

## Rules

- Do the plan to the end without stops for confirmation. Stop only for a decision of the owner, or for a block that you cannot remove.
- If a question has a sensible default, choose it, record it in the plan, and continue.
- Ask the owner only about a change of scope, a cost, or an action that is hard to reverse.
- After the work starts, do not change the goal, the scope or the criteria to match the result. Record plan changes and discoveries in the report.
- Only the owner changes requirements.
- If a criterion fails, keep the task in `in-progress/`, unless the owner closes the task. Do not weaken a criterion to make it pass.
- Write the report for another agent that must find out if the task is correct. State facts and numbers. Never report a check that did not run.
- Record local checks apart from live checks: a deploy, production, or a real device.
