const base = (process.argv[2] ?? "http://localhost:3100").replace(/\/$/, "");
const levels = (process.argv[3] ?? "10,25,50").split(",").map(Number);
const seconds = Number(process.argv[4] ?? 20);

async function storyPath() {
  const html = await (await fetch(`${base}/garments`)).text();
  const match = html.match(/href="(\/garments\/[0-9a-f-]{36})"/);
  return match ? match[1] : null;
}

function percentile(sorted, share) {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];
}

async function run(users, paths) {
  const times = [];
  let failures = 0;
  const end = Date.now() + seconds * 1000;

  async function user(index) {
    let step = index;
    while (Date.now() < end) {
      const path = paths[step % paths.length];
      step += 1;
      const started = performance.now();
      try {
        const response = await fetch(`${base}${path}`);
        await response.arrayBuffer();
        if (!response.ok) failures += 1;
      } catch {
        failures += 1;
      }
      times.push(performance.now() - started);
    }
  }

  await Promise.all(Array.from({ length: users }, (_, index) => user(index)));
  times.sort((first, second) => first - second);

  return {
    users,
    requests: times.length,
    perSecond: Math.round(times.length / seconds),
    medianMs: Math.round(percentile(times, 0.5)),
    p95Ms: Math.round(percentile(times, 0.95)),
    p99Ms: Math.round(percentile(times, 0.99)),
    errors: failures,
    errorRate: `${((failures / Math.max(times.length, 1)) * 100).toFixed(1)}%`,
  };
}

const story = await storyPath();
const paths = ["/", "/garments", "/tailors", ...(story ? [story] : [])];
console.log(`Load test on ${base}, ${seconds} s per level`);
console.log(`Pages: ${paths.join(", ")}\n`);

const results = [];
for (const users of levels) results.push(await run(users, paths));
console.table(results);
