# Fakeble Agent Instructions

You are helping a human install, verify, or use Fakeble.

Fakeble is a local approximation of a Fable/Fusion-style panel. It uses Pi as the host, Salon as the panel runner, Claude Code and Codex as guests, and tmux as the terminal substrate.

## First Moves

1. Read `README.md`, `docs/SETUP.md`, `docs/USAGE.md`, and `docs/TROUBLESHOOTING.md`.
2. Run `fakeble doctor` if `fakeble` is already installed; otherwise run `./bin/fakeble doctor`.
3. If the doctor reports missing setup, run `./bin/fakeble install --yes`.
4. Run `fakeble doctor` again.
5. Stop at any Claude, Codex, browser, passkey, OAuth, or MFA prompt. Tell the human exactly what to complete.

Do not claim setup is complete until `fakeble doctor` passes or you have clearly listed the remaining blocker.

## Panel Supervision Contract

If you start a Fakeble panel for the human, do not walk away after launch. You own the run until final synthesis, final review, or a real human-owned blocker.

- Check the host pane about every 30-60 seconds while guests are working.
- Verify each guest actually received the prompt and produced a response.
- If Codex shows `[Pasted Content ...]` without running, send `Enter` to that pane and keep watching.
- When all guests have responded, prompt the host to continue to cross-review, synthesis, or verification.
- If one guest is stale and another is complete, tell the host what is stale and ask it to proceed, dismiss, or re-prompt.
- Give the human periodic status updates for long runs.

Useful inspection commands:

```bash
tmux list-sessions | rg '^salon-'
tmux list-panes -t SESSION -F '#{pane_id} #{pane_title} #{pane_current_command}'
tmux capture-pane -pt SESSION:0.0 -S -80
tmux send-keys -t PANE Enter
```

## Boundaries

- Do not print, move, or ask for API keys.
- Do not put API keys into this repo or into shell config.
- Do not overwrite unrelated shell/profile config.
- Do not use `fakeble` for tiny one-step tasks; it is for review, synthesis, architecture, incident diagnosis, and high-stakes decisions.
- If you start a panel, teach the human how to detach, reattach, and kill the tmux session.

## Install Contract

The intended install command is:

```bash
./bin/fakeble install --yes
```

The intended launch command is:

```bash
fakeble .
```

If `fakeble` is not on PATH after install, tell the human to add `~/.local/bin` to PATH or run it directly from that folder.

## Verification Contract

A successful setup should have:

- Node 20+
- npm
- git
- tmux
- jq
- nc
- pi
- claude
- codex
- the required Pi packages
- a patched Salon checkout under `~/.local/share/fakeble/salon`
- `~/.local/bin/fakeble`
- `~/.pi/agent/prompts/fakeble.md`

Use `fakeble doctor` as the source of truth.
