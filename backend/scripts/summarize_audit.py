import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]

pip_path = root / "docs" / "security" / "pip-audit.json"
raw = pip_path.read_text(encoding="utf-8-sig")
data = json.loads(raw)
deps = data.get("dependencies", data) if isinstance(data, dict) else data

vuln_pkgs = []
for item in deps:
    vulns = item.get("vulns") or []
    if vulns:
        ids = sorted({v.get("id", "?") for v in vulns})
        fixes = sorted({v.get("fix_versions", [""])[0] if v.get("fix_versions") else "" for v in vulns})
        vuln_pkgs.append((item.get("name"), item.get("version"), ids, fixes))

print("PIP-AUDIT")
print("  total packages:", len(deps))
print("  packages with vulnerabilities:", len(vuln_pkgs))
for name, version, ids, fixes in vuln_pkgs:
    print(f"  - {name} {version}: {', '.join(ids)}  fix={fixes}")

npm_path = root / "docs" / "security" / "npm-audit.json"
npm = json.loads(npm_path.read_text(encoding="utf-8-sig"))
meta = (npm.get("metadata") or {}).get("vulnerabilities") or {}
print("\nNPM-AUDIT")
print("  summary:", meta)
for name, info in (npm.get("vulnerabilities") or {}).items():
    print(
        f"  - {name}: severity={info.get('severity')} range={info.get('range')} "
        f"fixAvailable={info.get('fixAvailable')}"
    )
