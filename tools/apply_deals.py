#!/usr/bin/env python3
"""뮤부장 실제 데이터를 data/<room>.json + _redirects 에 바로 교체하는 도구. (room: deals|kpop|trot|models, 기본 deals)

사용법:
  # 현재 상태 점검만 (placeholder exempt)
  python3 tools/apply_deals.py --check [--room kpop|trot|models]
  # 들어온 데이터 미리보기 (파일 안 바꿈)
  python3 tools/apply_deals.py incoming.json --dry-run
  # 병합 적용 (id 또는 postNo 같은 항목은 갱신, 새 항목은 추가)
  python3 tools/apply_deals.py incoming.json
  # 전체 교체
  python3 tools/apply_deals.py incoming.json --replace-all

들어오는 형식: [ {...}, ... ] 또는 {"items":[...]} 또는 {"deals":[...]}
필드 별칭 자동 정규화:
  사진 image|thumbnail|thumb -> imageUrl
  링크 go|url|link (https 전체 주소면 목적지는 _redirects로, 카드에는 goSlug만 남김)
       go가 슬러그/"/go/슬러그"면 goSlug로. 목적지 주소가 따로 있으면 goUrl|destination
  가격 price|priceText|salePrice -> price (숫자/문자열 모두 허용)
오류가 있으면 아무 파일도 쓰지 않고 목록을 출력한다 (--force 로 강제 가능).
실제 제휴 링크는 이 스크립트 출력에 찍지 않는다 (슬러그만 표시).
"""
import argparse, json, re, sys
from datetime import datetime
from pathlib import Path

ROOT_DEFAULT = Path(__file__).resolve().parent.parent
def block_markers(room):
    return (f"# BEGIN {room}-real (apply_deals.py 관리)", f"# END {room}-real")
BEGIN, END = block_markers("deals")
SLUG_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")

def pick(d, keys):
    for k in keys:
        v = d.get(k)
        if v is not None and str(v).strip() != "":
            return v
    return ""

def is_example(s):
    s = str(s or "")
    return bool(re.match(r"^(example[-_]|/go/example[-_])", s, re.I) or re.search(r"example\.(com|org|net)\b", s, re.I))

