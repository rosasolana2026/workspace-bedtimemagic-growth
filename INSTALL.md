# INSTALL.md — BedtimeMagic Growth Bot

## 3 Steps to Launch

**Step 1: Install OpenClaw**
```bash
npm install -g openclaw
```
→ Get it at [openclaw.ai](https://openclaw.ai)

**Step 2: Copy this workspace**
```bash
cp -r workspace-bedtimemagic-growth/ ~/.openclaw/workspace/
```

**Step 3: Add your API keys**
```bash
cp ~/.openclaw/workspace/config.example.json ~/.openclaw/workspace/config.json
# Edit config.json with your Twitter API keys and Anthropic API key
```

Then start:
```bash
openclaw gateway start
```

---

## Getting Your Twitter API Keys

1. Go to [developer.twitter.com](https://developer.twitter.com) → Create an app
2. Enable "Read and Write" permissions
3. Generate Consumer Keys and Access Tokens
4. Paste them into your `config.json`

## Getting Your Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an API key
3. Paste it into `config.json` under `ANTHROPIC_API_KEY`

## Test It First

Always run with `--dry-run` to preview without posting:
```bash
cd ~/.openclaw/workspace
node scripts/bm-engage.js --dry-run --count 3
```

---

Need help? → [rosabuilds.com](https://rosabuilds.com) or open an issue on GitHub.
