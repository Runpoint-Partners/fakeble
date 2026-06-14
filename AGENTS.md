# Fakeble Agent Instructions

You are helping a human install, verify, or use Fakeble.

Fakeble is a local approximation of a Fable/Fusion-style panel. It uses Pi as the host, Salon as the panel runner, Claude Code and Codex as guests, and tmux as the terminal substrate.

## First Moves

1. Read `README.md`, `docs/SETUP.md`, `docs/USAGE.md`, and `docs/TROUBLESHOOTING.md`.
2. Run `npm run doctor`.
3. If the doctor reports missing setup, run `npm run install:local -- --yes`.
4. Run `npm run doctor` again.
5. Stop at any Claude, Codex, browser, passkey, OAuth, or MFA prompt. Tell the human exactly what to complete.

Do not claim setup is complete until `npm run doctor` passes or you have clearly listed the remaining blocker.

## Boundaries

- Do not print, move, or ask for API keys.
- Do not put API keys into this repo or into shell config.
- Do not overwrite unrelated shell/profile config.
- Do not use `fakeble` for tiny one-step tasks; it is for review, synthesis, architecture, incident diagnosis, and high-stakes decisions.
- If you start a panel, teach the human how to detach, reattach, and kill the tmux session.

## Install Contract

The intended install command is:

```bash
npm run install:local -- --yes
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

Use `npm run doctor` as the source of truth.

