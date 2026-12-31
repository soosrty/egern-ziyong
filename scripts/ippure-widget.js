// IP 纯净度小组件（Egern 原生 Widget DSL）
export default async function (ctx) {
  let title = "IP 纯净度", lines = [];
  try {
    const resp = await ctx.http.get("https://my.ippure.com/v1/info");
    const i = await resp.json();
    const score = i.fraudScore ?? "N/A";
    lines = [
      { type: "text", text: "🎯 " + (i.isBroadcast ? "广播" : "原生") + " · " + (i.isResidential ? "住宅" : "机房"), font: { size: "caption1" }, textColor: "#FFFFFF" },
      { type: "text", text: "⚖️ 风险分 " + score, font: { size: "title2", weight: "bold" }, textColor: score <= 30 ? "#7CFC9A" : score <= 60 ? "#FFD479" : "#FF8A8A" },
      { type: "text", text: "📍 " + [i.city, i.region, i.countryCode].filter(Boolean).join(", "), font: { size: "caption1" }, textColor: "#DDDDDD" },
      { type: "text", text: i.ip, font: { size: "caption2" }, textColor: "#AAAAAA" },
    ];
  } catch (e) {
    lines = [{ type: "text", text: "查询失败", font: { size: "caption1" }, textColor: "#FF8A8A" }];
  }
  return { type: "widget", backgroundColor: "#1C1C2E", padding: 14, children: [
    { type: "text", text: title, font: { size: "caption1", weight: "bold" }, textColor: "#8E8EA8" }, ...lines ] };
}
