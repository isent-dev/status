"use strict";
const names = {
  app: "Application",
  ready: "Database connectivity",
  api: "Email API",
  signin: "Dashboard sign-in",
  docs: "Documentation",
  support: "Feedback portal",
};
const keys = Object.keys(names);
const hour = 3600;
let samples = [];
const stamp = seconds => new Date(seconds * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC";
function element(tag, text, cls) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}
function render(now) {
  const last = samples.at(-1);
  const fresh = last && now - last.at < 900 && last.at <= now + 60;
  const state = !fresh ? "unknown" : keys.every(key => last.checks[key]) ? "up" : "down";
  document.documentElement.dataset.state = state;
  document.querySelector("#headline").textContent = {
    unknown: "Current status unavailable", up: "All monitored services operational", down: "Some checks are failing",
  }[state];
  document.querySelector("#when").textContent = last ? "Last checked " + stamp(last.at) : "Waiting for fresh measurements. Retrying automatically.";
  const first = Math.floor(now / hour) - 23;
  const buckets = Array.from({length: 24}, () => []);
  for (const sample of samples) buckets[Math.floor(sample.at / hour) - first]?.push(sample);
  const rows = keys.map(key => {
    const row = element("article");
    const title = element("div", "", "service-title");
    const status = fresh ? last.checks[key] ? "up" : "down" : "unknown";
    title.append(element("h3", names[key]), element("span", {up:"Operational",down:"Check failed",unknown:"Unknown"}[status], status));
    const bars = element("div", "", "bars");
    bars.setAttribute("role", "img");
    let missed = 0, failed = 0;
    buckets.forEach((bucket, i) => {
      const failures = bucket.filter(s => !s.checks[key]).length;
      const bar = element("i", "", !bucket.length ? "" : failures ? "down" : "up");
      if (failures) failed++;
      if (!bucket.length) missed++;
      bar.title = stamp((first + i) * hour) + (bucket.length ? " · " + failures + " failures in " + bucket.length + " checks" : " · No data");
      bars.append(bar);
    });
    bars.setAttribute("aria-label", names[key] + " in the last 24 hours. Hours with a failed check " + failed + ". Hours without measurements " + missed + ".");
    row.append(title, bars);
    return row;
  });
  document.querySelector("#services").replaceChildren(...rows);
  const failures = samples.filter(s => keys.some(key => !s.checks[key])).slice(-12).reverse();
  document.querySelector("#history").replaceChildren(...(failures.length ? failures.map(s =>
    element("p", stamp(s.at) + " · " + keys.filter(key => !s.checks[key]).map(key => names[key]).join(", "))) :
    [element("p", samples.length ? "No failures in the recorded checks since " + stamp(samples[0].at) + "." : "No measurements available.")]));
}
async function refresh() {
  try {
    const r = await fetch("https://d391kx1p0m8vod.cloudfront.net/report.json", {signal: AbortSignal.timeout(10000), credentials:"omit"});
    if (!r.ok) throw new Error();
    const data = await r.json();
    if (Array.isArray(data.samples) && data.samples.length && data.samples.every(s =>
      Number.isSafeInteger(s.at) && s.at > 0 && s.at <= Date.now()/1000 + 60 && keys.every(k => typeof s.checks?.[k] === "boolean"))) {
      samples = data.samples;
    }
  } catch {
    // Keep past measurements visible. Freshness is checked even on network failure.
  }
  render(Date.now() / 1000);
}
refresh();
setInterval(refresh, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
