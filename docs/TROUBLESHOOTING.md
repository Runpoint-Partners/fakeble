# Troubleshooting

## Start Here

```bash
fakeble doctor
```

The doctor checks the command line tools, Pi packages, Salon patch state, hooks, and prompt template.

## `fakeble` Is Not Found

Make sure `~/.local/bin` is on PATH:

```bash
echo "$PATH" | tr ':' '\n' | rg "$HOME/.local/bin"
```

If missing, add it to your shell profile, then restart the terminal.

You can also run:

```bash
~/.local/bin/fakeble .
```

## Codex Pane Shows `[Pasted Content ...]` And Does Not Start

Run:

```bash
fakeble doctor
```

If the Salon submit key patch is missing, repair:

```bash
fakeble install --yes
```

Fakeble patches Salon to submit Codex prompts with `Enter` instead of `C-m`.

For a currently stuck pane, focus the Codex pane and press `Enter`, or send it from another terminal:

```bash
tmux send-keys -t SESSION:0.PANE Enter
```

## Pi Cannot See Codex Models

Run:

```bash
pi --list-models openai-codex
```

If it asks you to log in, complete the login flow. Then rerun `fakeble doctor`.

## Claude Or Codex Asks For Trust Or Login

That is normal on first use in a new folder or new machine.

- Complete browser/passkey/MFA prompts yourself.
- If Codex asks whether to trust a directory, approve only if you trust that repo.
- Rerun `fakeble doctor` after login.

## Salon Exits Immediately

Check:

```bash
fakeble doctor
tmux -V
fakeble .
```

Common causes:

- `tmux` missing
- `TERM=dumb`
- Salon patch missing
- `pi` not on PATH
- Claude/Codex not logged in

The `fakeble` wrapper sets a sane terminal type and points Salon at the real `pi` command where possible.

## Host Is Waiting Forever

First inspect the session:

```bash
tmux list-sessions | rg '^salon-'
tmux list-panes -t SESSION -F '#{pane_id} #{pane_title} #{pane_current_command}'
tmux capture-pane -pt SESSION:0.0 -S -80
```

If a guest pane is stuck on pasted content, send `Enter`:

```bash
tmux send-keys -t PANE Enter
```

If one guest has answered and another has clearly gone stale, tell the host what happened and ask it to re-prompt, dismiss the stale guest, or synthesize with the available evidence.

## Existing Codex Notifications Stop Working

Fakeble patches Salon setup to install a notify chain instead of discarding an existing `notify = [...]` setting in `~/.codex/config.toml`.

Run:

```bash
fakeble install --yes
fakeble doctor
```

If you had a complex multi-line TOML notify setting, inspect `~/.codex/config.toml` and wire it manually after the Fakeble chain.
