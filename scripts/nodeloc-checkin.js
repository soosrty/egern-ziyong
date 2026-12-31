// NodeLoc 每日签到 多账号版（自写）
// 抓取：逐个账号打开 nodeloc.com 登录，自动按账号名存 Cookie
// 签到：cron 每日逐个签，通知合并
const KEY = "nodeloc_accounts";
const BASE = "https://www.nodeloc.com";
function notify(t, s, b) { if (typeof $notification !== "undefined") $notification.post(t, s, b); }
function load() { try { return JSON.parse($persistentStore.read(KEY) || "{}"); } catch (_) { return {}; } }
function save(o) { $persistentStore.write(JSON.stringify(o), KEY); }
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_3_1 like Mac OS X) AppleWebKit/605.1.15";
if (typeof $request !== "undefined" && $request.headers) {
  const cookie = $request.headers["Cookie"] || $request.headers["cookie"];
  if (cookie && cookie.includes("=")) {
    $httpClient.get({ url: BASE + "/api/v1/me", headers: { "Cookie": cookie, "User-Agent": UA, "Accept": "application/json" } }, (e, r, d) => {
      let name = "";
      try { const j = JSON.parse(d); name = j.username || j.name || j.data?.username || j.data?.name || ""; } catch (_) {}
      if (name) {
        const acc = load(); const isNew = !acc[name]; acc[name] = cookie; save(acc);
        notify("NodeLoc 签到", (isNew ? "新增账号 " : "更新账号 ") + name, "共 " + Object.keys(acc).length + " 个账号");
      }
      $done({});
    });
  } else $done({});
} else {
  const acc = load(); const names = Object.keys(acc);
  if (!names.length) { notify("NodeLoc 签到", "未抓到账号", "逐个打开 nodeloc.com 登录一次"); $done(); }
  else {
    const results = []; let i = 0;
    function next() {
      if (i >= names.length) { notify("NodeLoc 签到", names.length + " 个账号", results.join("\n")); $done(); return; }
      const name = names[i++]; const headers = { "Cookie": acc[name], "User-Agent": UA, "Referer": BASE + "/", "Accept": "application/json" };
      $httpClient.get({ url: BASE + "/api/v1/checkin", headers }, (e1, r1, d1) => {
        let checked = false;
        try { const j = JSON.parse(d1); checked = !!(j.checked_in || j.checkedIn || j.data?.checked_in); } catch (_) {}
        if (checked) { results.push(name + "：已签"); next(); return; }
        $httpClient.post({ url: BASE + "/api/v1/checkin", headers, body: "{}" }, (e2, r2, d2) => {
          if (e2) { results.push(name + "：失败 " + e2); next(); return; }
          $httpClient.get({ url: BASE + "/api/v1/points", headers }, (e3, r3, d3) => {
            let pts = "";
            try { const j = JSON.parse(d3); pts = "能量 " + (j.points ?? j.data?.points ?? ""); } catch (_) {}
            results.push(name + "：" + (r2.status === 200 ? "签到成功" : "状态 " + r2.status) + (pts ? " " + pts : ""));
            next();
          });
        });
      });
    }
    next();
  }
}
