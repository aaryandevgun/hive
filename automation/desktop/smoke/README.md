# Desktop PR smoke checks

Give a computer-use coding agent this request:

> Follow automation/desktop/smoke/AGENT.md with input `basic`.
> Test this PR on macOS and Windows and report evidence for every check.

The inventory is plain English in `basic.json`. Extend it when the app gains
user-visible behavior. Include a short PR description after `basic` to focus
extra checks. No model API key is needed for the automated checks; the live
walkthrough uses your existing coding agent and its native UI tools.

To print the complete agent task, including the expected functionality:

```sh
node automation/desktop/smoke/plan.mjs basic "This PR changes the chat composer"
```

Give the output to your agent. The generator does not launch a model or pretend
to perform a walkthrough by itself.

Run `node automation/desktop/smoke/run.mjs` from the checkout for local automated
checks. Requires Node 20+, macOS 14+ with Swift/Xcode command-line tools, or
Windows with .NET 10 and an interactive desktop. Results go to
`target/desktop-smoke/<platform>/`: command logs, PNGs and `results.json`.
The command exits nonzero on a failed check, timeout, or unsupported platform.

The native harnesses render real application views with disposable fixture data,
without starting the daemon or using personal accounts. They cover empty and
populated pages and basic composer behavior. They do **not** verify networking,
authentication, packaging, global shortcuts, or backend persistence. The live
agent walkthrough covers those boundaries and must report unavailable coverage
as BLOCKED. CI artifacts are for inspection, not proof of visual correctness.

The PR workflow runs these checks independently on both platforms. Repository
maintainers can require the two `desktop-smoke` checks in branch protection.
Branch protection is a GitHub setting, not enabled by adding the workflow.
