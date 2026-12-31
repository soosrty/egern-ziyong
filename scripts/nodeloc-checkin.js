// NodeLoc 每日签到（自写）
// 抓取：打开 https://www.nodeloc.com 登录后访问任意页自动保存 Cookie
// 签到：cron 每日调用 POST /api/v1/checkin
const KEY = "nodeloc_cookie";
const BASE = "https://www.nodeloc.com";
function notify(t, s, b) { if (typeof $notification !== "undefined") $notification.post(t, s, b); }
if (typeof $request !== "undefined" && $request.headers) {
  const cookie = $request.headers["Cookie"] || $request.headers["cookie"];
  if (cookie && cookie.includes("=")) {
    const old = $persistentStore.read(KEY);
    if (old !== cookie) { $persistentStore.write(cookie, KEY); notify("NodeLoc 签到", "Cookie 已保存", "之后每天自动签到"); }
  }
  $done({});
} else {
  const cookie = $persistentStore.read(KEY);
  if (!cookie) { notify("NodeLoc 签到", "未抓到 Cookie", "先打开 nodeloc.com 登录一次"); $done(); }
  else {
    const headers = { "Cookie": cookie, "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_3_1 like Mac OS X) AppleWebKit/605.1.15", "Referer": BASE + "/", "Accept": "application/json" };
    $httpClient.get({ url: BASE + "/api/v1/checkin", headers }, (e1, r1, d1) => {
      let checked = false;
      try { const j = JSON.parse(d1); checked = !!(j.checked_in || j.checkedIn || j.data?.checked_in); } catch (_) {}
      if (checked) { notify("NodeLoc 签到", "今日已签到", ""); $done(); return; }
      $httpClient.post({ url: BASE + "/api/v1/checkin", headers, body: "{}" }, (e2, r2, d2) => {
        if (e2) { notify("NodeLoc 签到", "签到失败", String(e2)); $done(); return; }
        let msg = "";
        try { const j = JSON.parse(d2); msg = j.message || j.msg || ""; } catch (_) {}
        $httpClient.get({ url: BASE + "/api/v1/points", headers }, (e3, r3, d3) => {
          let pts = "";
          try { const j = JSON.parse(d3); pts = "能量 " + (j.points ?? j.data?.points ?? ""); } catch (_) {}
          notify("NodeLoc 签到", r2.status === 200 ? "签到成功" : "状态 " + r2.status, [msg, pts].filter(Boolean).join(" · "));
          $done();
        });
      });
    });
  }
}
