"""Segunda leitura dos avisos de transporte. Não altera o resultado da primeira."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit


def pending(history):
    for url, attempts in history["tentativas"].items():
        last = attempts[-1]
        if ("falha" in last or last.get("http") in (408, 500, 502, 503, 504)) and urlsplit(url).scheme in ("http", "https"):
            yield url


def probe(url):
    result = subprocess.run([
        "curl", "--disable", "--silent", "--location", "--proto", "=https,http",
        "--max-redirs", "6", "--connect-timeout", "6", "--max-time", "18",
        "--output", "/dev/null", "--write-out", "%{http_code} %{size_download} %{content_type}", "--", url
    ], capture_output=True, text=True)
    status, size, mime = (result.stdout.split(" ", 2) + ["", "", ""])[:3]
    ok = result.returncode == 0 and status == "200" and int(size or 0) > 0
    return {"url": url, "host": urlsplit(url).hostname, "http": status, "curl": result.returncode,
            "bytes": int(size or 0), "tipo": mime, "disponivel": ok}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("history", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    history = json.loads(args.history.read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(probe, pending(history)))
    args.output.write_text(json.dumps({"utc": datetime.now(timezone.utc).isoformat(),
                                       "consultas": results}, indent=2), encoding="utf-8")
    failed = Counter(r["host"] for r in results if not r["disponivel"])
    print("### Segunda verificação de conectividade")
    print(f'{len(results) - sum(failed.values())} de {len(results)} URLs responderam HTTP 200 com conteúdo.')
    print("A consulta usa curl e não valida âncoras nem a exatidão do conteúdo.")
    for host, count in failed.most_common():
        print(f"- {host} — {count} ainda sem confirmação")


if __name__ == "__main__":
    main()
