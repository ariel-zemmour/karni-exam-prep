/**
 * §30.5 post-deploy smoke: both production addresses must return 200,
 * load the same hashed assets (same build), and answer /api/health.
 */
const BASES = ['https://karni5.vercel.app', 'https://karni-exam-prep.vercel.app'];

async function check(base) {
  const home = await fetch(`${base}/`);
  if (home.status !== 200) throw new Error(`${base}/ -> ${home.status}`);
  const html = await home.text();
  const assets = [...html.matchAll(/\/assets\/[^"'\s]+/g)].map((m) => m[0]).sort();
  for (const asset of assets) {
    const res = await fetch(`${base}${asset}`);
    if (res.status !== 200) throw new Error(`${base}${asset} -> ${res.status}`);
    await res.arrayBuffer();
  }
  const health = await fetch(`${base}/api/health`);
  if (health.status !== 200) throw new Error(`${base}/api/health -> ${health.status}`);
  return assets;
}

const results = [];
for (const base of BASES) {
  const assets = await check(base);
  results.push(assets);
  console.log(`OK ${base} (${assets.length} assets)`);
}
const [first, ...rest] = results;
for (const other of rest) {
  if (JSON.stringify(other) !== JSON.stringify(first)) {
    throw new Error('Asset hashes differ between addresses — not the same build');
  }
}
console.log('SMOKE OK: both addresses serve the same build');
