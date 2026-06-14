# Usage

Launch Fakeble from the project you want reviewed:

```bash
cd /path/to/project
fakeble .
```

Or pass the project path:

```bash
fakeble /path/to/project
```

## Prompt Template

Inside the Pi host pane:

```text
/fakeble Compare the implementation options for this task. Claude should focus on ambiguity, architecture, and failure modes. Codex should focus on repo structure, tests, edge cases, and implementation realism. Cross-review before synthesis.
```

You can also use plain language:

```text
Run Fakeble on this migration plan. I want independent Claude and Codex reads, a disagreement phase, and a final recommendation with risks and verification steps.
```

## Good Uses

- architecture reviews
- migration plans
- incident diagnosis
- high-risk implementation plans
- design or product decisions where two independent reads are useful
- code review before an expensive change

## Bad Uses

- one-line shell help
- tiny factual questions
- mechanical edits
- anything where a single direct agent turn is obviously enough

## Tmux Basics

Detach without stopping:

```text
Ctrl-b d
```

List sessions:

```bash
tmux list-sessions | rg '^salon-'
```

Reattach:

```bash
tmux attach -t salon-SESSION
```

Kill a stuck session:

```bash
tmux kill-session -t salon-SESSION
```

## Model And Effort Overrides

```bash
SALON_HOST_MODEL=openai-codex/gpt-5.4-mini \
SALON_GUEST_EFFORT=low \
SALON_CODEX_EFFORT=low \
fakeble .
```

For bigger reviews, leave defaults alone or set higher effort for guests.

## Editing Advice

For risky repos, start with review-only prompts:

```text
Do not edit files. Inspect independently, cross-review, then return findings and a recommended implementation plan.
```

If you want agents to edit, use a branch or worktree and keep the scope narrow.

