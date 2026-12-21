# duksim.com — 코딩 1차 버전 (로컬 작업본)

> 상태: **로컬 코드만 만든 1차 버전.** 배포·외부 공개·결제·가입·삭제 안 함.
> /deals 실제 링크 반영(네이버 10·쿠팡 6). 공개 사진 URL이 없어 기본 카드 표시. 그 외 방은 placeholder.

## 확정 명세 반영

- 톤: 밝은 편집숍 (아이보리 배경, 오렌지 포인트, 카드형 목록)
- 경로: `/` · `/deals/` · `/kpop/` · `/trot/` · `/models/` · `/go/*` 리다이렉트
- 데이터 분리: `/data/deals.json` · `/data/kpop.json` · `/data/trot.json` · `/data/models.json`
  - 페이지 HTML은 틀만 두고, 목록은 `assets/app.js`가 JSON을 읽어 카드로 렌더링
- **대가성 문구 최상단 고정**: 모든 페이지에서 body 첫 요소 + `position: sticky; top: 0`
  - 표준 문구: `이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.`
  - 배경: 쿠팡 파트너스 반려 사유가 "대가성 문구가 게시물 최상단/제목에 없음"이라,
    문구를 제목 바로 아래가 아닌 **페이지 맨 위**에 고정함. 닫기 버튼 없음, 위치 변경 금지.
  - 푸터에도 같은 문구를 한 번 더 반복 표기함.

## 파일 구조

```
2026-12-22-duksim-com/
├── index.html            # 홈 (방 안내 + deals/kpop 미리보기)
├── deals/index.html      # 생활·딜 방
├── kpop/index.html       # K-POP 방
├── trot/index.html       # 트롯 방
├── models/index.html     # AI 모델 방 (하린·유나·서아 + AI 고지)
├── go/index.html         # /go placeholder 안내 페이지 (noindex)
├── _redirects            # /go/* 리다이렉트 예시 (Netlify 형식, 전부 placeholder)
├── data/
│   ├── deals.json
│   ├── kpop.json
│   ├── trot.json
│   └── models.json       # models 프로필 + items 목록 + aiNotice
├── assets/
│   ├── style.css
│   └── app.js            # JSON 로드 → 카드 렌더링, placeholder 클릭 차단
└── README.md
```

## 데이터 형식 (data/*.json)

```json
{
  "room": "deals",
  "updatedAt": "2026-12-22",
  "note": "운영 메모",
  "items": [
    {
      "id": "deals-sample-01",
      "tag": "생활",
      "emoji": "🧺",
      "thumbTone": "mint",
      "title": "카드 제목",
      "description": "짧은 소개",
      "ctaLabel": "모음 보기",
      "goSlug": "example-deals-01",
      "placeholder": true
    }
  ]
}
```

- `goSlug`가 있으면 카드 링크는 `/go/<goSlug>`가 되고, 실제 목적지는 `_redirects`에서 정함
- `placeholder: true`인 항목은 "링크 준비 중"으로 표시되고 클릭이 차단됨
- `models.json`은 추가로 `models`(하린·유나·서아 프로필)와 `aiNotice`를 가짐

## 금지 규칙 (이 코드베이스 공통)

- 가격·할인율 숫자 표기 금지 (JSON 필드 자체를 만들지 않음)
- 과장 효능·의학적 표현·가상 전문가 추천 금지
- AI 모델 방: `AI로 생성된 가상 인물입니다` 고지를 상단 배너와 하단에 고정
- 멤버 사진·화보 이미지, 방송사 로고 이미지 사용 금지 (썸네일은 이모지 placeholder)
- 방송사 로고 영상 관련 항목에는 쿠팡 링크 연결 금지
- 실제 제휴 링크는 대표 확인 후에만 `_redirects`에 넣고 `placeholder`를 해제

## 로컬 실행

JSON을 `fetch`로 읽기 때문에 파일을 직접 열면(`file://`) 목록이 안 뜬다. 정적 서버로 실행:

