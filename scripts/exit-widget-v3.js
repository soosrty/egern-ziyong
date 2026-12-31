// 出口拓扑小组件：只看出口，信息尽量全
export default async function (ctx) {
  const env = ctx.env || {};
  const fam = ctx.widgetFamily || "systemMedium";
  const large = fam === "systemLarge" || fam === "systemExtraLarge";
  const group = env.POLICY || "PROXY";
  const flag = (cc) => cc ? cc.toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0))) : "🌐";
  const get = (url, opt) => ctx.http.get(url, { timeout: 8000, policy: group, ...opt }).then(r => r).catch(() => null);
  const t = Date.now();
  const [pureR, geoR, yt, nf, gpt, cl] = await Promise.all([
    get("https://my.ippure.com/v1/info"), get("http://ip-api.com/json/?lang=zh-CN"),
    get("https://www.youtube.com/generate_204"), get("https://www.netflix.com/title/81280792", { redirect: "manual" }),
    get("https://chatgpt.com/", { redirect: "manual" }), get("https://claude.ai/login", { redirect: "manual" }),
  ]);
  const ms = Date.now() - t;
  const p = pureR ? await pureR.json().catch(() => ({})) : {};
  const g = geoR ? await geoR.json().catch(() => ({})) : {};
  const ok = (r, codes) => r && codes.includes(r.status);
  const unlock = [
    ["YouTube", ok(yt, [204])], ["Netflix", ok(nf, [200, 301, 302])],
    ["ChatGPT", ok(gpt, [200, 301, 302, 307])], ["Claude", ok(cl, [200, 301, 302, 307])],
  ];
  const row = (k, v) => ({ type: "stack", direction: "row", gap: 6, children: [
    { type: "text", text: k, font: { size: "caption2" }, textColor: "#8888A0" },
    { type: "spacer" },
    { type: "text", text: String(v || "-"), font: { size: "caption1", weight: "medium" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.6 },
  ]});
  const badges = [
    p.isBroadcast === undefined ? null : (p.isBroadcast ? "广播IP" : "原生IP"),
    p.isResidential === undefined ? null : (p.isResidential ? "住宅" : "机房"),
    p.fraudScore === undefined ? null : "风险分 " + p.fraudScore,
  ].filter(Boolean);
  return {
    type: "widget", padding: 12, gap: 6,
    backgroundGradient: { type: "linear", colors: ["#141428", "#1E2A4A", "#123332"], stops: [0, 0.55, 1], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } },
    refreshAfter: new Date(Date.now() + 10 * 60000).toISOString(),
    children: [
      { type: "stack", direction: "row", alignItems: "center", children: [
        { type: "image", src: "sf-symbol:globe", width: 14, height: 14, color: "#7CFC9A" },
        { type: "text", text: " 出口拓扑", font: { size: "caption1", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "spacer" },
        { type: "text", text: group + " · " + ms + "ms", font: { size: "caption2", weight: "semibold" }, textColor: "#7CFC9A" },
      ]},
      { type: "text", text: flag(p.countryCode || g.countryCode) + " " + [g.city || p.city, g.regionName || p.region, g.country || p.country].filter(Boolean).join(" · "), font: { size: "headline", weight: "bold" }, textColor: "#FFFFFF", maxLines: 1, minScale: 0.6 },
      row("出口 IP", p.ip || g.query),
      row("ASN", "AS" + (p.asn || "-") + " " + (p.asOrganization || g.isp || "")),
      ...(large ? [row("运营商", g.isp || g.org)] : []),
      row("时区", (p.timezone || g.timezone || "-") + (p.postalCode ? " · " + p.postalCode : "")),
      ...(large ? [row("经纬度", (p.latitude || g.lat || "-") + ", " + (p.longitude || g.lon || "-"))] : []),
      ...(badges.length ? [{ type: "stack", direction: "row", gap: 6, children: badges.map(b => ({
        type: "stack", padding: [3, 8], borderRadius: 8, backgroundColor: "#7CFC9A26",
        children: [{ type: "text", text: b, font: { size: "caption2", weight: "semibold" }, textColor: "#7CFC9A" }] })) }] : []),
      ...(large ? [{ type: "text", text: "更新于 " + new Date().toLocaleTimeString("zh-CN", { hour12: false }), font: { size: "caption2" }, textColor: "#666688" }] : []),
      { type: "stack", direction: "row", gap: 6, children: unlock.map(([n, v]) => ({
        type: "stack", padding: [3, 8], borderRadius: 8, backgroundColor: v ? "#7CFC9A26" : "#FF8A8A26",
        children: [{ type: "text", text: (v ? "✓ " : "✗ ") + n, font: { size: "caption2", weight: "semibold" }, textColor: v ? "#7CFC9A" : "#FF8A8A" }] })) },
    ],
  };
}