def normalize(raw, platforms, errors, warnings, room="deals"):
    item = dict(raw)
    label = f"postNo={item.get('postNo','?')} title={str(item.get('title',''))[:30]!r}"
    # 사진
    img = pick(item, ["imageUrl", "image", "thumbnail", "thumb"])
    for k in ["image", "thumbnail", "thumb"]:
        item.pop(k, None)
    if img:
        if not re.match(r"^(https://|/)", str(img)):
            errors.append(f"{label}: 사진 주소는 https:// 또는 / 로 시작해야 함: {str(img)[:60]}")
        item["imageUrl"] = str(img).strip()
    # 링크
    go = str(pick(item, ["go", "url", "link", "href"]) or "").strip()
    dest = str(pick(item, ["goUrl", "destination", "affiliateUrl"]) or "").strip()
    slug = str(item.get("goSlug") or "").strip().strip("/")
    if slug.startswith("go/"):
        slug = slug[3:]
    if go:
        if re.match(r"^https?://", go):
            dest = dest or go
        elif go.startswith("/go/"):
            slug = slug or go[4:].strip("/")
        elif go.startswith("/"):
            errors.append(f"{label}: go가 /go/ 아닌 내부 경로임: {go}")
        else:
            slug = slug or go.strip("/")
    for k in ["go", "url", "link", "href", "goUrl", "destination", "affiliateUrl"]:
        item.pop(k, None)
    if dest and not slug:
        base = item.get("postNo") or item.get("id")
        if base:
            slug = f"{room}-{item.get('platform','item')}-{base}"
        else:
            errors.append(f"{label}: 실제 링크는 있는데 goSlug/postNo/id가 없어 슬러그를 만들 수 없음")
    if slug:
        if not SLUG_RE.match(slug):
            errors.append(f"{label}: goSlug는 영문/숫자/-/_/. 만 가능: {slug}")
        item["goSlug"] = slug
    real_link = bool(dest and not is_example(dest)) or bool(slug and not is_example(slug) and dest)
    if slug and not is_example(slug) and not dest:
        warnings.append(f"{label}: goSlug({slug})는 있는데 _redirects 목적지(실제 링크)가 없음 — 버튼이 /go/ 안내로 떨어짐")
    item["placeholder"] = not real_link
    # 가격
    price = pick(item, ["price", "priceText", "salePrice"])
    for k in ["priceText", "salePrice"]:
        item.pop(k, None)
    if price != "":
        if isinstance(price, (int, float)) and price < 0:
            errors.append(f"{label}: 가격이 음수임: {price}")
        item["price"] = price
        if not item.get("checkedAt"):
            warnings.append(f"{label}: 가격은 있는데 checkedAt(가격 확인일)이 없음")
    # 필수/형식
    if not str(item.get("title") or "").strip():
        errors.append(f"{label}: title 없음")
    plat = item.get("platform")
    if plat and platforms and plat not in platforms:
        errors.append(f"{label}: platform '{plat}' 이(가) {room}.json platforms에 없음 (있는 것: {', '.join(sorted(platforms))})")
    if plat and not item.get("platformLabel") and platforms.get(plat):
        item["platformLabel"] = platforms[plat]
    if room in ("kpop","trot") and plat=="coupang" and re.search(r"방송|로고", str(item.get("tag",""))+str(item.get("description",""))):
        warnings.append(f"{label}: 방송사 로고 관련 항목에는 쿠팡 링크 연결 금지 규칙 확인 필요")
    if room=="models" and pick(item,["price","priceText","salePrice"])!="":
        warnings.append(f"{label}: models 방 가격 표기 금지 규칙 확인 필요 (패키지 단가는 문의 안내)")
    for f in ["checkedAt", "expiresAt", "createdAt"]:
        if item.get(f):
            try:
                datetime.fromisoformat(str(item[f]).replace("Z", "+00:00"))
            except ValueError:
                errors.append(f"{label}: {f} 날짜 형식 오류: {item[f]}")
    if not item.get("id"):
        item["id"] = f"{room}-{plat or 'item'}-{item.get('postNo') or slug or 'new'}"
    return item, (slug, dest) if (slug and dest and not is_example(dest)) else None

