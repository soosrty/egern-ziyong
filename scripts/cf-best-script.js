// CF 优选：本地直连测速挑 10 个，拼节点推 Secret Gist
// ===== 在这里填你的参数 =====
const CONFIG = {
  GITHUB_TOKEN: "",
  GIST_ID: "",
  NODE_TEMPLATE: "",
  COUNT: "10",
  CANDIDATES: "1000",
  MAX_MS: "0",
  REGION: "HK,SG,JP",
  RUN_HOUR: "03-06",
};
// ============================
export default async function (ctx) {
  const env = Object.assign({}, CONFIG, ctx.env || {});
  const token = env.GITHUB_TOKEN, gistId = env.GIST_ID, template = (env.NODE_TEMPLATE || "").replace(/\{([0-9a-fA-F-]{36})\}/g, "$1");
  const count = parseInt(env.COUNT || "10", 10);
  const hours = String(env.RUN_HOUR || "8").split(/[,-]/).map(s => parseInt(s, 10)).filter(n => !isNaN(n));
  const isRange = String(env.RUN_HOUR || "").includes("-") && hours.length === 2;
  const h = new Date().getHours();
  const inTime = isRange ? (h >= hours[0] && h <= hours[1]) : hours.includes(h);
  if (!env.FORCE && !inTime) { ctx.notify({ title: "CF优选", body: "不在运行时间段 " + env.RUN_HOUR + "，跳过" }); return; }
  ctx.notify({ title: "CF优选", body: "开始测速…（地区版）" });
  if (!token || !template) { ctx.notify({ title: "CF优选", body: "先在模块参数填 GITHUB_TOKEN 和 NODE_TEMPLATE" }); return; }
  // 拉候选 IP（综合+三网）
  const sources = [
    "https://cdn.jsdelivr.net/gh/LancelotRar/best-cf-ips@main/best-cf-ip-scanned-top400.txt",
    "https://cdn.jsdelivr.net/gh/ymyuuu/IPDB@main/BestCF/bestcfv4.txt",
    "https://cdn.jsdelivr.net/gh/joname1/BestCFip@main/ipv4.txt",
    "https://cdn.jsdelivr.net/gh/yuanxiawan/cfipv4db@main/cfip.txt",
    "https://cdn.jsdelivr.net/gh/hubbylei/bestcf@main/bestcf.txt",
    "https://bestcf.tools12345.com/wetest/ipv4.txt",
    "https://bestcf.tools12345.com/cfyes/ipv4.txt",
    "https://bestcf.tools12345.com/uouin/all.txt",
    "https://bestcf.tools12345.com/vvhan/ipv4.txt",
    "https://bestcf.tools12345.com/tiancheng/all.txt",
    "https://bestcf.tools12345.com/nirevil/ipv4.txt",
    "https://bestcf.tools12345.com/ircf/ipv4.txt",
    "https://cf.junzhen.qzz.io/best_ips.txt"
  ];
  let ips = new Set(); const srcCc = {};
  for (const f of sources) {
    try {
      const r = await ctx.http.get(f, { timeout: 10000, policy: "DIRECT" });
      const text = await r.text();
      for (const m of text.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)) ips.add(m[0]);
      for (const m of text.matchAll(/((?:\d{1,3}\.){3}\d{1,3})(?::\d+)?#([A-Z]{2})\b/g)) srcCc[m[1]] = m[2];
    } catch (e) {}
  }
  const candidates = [...ips].slice(0, parseInt(env.CANDIDATES || "1000", 10));
  if (!candidates.length) { ctx.notify({ title: "CF优选", body: "候选 IP 拉取失败" }); return; }
  // 本地直连测速：请求 IP 的 /cdn-cgi/trace
  async function test(ip) {
    const t = Date.now();
    try {
      const pwd = (template.match(/trojan:\/\/([^@]+)@/) || [])[1] || "";
      const host = (template.match(/[?&]host=([^&]+)/) || [])[1] || "";
      const sni = (template.match(/[?&]sni=([^&]+)/) || [])[1] || host;
      const desc = "test = trojan, " + ip + ", 443, password=" + pwd + ", sni=" + sni + ", ws=true, ws-path=/, ws-headers=Host:" + host;
      const r = await ctx.http.get("http://connectivitycheck.gstatic.com/generate_204", { timeout: 5000, policyDescriptor: desc });
      if (r.status >= 200 && r.status < 500) return { ip, ms: Date.now() - t };
    } catch (e) {
      if (String(e).includes("403")) return { ip, ms: Date.now() - t };
    }
    return null;
  }
  const results = [];
  for (let i = 0; i < candidates.length; i += 30) {
    const batch = await Promise.all(candidates.slice(i, i + 30).map(test));
    results.push(...batch.filter(Boolean)); if (!env.REGION && results.length >= count) break;
  }
  const maxMs = parseInt(env.MAX_MS || "0", 10);
  if (maxMs > 0) { const f = results.filter(x => x.ms <= maxMs); if (f.length) results.splice(0, results.length, ...f); }
  results.sort((a, b) => a.ms - b.ms);
  // 查地区（ip-api 批量）
  const regions = (env.REGION || "").split(/[,，\s]+/).map(s => s.trim().toUpperCase()).filter(Boolean);
  try {
    const map = {};
    for (let i = 0; i < results.length; i += 100) {
      const r = await ctx.http.post("http://ip-api.com/batch?fields=query,countryCode,country,city", { body: JSON.stringify(results.slice(i, i + 100).map(x => x.ip)), headers: { "Content-Type": "application/json" }, timeout: 10000, policy: "PROXY" });
      const list = await r.json();
      for (const d of list) map[d.query] = d;
    }
    for (const x of results) { const d = map[x.ip]; if (d) { x.cc = d.countryCode; x.country = d.country; x.city = d.city; } if (!x.cc && srcCc[x.ip]) x.cc = srcCc[x.ip]; }
  } catch (e) {}
  let pool = regions.length ? results.filter(x => regions.includes(x.cc)) : results;
  
  const best = pool.slice(0, count);
  if (!best.length) { ctx.notify({ title: "CF优选", body: "通了 " + results.length + " 个，地区 " + (regions.join(",") || "不限") + " 一个没匹配上" }); return; }
  const nodes = best.map((b, i) => template.replaceAll("{IP}", b.ip).replaceAll("{NAME}", (b.cc ? b.cc.toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0))) + " " + (b.country || b.cc) + (i + 1) : "CF" + (i + 1)))).join("\n");
  const headers = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
  let url;
  if (gistId) {
    const r = await ctx.http.patch("https://api.github.com/gists/" + gistId, { headers, body: { files: { "cf-nodes.txt": { content: nodes } } }, timeout: 15000, policy: "PROXY" });
    const d = await r.json(); url = d.files && d.files["cf-nodes.txt"] && d.files["cf-nodes.txt"].raw_url;
  } else {
    const r = await ctx.http.post("https://api.github.com/gists", { headers, body: { description: "cf-nodes", public: false, files: { "cf-nodes.txt": { content: nodes } } }, timeout: 15000, policy: "PROXY" });
    const d = await r.json(); url = d.files && d.files["cf-nodes.txt"] && d.files["cf-nodes.txt"].raw_url;
    ctx.notify({ title: "CF优选 首次创建", body: "Gist ID: " + d.id + " 填回模块参数 GIST_ID；订阅地址: " + url });
  }
  ctx.notify({ title: "CF优选完成", body: best.map(b => b.ip).join("\n") });
}
