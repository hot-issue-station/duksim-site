/* duksim.com — JSON 카드 렌더링 + /deals 2차 (TOP1·필터·정렬·검색·보기·더보기·단위표·관리자 복사)
   실제 데이터 교체 대비 (2026-12-22):
   - 사진: imageUrl | image | thumbnail | thumb (깨지면 이모지 placeholder로 자동 복귀)
   - 링크: goSlug | go | url | link (슬러그·/go/슬러그·https 전체 주소 모두 허용)
   - 가격: price | priceText | salePrice (숫자면 12,300원 형식, 문자열은 그대로), originalPrice 선택
   - example- 슬러그/링크 없음만 placeholder로 차단. 실제 go가 들어오면 placeholder:true가 남아 있어도 버튼 활성화. */
(function () {
  "use strict";
  var DISCLOSURE = "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 토스·네이버·올리브영·G마켓·카카오 선물하기 제휴 링크를 통해 구매하시면 운영자가 수수료를 제공받습니다.";
  var isAdmin = /[?&]admin=1\b/.test(location.search) || !!document.querySelector("[data-admin-list]");
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function alive(i){return !i.expiresAt || new Date(i.expiresAt).getTime() > Date.now();}
  function fmtDate(s){return s ? String(s).slice(0,10) : "";}
  function pick(item,keys){for(var n=0;n<keys.length;n++){var v=item[keys[n]];if(v!==undefined&&v!==null&&String(v).trim()!=="")return v;}return "";}
  function imageSrc(item){
    var src=String(pick(item,["imageUrl","image","thumbnail","thumb"])||"").trim();
    return /^(https?:\/\/|\/)/i.test(src)?src:"";
  }
  function goInfo(item){
    var raw=String(pick(item,["go","goSlug","url","link","href"])||"").trim();
    if(!raw) return {href:"#",live:false};
    var isExample=/^example[-_]/i.test(raw)||/^\/go\/example[-_]/i.test(raw)||/example\.(com|org|net)\b/i.test(raw);
    var href;
    if(/^https?:\/\//i.test(raw)||raw.charAt(0)==="/") href=raw;
    else href="/go/"+encodeURIComponent(raw.replace(/^\/+|\/+$/g,""));
    return {href:href,live:!isExample};
  }
  function fmtPrice(v){
    if(v===undefined||v===null||String(v).trim()==="")return "";
    var s=String(v).trim();
    if(/^\d+(\.\d+)?$/.test(s.replace(/,/g,""))){
      var n=Number(s.replace(/,/g,""));
      return n.toLocaleString("ko-KR")+"원";
    }
    return s;
  }
  function priceOf(item){return fmtPrice(pick(item,["price","priceText","salePrice"]));}
  function priceHTML(item){
    var p=priceOf(item); if(!p)return "";
    var orig=fmtPrice(pick(item,["originalPrice","listPrice"]));
    var note=pick(item,["priceNote"]);
    return '<p class="price-row"><strong class="price">'+esc(p)+"</strong>"+
      (orig&&orig!==p?'<span class="price-original">'+esc(orig)+"</span>":"")+
      (note?'<span class="price-note">'+esc(note)+"</span>":"")+"</p>";
  }
  function thumb(item,cls){
    var src=imageSrc(item);
    var tone=item.thumbTone?" "+esc(item.thumbTone):"";
    var fallback='<span class="thumb-emoji">'+esc(item.emoji||"🛍️")+'</span>'+((item.platformLabel||item.tag)?'<span class="thumb-label">'+esc(item.platformLabel||item.tag)+"</span>":"");
    if(src) return '<div class="'+cls+tone+'"><img data-thumb src="'+esc(src)+'" alt="'+esc(item.title||"")+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fallback="'+esc(item.emoji||"🛍️")+'" data-fallback-label="'+esc(item.platformLabel||item.tag||"")+'"></div>';
    return '<div class="'+cls+tone+' thumb-default" aria-hidden="true">'+fallback+"</div>";
  }
  // 사진 주소가 깨져도 카드 높이가 무너지지 않게 이모지로 복귀
  document.addEventListener("error",function(e){
    var img=e.target;
    if(img&&img.tagName==="IMG"&&img.hasAttribute("data-thumb")&&img.parentNode){
      var label=img.getAttribute("data-fallback-label")||"";
      img.parentNode.innerHTML='<span class="thumb-emoji"></span>'+(label?'<span class="thumb-label"></span>':"");
      img.parentNode.firstChild.textContent=img.getAttribute("data-fallback")||"🛍️";
      if(label)img.parentNode.lastChild.textContent=label;
      img.parentNode.classList.add("thumb-default");
      img.parentNode.setAttribute("aria-hidden","true");
    }
  },true);
  function meta(item){
    var h="";
    if(item.postNo) h+='<span class="post-no">No.'+esc(item.postNo)+"</span>";
    if(item.platformLabel) h+='<span class="tag platform-tag">'+esc(item.platformLabel)+"</span>";
    if(item.badge) h+='<span class="tag badge-tag">'+esc(item.badge)+"</span>";
    if(item.tag) h+='<span class="tag">'+esc(item.tag)+"</span>";
    return h?'<div class="meta-row">'+h+"</div>":"";
  }
  function dates(item){
    var h="";
    if(item.checkedAt) h+="<span>"+(priceOf(item)?"가격 확인일 ":"확인일 ")+esc(fmtDate(item.checkedAt))+"</span>";
    if(item.expiresAt) h+="<span>마감 "+esc(fmtDate(item.expiresAt))+"</span>";
    return h?'<p class="date-row">'+h+"</p>":"";
  }
  function copyBtns(item){
    if(!isAdmin) return "";
    return '<div class="copy-row"><button type="button" data-copy="thread" data-id="'+esc(item.id)+'">스레드 글 복사</button><button type="button" data-copy="insta" data-id="'+esc(item.id)+'">인스타 글 복사</button></div>';
  }
  function ctaHTML(item,label){
    var go=goInfo(item);
    if(!go.live) return '<a class="cta cta-btn" href="#" aria-disabled="true" data-placeholder="true">'+esc(label)+'</a><span class="placeholder-note">링크 준비 중 (placeholder)</span>';
    return '<a class="cta cta-btn" href="'+esc(go.href)+'" target="_blank" rel="sponsored nofollow noopener">'+esc(label)+"</a>";
  }
  function cardHTML(item){
    return '<article class="card deal-card">'+thumb(item,"thumb")+'<div class="body">'+meta(item)+
      "<h3>"+esc(item.title)+"</h3>"+
      (item.reason?'<p class="reason">'+esc(item.reason)+"</p>":"")+
      "<p>"+esc(item.description)+"</p>"+priceHTML(item)+dates(item)+
      ctaHTML(item,item.ctaLabel||"자세히 보기")+copyBtns(item)+"</div></article>";
  }
  function top1HTML(item){
    if(!item) return '<div class="status">오늘의 TOP1이 아직 없어요.</div>';
    var go=goInfo(item);
    var cta=go.live
      ? '<a class="cta cta-btn cta-48" href="'+esc(go.href)+'" target="_blank" rel="sponsored nofollow noopener">'+esc(item.ctaLabel||"보러 가기")+"</a>"
      : '<a class="cta cta-btn cta-48" href="#" aria-disabled="true" data-placeholder="true">'+esc(item.ctaLabel||"보러 가기")+'</a><span class="placeholder-note">링크 준비 중 (placeholder)</span>';
    return '<article class="top1-card">'+thumb(item,"top1-thumb")+'<div class="body">'+meta(item)+
      "<h3>"+esc(item.title)+"</h3>"+
      (item.reason?'<p class="reason big">'+esc(item.reason)+"</p>":"")+
      "<p>"+esc(item.description)+"</p>"+priceHTML(item)+dates(item)+
      cta+copyBtns(item)+"</div></article>";
  }
  function renderInto(el,items){
    el.innerHTML=(!items||!items.length)?'<div class="status">조건에 맞는 항목이 없어요.</div>':items.map(cardHTML).join("");
  }
  function unitTable(items){
    var box=document.querySelector("[data-unit-table]"); if(!box) return;
    var rows=items.filter(function(i){return i.unitPrice;});
    if(!rows.length){box.innerHTML='<p class="muted">단위 가격이 있는 항목만 여기에 보여요.</p>';return;}
    box.innerHTML='<table class="unit-table"><thead><tr><th>번호</th><th>상품</th><th>기준</th><th>단위 가격</th></tr></thead><tbody>'+
      rows.map(function(i){var u=i.unitPrice;var val=(typeof u==="object")?fmtPrice(u.value):fmtPrice(u);var label=(typeof u==="object")?(u.label||""):"";var note=(typeof u==="object")?u.note:"";return "<tr><td>"+esc(i.postNo||"")+"</td><td>"+esc(i.title)+"</td><td>"+esc(label)+"</td><td>"+esc(val)+(note?' <span class="muted">('+esc(note)+")</span>":"")+"</td></tr>";}).join("")+"</tbody></table>";
  }
  var allItems=[];
  function copyText(item,kind){
    var go=goInfo(item);
    var link=go.live?(/^https?:\/\//i.test(go.href)?go.href:location.origin+go.href):location.origin+"/go/"+(item.goSlug||"");
    var price=priceOf(item);
    var head=DISCLOSURE+"\n\nNo."+(item.postNo||"")+" "+(item.title||"")+(price?"\n가격: "+price+(item.checkedAt?" ("+fmtDate(item.checkedAt)+" 확인)":""):"")+"\n"+(item.reason||"");
    if(kind==="thread") return head+"\n링크는 첫 댓글에 둘게요: "+link;
    return head+"\n프로필 링크에서 No."+(item.postNo||"")+" 찾아보세요.\n"+link;
  }
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest('a[data-placeholder="true"]'); if(a)e.preventDefault();
    var b=e.target.closest&&e.target.closest("[data-copy]"); if(!b)return;
    var item=allItems.filter(function(i){return i.id===b.getAttribute("data-id");})[0]; if(!item)return;
    var text=copyText(item,b.getAttribute("data-copy"));
    var done=function(){b.textContent="복사됨 ✓";setTimeout(function(){b.textContent=b.getAttribute("data-copy")==="thread"?"스레드 글 복사":"인스타 글 복사";},1600);};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(done).catch(function(){prompt("복사하세요",text);});}
    else prompt("복사하세요",text);
  });
  if(isAdmin){var hint=document.querySelector("[data-admin-hint]"); if(hint)hint.hidden=false;}

  document.querySelectorAll("[data-json]").forEach(function(el){
    var url=el.getAttribute("data-json"), limit=parseInt(el.getAttribute("data-limit")||"0",10);
    el.innerHTML='<div class="status">불러오는 중…</div>';
    fetch(url).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}).then(function(data){
      var items=(Array.isArray(data)?data:data.items||[]).filter(alive);
      allItems=allItems.concat(items);
      var topBox=document.querySelector("[data-top1]");
      if(topBox && el.hasAttribute("data-platform-filter")){
        topBox.innerHTML=top1HTML(items.filter(function(i){return i.isTop1;})[0]||items[0]);
      }
      if(el.hasAttribute("data-admin-list")){renderInto(el,items);return;}
      var tabBox=document.querySelector("[data-platform-tabs]");
      if(!(tabBox&&el.hasAttribute("data-platform-filter"))){renderInto(el,limit>0?items.slice(0,limit):items);return;}
      var state={platform:"all",sort:"latest",q:"",shown:10};
      var m=/#platform=([\w-]+)/.exec(location.hash||"");
      if(m&&tabBox.querySelector('[data-platform="'+m[1]+'"]'))state.platform=m[1];
      function filtered(){
        var list=items.filter(function(i){return state.platform==="all"||i.platform===state.platform;});
        if(state.q){var q=state.q.toLowerCase();list=list.filter(function(i){return String(i.postNo||"").indexOf(q)>-1||String(i.title||"").toLowerCase().indexOf(q)>-1||String(i.platformLabel||"").toLowerCase().indexOf(q)>-1||String(i.tag||"").toLowerCase().indexOf(q)>-1;});}
        list=list.slice();
        if(state.sort==="popular")list.sort(function(a,b){return (b.popularity||0)-(a.popularity||0);});
        else if(state.sort==="deadline")list.sort(function(a,b){return new Date(a.expiresAt||"2999-01-01")-new Date(b.expiresAt||"2999-01-01");});
        else list.sort(function(a,b){return String(b.createdAt||"").localeCompare(String(a.createdAt||""))||(b.postNo||0)-(a.postNo||0);});
        return list;
      }
      function apply(reset){
        if(reset)state.shown=10;
        tabBox.querySelectorAll("[data-platform]").forEach(function(b){var on=b.getAttribute("data-platform")===state.platform;b.setAttribute("aria-selected",on?"true":"false");b.classList.toggle("is-active",on);});
        var list=filtered(); renderInto(el,list.slice(0,state.shown)); unitTable(list);
        var more=document.querySelector("[data-more]");
        if(more){more.hidden=list.length<=state.shown;more.textContent="10개 더 보기 ("+Math.min(state.shown,list.length)+"/"+list.length+")";}
      }
      tabBox.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-platform]");if(!b)return;state.platform=b.getAttribute("data-platform");try{history.replaceState(null,"",state.platform==="all"?location.pathname:"#platform="+encodeURIComponent(state.platform));}catch(err){}apply(true);});
      var sort=document.querySelector("[data-sort]"); if(sort)sort.addEventListener("change",function(){state.sort=sort.value;apply(true);});
      var search=document.querySelector("[data-search]"); if(search)search.addEventListener("input",function(){state.q=search.value.trim();apply(true);});
      document.querySelectorAll("[data-view]").forEach(function(b){b.addEventListener("click",function(){var v=b.getAttribute("data-view");el.classList.toggle("view-1",v==="1");el.classList.toggle("view-2",v==="2");document.querySelectorAll("[data-view]").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});});});
      var moreBtn=document.querySelector("[data-more]"); if(moreBtn)moreBtn.addEventListener("click",function(){state.shown+=10;apply(false);});
      apply(true);
    }).catch(function(err){el.innerHTML='<div class="status">목록을 불러오지 못했어요. ('+esc(err.message)+")<br>로컬 파일로 열었다면 정적 서버로 실행해 주세요. README 참고.</div>";});
  });
})();
