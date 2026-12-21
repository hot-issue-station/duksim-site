/* duksim.com — /data/*.json 을 읽어 카드로 렌더링 (1차 버전)
   - 실제 제휴 링크 없음: goSlug가 있으면 /go/<slug> 로만 연결하고,
     _redirects의 placeholder 목적지를 실제 링크로 교체하기 전에는 공개 금지.
   - 가격·할인율은 JSON에 넣지 않는다 (표시 금지 규칙). */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function cardHTML(item) {
    var href = item.goSlug ? "/go/" + encodeURIComponent(item.goSlug) : "#";
    var isPlaceholder = !item.goSlug || item.placeholder === true;
    var thumbClass = item.thumbTone ? "thumb " + esc(item.thumbTone) : "thumb";
    return (
      '<article class="card">' +
        '<div class="' + thumbClass + '" aria-hidden="true">' + esc(item.emoji || "🛍️") + "</div>" +
        '<div class="body">' +
          (item.tag ? '<span class="tag">' + esc(item.tag) + "</span>" : "") +
          "<h3>" + esc(item.title) + "</h3>" +
          "<p>" + esc(item.description) + "</p>" +
          '<a class="cta" href="' + esc(href) + '"' +
            (isPlaceholder ? ' aria-disabled="true" data-placeholder="true"' : "") +
            ">" + esc(item.ctaLabel || "자세히 보기") + "</a>" +
          (isPlaceholder ? '<span class="placeholder-note">링크 준비 중 (placeholder)</span>' : "") +
        "</div>" +
      "</article>"
    );
  }

  function renderInto(el, items) {
    if (!items || !items.length) {
      el.innerHTML = '<div class="status">아직 등록된 항목이 없어요. 곧 채워 넣을게요.</div>';
      return;
    }
    el.innerHTML = items.map(cardHTML).join("");
  }

  document.querySelectorAll("[data-json]").forEach(function (el) {
    var url = el.getAttribute("data-json");
    var limit = parseInt(el.getAttribute("data-limit") || "0", 10);
    el.innerHTML = '<div class="status">불러오는 중…</div>';
    fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = Array.isArray(data) ? data : data.items || [];
        if (limit > 0) items = items.slice(0, limit);
        renderInto(el, items);
      })
      .catch(function (err) {
        el.innerHTML =
          '<div class="status">목록을 불러오지 못했어요. (' + esc(err.message) +
          ")<br>로컬 파일로 열었다면 정적 서버로 실행해 주세요. README 참고.</div>";
      });
  });

  /* placeholder 링크 클릭 방지 (실제 제휴 링크 연결 전 오작동 방지) */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[data-placeholder="true"]');
    if (a) e.preventDefault();
  });
})();
