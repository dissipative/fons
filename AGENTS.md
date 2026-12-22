# Working in this repo

- Read README and the relevant task before editing. Check the working tree and preserve changes that you did not make.
- State the acceptance criteria. For changes to files, follow the task workflow in [tasks/README.md](tasks/README.md). It also says when a task is not necessary. The workflow has a specification, a plan before the first change, a separate report, and a status folder. Create a task file only after the owner agrees.
- Keep scope tight. Prefer small functions, explicit errors and simple interfaces. Do not add frameworks before they solve a real problem.
- Put tests around changed behavior, including meaningful failure paths. Prefer testing through the entry point people actually use.
- Run the documented checks and report what passed, what was skipped, and what is still risky. Never hide a broken check or lower a threshold just to pass.
- Keep secrets out of the repo and logs. Use dummy values in tests. No deployment, publication or destructive changes unless requested.
