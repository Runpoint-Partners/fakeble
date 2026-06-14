# Setup

## Requirements

Fakeble expects:

- macOS or Linux
- Node.js 20+
- npm
- git
- tmux
- jq
- nc/netcat
- Claude Code subscription login
- Codex subscription login

The installer can install the npm-based CLIs and Pi extensions. It cannot finish browser, passkey, OAuth, or MFA prompts.

## Install

```bash
git clone https://github.com/Runpoint-Partners/fakeble.git
cd fakeble
npm run install:local -- --yes
```

By default this creates:

- `~/.local/share/fakeble/salon`
- `~/.local/bin/fakeble`
- `~/.pi/agent/prompts/fakeble.md`

It also installs the Pi extension packages needed for Claude and Codex guest panes.

## Verify

```bash
npm run doctor
```

If the doctor fails because Claude or Codex is not logged in, run the failing CLI directly:

```bash
claude
codex
pi --list-models openai-codex
```

Complete the login flow in the browser or terminal, then rerun:

```bash
npm run doctor
```

## Custom Install Location

```bash
npm run install:local -- --yes --home="$HOME/.fakeble"
```

Or set:

```bash
export FAKEBLE_HOME="$HOME/.fakeble"
```

If you set a custom home, keep the same environment variable when running `fakeble`.

