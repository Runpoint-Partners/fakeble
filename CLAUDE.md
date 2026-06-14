# Fakeble Instructions For Claude

When a user points you at this repo, help them get to a working `fakeble` command.

Run:

```bash
npm run doctor
```

If it is incomplete, run:

```bash
npm run install:local -- --yes
```

Then run:

```bash
npm run doctor
```

Stop at human-owned auth boundaries. You may tell the user to run `claude`, `codex`, or `pi --list-models openai-codex`, but you cannot complete browser login, passkeys, or MFA for them.

Once setup passes, teach the launch flow:

```bash
cd /path/to/the/repo/to-review
fakeble .
```

Inside the host pane, suggest:

```text
/fakeble Review this change. Claude should focus on assumptions, architecture, and risks. Codex should focus on implementation reality, tests, and edge cases. Cross-review before final synthesis.
```

Also teach:

- detach tmux: `Ctrl-b d`
- list sessions: `tmux list-sessions | rg '^salon-'`
- reattach: `tmux attach -t salon-SESSION`
- kill a stuck session: `tmux kill-session -t salon-SESSION`

