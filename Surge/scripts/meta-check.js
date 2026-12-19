// Meta 送中检查：只读 Facebook 广告库判定的 defaultCountry，并显示出口 IP
const arg = typeof $argument === "string" ? $argument : "";
const policy = arg && arg !== "跟随规则" ? arg : undefined;
const now = new Date();
const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

const NAMES = {CN:"中国",HK:"香港",TW:"台湾",JP:"日本",KR:"韩国",SG:"新加坡",US:"美国",DE:"德国",GB:"英国",FR:"法国",NL:"荷兰",VN:"越南",TH:"泰国",MY:"马来西亚",PH:"菲律宾",ID:"印度尼西亚",IN:"印度",AU:"澳大利亚",CA:"加拿大",RU:"俄罗斯",TR:"土耳其",AE:"阿联酋",CH:"瑞士",SE:"瑞典",IT:"意大利",ES:"西班牙",BR:"巴西",MX:"墨西哥",PL:"波兰",UA:"乌克兰"};
const label = (c) => NAMES[c] ? `${c} ${NAMES[c]}` : c;
function fetch(url, ua, cb) {
  const opts = { url, timeout: 8, headers: { "User-Agent": ua, "Accept-Encoding": "gzip" } };
  if (policy) opts.policy = policy;
  $httpClient.get(opts, (err, resp, data) => cb(err, data, resp && resp.status));
}

function fetchAds(attempt, cb) {
  fetch("https://www.facebook.com/ads/library/", "facebookexternalhit/1.1", (err, data, status) => {
    const ok = !err && data && /"defaultCountry":"[A-Z]{2}"/.test(data);
    if (!ok && attempt < 3) return fetchAds(attempt + 1, cb);
    cb(err, data, status);
  });
}
let adsResult = null;
let ipResult = null;
function finish() {
  if (adsResult === null || ipResult === null) return;
  const { err, data, status } = adsResult;
  const ip = ipResult;
  const m = !err && data ? data.match(/"defaultCountry":"([A-Z]{2})"/) : null;
  if (!m) {
    $done({ title: "Meta 送中检查", content: `判定：读取失败（状态 ${status || "无"}）\n出口：${ip}\n时间：${stamp}`, icon: "questionmark.circle", "icon-color": "#FF9500" });
  } else if (m[1] === "CN") {
    $done({ title: "Meta 送中检查", content: `判定：CN 中国（广告库）\n出口：${ip}\n时间：${stamp}`, icon: "xmark.circle", "icon-color": "#FF3B30" });
  } else {
    $done({ title: "Meta 送中检查", content: `判定：${label(m[1])}（广告库）\n出口：${ip}\n时间：${stamp}`, icon: "checkmark.circle", "icon-color": "#34C759" });
  }
}
fetchAds(1, (err, data, status) => { adsResult = { err, data, status }; finish(); });
fetch("https://api.ipify.org?format=json", "Mozilla/5.0", (err2, data2) => {
  let ip = "IP 查询失败";
  try { ip = JSON.parse(data2).ip || ip; } catch (e) {}
  ipResult = ip;
  finish();
});
