---
name: strix
description: Autonomous AI penetration testing skill that finds and fixes vulnerabilities in your own applications and web services using the Strix AI pentest agent (usestrix/strix). Owner-authorized, defensive security auditing only.
---

# Strix AI Penetration Testing

## Overview

This skill integrates **[Strix](https://github.com/usestrix/strix)** — the open-source AI penetration testing tool — into the REA_Skill agent ecosystem. Strix deploys autonomous AI hackers to find and fix your app's vulnerabilities, with seamless GitHub Actions / CI/CD integration to scan on every pull request and block insecure code before it reaches production.

Strix is **strictly for targets you own or have explicit, written authorization to test**. Unauthorized testing is illegal in most jurisdictions.

## What Strix Does (v1.8.0+)

- **Autonomous AI hacking:** Multi-agent dynamic testing (`strix --target ./app-directory`) that builds working PoCs rather than static false positives.
- **9 Built-in Domain Workflows:** Covers `api-security-testing`, `application-security-testing`, `ci-security-scanning-with-strix`, `find-security-vulnerabilities-in-code`, `fix-security-vulnerabilities-with-strix`, `managed-pentesting-with-strix`, `owasp-top-10-testing`, `penetration-testing-with-strix`, and `web-app-penetration-testing`.
- **CI/CD Ready:** Integrates with GitHub Actions to scan pull requests automatically and block insecure merges before production.
- **Cloud Scans & Vulns CLI:** `strix cloud scans start --engagement-type live_test --domain-ids <uuid> --wait` and `strix cloud vulns list --severity critical --json`.
- **MCP Servers:** Connect external MCP servers via `~/.strix/mcp-servers.json`.

## ⚡ Integration with REA (Reverse Engineer Anything)

When combined with the REA suite:

1. **Pre-publish vulnerability hunt:** Before shipping your app/website, run Strix to find weaknesses, then use REA skills to reverse-engineer and remediate the affected components.
2. **Web audit pivot:** Use the Website Security Audit (`website-security-audit`) skill for the 10-layer defensive scan, then Strix for active AI-driven penetration testing.
3. **Binary ↔ App correlation:** Recover source/assets with REA core skills, then point Strix at the running application to validate exploitability end-to-end.

```bash
# Example: start a live test scan and wait for results
strix cloud scans start --engagement-type live_test --domain-ids <uuid> --wait

# Example: list critical vulnerabilities as JSON
strix cloud vulns list --severity critical --json
```

## Setup & Installation

**Standalone CLI (Recommended):**
```bash
curl -sSL https://strix.ai/install | bash
export STRIX_LLM="vercel_ai_gateway/zai/glm-5.3"
export LLM_API_KEY="YOUR_API_KEY"
strix --target ./app-directory   # Saves results under strix_runs/<run-name>
```

**From Source (Python / uv, v1.8.0):**
```bash
git clone https://github.com/usestrix/strix.git
cd strix
uv sync
uv run strix --help
```

Configure MCP servers (optional) in `~/.strix/mcp-servers.json`:

```json
[
  {
    "name": "github",
    "transport": "http",
    "url": "https://api.githubcopilot.com/mcp/",
    "auth": { "kind": "bearer", "token": "your-token" },
    "allowed_tools": ["list_issues"]
  }
]
```

## 📊 Result Handling

- Strix cloud JSON output is machine-readable; use `--json` when stdout is not a terminal.
- Binary downloads redirect raw bytes or use `--output FILE --json` for download metadata.

## 🛡️ Security & Red Lines

- **Authorized use only:** Run Strix exclusively against systems you own or have explicit, written permission to test, within the agreed scope.
- **You are responsible** for obtaining authorization and complying with applicable law.
- **No third-party targets:** Never point Strix at applications, websites, or APIs you do not own or are not explicitly authorized to assess.
- Provided "as is" with no warranty; misuse is your own responsibility.

## See Also

- Strix repository: https://github.com/usestrix/strix
- Strix documentation: https://docs.strix.ai
- REA_Skill: https://github.com/smartworldarafath/REA_Skill