def load_items(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if isinstance(data, list):
        return data
    for k in ["items", "deals", "data"]:
        if isinstance(data.get(k), list):
            return data[k]
    raise SystemExit(f"형식 오류: {path} 에 items/deals 배열이 없음")

def check_duplicates(items, errors):
    for field in ["id", "postNo", "goSlug"]:
        seen = {}
        for i in items:
            v = i.get(field)
            if v in (None, ""):
                continue
            if v in seen:
                errors.append(f"중복 {field}={v}: {seen[v]} / {i.get('title','')[:30]}")
            seen[v] = str(i.get("title", ""))[:30]

def update_redirects(root, pairs, dry, room="deals"):
    BEGIN, END = block_markers(room)
    path = root / "_redirects"
    text = path.read_text(encoding="utf-8") if path.exists() else ""
    block_lines = [BEGIN] + [f"/go/{s}  {u}  302" for s, u in sorted(pairs.items())] + [END]
    block = "\n".join(block_lines)
    if BEGIN in text and END in text:
        new = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), block, text, flags=re.S)
    else:
        # fallback(/go/*) 규칙보다 앞에 넣어야 실제 슬러그가 먼저 매칭됨
        m = re.search(r"^/go/\*\s", text, flags=re.M)
        new = (text[:m.start()] + block + "\n\n" + text[m.start():]) if m else (text.rstrip() + "\n\n" + block + "\n")
    if not dry:
        path.write_text(new, encoding="utf-8")
    return len(pairs)

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("incoming", nargs="?", help="뮤부장 데이터 JSON 파일")
    ap.add_argument("--root", default=str(ROOT_DEFAULT))
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--replace-all", action="store_true")
    ap.add_argument("--check", action="store_true", help="현재 deals.json 점검만")
    ap.add_argument("--force", action="store_true", help="오류가 있어도 씀")
    ap.add_argument("--room", default="deals", choices=["deals","kpop","trot","models"], help="대상 방 (기본 deals)")
    a = ap.parse_args()
    root = Path(a.root)
    room = a.room
    deals_path = root / "data" / f"{room}.json"
    data = json.loads(deals_path.read_text(encoding="utf-8"))
    platforms = {p["id"]: p.get("label", p["id"]) for p in data.get("platforms", []) if p.get("status") == "active"}
    errors, warnings = [], []

    if a.check or not a.incoming:
        # 목적지는 _redirects 관리 블록에만 있으므로 점검 시 함께 읽는다
        dests = {}
        redir = root / "_redirects"
        if redir.exists():
            B,E = block_markers(room)
            m = re.search(re.escape(B) + r"(.*?)" + re.escape(E), redir.read_text(encoding="utf-8"), re.S)
            if m:
                for line in m.group(1).splitlines():
                    parts = line.split()
                    if len(parts) >= 2 and parts[0].startswith("/go/"):
                        dests[parts[0][4:]] = parts[1]
        raw_items = []
        for i in data.get("items", []):
            i = dict(i)
            if i.get("goSlug") in dests:
                i["goUrl"] = dests[i["goSlug"]]
            raw_items.append(i)
        items = [normalize(i, platforms, errors, warnings, room)[0] for i in raw_items]
        check_duplicates(items, errors)
        live = sum(1 for i in items if not i.get("placeholder"))
        print(f"현재 {room}: 전체 {len(items)}개 / 실제 링크 {live}개 / placeholder {len(items)-live}개")
        print(f"사진 있는 항목 {sum(1 for i in items if i.get('imageUrl'))}개, 가격 있는 항목 {sum(1 for i in items if i.get('price') not in (None,''))}개")
        for w in warnings: print("주의:", w)
        for e in errors: print("오류:", e)
        return 2 if errors else 0

    incoming = load_items(a.incoming)
    pairs, normalized = {}, []
    for raw in incoming:
        item, pair = normalize(raw, platforms, errors, warnings, room)
        normalized.append(item)
        if pair:
            if pair[0] in pairs and pairs[pair[0]] != pair[1]:
                errors.append(f"goSlug 중복({pair[0]})인데 목적지가 서로 다름")
            pairs[pair[0]] = pair[1]

    if a.replace_all:
        items = normalized
        added, updated = len(normalized), 0
    else:
        items = [dict(i) for i in data.get("items", [])]
        by_id = {i.get("id"): n for n, i in enumerate(items)}
        by_no = {i.get("postNo"): n for n, i in enumerate(items) if i.get("postNo") is not None}
        added = updated = 0
        for item in normalized:
            n = by_id.get(item.get("id"), by_no.get(item.get("postNo")))
            if n is None:
                items.append(item); added += 1
            else:
                items[n].update(item); updated += 1
    check_duplicates(items, errors)

    for w in warnings: print("주의:", w)
    for e in errors: print("오류:", e)
    print(f"들어온 항목 {len(normalized)}개 (신규 {added} / 갱신 {updated}), 실제 링크 리다이렉트 {len(pairs)}건, 슬러그: {', '.join(sorted(pairs)) or '없음'}")
    if errors and not a.force:
        print("오류가 있어 아무 파일도 쓰지 않았습니다. 고친 뒤 다시 실행하세요.")
        return 2
    if a.dry_run:
        print("--dry-run: 파일 변경 없음")
        return 0
    data["items"] = items
    data["updatedAt"] = datetime.now().strftime("%Y-%m-%d")
    deals_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # 기존 관리 블록의 리다이렉트도 유지하면서 병합
    existing = {}
    redir = root / "_redirects"
    if redir.exists():
        B,E = block_markers(room)
        m = re.search(re.escape(B) + r"(.*?)" + re.escape(E), redir.read_text(encoding="utf-8"), re.S)
        if m:
            for line in m.group(1).splitlines():
                parts = line.split()
                if len(parts) >= 2 and parts[0].startswith("/go/"):
                    existing[parts[0][4:]] = parts[1]
    existing.update(pairs)
    if a.replace_all:
        existing = pairs
    n = update_redirects(root, existing, dry=False, room=room)
    print(f"적용 완료: data/{room}.json 항목 {len(items)}개, _redirects 실제 링크 {n}건")
    print(f"다음: 로컬 서버로 /{room}/ 확인 → 대표 확인 → duksim-site main 푸시")
    return 0

if __name__ == "__main__":
    sys.exit(main())
