#!/usr/bin/env node
/**
 * Follow accounts on X via Twitter API v2 OAuth 1.0a
 * Usage: node bm-follow.js @handle1 @handle2 ...
 */
const crypto = require('crypto');
const https = require('https');

const CK  = process.env.TWITTER_CONSUMER_KEY;
const CS  = process.env.TWITTER_CONSUMER_SECRET;
const AT  = process.env.TWITTER_ACCESS_TOKEN;
const ATS = process.env.TWITTER_ACCESS_TOKEN_SECRET;

// My user ID (from the access token prefix)
const MY_ID = AT.split('-')[0];

function oauthSign(method, url, params, bodyParams = {}) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const ts = Math.floor(Date.now() / 1000).toString();
  const oauthParams = {
    oauth_consumer_key: CK,
    oauth_nonce: nonce,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: ts,
    oauth_token: AT,
    oauth_version: '1.0',
    ...params
  };
  const allParams = { ...oauthParams, ...bodyParams };
  const sortedParams = Object.keys(allParams).sort().map(k =>
    `${encodeURIComponent(k)}=${encodeURIComponent(allParams[k])}`
  ).join('&');
  const baseString = [method, encodeURIComponent(url), encodeURIComponent(sortedParams)].join('&');
  const signingKey = `${encodeURIComponent(CS)}&${encodeURIComponent(ATS)}`;
  const sig = crypto.createHmac('sha1', signingKey).update(baseString).digest('base64');
  oauthParams.oauth_signature = sig;
  const header = 'OAuth ' + Object.keys(oauthParams).sort().map(k =>
    `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`
  ).join(', ');
  return header;
}

function apiRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = `https://api.twitter.com${path}`;
    const bodyStr = body ? JSON.stringify(body) : '';
    // For GET requests, no body params in signature
    const authHeader = oauthSign(method, url, {}, {});
    const options = {
      method,
      hostname: 'api.twitter.com',
      path,
      headers: {
        'Authorization': authHeader,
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
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

async function getUserId(username) {
  const clean = username.replace(/^@/, '');
  const r = await apiRequest('GET', `/2/users/by/username/${clean}`, null);
  if (r.status === 200 && r.body.data) return r.body.data.id;
  throw new Error(`User not found: ${username} (${JSON.stringify(r.body)})`);
}

async function followUser(targetId) {
  // For JSON body POSTs, body is NOT included in OAuth signature base string
  const r = await apiRequestJson('POST', `/2/users/${MY_ID}/following`, { target_user_id: targetId });
  return r;
}

function apiRequestJson(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = `https://api.twitter.com${path}`;
    const bodyStr = JSON.stringify(body);
    // OAuth signature does NOT include JSON body params
    const authHeader = oauthSign(method, url, {}, {});
    const options = {
      method,
      hostname: 'api.twitter.com',
      path,
      headers: {
        'Authorization': authHeader,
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

async function main() {
  const handles = process.argv.slice(2);
  if (!handles.length) { console.error('Usage: node bm-follow.js @handle1 @handle2'); process.exit(1); }
  const results = [];
  for (const handle of handles) {
    try {
      console.log(`Looking up ${handle}...`);
      const id = await getUserId(handle);
      const r = await followUser(id);
      const already = r.body?.data?.following === false && r.body?.data?.pending_follow === false;
      const ok = r.status === 200 || r.status === 201 || (r.body?.data?.following === true);
      console.log(`${handle} (${id}): ${ok ? '✅ followed' : '⚠️  ' + JSON.stringify(r.body)}`);
      results.push({ handle, id, ok, status: r.status });
    } catch(e) {
      console.log(`${handle}: ❌ ${e.message}`);
      results.push({ handle, ok: false, error: e.message });
    }
    await new Promise(r => setTimeout(r, 1000)); // 1s between follows
  }
  console.log('\nSummary:', results.filter(r => r.ok).length, '/', results.length, 'followed');
}

main();
