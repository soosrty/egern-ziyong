// 节点拓扑小组件：本地入口 -> PROXY 出口
export default async function (ctx) {
  const env = ctx.env || {};
  const group = env.POLICY || "PROXY";
  async function info(policy) {
    const t = Date.now();
    const r = await ctx.http.get("https://my.ippure.com/v1/info", { timeout: 8000, policy });
    const d = await r.json();
    return { ...d, ms: Date.now() - t };
  }
  let entry = null, exit = null, err = "";
  try { [entry, exit] = await Promise.all([info("DIRECT").catch(() => null), info(group).catch(() => null)]); }
  catch (e) { err = String(e); }
  const line = (label, d, color) => d ? [
    { type: "text", text: label + " " + [d.city, d.countryCode].filter(Boolean).join(", ") + " · " + d.ms + "ms", font: { size: "caption1", weight: "bold" }, textColor: color },
    { type: "text", text: d.ip + " · " + (d.asOrganization || ""), font: { size: "caption2" }, textColor: "#AAAAAA", maxLines: 1 },
  ] : [{ type: "text", text: label + " 查询失败", font: { size: "caption1" }, textColor: "#FF8A8A" }];
  const pure = exit ? (exit.isBroadcast ? "广播" : "原生") + " · " + (exit.isResidential ? "住宅" : "机房") + " · 风险分 " + (exit.fraudScore ?? "N/A") : "";
  return {
    type: "widget", backgroundColor: "#1C1C2E", padding: 14, gap: 4,
    refreshAfter: new Date(Date.now() + 10 * 60000).toISOString(),
    children: [
      { type: "text", text: "节点拓扑 · " + group, font: { size: "caption1", weight: "bold" }, textColor: "#8E8EA8" },
      ...line("🏠 入口", entry, "#FFD479"),
      { type: "text", text: "⬇", font: { size: "caption2" }, textColor: "#666688" },
      ...line("🌐 出口", exit, "#7CFC9A"),
      ...(pure ? [{ type: "text", text: "🎯 " + pure, font: { size: "caption1" }, textColor: "#FFFFFF" }] : []),
      ...(err ? [{ type: "text", text: err, font: { size: "caption2" }, textColor: "#FF8A8A" }] : []),
    ],
  };
}
