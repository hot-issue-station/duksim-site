/* duksim.com — JSON 카드 렌더링 + /deals 2차 (TOP1·필터·정렬·검색·보기·더보기·단위표·관리자 복사)
   실제 제휴 링크 없음: placeholder 클릭 차단. 가격 숫자는 넣지 않음(unitPrice도 placeholder 문구). */
(function () {
  "use strict";
  var DISCLOSURE = "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 토스·네이버·올리브영·G마켓·카카오 선물하기 제휴 링크를 통해 구매하시면 운영자가 수수료를 제공받습니다.";
  var isAdmin = /[?&]admin=1\b/.test(location.search) || !!document.querySelector("[data-admin-list]");
  function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
  function alive(i){return !i.expiresAt || new Date(i.expiresAt).getTime() > Date.now();}
  function fmtDate(s){return s ? String(s).slice(0,10) : "";}
  function thumb(item,cls){
    if(item.imageUrl) return '<div class="'+cls+'"><img src="'+esc(item.imageUrl)+'" alt="" loading="lazy"></div>';
    return '<div class="'+cls+(item.thumbTone?" "+esc(item.thumbTone):"")+'" aria-hidden="true">'+esc(item.emoji||"🛍️")+"</div>";
  }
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
    if(item.checkedAt) h+="<span>가격 확인일 "+esc(fmtDate(item.checkedAt))+"</span>";
    if(item.expiresAt) h+="<span>마감 "+esc(fmtDate(item.expiresAt))+"</span>";
    return h?'<p class="date-row">'+h+"</p>":"";
  }
  function copyBtns(item){
    if(!isAdmin) return "";
    return '<div class="copy-row"><button type="button" data-copy="thread" data-id="'+esc(item.id)+'">스레드 글 복사</button><button type="button" data-copy="insta" data-id="'+esc(item.id)+'">인스타 글 복사</button></div>';
  }
  function cardHTML(item){
    var href=item.goSlug?"/go/"+encodeURIComponent(item.goSlug):"#";
    var ph=!item.goSlug||item.placeholder===true;
    return '<article class="card deal-card">'+thumb(item,"thumb")+'<div class="body">'+meta(item)+
      "<h3>"+esc(item.title)+"</h3>"+
      (item.reason?'<p class="reason">'+esc(item.reason)+"</p>":"")+
      "<p>"+esc(item.description)+"</p>"+dates(item)+
      '<a class="cta cta-btn" href="'+esc(href)+'"'+(ph?' aria-disabled="true" data-placeholder="true"':"")+">"+esc(item.ctaLabel||"자세히 보기")+"</a>"+
      (ph?'<span class="placeholder-note">링크 준비 중 (placeholder)</span>':"")+copyBtns(item)+"</div></article>";
  }
  function top1HTML(item){
    if(!item) return '<div class="status">오늘의 TOP1이 아직 없어요.</div>';
    var href=item.goSlug?"/go/"+encodeURIComponent(item.goSlug):"#";
    var ph=!item.goSlug||item.placeholder===true;
    return '<article class="top1-card">'+thumb(item,"top1-thumb")+'<div class="body">'+meta(item)+
      "<h3>"+esc(item.title)+"</h3>"+
      (item.reason?'<p class="reason big">'+esc(item.reason)+"</p>":"")+
      "<p>"+esc(item.description)+"</p>"+dates(item)+
      '<a class="cta cta-btn cta-48" href="'+esc(href)+'"'+(ph?' aria-disabled="true" data-placeholder="true"':"")+">"+esc(item.ctaLabel||"보러 가기")+"</a>"+
      (ph?'<span class="placeholder-note">링크 준비 중 (placeholder)</span>':"")+copyBtns(item)+"</div></article>";
  }
  function renderInto(el,items){
    el.innerHTML=(!items||!items.length)?'<div class="status">조건에 맞는 항목이 없어요.</div>':items.map(cardHTML).join("");
  }
  function unitTable(items){
    var box=document.querySelector("[data-unit-table]"); if(!box) return;
    var rows=items.filter(function(i){return i.unitPrice;});
    if(!rows.length){box.innerHTML='<p class="muted">단위 가격이 있는 항목만 여기에 보여요.</p>';return;}
    box.innerHTML='<table class="unit-table"><thead><tr><th>번호</th><th>상품</th><th>기준</th><th>단위 가격</th></tr></thead><tbody>'+
      rows.map(function(i){var u=i.unitPrice;return "<tr><td>"+esc(i.postNo||"")+"</td><td>"+esc(i.title)+"</td><td>"+esc(u.label||"")+"</td><td>"+esc(u.value||"")+(u.note?' <span class="muted">('+esc(u.note)+")</span>":"")+"</td></tr>";}).join("")+"</tbody></table>";
  }
  var allItems=[];
  function copyText(item,kind){
    var link=location.origin+"/go/"+(item.goSlug||"");
    if(kind==="thread") return DISCLOSURE+"\n\nNo."+(item.postNo||"")+" "+item.title+"\n"+(item.reason||"")+"\n링크는 첫 댓글에 둘게요: "+link;
    return DISCLOSURE+"\n\n"+item.title+"\n"+(item.reason||"")+"\n프로필 링크에서 No."+(item.postNo||"")+" 찾아보세요.\n"+link;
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
        if(state.q){var q=state.q.toLowerCase();list=list.filter(function(i){return String(i.postNo||"").indexOf(q)>-1||String(i.title||"").toLowerCase().indexOf(q)>-1;});}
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
