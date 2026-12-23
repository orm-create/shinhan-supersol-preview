import { readFile, writeFile } from 'node:fs/promises';

const apiKey = process.env.WINDSOR_API_KEY;
if (!apiKey) throw new Error('WINDSOR_API_KEY secret is missing.');

function seoulYesterday() {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

async function fetchRows(connector, account, fields) {
  const params = new URLSearchParams({
    api_key: apiKey,
    fields: fields.join(','),
    date_from: '2026-12-21',
    date_to: seoulYesterday(),
    select_accounts: account,
    refresh_since: '3d',
  });
  let response;
  try {
    response = await fetch(`https://connectors.windsor.ai/${connector}?${params}`);
  } catch {
    throw new Error(`Windsor.ai ${connector} request failed (network error).`);
  }
  if (!response.ok) {
    // Never include the request URL: it contains the API key.
    throw new Error(`Windsor.ai ${connector} request failed (HTTP ${response.status}).`);
  }
  const payload = await response.json();
  if (payload.error) throw new Error(`Windsor.ai ${connector} returned an API error.`);
  const rows = Array.isArray(payload) ? payload : payload.data;
  if (!Array.isArray(rows)) throw new Error(`Windsor.ai ${connector} response has no data rows.`);
  return rows;
}

const [meta, tiktok, metaMedia, tiktokMedia] = await Promise.all([
  fetchRows('facebook', '270245403681588', ['date', 'ad_name', 'impressions', 'clicks', 'spend']),
  fetchRows('tiktok', '7711669095470219271', ['date', 'ad_name', 'impressions', 'engagements', 'spend']),
  fetchRows('facebook', '270245403681588', ['date', 'ad_name', 'ad_preview_shareable_link']),
  fetchRows('tiktok', '7711669095470219271', ['date', 'ad_name', 'video_url', 'video_thumbnail_url']),
]);

const previewByAd = new Map();
const previewMap = {};
for (const row of metaMedia) {
  if (row.date && row.ad_name && row.ad_preview_shareable_link) {
    previewByAd.set(`META|${row.date}|${row.ad_name}`, { previewUrl: row.ad_preview_shareable_link, previewType: 'META' });
    previewMap[`META|${row.ad_name}`] = { url: row.ad_preview_shareable_link, type: 'META' };
  }
}
for (const row of tiktokMedia) {
  if (row.date && row.ad_name && row.video_url) {
    previewByAd.set(`TIKTOK|${row.date}|${row.ad_name}`, { previewUrl: row.video_url, previewType: 'TIKTOK', previewPoster: row.video_thumbnail_url || null });
    previewMap[`TIKTOK|${row.ad_name}`] = { url: row.video_url, type: 'TIKTOK', poster: row.video_thumbnail_url || null };
  }
}

const ads = [
  ...meta.map(row => ({
    date: row.date, platform: 'META', name: row.ad_name,
    impressions: Number(row.impressions || 0), clicks: Number(row.clicks || 0), spend: Number(row.spend || 0),
    ...previewByAd.get(`META|${row.date}|${row.ad_name}`),
  })),
  ...tiktok.map(row => ({
    date: row.date, platform: 'TIKTOK', name: row.ad_name,
    impressions: Number(row.impressions || 0), clicks: Number(row.engagements || 0), spend: Number(row.spend || 0),
    ...previewByAd.get(`TIKTOK|${row.date}|${row.ad_name}`),
  })),
].filter(row => row.date && row.name);

if (!ads.length) throw new Error('Windsor.ai returned no ad rows; existing report data was kept.');

const dataPath = new URL('../data.js', import.meta.url);
const current = await readFile(dataPath, 'utf8');
const match = current.match(/^window\.REPORT_DATA\s*=\s*(\{.*\});?\s*$/s);
if (!match) throw new Error('Could not parse data.js; existing report data was kept.');
const reportData = JSON.parse(match[1]);
if (!Array.isArray(reportData.conversions)) {
  throw new Error('Manual conversion data is missing; existing report data was kept.');
}
const locked = new Set(reportData.manualMediaDates || []);
reportData.ads = [...reportData.ads.filter(row => locked.has(row.date)), ...ads.filter(row => !locked.has(row.date))];
await writeFile(dataPath, `window.REPORT_DATA = ${JSON.stringify(reportData)};\n`, 'utf8');
const previewsPath = new URL('../previews.js', import.meta.url);
await writeFile(previewsPath, `window.REPORT_PREVIEWS = ${JSON.stringify(previewMap)};\n`, 'utf8');
console.log(`Updated media rows: Meta ${meta.length}, TikTok ${tiktok.length}; through ${seoulYesterday()}. Manual conversion data preserved.`);

