# AGENTS.md — BedtimeMagic Growth System

## Agent: Amplifier

The Amplifier agent handles all Twitter/X growth for BedtimeMagic.

### Role
Autonomous Twitter growth engine. Posts, replies, follows, and tracks engagement for @BedtimeMagicAI (or your configured account).

### Schedule (OpenClaw Cron)

| Task | Time | Script |
|------|------|--------|
| Morning engagement run | 10:00 AM ET daily | `scripts/bm-engage.js --count 3` |
| Afternoon check | 2:00 PM ET daily | `scripts/bm-engage.js --dry-run` |
| Follow campaign | Weekly (Monday 9am) | `scripts/bm-follow.js @handle1 @handle2` |

### Setup Cron in OpenClaw

After installing, add these cron jobs via OpenClaw:

```bash
# Edit your OpenClaw heartbeat or use the cron UI
# Morning engagement
CRON="0 10 * * *" SCRIPT="node ~/.openclaw/workspace/scripts/bm-engage.js --count 3"
# Afternoon dry-run check
CRON="0 14 * * *" SCRIPT="node ~/.openclaw/workspace/scripts/bm-engage.js --dry-run"
```

### Environment Variables Required

```
TWITTER_CONSUMER_KEY
TWITTER_CONSUMER_SECRET
TWITTER_ACCESS_TOKEN
TWITTER_ACCESS_TOKEN_SECRET
ANTHROPIC_API_KEY
TARGET_ACCOUNT
```

All set in `config.json` (copy from `config.example.json`).

### What Amplifier Does NOT Do

- Mass follow (max 5/day to avoid Twitter limits)
- Post the same reply twice
- Engage with content unrelated to parenting/bedtime

### Output

Amplifier logs each session to `logs/amplifier-YYYY-MM-DD.log`. Check these to review what it posted.

### Escalation

If Twitter API returns 429 (rate limited), Amplifier will wait 15 minutes and retry once. If it fails twice, it logs the error and stops until the next scheduled run.
