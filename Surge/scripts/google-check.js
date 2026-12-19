// Google 送中检查：YouTube GL 判定，带出口 IP（并行，失败重试）。广告透明度中心 region 为前端填充，脚本读不到
const arg = typeof $argument === "string" ? $argument : "";
const policy = arg && arg !== "跟随规则" ? arg : undefined;
const now = new Date();
const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
const NAMES = {CN:"中国",HK:"香港",TW:"台湾",JP:"日本",KR:"韩国",SG:"新加坡",US:"美国",DE:"德国",GB:"英国",FR:"法国",NL:"荷兰",VN:"越南",TH:"泰国",MY:"马来西亚",PH:"菲律宾",ID:"印度尼西亚",IN:"印度",AU:"澳大利亚",CA:"加拿大",RU:"俄罗斯",TR:"土耳其",AE:"阿联酋",CH:"瑞士",SE:"瑞典",IT:"意大利",ES:"西班牙",BR:"巴西",MX:"墨西哥",PL:"波兰",UA:"乌克兰"};
const label = (c) => NAMES[c] ? `${c} ${NAMES[c]}` : c;
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15";

let glResult = null;
let ipResult = null;
function finish() {
  if (glResult === null || ipResult === null) return;
  const codes = [glResult].filter(Boolean);
  let icon = "questionmark.circle", color = "#FF9500";
  if (codes.includes("CN")) { icon = "xmark.circle"; color = "#FF3B30"; }
  else if (codes.includes("HK")) { icon = "exclamationmark.circle"; color = "#FF9500"; }
  else if (codes.length) { icon = "checkmark.circle"; color = "#34C759"; }
  const glLine = glResult ? `判定：${label(glResult)}（YouTube GL）` : "判定：未读到";
  $done({ title: "Google 送中检查", content: `${glLine}\n出口：${ipResult}\n时间：${stamp}`, icon, "icon-color": color });
}
function fetch(opts, cb) {
  if (policy) opts.policy = policy;
  $httpClient.get(opts, (err, resp, data) => cb(err, resp, data));
}
let glDone = false;
let glPending = 3;
["https://www.youtube.com/", "https://www.youtube.com/premium", "https://music.youtube.com/"].forEach((url) => {
  fetch({ url, timeout: 8, headers: { "User-Agent": UA, "Accept-Encoding": "gzip" } }, (err, resp, data) => {
    const m = !err && data ? data.match(/"GL":"([A-Z]{2})"/) : null;
    if (m && !glDone) { glDone = true; glResult = m[1]; finish(); return; }
    if (--glPending === 0 && !glDone) { glResult = null; finish(); }
  });
});
fetch({ url: "https://api.ipify.org?format=json", timeout: 8, headers: { "User-Agent": "Mozilla/5.0" } }, (err, resp, data) => {
  let ip = "IP 查询失败";
  try { ip = JSON.parse(data).ip || ip; } catch (e) {}
  ipResult = ip;
  finish();
});
