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
    parser.add_argument('--previous', type=Path)
    args = parser.parse_args()
    history = json.loads(args.history.read_text(encoding="utf-8"))
    prior = json.loads(args.previous.read_text())['consultas'] if args.previous else []
    previous = {r['url']:r for r in prior}
    urls = [url for url in pending(history) if not previous.get(url,{}).get('disponivel')
            and previous.get(url,{}).get('http') not in ('401','403','429')]
    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(probe, urls))
    previous.update({r['url']:r for r in results})
    args.output.write_text(json.dumps({"utc": datetime.now(timezone.utc).isoformat(),
                                       "consultas": list(previous.values()), "rodada": results}, indent=2), encoding="utf-8")
    failed = Counter(r["host"] for r in results if not r["disponivel"])
    print("### Terceira verificação de conectividade" if args.previous else "### Segunda verificação de conectividade")
    blocked=Counter(urlsplit(u).hostname for u,v in history['tentativas'].items() if v[-1].get('http')==403)
    for host,count in blocked.items():
        print(f"- {host} · {count} bloqueio(s) HTTP 403, sem inferir remoção")
    print(f'{len(results) - sum(failed.values())} de {len(results)} URLs responderam HTTP 200 com conteúdo.')
    print("A consulta usa curl e não valida âncoras nem a exatidão do conteúdo.")
    for host, count in failed.most_common():
        print(f"- {host} — {count} ainda sem confirmação"+(" · falhas simultâneas no domínio" if count>1 else ""))


if __name__ == "__main__":
    main()
