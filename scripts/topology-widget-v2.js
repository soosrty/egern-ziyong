// 节点拓扑小组件 v2
export default async function (ctx) {
  const env = ctx.env || {};
  const group = env.POLICY || "PROXY";
  const flag = (cc) => cc ? cc.toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0))) : "🌐";
  async function info(policy) {
    const t = Date.now();
    const [a, b] = await Promise.all([
      ctx.http.get("https://my.ippure.com/v1/info", { timeout: 8000, policy }).then(r => r.json()).catch(() => ({})),
      ctx.http.get("http://ip-api.com/json/?lang=zh-CN", { timeout: 8000, policy }).then(r => r.json()).catch(() => ({})),
    ]);
    return { pure: a, geo: b, ms: Date.now() - t };
  }
  const [entry, exit] = await Promise.all([info("DIRECT").catch(() => null), info(group).catch(() => null)]);
  const card = (label, icon, d, accent) => {
    if (!d || !d.pure.ip) return { type: "stack", direction: "column", gap: 2, padding: 10, borderRadius: 12, backgroundColor: "#FFFFFF14", children: [
      { type: "text", text: icon + " " + label + "  查询失败", font: { size: "caption1", weight: "bold" }, textColor: "#FF8A8A" } ] };
    const p = d.pure, g = d.geo;
    const rows = [
      [label, flag(p.countryCode) + " " + [g.city || p.city, g.regionName || p.region, g.country || p.country].filter(Boolean).join(" · ")],
      ["IP", p.ip],
      ["ASN", "AS" + (p.asn || "-") + " " + (p.asOrganization || g.isp || "")],
      ["时区", p.timezone || g.timezone || "-"],
      ["延迟", d.ms + " ms"],
    ];
    return { type: "stack", direction: "column", gap: 3, padding: 10, borderRadius: 12, backgroundColor: "#FFFFFF14", children: [
      { type: "stack", direction: "row", alignItems: "center", gap: 6, children: [
        { type: "text", text: icon + " " + label, font: { size: "caption1", weight: "bold" }, textColor: accent },
        { type: "spacer" },
        { type: "text", text: d.ms + "ms", font: { size: "caption2", weight: "semibold" }, textColor: accent },
      ]},
      { type: "text", text: flag(p.countryCode) + " " + [g.city || p.city, g.regionName || p.region, g.country || p.country].filter(Boolean).join(" · "), font: { size: "subheadline", weight: "semibold" }, textColor: "#FFFFFF", maxLines: 1 },
      { type: "text", text: p.ip, font: { size: "caption1", family: "Menlo" }, textColor: "#CCCCDD", maxLines: 1, minScale: 0.6 },
      { type: "text", text: "AS" + (p.asn || "-") + " " + (p.asOrganization || g.isp || ""), font: { size: "caption2" }, textColor: "#9999AA", maxLines: 1 },
      { type: "text", text: (p.timezone || g.timezone || "-") + (p.postalCode ? " · " + p.postalCode : ""), font: { size: "caption2" }, textColor: "#9999AA", maxLines: 1 },
    ]};
  };
  const p = exit && exit.pure;
  const badges = p && p.ip ? [
    p.isBroadcast === undefined ? null : (p.isBroadcast ? "广播IP" : "原生IP"),
    p.isResidential === undefined ? null : (p.isResidential ? "住宅" : "机房"),
    p.fraudScore === undefined ? null : "风险分 " + p.fraudScore,
  ].filter(Boolean) : [];
  return {
    type: "widget", padding: 12, gap: 8,
    backgroundGradient: { type: "linear", colors: ["#141428", "#1E2A4A", "#123332"], stops: [0, 0.55, 1], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } },
    refreshAfter: new Date(Date.now() + 10 * 60000).toISOString(),
    children: [
      { type: "stack", direction: "row", alignItems: "center", children: [
        { type: "image", src: "sf-symbol:point.3.connected.trianglepath.dotted", width: 14, height: 14, color: "#7CFC9A" },
        { type: "text", text: " 节点拓扑", font: { size: "caption1", weight: "bold" }, textColor: "#FFFFFF" },
        { type: "spacer" },
        { type: "text", text: group, font: { size: "caption2", weight: "semibold" }, textColor: "#7CFC9A" },
      ]},
      card("入口 · 本地", "🏠", entry, "#FFD479"),
      { type: "stack", direction: "row", alignItems: "center", gap: 6, children: [
        { type: "spacer" },
        { type: "image", src: "sf-symbol:arrow.down.circle.fill", width: 16, height: 16, color: "#7CFC9A" },
        { type: "spacer" },
      ]},
      card("出口 · 节点", "🌐", exit, "#7CFC9A"),
      ...(badges.length ? [{ type: "stack", direction: "row", gap: 6, children: badges.map(b => ({
        type: "stack", padding: [3, 8], borderRadius: 8, backgroundColor: "#7CFC9A26",
        children: [{ type: "text", text: b, font: { size: "caption2", weight: "semibold" }, textColor: "#7CFC9A" }] })) }] : []),
    ],
  };
}
