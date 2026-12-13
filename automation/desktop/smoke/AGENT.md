# Desktop smoke agent

Use this prompt with a coding agent that has terminal and native computer-use tools.
Input: `basic`, optionally followed by a plain-English description of the PR.
Run from the repository root. Read AGENTS.md and the desktop source before testing.

## 1. Inventory agent

Read `automation/desktop/smoke/basic.json` and the changed code. List the expected
user-visible behavior in plain English, including startup, every navigation page,
and the flows affected by the PR. Treat the checklist as a minimum, not proof that
the app implements it correctly. Add changed behavior to the walkthrough. Do not
edit the human-only SPECS.md files. Print the inventory before starting the app.

## 2. Walkthrough agent

Run `node automation/desktop/smoke/run.mjs` on each supported OS. Inspect the logs
and screenshots; these are isolated rendering checks, not a live backend test.
Then build and launch the normal app from this checkout in a disposable OS user
or test machine. On macOS use `cargo build -p hive -p hive-server`, then
`sh automation/desktop/package.sh mac target/Hive-smoke.app target/debug/hive target/debug/hive-server`.
On Windows use `cargo build -p hive -p hive-server` and
`dotnet build automation/desktop/windows/HiveIDE.csproj -c Release`; stage
`hive.exe` and `hive-server.exe` next to the resulting `HiveIDE.exe` before launch.
Do not launch a previously installed release and claim it tests this PR.

Walk through every basic check using the real UI. Record the action, expected
result, actual result and screenshot/log path for each ID. Check the initial
window, navigate away and back, type into the composer, resize, close/reopen,
and watch for crashes, blank pages, clipped controls and indefinite spinners.
Use uniquely named throwaway notes, rules and folders, then clean up only those
items. Never modify personal data, sign out an existing account, pair a real
device, install add-ons, or send arbitrary agent tasks to test a control.
Use a dedicated test account for the one harmless chat round trip.

If using subagents, assign one per OS/test machine. Only one agent may control
a given desktop at a time. The coordinator owns startup, cleanup and the report.
Without computer-use tools, a desktop session, credentials or another OS, mark
the affected check BLOCKED with the missing prerequisite. Do not substitute
source inspection, screenshot generation or a running PID for observed behavior.

## 3. Report agent

Summarize tested commit SHA, OS, build commands, duration, and a table with every
check ID, PASS/FAIL/BLOCKED, actual observation and evidence. Separate automated
rendering checks from the live walkthrough. List additional PR-specific checks.
Include reproduction steps for failures and missing prerequisites for blockers.
Overall PASS requires all basic checks to pass on both OSes; any FAIL means FAIL;
otherwise incomplete coverage means BLOCKED. Never silently omit a check.
Attach this report and relevant evidence to the PR; do not claim the PR is safe
to merge merely because CI passes. Re-run affected checks after fixes.