```bash
cd ~/workspace/proactivity/2026-12-22-duksim-com
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

주의: 로컬 서버에서는 `_redirects`가 적용되지 않아 `/go/<slug>`가 404가 될 수 있다.
placeholder 항목은 클릭이 차단되므로 정상 동작 범위다. `_redirects`는 배포 플랫폼(Netlify 등)에서만 동작한다.

## 검증 방법

```bash
# JSON 유효성
for f in data/*.json; do python3 -m json.tool "$f" > /dev/null && echo "OK $f"; done

# 대가성 문구가 모든 HTML 최상단에 있는지
grep -l "이 포스팅은 쿠팡 파트너스 활동의 일환으로" index.html deals/index.html kpop/index.html trot/index.html models/index.html go/index.html
```

## 다음 단계 (대표 결정 대기)

1. 실제 상품·항목 확정 → `data/*.json` 예시 교체
2. 실제 제휴 링크 발급 → `_redirects` placeholder 교체 + `placeholder` 해제
3. 배포처 결정 후 공개 (이 작업본 자체는 배포하지 않음)

## /deals 플랫폼 탭 (6대 제휴, 2026-12-22 추가)
- 탭: 전체 · 쿠팡 · 토스 · 네이버 · 올리브영 · G마켓 · 카카오 선물하기 (정적 HTML 버튼, JS 필터, `#platform=<id>` 딥링크)
- 대가성 문구: 6곳 모두 `deals/index.html` 최상단 정적 텍스트에 고정 (JS 렌더 아님)
- 데이터: `data/deals.json`의 `platforms[]`(id/label/disclosure/status)와 `items[].platform`으로 구분, 카드에 플랫폼 배지 표시
- 확장(링크프라이스·무신사): deals.json platforms에 이미 `status:"planned"`로 자리 있음 → 탭 버튼 1개 추가 + status를 active로 바꾸고 최상단 문구에 한 줄 추가하면 끝

## /deals 2차 업그레이드 (2026-12-22, 로컬만·푸시 전 확인 대기)
- 상단: 오늘의 TOP1 큰 카드(`isTop1:true`, 없으면 첫 항목), CTA 48px
- 도구: 플랫폼 칩 필터(6대) + 정렬(최신/인기/마감임박) + 검색(번호=postNo·상품명) + 1열/2열 토글
- 카드: 큰 썸네일(`imageUrl` 있으면 사진, 없으면 이모지), 플랫폼·강조 배지(`badge`: 인기/한정/단위최저), 고른 이유(`reason`), 가격 확인일(`checkedAt`), 마감(`expiresAt` 지나면 자동 숨김)
- 목록 10개씩 더보기, 단위 가격 비교표(`unitPrice` 있는 항목만)
- 관리자: `/admin/`(noindex) 또는 `/deals/?admin=1`에서만 대가성 문구 포함 스레드/인스타 글 1클릭 복사 버튼 표시
- 보존: 최상단 6대 대가성 문구 HTML 정적 고정, `/data/deals.json` 분리, `/go/*` 영문 슬러그 유지. 실제 링크·사진은 placeholder

## 실제 데이터 교체 준비 (2026-12-22 확인·보완, 로컬만·푸시 전 확인 대기)
- 카드가 받는 필드 별칭: 사진 `imageUrl|image|thumbnail|thumb`, 링크 `goSlug|go|url|link`(슬러그·`/go/슬러그`·https 전체 주소), 가격 `price|priceText|salePrice`(숫자면 `12,900원` 형식, 문자열 그대로) + 선택 `originalPrice`·`priceNote`
- 사진은 16/10(TOP1은 큰 칸) `object-fit:cover`로 고정, 주소가 깨지면 이모지 placeholder로 자동 복귀해 카드 높이가 안 무너짐. 긴 제목·긴 버튼 문구도 줄바꿈으로 흡수, 버튼은 카드 맨 아래 정렬
- `example-` 슬러그/링크 없음만 placeholder 차단. 실제 `go`가 들어오면 `placeholder:true`가 남아 있어도 버튼 활성화(`rel="sponsored nofollow noopener"`, 새 탭)
- 가격 표기는 /deals 실제 데이터에서만. 가격 넣을 때 `checkedAt`(가격 확인일) 함께 넣을 것
- 교체 도구: `tools/apply_deals.py` — 양식은 `tools/deals-incoming.example.json`
  ```bash
  python3 tools/apply_deals.py --check                 # 현재 상태 점검
  python3 tools/apply_deals.py incoming.json --dry-run # 미리보기(파일 안 바꿈)
  python3 tools/apply_deals.py incoming.json           # 병합 적용(id/postNo 같으면 갱신)
  python3 tools/apply_deals.py incoming.json --replace-all
  ```
  - `go`가 https 전체 주소면 목적지는 `_redirects`의 관리 블록(`# BEGIN deals-real`~`# END deals-real`, `/go/*` fallback보다 앞)에 넣고 JSON에는 `goSlug`만 남김. 슬러그 없으면 `deals-<platform>-<postNo>` 자동 생성
  - 중복 id/postNo/goSlug, 없는 platform, 음수 가격, 잘못된 날짜/사진 주소는 오류로 막고 아무 파일도 안 씀
- 시험 완료(복사본): 실제형 데이터 2건(이미지·링크·가격·긴 제목·깨진 사진) 적용→렌더링 9항목 PASS, 오류 데이터 거부 확인. 실제 작업본 데이터는 아직 placeholder 14개 그대로
- 뮤부장 데이터 오면: 위 스크립트 적용 → 로컬 서버 `/deals/` 확인 → 대표 확인 → duksim-site main 푸시

## /deals 실제 링크 반영 (2026-12-22)
- 네이버 10개: 노션 「[뮤즈] 네이버 쇼핑 특가 (12-21)」 표의 상품명·가격(확인일 2026-12-21)·naver.me 링크, `/go/naver-01`~`naver-10`
- 인포크 쿠팡 6개: 노션 「[뮤부장] deals.json 교체용 합본 (12-22)」 링크, `/go/coupang-01`~`coupang-06`. 상품명·가격은 확인 못 해 적지 않음
- 토스 등 확인 못 한 항목은 제외. 공개 썸네일 URL이 없어 깨진 이미지 대신 이모지+플랫폼 이름 기본 카드 표시
- 목적지 주소는 `_redirects`의 deals-real 관리 블록에만 두고 deals.json에는 goSlug만 남김

## /kpop · /trot · /models /deals 수준 맞춤 (2026-12-22, 로컬만·푸시 전 확인 대기)
- 세 페이지 모두 /deals와 동일 구조: 오늘의 TOP1 큰 카드(`isTop1`), 6대 플랫폼 칩 탭(전체·쿠팡·토스·네이버·올리브영·G마켓·카카오 선물하기, `#platform=` 딥링크), 정렬(최신/인기/마감임박)·검색(번호·상품명)·1열/2열 토글·10개씩 더보기, `?admin=1` 복사 버튼
- 카드: 큰 썸네일 16/10(`image|imageUrl|thumbnail|thumb`, 깨지면 이모지+플랫폼/태그 기본 카드로 자동 복귀), 플랫폼·강조 배지, 고른 이유(`reason`), 가격·확인일(`checkedAt`)·마감(`expiresAt` 자동 숨김) — app.js 공통 렌더라 deals와 같은 디자인
- 대가성 문구: 세 페이지 모두 최상단 HTML 정적 텍스트에 6대 전부 고정(기존 축약형 "토스·네이버 등" 교체), 푸터 반복도 6대로 통일. models AI 고지·패키지 3종·문의 자리 유지
- 데이터: `data/kpop.json`(postNo 201~)·`data/trot.json`(301~)·`data/models.json`(401~)에 `platforms[]`(6대+링크프라이스·무신사 planned)와 항목 필드(platform·postNo·reason·badge·createdAt·popularity·isTop1) 준비. 지금 항목은 placeholder 예시 3개씩, models만 얼굴 사진 연결됨
- 뮤부장 데이터 오면 바로 꽂기: 양식 `tools/kpop-incoming.example.json`·`tools/trot-incoming.example.json`·`tools/models-incoming.example.json`
  ```bash
  python3 tools/apply_deals.py --check --room kpop
  python3 tools/apply_deals.py incoming.json --room kpop --dry-run
  python3 tools/apply_deals.py incoming.json --room kpop   # trot/models도 동일
  ```
  - 실제 링크 목적지는 `_redirects`의 방별 관리 블록(`# BEGIN kpop-real` 등, deals-real과 분리)에 들어가고 JSON에는 goSlug만 남음. 슬러그 없으면 `<room>-<platform>-<postNo>` 자동 생성
  - 방별 규칙 경고: kpop/trot 방송·로고 항목 쿠팡 링크, models 가격 표기
- 검증: 복사본에 실제형 데이터 적용→kpop-real 블록·실제 링크 1건·deals 16개 무손상 확인. 세 페이지·JSON 로컬 서버 200, 최상단 6대 문구·탭 7개 grep 확인
- 확인 못 함: 실제 브라우저 클릭 렌더링, Cloudflare 배포 반영(푸시 전)
- 남은 축약 문구: 홈 `/`·`/admin/`·`/go/` 최상단은 아직 "토스·네이버 등" 축약형 (이번 범위 밖, 다음에 통일 권장)
