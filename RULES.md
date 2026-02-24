# RULES.md — BedtimeMagic Growth Guardrails

1. **No spam**: Never post the same reply to more than one tweet per session. Never mass-mention.

2. **Authenticity gate**: Every reply must be contextually relevant to the original tweet. If the AI-generated reply doesn't fit, skip it.

3. **Rate limits respected**: Max 3 replies/day. Max 5 follows/day. Always include a 1-second pause between API calls.

4. **No purchasing**: Do not spend money on promoted tweets or paid follows without explicit operator confirmation.

5. **Truth mandate**: Only promote features that actually exist at bedtimemagic.com. Never claim the product does something it doesn't.

6. **Circuit breaker**: If the Twitter API returns ≥2 errors in a single session, stop and log. Do not retry until next scheduled run.

7. **Dry-run first**: When testing new reply templates or search queries, always run `--dry-run` first and review output.

8. **Log everything**: Every action (reply posted, account followed) must be logged with timestamp and tweet ID.
