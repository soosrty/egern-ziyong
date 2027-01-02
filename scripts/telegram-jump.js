// Telegram 跳转完整版：按模块参数选客户端
const args = Object.fromEntries(($argument || "").split("&").map(s => s.split("=").map(decodeURIComponent)));
const client = (args.client || "tg").toLowerCase();
const schemes = { tg: "tg", official: "tg", swiftgram: "sg", sg: "sg", turrit: "turrit", nicegram: "nicegram", ime: "ime", telegraph: "telegraph", nagram: "nagram" };
const scheme = schemes[client] || "tg";
const url = $request.url;
const m = url.match(/^https?:\/\/(?:t\.me|telegram\.me|telegram\.dog)\/(.+)$/);
if (!m) { $done({}); }
else {
  const path = m[1];
  let target = null;
  let r;
  if ((r = path.match(/^c\/(\d+)\/(\d+)\/?$/))) target = `privatepost?channel=${r[1]}&post=${r[2]}`;
  else if ((r = path.match(/^\+([A-Za-z0-9_-]+)\/?$/))) target = `join?invite=${r[1]}`;
  else if ((r = path.match(/^joinchat\/([A-Za-z0-9_-]+)\/?$/))) target = `join?invite=${r[1]}`;
  else if ((r = path.match(/^addstickers\/([A-Za-z0-9_]+)\/?$/))) target = `addstickers?set=${r[1]}`;
  else if ((r = path.match(/^addemoji\/([A-Za-z0-9_]+)\/?$/))) target = `addemoji?set=${r[1]}`;
  else if ((r = path.match(/^addtheme\/([A-Za-z0-9_]+)\/?$/))) target = `addtheme?slug=${r[1]}`;
  else if ((r = path.match(/^proxy\?(.+)$/))) target = `proxy?${r[1]}`;
  else if ((r = path.match(/^socks\?(.+)$/))) target = `socks?${r[1]}`;
  else if ((r = path.match(/^share\/url\?(.+)$/))) target = `msg_url?${r[1]}`;
  else if ((r = path.match(/^s\/(.+)$/))) { /* 网页预览 */ const p=r[1]; let rr;
    if ((rr=p.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/(\d+)\/?$/))) target=`resolve?domain=${rr[1]}&post=${rr[2]}`;
    else if ((rr=p.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/?$/))) target=`resolve?domain=${rr[1]}`; }
  else if ((r = path.match(/^\+([0-9]+)\/?$/))) target = `resolve?phone=${r[1]}`;
  else if ((r = path.match(/^addlist\/([A-Za-z0-9_-]+)\/?$/))) target = `addlist?slug=${r[1]}`;
  else if ((r = path.match(/^setlanguage\/([A-Za-z0-9_-]+)\/?$/))) target = `setlanguage?lang=${r[1]}`;
  else if ((r = path.match(/^giftcode\/([A-Za-z0-9_-]+)\/?$/))) target = `giftcode?slug=${r[1]}`;
  else if ((r = path.match(/^boost\/([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/?$/))) target = `boost?domain=${r[1]}`;
  else if ((r = path.match(/^c\/(\d+)\/(\d+)\/(\d+)\/?$/))) target = `privatepost?channel=${r[1]}&post=${r[3]}&thread=${r[2]}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/s\/(\d+|live)\/?$/))) target = `resolve?domain=${r[1]}&story=${r[2]}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/(\d+)\/(\d+)\/?$/))) target = `resolve?domain=${r[1]}&post=${r[3]}&thread=${r[2]}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/([A-Za-z][A-Za-z0-9_]{0,63})\/?\?(.+)$/))) target = `resolve?domain=${r[1]}&appname=${r[2]}&${r[3]}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/(\d+)\/?(?:\?(.+))?$/))) target = `resolve?domain=${r[1]}&post=${r[2]}${r[3] ? "&" + r[3] : ""}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/?\?(.+)$/))) target = `resolve?domain=${r[1]}&${r[2]}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/?\?boost(?:=.*)?$/))) target = `boost?domain=${r[1]}`;
  else if ((r = path.match(/^([A-Za-z][A-Za-z0-9_]{2,30}[A-Za-z0-9])\/?$/))) target = `resolve?domain=${r[1]}`;
  if (target) $done({ response: { status: 302, headers: { Location: `${scheme}://${target}` } } });
  else $done({});
}
