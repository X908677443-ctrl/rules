<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2F81F7,50:8957E5,100:F778BA&height=130&section=header&text=%F0%9F%A7%AD%20Rules%20%E5%88%86%E6%B5%81%E8%A7%84%E5%88%99%E9%9B%86&fontSize=38&fontColor=ffffff&animation=fadeIn&fontAlignY=35" width="100%" alt="Rules 分流规则集" />

✦ 三种格式 · 同步生成 ✦

![Formats](https://img.shields.io/badge/Surge%20%7C%20Egern%20%7C%20Quantumult%20X-2F81F7)
![最近更新](https://img.shields.io/github/last-commit/X908677443-ctrl/rules?style=flat&color=8957E5&label=%E6%9C%80%E8%BF%91%E6%9B%B4%E6%96%B0)

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=25&duration=2800&pause=1500&color=58A6FF&center=true&vCenter=true&width=640&height=44&lines=%E6%9C%AC%E4%BB%93%E5%BA%93%E7%94%B1%20AI%20%E8%87%AA%E5%8A%A8%E5%8C%96%E7%94%9F%E6%88%90%E4%B8%8E%E7%BB%B4%E6%8A%A4%3B%E8%A7%84%E5%88%99%E9%9B%86%E5%AE%9A%E6%9C%9F%E8%87%AA%E5%8A%A8%E6%A3%80%E6%9F%A5%E6%9B%B4%E6%96%B0%3BSurge%20/%20Egern%20/%20Quantumult%20X%20%E5%90%8C%E6%AD%A5%E7%94%9F%E6%88%90" alt="本仓库由 AI 自动化生成与维护" />

</div>

提供 Surge、Egern、Quantumult X 三种格式的分流规则集，由同一批规则同步生成，内容与条数一致。规则集不绑定节点与策略组，引用时按自己的配置指定策略即可。


<div align="center">

[规则集一览](#规则集一览) · [使用](#使用) · [免责声明](#免责声明)

</div>

## 规则集一览

| 规则集 | Surge | Egern | Quantumult X |
| --- | :---: | :---: | :---: |
| **Direct**<br><sub>中国大陆直连 · 109,242 条</sub> | [**引用**](https://x908677443-ctrl.github.io/rules/Surge/Direct.list) | [**引用**](https://x908677443-ctrl.github.io/rules/Egern/Direct.yaml) | [**引用**](https://x908677443-ctrl.github.io/rules/QuantumultX/Direct.list) |
| **ChinaIP**<br><sub>中国大陆 IP 段直连 · 10,123 条</sub> | [**引用**](https://x908677443-ctrl.github.io/rules/Surge/ChinaIP.list) | [**引用**](https://x908677443-ctrl.github.io/rules/Egern/ChinaIP.yaml) | [**引用**](https://x908677443-ctrl.github.io/rules/QuantumultX/ChinaIP.list) |
| **OpenAI**<br><sub>OpenAI / ChatGPT · 68 条</sub> | [**引用**](https://x908677443-ctrl.github.io/rules/Surge/OpenAI.list) | [**引用**](https://x908677443-ctrl.github.io/rules/Egern/OpenAI.yaml) | [**引用**](https://x908677443-ctrl.github.io/rules/QuantumultX/OpenAI.list) |
| **Gemini**<br><sub>Google Gemini / AI Studio / NotebookLM · 67 条</sub> | [**引用**](https://x908677443-ctrl.github.io/rules/Surge/Gemini.list) | [**引用**](https://x908677443-ctrl.github.io/rules/Egern/Gemini.yaml) | [**引用**](https://x908677443-ctrl.github.io/rules/QuantumultX/Gemini.list) |
| **Anthropic**<br><sub>Anthropic / Claude · 37 条</sub> | [**引用**](https://x908677443-ctrl.github.io/rules/Surge/Anthropic.list) | [**引用**](https://x908677443-ctrl.github.io/rules/Egern/Anthropic.yaml) | [**引用**](https://x908677443-ctrl.github.io/rules/QuantumultX/Anthropic.list) |
| **Meta**<br><sub>Meta 全家桶 · 116 条</sub> | [**引用**](https://x908677443-ctrl.github.io/rules/Surge/Meta.list) | [**引用**](https://x908677443-ctrl.github.io/rules/Egern/Meta.yaml) | [**引用**](https://x908677443-ctrl.github.io/rules/QuantumultX/Meta.list) |

## 使用

以下按客户端各给出一个引用示例，其余规则集引用方式相同，只需将链接中的文件名替换为目标规则集即可。示例中的 `Proxy` 为策略占位符，请替换为自己的策略或策略组名称；直连规则集使用内置直连策略。

引用顺序建议：AI 与 Meta 规则集置于 Direct 之前，避免相关域名被直连规则提前命中；兜底规则置于最后。示例中更新间隔为 86400 秒（每日），可按需调整。

### Surge

```ini
[Rule]
RULE-SET,https://x908677443-ctrl.github.io/rules/Surge/OpenAI.list,Proxy,update-interval=86400
RULE-SET,https://x908677443-ctrl.github.io/rules/Surge/Direct.list,DIRECT,update-interval=86400
FINAL,Proxy
```

<details>
<summary><b>Egern 示例</b></summary>

```yaml
rules:
  - rule_set:
      match: https://x908677443-ctrl.github.io/rules/Egern/OpenAI.yaml
      policy: Proxy
      update_interval: 86400
  - rule_set:
      match: https://x908677443-ctrl.github.io/rules/Egern/Direct.yaml
      policy: DIRECT
      update_interval: 86400
  - default:
      policy: Proxy
```

</details>

<details>
<summary><b>Quantumult X 示例</b></summary>

```ini
[filter_remote]
https://x908677443-ctrl.github.io/rules/QuantumultX/OpenAI.list, tag=OpenAI, force-policy=Proxy, update-interval=86400, enabled=true
https://x908677443-ctrl.github.io/rules/QuantumultX/Direct.list, tag=Direct, force-policy=direct, update-interval=86400, enabled=true
```

把 `Proxy` 换成你自己的策略或策略组名称。Quantumult X 版文件内默认策略为 `direct`（Direct）与 `proxy`（其余），引用时的 `force-policy` 会覆盖它。

</details>

## 免责声明

<details>
<summary><b>免责声明（点开查看）</b></summary>

- **用途限制**：本项目仅供个人学习与技术研究使用，不得用于任何商业用途，不得转载、镜像或在其他平台二次传播。
- **合规义务**：使用者应自行确保使用方式符合所在国家或地区的法律法规；因使用本项目产生的任何后果，由使用者自行承担，项目维护者不承担任何直接或间接责任。
- **准确性说明**：规则内容基于公开资料整理，不保证准确性、完整性与时效性，可能存在误匹配或遗漏，使用前请自行核验。
- **知识产权**：文中涉及的第三方名称、商标与域名归其各自所有者所有，本项目与相关公司不存在任何关联、授权或背书关系。
- **条款变更**：维护者保留随时修改、更新或终止本项目及本声明的权利，恕不另行通知；继续使用即视为接受最新版本。

</details>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:2F81F7,100:8957E5&height=70&section=footer" width="100%" alt="" />

</div>
