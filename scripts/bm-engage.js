#!/usr/bin/env node
/**
 * BedtimeMagic Engagement Bot
 * Finds recent parenting tweets, generates replies, posts from @BedtimeMagicAI
 * Usage: node bm-engage.js [--dry-run] [--count 3]
 */
const crypto = require('crypto');
const https = require('https');

const CK  = process.env.TWITTER_CONSUMER_KEY;
const CS  = process.env.TWITTER_CONSUMER_SECRET;
const AT  = process.env.TWITTER_ACCESS_TOKEN;
const ATS = process.env.TWITTER_ACCESS_TOKEN_SECRET;
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;

const DRY_RUN = process.argv.includes('--dry-run');
const COUNT = parseInt(process.argv[process.argv.indexOf('--count') + 1] || '3');

const MY_ID = AT.split('-')[0];

// Search queries — broad enough for volume, specific enough to be relevant
const SEARCH_QUERIES = [
  'bedtime routine kids lang:en -is:retweet',
  'toddler bedtime struggle lang:en -is:retweet',
  'kids wont sleep lang:en -is:retweet',
  'bedtime story kids tonight lang:en -is:retweet',
  'parenting bedtime tips lang:en -is:retweet',
];

function oauthSign(method, url, bodyParams = {}) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const ts = Math.floor(Date.now() / 1000).toString();
  const oauthParams = {
    oauth_consumer_key: CK,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: ts,
    oauth_token: AT,
    oauth_version: '1.0',
  };
  const allParams = { ...oauthParams, ...bodyParams };
  const sortedParams = Object.keys(allParams).sort().map(k =>
    `${encodeURIComponent(k)}=${encodeURIComponent(allParams[k])}`
  ).join('&');
  const baseString = [method, encodeURIComponent(url), encodeURIComponent(sortedParams)].join('&');
  const signingKey = `${encodeURIComponent(CS)}&${encodeURIComponent(ATS)}`;
  const sig = crypto.createHmac('sha1', signingKey).update(baseString).digest('base64');
  oauthParams.oauth_signature = sig;
  return 'OAuth ' + Object.keys(oauthParams).sort().map(k =>
    `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`
  ).join(', ');
}

function twitterGet(path) {
  return new Promise((resolve, reject) => {
    const url = `https://api.twitter.com${path}`;
    // Parse query params and include in OAuth signature
    const qIdx = path.indexOf('?');
    const queryStr = qIdx >= 0 ? path.slice(qIdx + 1) : '';
    const queryParams = {};
    if (queryStr) {
      queryStr.split('&').forEach(pair => {
        const [k, v] = pair.split('=');
        if (k) queryParams[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    const baseUrl = `https://api.twitter.com${qIdx >= 0 ? path.slice(0, qIdx) : path}`;
    const options = {
      method: 'GET',
      hostname: 'api.twitter.com',
      path,
      headers: { 'Authorization': oauthSign('GET', baseUrl, queryParams) }
    };
    const req = https.request(options, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function twitterPost(path, body) {
  return new Promise((resolve, reject) => {
    const url = `https://api.twitter.com${path}`;
    const bodyStr = JSON.stringify(body);
    const options = {
      method: 'POST',
      hostname: 'api.twitter.com',
      path,
      headers: {
        'Authorization': oauthSign('POST', url),
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    };
    const req = https.request(options, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

function anthropicComplete(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 100,
      messages: [{ role: 'user', content: prompt }]
    });
    const options = {
      method: 'POST',
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      headers: {
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body)
      }
    };
    const req = https.request(options, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.content?.[0]?.text || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function getHomeline() {
  const r = await twitterGet(`/2/users/${MY_ID}/timelines/reverse_chronological?max_results=20&tweet.fields=author_id,created_at,public_metrics&expansions=author_id&user.fields=username`);
  if (r.status !== 200) {
    console.log(`Timeline failed: ${r.status} ${JSON.stringify(r.body)}`);
    return [];
  }
  return r.body.data || [];
}

async function searchTweets(query) {
  const encoded = encodeURIComponent(query);
  // For search, query params must be in OAuth signature
  const r = await twitterGet(`/2/tweets/search/recent?query=${encoded}&max_results=10&tweet.fields=author_id,created_at,public_metrics`);
  if (r.status !== 200) {
    console.log(`Search failed for "${query}": ${r.status}`);
    return [];
  }
  return r.body.data || [];
}

// Keywords that signal parenting/bedtime relevance
const RELEVANT_KEYWORDS = ['kid', 'child', 'parent', 'bedtime', 'story', 'sleep', 'toddler', 'baby', 'daughter', 'son', 'family', 'night', 'school', 'learn'];

function isRelevant(text) {
  const lower = text.toLowerCase();
  return RELEVANT_KEYWORDS.some(k => lower.includes(k));
}

async function generateReply(tweetText) {
  const prompt = `You are @BedtimeMagicAI, a friendly AI-powered bedtime story service for parents. 
Write a SHORT, genuine reply (max 240 chars) to this tweet that:
1. Acknowledges what they said warmly
2. Naturally mentions bedtimemagic.com as a helpful solution (don't be pushy)
3. Sounds human, not like an ad
4. No hashtags, no emojis overload (1 max)

Tweet: "${tweetText}"

Reply only with the reply text, nothing else.`;
  
  return await anthropicComplete(prompt);
}

async function main() {
  console.log(`BedtimeMagic Engagement Bot — ${DRY_RUN ? 'DRY RUN' : 'LIVE'} — ${COUNT} replies`);

  // Search multiple queries, then supplement with home timeline
  const allTweets = [];
  const seenIds = new Set();
  for (const query of SEARCH_QUERIES) {
    const results = await searchTweets(query);
    for (const t of results) {
      if (!seenIds.has(t.id)) { seenIds.add(t.id); allTweets.push(t); }
    }
    await sleep(500);
  }
  // Also add home timeline for followed accounts
  const timeline = await getHomeline();
  for (const t of timeline) {
    if (!seenIds.has(t.id)) { seenIds.add(t.id); allTweets.push(t); }
  }

  // Filter: skip retweets, short, and our own tweets (by author_id)
  const candidates = allTweets.filter(t => {
    if (t.text.startsWith('RT @')) return false;
    if (t.text.length < 40) return false;
    if (t.author_id === MY_ID) return false; // skip our own tweets
    return true;
  });

  console.log(`Found ${candidates.length} candidate tweets`);

  // Output top candidates for agent review
  const top = candidates.slice(0, COUNT * 2);
  console.log(`\nTop ${top.length} candidates for review:`);
  top.forEach((t, i) => {
    console.log(`\n[${i+1}] ID: ${t.id}`);
    console.log(`    Text: "${t.text.substring(0, 150)}"`);
    console.log(`    URL: https://x.com/i/status/${t.id}`);
  });

  if (DRY_RUN) {
    console.log(`\n--- DRY RUN complete. Agent: pick ${COUNT} best from above, write replies, post with tweet.js --reply-to ID 'text' ---`);
    return;
  }

  // LIVE mode: agent should use this script in --dry-run first, then post replies manually
  console.log('\nLIVE mode: use --dry-run first to get candidates, then post replies with tweet.js');
}

main().catch(console.error);
