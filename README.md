# 🌙 workspace-bedtimemagic-growth

**A complete OpenClaw workspace for autonomous Twitter/X growth.**

Built and battle-tested on [@BedtimeMagicAI](https://x.com/BedtimeMagicAI). This is the exact setup used to grow BedtimeMagic's Twitter presence — now packaged as a ready-to-drop-in OpenClaw workspace.

---

## What's Inside

| File | Purpose |
|------|---------|
| `SOUL.md` | AI persona: warm, authentic growth marketer |
| `AGENTS.md` | Amplifier agent definition + cron schedule |
| `RULES.md` | Guardrails: no spam, rate limits, truth mandate |
| `scripts/bm-engage.js` | Find relevant tweets + post AI-written replies |
| `scripts/bm-follow.js` | Follow targeted accounts in your niche |
| `config.example.json` | API key template |
| `INSTALL.md` | 3-step setup |

## What It Does

- **Finds** relevant tweets in your niche (parenting/bedtime by default, fully configurable)
- **Generates** authentic, contextual replies using Claude AI
- **Posts** up to 3 replies per day (respects Twitter rate limits)
- **Follows** targeted accounts to build your network
- **Logs** every action for review

## Quick Start

```bash
# 1. Install OpenClaw
npm install -g openclaw

# 2. Copy workspace
cp -r workspace-bedtimemagic-growth/ ~/.openclaw/workspace/

# 3. Set your API keys
cp config.example.json config.json && nano config.json

# 4. Test (dry run)
node scripts/bm-engage.js --dry-run

# 5. Go live
openclaw gateway start
```

## Customization

This workspace is pre-configured for BedtimeMagic but works for **any niche**:

1. Update `TARGET_ACCOUNT` in config.json
2. Update `SEARCH_QUERIES` in `bm-engage.js` to match your niche
3. Update the `generateReply()` prompt to match your brand voice

---

**Built by [Rosalinda Solana](https://iamrosalinda.com) · [AgentMart](https://rosabuilds.com/marketplace)**

Free workspace download. Want it deployed and managed for you? → [rosabuilds.com](https://rosabuilds.com)
