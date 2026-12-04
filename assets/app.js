(function(){
"use strict";

/* =================== constants & helpers =================== */
var C={plum:"#2A0F3D",cobalt:"#2B3BFF",sun:"#FFC21A",mint:"#18D6A3",magenta:"#FF3D8B",lilac:"#B9A6FF",snow:"#FFF6FB"};
var MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
var MS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
var FONT='"Bricolage Grotesque", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
var EMOJI='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
var reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var STORE_KEY="hltb-wrapped:csv";
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function curly(s){return String(s).replace(/(^|[\s(\[])'/g,"$1\u2018").replace(/'/g,"\u2019").replace(/(^|[\s(\[])"/g,"$1\u201C").replace(/"/g,"\u201D");}
function fmtH(h){ if(h==null) return "–"; var r=Math.round(h*10)/10; return r%1===0?r.toFixed(0):r.toFixed(1); }
function fmtD(d){ return MS[d.mo-1]+" "+d.d; }
function fmtDY(d){ return MS[d.mo-1]+" "+d.d+", "+d.y; }
function plural(n,w,p){ return n+" "+(n===1?w:(p||w+"s")); }
function words(n){ return ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"][n]||String(n); }
function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
function list(a){ if(a.length<2) return a.join(""); return a.slice(0,-1).join(", ")+" and "+a[a.length-1]; }
function shortTitle(t){ return t.length>32 ? t.replace(/:.*$/,"") : t; }
function sum(a,f){ return a.reduce(function(s,x){return s+(f?f(x):x);},0); }

/* =================== parsing =================== */
function parseCSV(text){
  text=text.replace(/^\uFEFF/,"");
  var rows=[],row=[],f="",q=false,c;
  for(var i=0;i<text.length;i++){
    c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){f+='"';i++;} else q=false; } else f+=c; }
    else if(c==='"') q=true;
    else if(c===','){ row.push(f); f=""; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(f); rows.push(row); row=[]; f=""; }
    else f+=c;
  }
  if(f!==""||row.length){ row.push(f); rows.push(row); }
  var head=rows.shift()||[];
  return {head:head.map(function(h){return h.trim();}),rows:rows.filter(function(r){return r.length>1||r[0];}).map(function(r){
    var o={}; head.forEach(function(h,k){ h=h.trim(); if(!(h in o)) o[h]=(r[k]||"").trim(); }); return o; })};
}
function hours(s){ if(!s||s==="--") return null; var p=s.split(":").map(Number); if(p.some(isNaN)) return null; return (p[0]||0)+(p[1]||0)/60+(p[2]||0)/3600; }
function date(s){
  var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||""); if(!m) return null;
  var y=+m[1],mo=+m[2],d=+m[3];
  if(mo<1||mo>12||d<1||d>31) return {y:y,valid:false};
  return {y:y,mo:mo,d:d,t:Date.UTC(y,mo-1,d),valid:true};
}
function toGames(rows){
  var T=["Main Story","Main + Sides","Completionist","Speed Any%","Speed 100%","Progress"];
  return rows.filter(function(r){return r.Title;}).map(function(r){
    var hs=T.map(function(k){return hours(r[k]);}).filter(function(v){return v!=null&&v>0;});
    return {title:r.Title,platform:r.Platform||"",completed:!!r.Completed,backlog:!!r.Backlog,retired:!!r.Retired,playing:!!r.Playing,
      replay:r.Playthrough==="Replay",start:date(r["Start Date"]),end:date(r["Completion Date"]),hours:hs.length?Math.max.apply(null,hs):null,
      review:parseInt(r.Review,10)||0,reviewNote:r["Review Notes"]||"",store:r.Storefront||"",added:date(r.Added),updated:date(r.Updated)};
  });
}

/* =================== stats =================== */
function yearOf(g){ return g.completed&&g.end?g.end.y:null; }
function stats(games,Y){
  var done=games.filter(function(g){return yearOf(g)===Y;});
  var dated=done.filter(function(g){return g.end.valid;}).sort(function(a,b){return a.end.t-b.end.t;});
  var timed=done.filter(function(g){return g.hours!=null;});
  var total=sum(timed,function(g){return g.hours;});
  var months=new Array(12).fill(0), mh=new Array(12).fill(0);
  dated.forEach(function(g){months[g.end.mo-1]++; mh[g.end.mo-1]+=g.hours||0;});
  var streak=null;
  for(var i=0;i<dated.length;i++){
    var j=i; while(j+1<dated.length&&dated[j+1].end.t-dated[i].end.t<=6*864e5) j++;
    var n=j-i+1, days=Math.round((dated[j].end.t-dated[i].end.t)/864e5)+1;
    if(n>=3&&(!streak||n>streak.games.length||(n===streak.games.length&&days<streak.days))) streak={games:dated.slice(i,j+1),days:days};
  }
  var gap=null;
  for(i=1;i<dated.length;i++){ var gd=Math.round((dated[i].end.t-dated[i-1].end.t)/864e5); if(!gap||gd>gap.days) gap={days:gd,a:dated[i-1],b:dated[i]}; }
  var biggest=timed.slice().sort(function(a,b){return b.hours-a.hours;});
  var spans=done.filter(function(g){return g.start&&g.start.valid&&g.end.valid&&g.end.t>=g.start.t;})
    .map(function(g){return {g:g,days:Math.round((g.end.t-g.start.t)/864e5)};}).sort(function(a,b){return b.days-a.days;});
  var plat={}; done.forEach(function(g){var k=g.platform||"No platform set"; plat[k]=plat[k]||{name:k,n:0,h:0}; plat[k].n++; plat[k].h+=g.hours||0;});
  var platforms=Object.keys(plat).map(function(k){return plat[k];}).sort(function(a,b){return b.h-a.h||b.n-a.n;});
  var st={}; done.forEach(function(g){var k=g.store||"Not set"; st[k]=(st[k]||0)+1;});
  var stores=Object.keys(st).map(function(k){return {name:k,n:st[k]};}).sort(function(a,b){return b.n-a.n;});
  var rated=done.filter(function(g){return g.review>0;}).sort(function(a,b){return b.review-a.review;});
  var perfectSince=null;
  if(rated.length&&rated[0].review===100) games.forEach(function(g){var y=yearOf(g); if(g.review===100&&y!=null&&y<Y&&(perfectSince==null||y>perfectSince)) perfectSince=y;});
  var retired=games.filter(function(g){return g.retired&&((g.updated&&g.updated.y===Y)||(g.added&&g.added.y===Y));});
  var abandoned=retired.filter(function(g){return g.start&&g.start.valid&&g.start.y===Y;});
  var added=games.filter(function(g){return g.added&&g.added.y===Y;});
  return {Y:Y,done:done,dated:dated,timed:timed,total:total,months:months,mh:mh,streak:streak,gap:gap,biggest:biggest,spans:spans,
    platforms:platforms,stores:stores,rated:rated,perfectSince:perfectSince,retired:retired,abandoned:abandoned,added:added,
    avg:timed.length?total/timed.length:0, avgDays:spans.length?sum(spans,function(s){return s.days;})/spans.length:null};
}
function lifetime(games){
  var all=games.filter(function(g){return g.completed;});
  var years={}; all.forEach(function(g){var y=yearOf(g); if(y&&y>=1980){ years[y]=years[y]||{y:y,n:0,h:0}; years[y].n++; years[y].h+=g.hours||0; }});
  var backlog=games.filter(function(g){return g.backlog;});
  var bp={}; backlog.forEach(function(g){var k=g.platform||"No platform set"; bp[k]=(bp[k]||0)+1;});
  var lp={}; all.forEach(function(g){var k=g.platform||"No platform set"; lp[k]=(lp[k]||0)+1;});
  return {all:all,hours:sum(all,function(g){return g.hours||0;}),years:Object.keys(years).map(function(k){return years[k];}).sort(function(a,b){return a.y-b.y;}),
    longest:all.filter(function(g){return g.hours;}).sort(function(a,b){return b.hours-a.hours;}).slice(0,8),
    rated:all.filter(function(g){return g.review>0;}).sort(function(a,b){return b.review-a.review||((b.end&&b.end.t)||0)-((a.end&&a.end.t)||0);}),
    backlog:backlog, backlogOld:backlog.filter(function(g){return g.added&&g.added.valid;}).sort(function(a,b){return a.added.t-b.added.t;}),
    backlogPlat:Object.keys(bp).map(function(k){return {name:k,n:bp[k]};}).sort(function(a,b){return b.n-a.n;}),
    lifePlat:Object.keys(lp).map(function(k){return {name:k,n:lp[k]};}).sort(function(a,b){return b.n-a.n;}),
    playing:games.filter(function(g){return g.playing;}),
    retiredAll:games.filter(function(g){return g.retired;}).length};
}
function persona(s){
  if(s.streak&&s.streak.games.length>=4) return {e:"🔥",t:"Binge Finisher",d:s.streak.games.length+" games in "+s.streak.days+" days. When you’re on a roll, the credits keep rolling."};
  if(s.avg>=30) return {e:"🗺️",t:"Epic Wanderer",d:"Your average finish took "+fmtH(s.avg)+" hours. You like a game you can live in."};
  if(s.avg>0&&s.avg<8) return {e:"🍡",t:"Bite-Size Connoisseur",d:"Your average finish took "+fmtH(s.avg)+" hours. Short, sharp and actually finished."};
  if(s.platforms.length>=4) return {e:"🎒",t:"Platform Nomad",d:"You finished games on "+s.platforms.length+" different platforms. Any screen will do."};
  return {e:"⏱️",t:"Steady Adventurer",d:"About "+fmtH(s.avg)+" hours a game, one after another."};
}

/* =================== state =================== */
var GAMES=[],LIFE=null,YEARS=[],EXPORTY=null,CUR=null,S=null,PREV=null,SLIDES=[],FILEINFO="";
var downloadsP=Promise.resolve(null);

function loadText(text,name,remember){
  var p=parseCSV(text);
  if(p.head.indexOf("Title")<0||p.head.indexOf("Completion Date")<0) return "That doesn’t look like a HowLongToBeat export. It needs Title and Completion Date columns. Export your list as CSV from HLTB and try again.";
  GAMES=toGames(p.rows);
  if(!GAMES.length) return "That file has no games in it. Export your list again from HowLongToBeat.";
  LIFE=lifetime(GAMES);
  var ys={}; GAMES.forEach(function(g){var y=yearOf(g); if(y&&y>=1980) ys[y]=1;});
  YEARS=Object.keys(ys).map(Number).sort(function(a,b){return b-a;});
  EXPORTY=null; GAMES.forEach(function(g){[g.added,g.updated,g.end].forEach(function(d){if(d&&d.y&&(!EXPORTY||d.y>EXPORTY))EXPORTY=d.y;});});
  if(!YEARS.length) YEARS=[EXPORTY||new Date().getFullYear()];
  FILEINFO=(name?name+" · ":"")+plural(GAMES.length,"game")+" in your list";
  if(remember){ try{ localStorage.setItem(STORE_KEY,JSON.stringify({name:name,text:text})); }catch(e){} }
  setYear(YEARS[0]);
  $("landing").hidden=true; $("report").hidden=false; window.scrollTo(0,0);
  return null;
}
function setYear(Y){
  CUR=Y; S=stats(GAMES,Y); PREV=stats(GAMES,Y-1); SLIDES=buildSlides(S,PREV);
  var sel=$("yearSel"); sel.innerHTML=YEARS.map(function(y){return '<option value="'+y+'"'+(y===Y?" selected":"")+'>'+y+'</option>';}).join("");
  renderReport(); thumbsDirty=true;
}
function readFile(file,errEl){
  if(!file) return;
  var rd=new FileReader();
  rd.onload=function(){ var e=loadText(String(rd.result),file.name,true); if(e){ errEl.textContent=e; $("landing").hidden=false; $("report").hidden=true; } else errEl.textContent=""; };
  rd.onerror=function(){ errEl.textContent="Couldn’t read that file. Export it again from HowLongToBeat and try once more."; };
  rd.readAsText(file);
}

/* =================== report =================== */
function renderReport(){
  var s=S,prev=PREV,L=LIFE,Y=CUR,ongoing=(Y===EXPORTY),h=[];
  var P=persona(s);
  var y2=String(Y);
  var summary = s.done.length
    ? "You finished "+plural(s.done.length,"game")+(s.total?" and spent "+Math.round(s.total)+" hours getting to the credits":"")+(s.platforms[0]&&s.platforms[0].name!=="No platform set"?", mostly on "+esc(s.platforms[0].name):"")+"."+(ongoing?" And the year isn’t over yet.":"")
    : "No finished games logged for "+Y+" yet. Add completion dates in HowLongToBeat and load a fresh export.";

  // hero
  h.push('<section class="hero"><div class="wrap"><div class="hero-grid">'+
    '<div class="yr" aria-hidden="true"><span>'+y2.slice(0,2)+'</span><span>'+y2.slice(2)+'</span></div>'+
    '<div><h1>Your '+Y+' in games</h1><p class="sum">'+summary+'</p>'+
    '<div class="cta"><button class="btn sun" type="button" data-act="story"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>Watch your story</button>'+
    '<button class="btn" type="button" data-act="export">Export as video or images</button></div></div></div>'+
    '<dl class="kpis">'+[
      ["Games finished",s.done.length],
      ["Hours logged",s.total?Math.round(s.total):"–"],
      ["Hours per game",s.avg?fmtH(s.avg):"–"],
      ["Days per game",s.avgDays!=null?fmtH(s.avgDays):"–"],
      ["Player type",P.t]
    ].map(function(k,i){return '<div><dt>'+k[0]+'</dt><dd class="num"'+(i===4?' style="font-size:clamp(1.15rem,2.2vw,1.6rem);line-height:1.1"':'')+'>'+k[1]+'</dd></div>';}).join("")+'</dl>'+
    '</div></section>');

  if(s.done.length){
    // compare
    var cmp=[];
    if(prev.done.length){
      var dn=s.done.length-prev.done.length, dh=s.total-prev.total;
      cmp.push(dn===0?"The same number of games as "+(Y-1):plural(Math.abs(dn),dn>0?"more game":"fewer game")+" than "+(Y-1));
      if(prev.total>0&&s.total>0) cmp.push(Math.abs(dh)<1?"only "+plural(Math.round(Math.abs(dh)*60),"minute")+" "+(dh>=0?"more":"less")+" time":fmtH(Math.abs(dh))+" hours "+(dh>0?"more":"less")+" time");
    }

    // months
    var mx=Math.max.apply(null,s.months)||1, tops=[]; s.months.forEach(function(v,k){if(v===mx&&v>0)tops.push(k);});
    var quiet=s.months.filter(function(v){return v===0;}).length;
    var mhmx=Math.max.apply(null,s.mh), mhTop=s.mh.indexOf(mhmx);
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Month by month</h2><p>'+
      (tops.length?(tops.length===1?MONTHS[tops[0]]+" was your busiest month, with "+plural(mx,"game")+" finished.":list(tops.map(function(k){return MONTHS[k];}))+" tied for busiest, with "+plural(mx,"game")+" each."):"")+
      (quiet?" "+cap(words(quiet))+(quiet===1?" month":" months")+" went by without a credits roll.":"")+'</p></div>'+
      '<div class="months" role="img" aria-label="Games finished per month">'+s.months.map(function(v,k){
        return '<div class="mo'+(v===mx&&v>0?' top':'')+'"><span class="col"><span class="n">'+(v||"")+'</span><i style="height:'+(v?Math.max(4,v/mx*100):0)+'%"></i></span><span class="lbl">'+MS[k]+'</span><span class="h">'+(s.mh[k]?fmtH(s.mh[k])+"h":"")+'</span></div>';}).join("")+'</div>'+
      '<div class="callouts">'+
        (mhmx>0?'<div><b>'+MONTHS[mhTop]+' had the most hours</b><span>'+fmtH(mhmx)+' hours of finished games.</span></div>':'')+
        (s.gap&&s.gap.days>0?'<div><b>Longest dry spell: '+plural(s.gap.days,"day")+'</b><span>Between '+esc(shortTitle(s.gap.a.title))+' ('+fmtD(s.gap.a.end)+') and '+esc(shortTitle(s.gap.b.title))+' ('+fmtD(s.gap.b.end)+').</span></div>':'')+
        (cmp.length?'<div><b>Versus '+(Y-1)+'</b><span>'+cap(cmp.join(", "))+'.</span></div>':'')+
      '</div></div></section>');

    // records
    var tiles=[];
    if(s.biggest[0]) tiles.push(['sun',"Biggest time sink",fmtH(s.biggest[0].hours),"h",s.biggest[0].title,Math.round(s.biggest[0].hours/s.total*100)+"% of your year’s hours"]);
    var shortest=s.biggest.length>1?s.biggest[s.biggest.length-1]:null;
    if(shortest) tiles.push(['mint',"Quickest to beat",fmtH(shortest.hours),"h",shortest.title,"Your shortest finish by playtime"]);
    if(s.spans.length){ var lo=s.spans[0]; tiles.push(['lilac',"Slow burn",lo.days,"days",lo.g.title,fmtD(lo.g.start)+" to "+fmtD(lo.g.end)]); }
    if(s.spans.length>1){ var fa=s.spans[s.spans.length-1]; tiles.push(['magenta',"Fastest start to finish",fa.days===0?"Same day":fa.days,fa.days===0?"":(fa.days===1?"day":"days"),fa.g.title,fa.days===0?"Started and finished "+fmtD(fa.g.end):fmtD(fa.g.start)+" to "+fmtD(fa.g.end)]); }
    if(s.streak) tiles.push(['cobalt',"Hottest streak",s.streak.games.length,"&nbsp;in "+s.streak.days+" days",list(s.streak.games.map(function(g){return shortTitle(g.title);})),fmtD(s.streak.games[0].end)+" to "+fmtD(s.streak.games[s.streak.games.length-1].end)]);
    if(s.rated[0]) tiles.push(['sun',"Highest score",s.rated[0].review,"/100",s.rated[0].title,s.perfectSince?"First perfect score since "+s.perfectSince:"Your top-rated finish"]);
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Records</h2><p>The extremes of your year: what took longest, what flew by, and when you couldn’t stop.</p></div>'+
      '<div class="tiles">'+tiles.map(function(t){
        var fg=t[0]==="cobalt"?C.snow:C.plum;
        return '<div class="tile" style="background:'+C[t[0]]+';color:'+fg+'"><span class="k">'+t[1]+'</span><span class="v num">'+t[2]+'<small>'+t[3]+'</small></span><span class="g">'+esc(t[4])+'</span><span class="d">'+t[5]+'</span></div>';}).join("")+'</div></div></section>');

    // table
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Every game you finished</h2><p>All '+plural(s.done.length,"game")+' with a '+Y+' completion date. Select a column heading to sort.</p></div>'+
      '<div class="tablewrap"><table id="gt"><thead><tr>'+
      [["end","Finished"],["title","Game"],["platform","Platform"],["hours","Hours","r"],["days","Days taken","r"],["review","Score","r"]].map(function(c){
        return '<th class="'+(c[2]||"")+'" scope="col"><button type="button" data-sort="'+c[0]+'">'+c[1]+'</button></th>';}).join("")+
      '</tr></thead><tbody></tbody></table></div></div></section>');

    // platforms
    var pmax=Math.max.apply(null,s.platforms.map(function(p){return p.h;}))||1;
    var smax=s.stores[0]?s.stores[0].n:1;
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Where you played</h2><p>'+
      (s.platforms[0]?esc(s.platforms[0].name)+' was home base, with '+fmtH(s.platforms[0].h)+' hours across '+plural(s.platforms[0].n,"game")+'. You finished games on '+plural(s.platforms.length,"platform")+' this year.':'')+'</p></div>'+
      '<div class="two"><div><h3>Hours by platform</h3><ul class="hb">'+s.platforms.map(function(p){
        return '<li><span class="nm">'+esc(p.name)+'</span><span class="vl num">'+fmtH(p.h)+'h<small>'+plural(p.n,"game")+'</small></span><span class="tr"><i style="width:'+(p.h/pmax*100)+'%"></i></span></li>';}).join("")+'</ul></div>'+
      '<div><h3>How you got them</h3><ul class="hb">'+s.stores.map(function(p){
        return '<li><span class="nm">'+esc(p.name)+'</span><span class="vl num">'+p.n+'</span><span class="tr"><i style="width:'+(p.n/smax*100)+'%;background:var(--magenta)"></i></span></li>';}).join("")+'</ul></div></div></div></section>');

    // ratings
    var notes=L.rated.filter(function(g){return g.reviewNote;});
    if(s.rated.length||notes.length){
      h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>What you thought</h2><p>'+
        (s.rated.length?'You scored '+plural(s.rated.length,"game")+' you finished in '+Y+'. '+esc(s.rated[0].title)+' came out on top with '+s.rated[0].review+'.':'You didn’t score any '+Y+' finishes, but here’s what you’ve said before.')+'</p></div>'+
        (s.rated.length?'<div class="chips" style="margin-bottom:24px">'+s.rated.map(function(g,i){return '<span class="'+(i===0?"hl":"")+'">'+esc(g.title)+' · '+g.review+'</span>';}).join("")+'</div>':'')+
        (notes.length?'<h3>Your notes, in your words</h3><div class="quotes">'+notes.slice(0,6).map(function(g){
          return '<figure class="q" style="margin:0"><blockquote>'+esc(curly(g.reviewNote))+'</blockquote><figcaption class="who"><span class="score">'+g.review+'</span>'+esc(g.title)+(g.end&&g.end.y?' <span class="muted">('+g.end.y+')</span>':'')+'</figcaption></figure>';}).join("")+'</div>':'')+
        '</div></section>');
    }
  }

  // retired
  if(s.retired.length){
    var ab=s.abandoned[0];
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Let go</h2><p>You retired '+plural(s.retired.length,"game")+' in '+Y+'.'+
      (ab?' '+esc(ab.title)+' is the one you actually started this year, on '+fmtD(ab.start)+'.':'')+' Not every game needs a credits roll.</p></div>'+
      '<div class="chips">'+s.retired.map(function(g){return '<span class="'+(s.abandoned.indexOf(g)>-1?"hl":"")+'">'+esc(g.title)+'</span>';}).join("")+'</div></div></section>');
  }

  // backlog
  if(L.backlog.length){
    var pace=s.done.length||(L.years.length?Math.round(L.all.length/L.years.length):0);
    var bpmax=L.backlogPlat[0].n;
    var old=L.backlogOld.slice(0,6);
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Your backlog</h2><p>'+plural(L.backlog.length,"game")+' waiting. '+
      (s.added.length?plural(s.added.length,"game")+' joined your list in '+Y+'. ':'')+
      (pace?'At '+pace+' a year, you’d clear it in about '+plural(Math.round(L.backlog.length/pace),"year")+'. To be done in five, you’d need '+Math.ceil(L.backlog.length/5)+' a year.':'')+'</p></div>'+
      '<div class="two"><div><h3>Backlog by platform</h3><ul class="hb">'+L.backlogPlat.slice(0,8).map(function(p){
        return '<li><span class="nm">'+esc(p.name)+'</span><span class="vl num">'+p.n+'</span><span class="tr"><i style="width:'+(p.n/bpmax*100)+'%"></i></span></li>';}).join("")+'</ul></div>'+
      (old.length?'<div><h3>Waiting the longest</h3><ul class="hb">'+old.map(function(g){
        return '<li style="grid-template-columns:1fr auto"><span class="nm">'+esc(g.title)+'</span><span class="vl muted" style="font-weight:600">since '+fmtDY(g.added)+'</span></li>';}).join("")+'</ul></div>':'')+
      '</div></div></section>');
  }

  // year over year
  if(L.years.length>1){
    var ymxN=Math.max.apply(null,L.years.map(function(y){return y.n;}))||1, ymxH=Math.max.apply(null,L.years.map(function(y){return y.h;}))||1;
    var best=L.years.slice().sort(function(a,b){return b.n-a.n;})[0], bestH=L.years.slice().sort(function(a,b){return b.h-a.h;})[0];
    h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>Year over year</h2><p>'+best.y+' is your record year for games finished ('+best.n+').'+(bestH.h?' '+bestH.y+' had the most hours ('+Math.round(bestH.h)+').':'')+'</p></div>'+
      '<div class="yoy" role="img" aria-label="Games and hours per year">'+L.years.map(function(y){
        return '<div class="yy'+(y.y===Y?' cur':'')+'"><span class="n"><b>'+y.n+'</b><br>'+Math.round(y.h)+'h</span><span class="col"><i class="a" style="height:'+(y.n/ymxN*100)+'%"></i><i class="b" style="height:'+(y.h/ymxH*100)+'%"></i></span><span class="lbl">'+y.y+'</span></div>';}).join("")+'</div>'+
      '<div class="legend"><span><i style="background:var(--bar)"></i>Games finished</span><span><i style="background:var(--magenta)"></i>Hours logged</span></div></div></section>');
  }

  // all time
  var lmx=L.longest[0]?L.longest[0].hours:1;
  h.push('<section class="s"><div class="wrap"><div class="s-head"><h2>All time</h2><p>'+plural(L.all.length,"game")+' finished and '+Math.round(L.hours).toLocaleString("en-US")+' hours logged across your whole HowLongToBeat history.'+
    (L.playing.length?' Still going: '+esc(list(L.playing.map(function(g){return g.title;})))+'.':'')+'</p></div>'+
    '<div class="two"><div><h3>Longest games you’ve beaten</h3><ul class="hb">'+L.longest.map(function(g){
      return '<li><span class="nm">'+esc(g.title)+'</span><span class="vl num">'+fmtH(g.hours)+'h<small>'+(g.end&&g.end.y?g.end.y:"")+'</small></span><span class="tr"><i style="width:'+(g.hours/lmx*100)+'%"></i></span></li>';}).join("")+'</ul></div>'+
    '<div><h3>Most played platforms</h3><ul class="hb">'+L.lifePlat.slice(0,8).map(function(p){
      return '<li><span class="nm">'+esc(p.name)+'</span><span class="vl num">'+p.n+'<small>finished</small></span><span class="tr"><i style="width:'+(p.n/L.lifePlat[0].n*100)+'%;background:var(--magenta)"></i></span></li>';}).join("")+'</ul>'+
    (L.rated.length?'<h3 style="margin-top:32px">Your highest scores ever</h3><div class="chips">'+L.rated.slice(0,8).map(function(g){return '<span>'+esc(g.title)+' · '+g.review+'</span>';}).join("")+'</div>':'')+
    '</div></div></div></section>');

  h.push('<section class="story-band"><div class="wrap"><h2>Watch your '+Y+' as a story</h2><div style="display:flex;gap:12px;flex-wrap:wrap">'+
    '<button class="btn fill" type="button" data-act="story">Watch your story</button><button class="btn" type="button" data-act="export">Export</button></div></div></section>');

  $("content").innerHTML=h.join("");
  $("fileInfo").textContent=FILEINFO;
  if(s.done.length) renderTable();
}
var sortKey="end",sortDir=1;
function renderTable(){
  var t=$("gt"); if(!t) return;
  var rows=S.done.map(function(g){
    var days=(g.start&&g.start.valid&&g.end.valid&&g.end.t>=g.start.t)?Math.round((g.end.t-g.start.t)/864e5):null;
    return {g:g,end:g.end.valid?g.end.t:0,title:g.title.toLowerCase(),platform:(g.platform||"").toLowerCase(),hours:g.hours,days:days,review:g.review||null};
  });
  rows.sort(function(a,b){ var x=a[sortKey],y=b[sortKey]; if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; return (x<y?-1:x>y?1:0)*sortDir; });
  t.tBodies[0].innerHTML=rows.map(function(r){ var g=r.g;
    return '<tr><td class="num muted">'+(g.end.valid?fmtD(g.end):"–")+'</td><td class="t">'+esc(g.title)+(g.replay?' <span class="muted">(replay)</span>':'')+'</td><td>'+(g.platform?esc(g.platform):'<span class="muted">–</span>')+'</td>'+
      '<td class="r num">'+(g.hours!=null?fmtH(g.hours):'<span class="muted">–</span>')+'</td><td class="r num">'+(r.days!=null?(r.days===0?"Same day":r.days):'<span class="muted">–</span>')+'</td>'+
      '<td class="r">'+(g.review?'<span class="score">'+g.review+'</span>':'<span class="muted">–</span>')+'</td></tr>';}).join("");
  t.querySelectorAll("th button").forEach(function(b){ if(b.dataset.sort===sortKey) b.setAttribute("aria-sort",sortDir>0?"ascending":"descending"); else b.removeAttribute("aria-sort"); });
}

/* =================== story slides (canvas) =================== */
function buildSlides(s,prev){
  var Y=s.Y, ongoing=(Y===EXPORTY), out=[], L=LIFE;
  out.push({name:"intro",bg:C.plum,fg:C.snow,blocks:[{t:"spacer"},{t:"year",y:Y,d:0},{t:"h",s:"Your year in games, by the clock",d:1,size:104},{t:"p",s:"From your HowLongToBeat log.",d:2}]});
  if(!s.done.length){
    out.push({name:"empty",bg:C.cobalt,fg:C.snow,blocks:[{t:"spacer"},{t:"h",s:"No finished games logged for "+Y+".",d:0},{t:"p",s:"Add completion dates on HowLongToBeat, then load a fresh export.",d:1}]});
    out.push(summarySlide(s,null)); return out;
  }
  var cmp="";
  if(prev.done.length){ var dn=s.done.length-prev.done.length; cmp=dn===0?"Exactly as many as "+(Y-1)+".":Math.abs(dn)+(dn>0?" more":" fewer")+" than "+(Y-1)+"."; }
  out.push({name:"finished",bg:C.cobalt,fg:C.snow,blocks:[{t:"kicker",s:"In "+Y+" you finished",d:0},{t:"spacer"},{t:"big",s:String(s.done.length),count:s.done.length,d:1},{t:"h",s:s.done.length===1?"game":"games",d:1},{t:"p",s:cmp+(ongoing?" And the year isn’t over yet.":""),d:2}]});
  if(s.total>0){
    var dd=Math.floor(s.total/24), rh=Math.round(s.total-dd*24), hc="";
    if(prev.total>0){ var diff=s.total-prev.total;
      if(Math.abs(diff)<1){ var mins=Math.round(Math.abs(diff)*60); hc=mins===0?"The exact same total as "+(Y-1)+".":"Just "+plural(mins,"minute")+" "+(diff>0?"more":"less")+" than "+(Y-1)+". A photo finish."; }
      else hc=fmtH(Math.abs(diff))+" hours "+(diff>0?"more":"less")+" than "+(Y-1)+"."; }
    var un=s.done.length-s.timed.length;
    out.push({name:"hours",bg:C.sun,fg:C.plum,blocks:[{t:"kicker",s:"Time it took to see the credits",d:0},{t:"spacer"},{t:"big",s:String(Math.round(s.total)),suffix:"h",count:Math.round(s.total),d:1},
      {t:"h",s:(dd?plural(dd,"day")+(rh?" and "+plural(rh,"hour"):""):plural(rh,"hour"))+" of game clock",d:1},{t:"p",s:hc,d:2}].concat(un?[{t:"foot",s:"Not counting "+plural(un,"game")+" with no time logged.",d:2}]:[])});
  }
  if(s.dated.length>=2){
    var mx=Math.max.apply(null,s.months), tops=[]; s.months.forEach(function(v,k){if(v===mx)tops.push(k);});
    var quiet=s.months.filter(function(v){return v===0;}).length;
    out.push({name:"months",bg:C.mint,fg:C.plum,blocks:[{t:"h",s:tops.length===1?MONTHS[tops[0]]+" was your month.":list(tops.map(function(k){return MONTHS[k];}))+" tied for your busiest month.",d:0},
      {t:"p",s:plural(mx,"game")+" finished"+(tops.length===1?"":" in each")+". "+(quiet?cap(words(quiet))+(quiet===1?" month":" months")+" went by without a single credits roll.":"You finished something every month."),d:1},
      {t:"spacer"},{t:"months",v:s.months,d:2}]});
  }
  if(s.streak){
    var st=s.streak;
    out.push({name:"streak",bg:C.magenta,fg:C.plum,blocks:[{t:"kicker",s:"Your hottest streak",d:0},{t:"spacer"},{t:"big",s:String(st.games.length),d:1},{t:"h",s:"games finished in "+st.days+" days",d:1},
      {t:"p",s:fmtD(st.games[0].end)+" to "+fmtD(st.games[st.games.length-1].end)+".",d:2},{t:"chips",v:st.games.map(function(g){return shortTitle(g.title);}),d:2}]});
  }
  if(s.biggest.length){
    var b0=s.biggest[0], top5=s.biggest.slice(0,5);
    out.push({name:"biggest",bg:C.plum,fg:C.sun,blocks:[{t:"kicker",s:"The one that ate the most time",d:0},{t:"h",s:b0.title,d:1,color:C.snow},{t:"big",s:fmtH(b0.hours),suffix:"h",count:Math.round(b0.hours),size:380,d:1},
      {t:"spacer"}].concat(top5.length>1?[{t:"rank",v:top5.map(function(g){return {n:g.title,v:fmtH(g.hours)+"h",x:g.hours};}),color:C.snow,hl:C.sun,d:2}]:[])});
  }
  if(s.spans.length>=2&&s.spans[0].days>s.spans[s.spans.length-1].days){
    var lo=s.spans[0], fa=s.spans[s.spans.length-1];
    out.push({name:"slow-and-fast",bg:C.lilac,fg:C.plum,regions:[
      {bg:C.lilac,anchor:"bottom",blocks:[{t:"kicker",s:"Slow burn",d:0},{t:"big",s:String(lo.days),suffix:"days",size:330,d:1},{t:"h3",s:lo.g.title,d:1},{t:"p",s:fmtD(lo.g.start)+" to "+fmtD(lo.g.end),d:2,mt:14}]},
      {bg:C.mint,anchor:"top",blocks:[{t:"kicker",s:"Fastest finish",d:1},fa.days===0?{t:"big",s:"Same day",size:220,d:2}:{t:"big",s:String(fa.days),suffix:fa.days===1?"day":"days",size:330,d:2},{t:"h3",s:fa.g.title,d:2},
        {t:"p",s:fa.days===0?"Started and finished "+fmtD(fa.g.end):fmtD(fa.g.start)+" to "+fmtD(fa.g.end),d:3,mt:14}]}]});
  }
  if(s.platforms.length){
    var p0=s.platforms[0], byH=p0.h>0;
    out.push({name:"platforms",bg:C.magenta,fg:C.plum,blocks:[{t:"kicker",s:"Home base",d:0},{t:"h",s:p0.name,size:130,d:1},
      {t:"p",s:(byH?fmtH(p0.h)+" hours across "+plural(p0.n,"game"):plural(p0.n,"game")+" finished")+(byH&&s.total?", "+Math.round(p0.h/s.total*100)+"% of your clock.":"."),d:1},{t:"spacer"}]
      .concat(s.platforms.length>1?[{t:"rank",v:s.platforms.slice(0,6).map(function(p){return {n:p.name,v:byH?fmtH(p.h)+"h":String(p.n),x:byH?p.h:p.n};}),d:2}]:[])});
  }
  if(s.rated.length){
    var r0=s.rated[0], noted=s.rated.filter(function(g){return g.reviewNote;})[0];
    out.push({name:"top-rated",bg:C.mint,fg:C.plum,blocks:[{t:"kicker",s:"Highest rated",d:0},{t:"h",s:r0.title,d:1},{t:"big",s:String(r0.review),size:420,d:1},
      {t:"p",s:(r0.review===100?(s.perfectSince?"Your first perfect score since "+s.perfectSince+".":"A perfect score."):"Your top score this year.")+(s.rated.length>1?" You rated "+plural(s.rated.length,"game")+" this year.":""),d:2},{t:"spacer"}]
      .concat(noted?[{t:"quote",s:curly(noted.reviewNote),cite:"Your note on "+noted.title+", "+noted.review+"/100",d:2}]:[])});
  }
  if(s.retired.length){
    var ab=s.abandoned[0], chips=s.retired.slice(0,10).map(function(g){return shortTitle(g.title);}); if(s.retired.length>10) chips.push("+"+(s.retired.length-10)+" more");
    out.push({name:"retired",bg:C.lilac,fg:C.plum,blocks:[{t:"kicker",s:"Let go",d:0},{t:"spacer"},{t:"big",s:String(s.retired.length),count:s.retired.length,d:1},{t:"h",s:(s.retired.length===1?"game":"games")+" retired",d:1},
      {t:"p",s:ab?"Including "+ab.title+", which you started "+fmtD(ab.start)+" and set down for good.":"Not every game needs a credits roll.",d:2},{t:"chips",v:chips,d:2}]});
  }
  if(L.backlog.length){
    var yrs=s.done.length?L.backlog.length/s.done.length:null;
    out.push({name:"backlog",bg:C.cobalt,fg:C.snow,blocks:[{t:"kicker",s:s.added.length?plural(s.added.length,"game")+" joined your list in "+Y:"Your backlog",d:0},{t:"spacer"},
      {t:"big",s:String(L.backlog.length),count:L.backlog.length,d:1},{t:"h",s:"still waiting their turn",d:1}].concat(yrs?[{t:"p",s:"At "+Y+"’s pace of "+s.done.length+" a year, that’s about "+plural(Math.round(yrs),"year")+" of play. No pressure.",d:2}]:[])});
  }
  var P=persona(s);
  out.push({name:"player-type",bg:C.sun,fg:C.plum,blocks:[{t:"kicker",s:"Your "+Y+" player type",d:0},{t:"spacer"},{t:"badge",e:P.e,d:1},{t:"h",s:P.t,size:140,d:1},{t:"p",s:P.d,d:2}]});
  out.push(summarySlide(s,P));
  return out;
}
function summarySlide(s,P){
  var L=LIFE, cells=[["Games finished",String(s.done.length)],["Hours logged",s.total?String(Math.round(s.total)):"–"]];
  if(s.biggest[0]) cells.push(["Biggest game",s.biggest[0].title]);
  if(s.platforms[0]) cells.push(["Home base",s.platforms[0].name]);
  if(s.dated.length){ var mx=Math.max.apply(null,s.months); cells.push(["Busiest month",MONTHS[s.months.indexOf(mx)]]); }
  if(s.rated[0]) cells.push(["Top score",s.rated[0].title+" ("+s.rated[0].review+")"]);
  if(P) cells.push(["Player type",P.t]);
  return {name:"summary",bg:C.plum,fg:C.snow,final:true,blocks:[{t:"brand",d:0},{t:"h",s:"My "+s.Y+" Wrapped",size:110,d:0},{t:"grid",v:cells,d:1},
    {t:"foot",s:"All time: "+L.all.length+" games finished, "+Math.round(L.hours).toLocaleString("en-US")+" hours logged.",d:2,mt:50}]};
}
function slideAlt(sl){
  var parts=[]; function walk(bs){ bs.forEach(function(b){ if(b.s) parts.push(b.s+(b.suffix?" "+b.suffix:"")); if(b.t==="year") parts.push(String(b.y));
    if(b.t==="chips") parts.push(b.v.join(", ")); if(b.t==="rank") parts.push(b.v.map(function(r){return r.n+" "+r.v;}).join(", "));
    if(b.t==="grid") parts.push(b.v.map(function(c){return c[0]+": "+c[1];}).join(", ")); if(b.t==="months") parts.push("Games per month: "+b.v.map(function(v,k){return MS[k]+" "+v;}).join(", ")); }); }
  if(sl.regions) sl.regions.forEach(function(r){walk(r.blocks);}); else walk(sl.blocks);
  return parts.join(". ");
}

/* ---------- canvas renderer: 1080 × 1920 design space ---------- */
var W=1080,H=1920,MX=92,TOP=200,BOT=130,CW=W-MX*2;
var hasStretch=(function(){ try{ var c=document.createElement("canvas").getContext("2d"); return "fontStretch" in c; }catch(e){return false;} })();
var hasLS=(function(){ try{ var c=document.createElement("canvas").getContext("2d"); return "letterSpacing" in c; }catch(e){return false;} })();
function font(ctx,w,sz,stretch,ls){
  ctx.font=w+" "+sz+"px "+FONT;
  if(hasStretch) ctx.fontStretch=stretch||"normal";
  if(hasLS) ctx.letterSpacing=(ls!=null?ls:0)+"px";
}
function wrap(ctx,text,maxW){
  var ws=String(text).split(/\s+/),lines=[],cur="";
  ws.forEach(function(w){ var tst=cur?cur+" "+w:w; if(ctx.measureText(tst).width<=maxW||!cur) cur=tst; else { lines.push(cur); cur=w; } });
  if(cur) lines.push(cur); return lines;
}
function fitWrap(ctx,text,w,size,stretch,ls,maxW,maxLines){
  var sz=size, lines;
  for(var k=0;k<14;k++){
    font(ctx,w,sz,stretch,ls*sz/size); lines=wrap(ctx,text,maxW);
    var widest=Math.max.apply(null,lines.map(function(l){return ctx.measureText(l).width;}));
    if(widest<=maxW&&(!maxLines||lines.length<=maxLines)) break;
    sz=Math.round(sz*0.9);
  }
  return {lines:lines,size:sz};
}
function rrect(ctx,x,y,w,h,r){ r=Math.min(r,h/2,w/2); ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function ease(p){ return 1-Math.pow(1-Math.max(0,Math.min(1,p)),3); }

var TEXT={kicker:{w:600,s:48,st:"normal",ls:-0.5,lh:1.25,a:.85,mb:30},h:{w:750,s:104,st:"semi-condensed",ls:-1.5,lh:1.02,mb:0},
  h3:{w:750,s:78,st:"semi-condensed",ls:-1,lh:1.05,mb:0,mt:22},p:{w:450,s:48,st:"normal",ls:0,lh:1.34,mb:0,mt:40,max:880},foot:{w:500,s:40,st:"normal",ls:0,lh:1.3,a:.8,mt:36,max:900}};

function measure(ctx,b,cw){
  var T=TEXT[b.t];
  if(T){ var f=fitWrap(ctx,b.s,T.w,b.size||T.s,T.st,T.ls,Math.min(cw,T.max||cw),b.t==="h"?4:0); b._f=f; return (b.mt!=null?b.mt:(T.mt||0))+f.lines.length*f.size*T.lh+(T.mb||0); }
  if(b.t==="big"){
    var sz=b.size||470, sfx=b.suffix||"";
    for(var k=0;k<14;k++){ font(ctx,800,sz,"condensed",-sz*0.025); var w1=ctx.measureText(b.s).width; font(ctx,800,sz*0.32,"condensed",-sz*0.01); var w2=sfx?ctx.measureText(sfx).width+sz*0.05:0; if(w1+w2<=cw) break; sz=Math.round(sz*0.92); }
    font(ctx,800,sz,"condensed",-sz*0.025); var m=ctx.measureText(b.s), asc=m.actualBoundingBoxAscent||sz*0.72;
    b._sz=sz; b._asc=asc; return asc+18;
  }
  if(b.t==="year"){ var ys=String(b.y); font(ctx,800,640,"condensed",-640*0.03); var yw=Math.max(ctx.measureText(ys.slice(0,2)).width,ctx.measureText(ys.slice(2)).width)||1; b._sz=Math.min(740,640*cw*0.82/yw); return b._sz*0.78*2+10; }
  if(b.t==="chips"){
    font(ctx,600,40,"normal",0); var x=0,rows=1; b._pos=[];
    b.v.forEach(function(c){ var tw=Math.min(ctx.measureText(c).width,cw-64), w=tw+64; if(x+w>cw&&x>0){rows++;x=0;} b._pos.push({x:x,row:rows-1,w:w,tw:tw,c:c}); x+=w+20; });
    return 46+rows*76-20;
  }
  if(b.t==="rank") return b.v.length*118-20+40;
  if(b.t==="months") return 800;
  if(b.t==="quote"){ font(ctx,500,52,"normal",0); b._l=wrap(ctx,b.s,cw-60); if(b._l.length>6){ b._l=b._l.slice(0,6); b._l[5]=b._l[5].replace(/\s*\S*$/,"")+"…"; } return b._l.length*52*1.3+24+40+46; }
  if(b.t==="badge") return 540;
  if(b.t==="grid"){
    var colW=(cw-48)/2, y=60; b._rows=[];
    for(var i=0;i<b.v.length;i+=2){ var rh=0, cells=[];
      for(var j=0;j<2&&i+j<b.v.length;j++){ var f=fitWrap(ctx,b.v[i+j][1],750,62,"semi-condensed",-1.2,colW,2); cells.push(f); rh=Math.max(rh,f.lines.length*f.size*1.08); }
      b._rows.push({y:y,cells:cells}); y+=26+44+rh+34; }
    return y-34;
  }
  if(b.t==="brand") return 110;
  return 0;
}
function drawBlock(ctx,b,x,y,cw,fg){
  var T=TEXT[b.t], col=b.color||fg;
  ctx.fillStyle=col; ctx.strokeStyle=col; ctx.textBaseline="alphabetic"; ctx.textAlign="left";
  if(T){
    var f=b._f, yy=y+(b.mt!=null?b.mt:(T.mt||0)); font(ctx,T.w,f.size,T.st,T.ls*f.size/(b.size||T.s));
    if(T.a) ctx.globalAlpha*=T.a;
    f.lines.forEach(function(l,i){ ctx.fillText(l,x,yy+f.size*(0.8+(T.lh-1)/2)+i*f.size*T.lh); });
    return;
  }
  if(b.t==="big"){
    var sz=b._sz, txt=b.s;
    if(b.count&&b._p!=null&&b._p<1) txt=String(Math.round(b.count*b._p));
    font(ctx,800,sz,"condensed",-sz*0.025); ctx.fillText(txt,x-sz*0.02,y+b._asc);
    if(b.suffix){ var w1=ctx.measureText(b.s).width; font(ctx,800,sz*0.32,"condensed",-sz*0.01); ctx.fillText(b.suffix,x+w1+sz*0.03,y+b._asc); }
    return;
  }
  if(b.t==="year"){
    var s2=String(b.y), sz2=b._sz; font(ctx,800,sz2,"condensed",-sz2*0.03);
    ctx.fillStyle=C.sun; ctx.fillText(s2.slice(0,2),x-sz2*0.03,y+sz2*0.72);
    ctx.fillStyle=C.magenta; ctx.fillText(s2.slice(2),x-sz2*0.03,y+sz2*0.72+sz2*0.78);
    return;
  }
  if(b.t==="chips"){
    font(ctx,600,40,"normal",0); ctx.lineWidth=4;
    b._pos.forEach(function(p){ var yy=y+46+p.row*76; rrect(ctx,x+p.x,yy,p.w,58,29); ctx.stroke();
      var t=p.c; while(ctx.measureText(t).width>p.tw&&t.length>3) t=t.slice(0,-2)+"…"; ctx.fillText(t,x+p.x+32,yy+42); });
    return;
  }
  if(b.t==="rank"){
    var max=Math.max.apply(null,b.v.map(function(r){return r.x;}))||1, yy=y+40;
    b.v.forEach(function(r,i){
      ctx.fillStyle=col; ctx.globalAlpha=ctx.globalAlpha;
      font(ctx,700,44,"normal",0); var a0=ctx.globalAlpha; ctx.globalAlpha=a0*.6; ctx.fillText(String(i+1),x,yy+44); ctx.globalAlpha=a0;
      font(ctx,700,46,"normal",0); ctx.textAlign="right"; ctx.fillText(r.v,x+cw,yy+44); var vw=ctx.measureText(r.v).width; ctx.textAlign="left";
      font(ctx,600,46,"normal",0); var t=r.n, mw=cw-70-vw-30; while(ctx.measureText(t).width>mw&&t.length>3) t=t.slice(0,-2).replace(/\s+$/,"")+"…"; ctx.fillText(t,x+70,yy+44);
      ctx.globalAlpha=a0*.2; rrect(ctx,x+70,yy+66,cw-70,16,8); ctx.fill(); ctx.globalAlpha=a0;
      ctx.fillStyle=(i===0&&b.hl)?b.hl:col; rrect(ctx,x+70,yy+66,Math.max(16,(cw-70)*r.x/max),16,8); ctx.fill();
      yy+=118; });
    return;
  }
  if(b.t==="months"){
    var v=b.v, mx=Math.max.apply(null,v)||1, gap=14, bw=(cw-gap*11)/12, hh=800-110, base=y+800-60, a1=ctx.globalAlpha;
    v.forEach(function(n,k){
      var bx=x+k*(bw+gap), bh=n?Math.max(14,hh*n/mx):10, top=n===mx;
      ctx.fillStyle=col; ctx.globalAlpha=a1*(top?1:.24); rrect(ctx,bx,base-bh,bw,bh,Math.min(22,bw/2)); ctx.fill(); ctx.globalAlpha=a1;
      font(ctx,700,38,"normal",0); ctx.textAlign="center"; if(n) ctx.fillText(String(n),bx+bw/2,base-bh-18);
      font(ctx,600,34,"normal",0); ctx.globalAlpha=a1*(top?1:.75); ctx.fillText(MONTHS[k][0],bx+bw/2,base+50); ctx.globalAlpha=a1; ctx.textAlign="left"; });
    return;
  }
  if(b.t==="quote"){
    var qh=b._l.length*52*1.3; ctx.fillRect(x,y+24,12,qh+20+46);
    font(ctx,500,52,"normal",0); b._l.forEach(function(l,i){ ctx.fillText(l,x+44,y+24+52*0.85+i*52*1.3); });
    font(ctx,600,38,"normal",0); var a2=ctx.globalAlpha; ctx.globalAlpha=a2*.75; ctx.fillText(b.cite,x+44,y+24+qh+48); ctx.globalAlpha=a2;
    return;
  }
  if(b.t==="badge"){
    ctx.fillStyle=C.plum; ctx.beginPath(); ctx.arc(x+250,y+250,250,0,Math.PI*2); ctx.fill();
    ctx.font="240px "+EMOJI; if(hasLS) ctx.letterSpacing="0px"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(b.e,x+250,y+262); ctx.textAlign="left"; ctx.textBaseline="alphabetic";
    return;
  }
  if(b.t==="grid"){
    var colW=(cw-48)/2, k=0, a3=ctx.globalAlpha;
    b._rows.forEach(function(r){ r.cells.forEach(function(f,j){ var cx=x+j*(colW+48), cy=y+r.y, item=b.v[k++];
      ctx.globalAlpha=a3*.35; ctx.fillRect(cx,cy,colW,3); ctx.globalAlpha=a3*.75; font(ctx,600,36,"normal",0); ctx.fillText(item[0],cx,cy+56); ctx.globalAlpha=a3;
      font(ctx,750,f.size,"semi-condensed",-1.2*f.size/62); f.lines.forEach(function(l,i){ ctx.fillText(l,cx,cy+70+f.size*0.86+i*f.size*1.08); }); }); });
    return;
  }
  if(b.t==="brand"){
    ctx.globalAlpha*=.8; drawLogo(ctx,x,y+6,48);
    font(ctx,700,40,"normal",0); ctx.fillText("HLTB Wrapped",x+64,y+44);
  }
}
/* the stopwatch from assets/favicon.svg (64×64 viewBox), drawn with paths so the canvas never loads an image */
function drawLogo(ctx,x,y,size){
  var k=size/64, fill=ctx.fillStyle;
  ctx.save(); ctx.translate(x,y); ctx.scale(k,k);
  ctx.fillStyle="#2A0F3D"; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(0,0,64,64,14); else ctx.rect(0,0,64,64); ctx.fill();
  ctx.lineWidth=6; ctx.strokeStyle="#FFC21A"; ctx.beginPath(); ctx.arc(32,35,19,0,Math.PI*2); ctx.stroke();
  ctx.lineCap="round"; ctx.strokeStyle="#FF3D8B"; ctx.beginPath(); ctx.moveTo(32,35); ctx.lineTo(32,24); ctx.stroke();
  ctx.fillStyle="#FFC21A"; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(26,6,12,7,3); else ctx.rect(26,6,12,7); ctx.fill();
  ctx.restore(); ctx.fillStyle=fill;
}
function layoutRegion(ctx,blocks,rx,ry,rw,rh,fg,t,anchor,padTop,padBot){
  var cw=rw-MX*2, top=[],bot=[],cur=top;
  if(anchor==="bottom") cur=bot;
  blocks.forEach(function(b){ if(b.t==="spacer"){cur=bot;return;} cur.push(b); });
  var hs=new Map(); top.concat(bot).forEach(function(b){hs.set(b,measure(ctx,b,cw));});
  function place(b,y){
    var p=reduced?1:ease((t-(b.d||0)*0.16)/0.7);
    b._p=b.count?ease((t-(b.d||0)*0.16)/1.1):null; if(reduced) b._p=1;
    ctx.save(); ctx.globalAlpha=p; ctx.translate(0,(1-p)*70);
    drawBlock(ctx,b,rx+MX,y,cw,fg); ctx.restore();
  }
  var y=ry+padTop; top.forEach(function(b){ place(b,y); y+=hs.get(b); });
  var bh=sum(bot,function(b){return hs.get(b);}); y=ry+rh-padBot-bh; bot.forEach(function(b){ place(b,y); y+=hs.get(b); });
}
function drawSlide(ctx,sl,t){
  ctx.save(); ctx.fillStyle=sl.bg; ctx.fillRect(0,0,W,H);
  if(sl.regions){
    var rh=H/sl.regions.length;
    sl.regions.forEach(function(r,i){ ctx.fillStyle=r.bg; ctx.fillRect(0,i*rh,W,rh);
      layoutRegion(ctx,r.blocks,0,i*rh,W,rh,sl.fg,t,r.anchor,i===0?TOP:70,i===0?60:BOT); });
  } else layoutRegion(ctx,sl.blocks,0,0,W,H,sl.fg,t,null,TOP,BOT);
  ctx.restore();
}
function fontsReady(){
  if(!document.fonts||!document.fonts.load) return Promise.resolve();
  var ps=[450,500,600,700,750,800].map(function(w){return document.fonts.load(w+' 100px "Bricolage Grotesque"');});
  return Promise.race([Promise.all(ps),new Promise(function(r){setTimeout(r,2500);})]).catch(function(){});
}

/* =================== story player =================== */
var DUR=6500, idx=0, playing=!reduced, t0=0, pausedAt=0, shownAt=0, raf=0, cnv=$("storyCanvas"), cctx=cnv.getContext("2d"), lastFocus=null;
var IP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
var IPL='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>';
function sizeCanvas(){
  var r=$("phone").getBoundingClientRect(), dpr=Math.min(2,window.devicePixelRatio||1);
  cnv.width=Math.round(r.width*dpr); cnv.height=Math.round(r.height*dpr);
}
function openStory(){
  lastFocus=document.activeElement;
  $("story").hidden=false; document.body.style.overflow="hidden";
  sizeCanvas(); $("segs").innerHTML=SLIDES.map(function(){return '<div class="seg"><i></i></div>';}).join("");
  fontsReady().then(function(){ go(0); loop(); });
  $("nextBtn").focus();
}
function closeStory(){ cancelAnimationFrame(raf); $("story").hidden=true; document.body.style.overflow=""; if(lastFocus&&lastFocus.focus) lastFocus.focus(); }
function elapsed(){ return playing?performance.now()-t0:pausedAt; }
function go(i){
  idx=Math.max(0,Math.min(SLIDES.length-1,i)); t0=shownAt=performance.now(); pausedAt=0;
  $("phone").style.setProperty("--sfg",SLIDES[idx].fg);
  var sl=SLIDES[idx]; cnv.setAttribute("aria-label","Slide "+(idx+1)+" of "+SLIDES.length+": "+slideAlt(sl));
  $("finalActions").hidden=!sl.final; $("nextBtn").hidden=!!sl.final; $("prevBtn").style.width=sl.final?"0":"";
  $("pauseBtn").style.visibility=sl.final?"hidden":"visible"; setPauseIcon();
}
function setPauseIcon(){ $("pauseBtn").innerHTML=playing?IP:IPL; $("pauseBtn").setAttribute("aria-label",playing?"Pause":"Play"); }
function loop(){
  raf=requestAnimationFrame(loop);
  if($("story").hidden) return;
  var el=elapsed(), sl=SLIDES[idx];
  // canvas: cover the phone box with the 9:16 design, letterboxing by bg colour
  var cw=cnv.width,ch=cnv.height, sc=Math.min(cw/W,ch/H), ox=(cw-W*sc)/2, oy=(ch-H*sc)/2;
  cctx.setTransform(1,0,0,1,0,0); cctx.fillStyle=sl.regions?sl.regions[sl.regions.length-1].bg:sl.bg; cctx.fillRect(0,0,cw,ch);
  if(sl.regions){ cctx.fillStyle=sl.regions[0].bg; cctx.fillRect(0,0,cw,oy+H*sc/sl.regions.length); }
  cctx.setTransform(sc,0,0,sc,ox,oy); drawSlide(cctx,sl,(performance.now()-shownAt)/1000);
  var segs=$("segs").children;
  for(var k=0;k<segs.length;k++) segs[k].firstChild.style.width=(k<idx?100:k>idx?0:(sl.final?100:Math.min(100,el/DUR*100)))+"%";
  if(playing&&!sl.final&&el>=DUR) go(idx+1);
}
$("pauseBtn").onclick=function(){ if(playing){ pausedAt=elapsed(); playing=false; } else { t0=performance.now()-pausedAt; playing=true; } setPauseIcon(); };
$("nextBtn").onclick=function(){ go(idx+1); };
$("prevBtn").onclick=function(){ go(idx-1); };
$("replay").onclick=function(){ go(0); $("nextBtn").focus(); };
$("closeStory").onclick=closeStory;
window.addEventListener("resize",function(){ if(!$("story").hidden) sizeCanvas(); });
document.addEventListener("keydown",function(e){
  if($("story").hidden||$("exportDlg").open) return;
  if(e.key==="Escape"){ closeStory(); }
  else if(e.key==="ArrowRight"){ go(idx+1); e.preventDefault(); }
  else if(e.key==="ArrowLeft"){ go(idx-1); e.preventDefault(); }
  else if(e.key===" "&&!SLIDES[idx].final&&e.target.tagName!=="BUTTON"){ $("pauseBtn").click(); e.preventDefault(); }
});
document.addEventListener("visibilitychange",function(){ if(document.hidden&&playing&&!$("story").hidden){ $("pauseBtn").click(); } });

/* =================== export =================== */
var thumbsDirty=true, wasPlaying=false;
function slideFile(i){ return String(i+1).padStart(2,"0")+"-"+SLIDES[i].name+".png"; }
function renderPNG(i){
  return new Promise(function(res,rej){
    var c=document.createElement("canvas"); c.width=W; c.height=H; var x=c.getContext("2d");
    drawSlide(x,SLIDES[i],99); c.toBlob(function(b){ b?res(b):rej(new Error("render")); },"image/png");
  });
}
function saveFile(name,blob,statusEl){
  return downloadsP.then(function(dl){
    if(dl) return dl.save({filename:name,data:blob}).then(function(){ statusEl.textContent="Saved "+name+"."; return true; }).catch(function(e){
      var code=e&&e.code;
      statusEl.textContent = code==="declined"?"Save cancelled.":code==="rate_limited"?"Another save is waiting for your answer. Finish that one first.":
        code==="host_unavailable"?"This app can’t save files. Open the page in a browser or on a computer to save it.":"Saving isn’t available here. Open the page in a browser to save files.";
      return false; });
    var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href); a.remove();},4000);
    statusEl.textContent="Saved "+name+"."; return true;
  });
}
function openExport(){
  wasPlaying=false;
  if(!$("story").hidden&&playing){ $("pauseBtn").click(); wasPlaying=true; }
  $("exportDlg").showModal();
  if(!(rec&&rec.state==="recording")) fontsReady().then(function(){ var x=$("recCanvas").getContext("2d"); x.setTransform(1,0,0,1,0,0); drawSlide(x,SLIDES[0],99); });
  if(thumbsDirty) buildThumbs();
}
function buildThumbs(){
  thumbsDirty=false; var box=$("thumbs"); box.innerHTML=""; $("zipStatus").textContent="";
  fontsReady().then(function(){
    SLIDES.forEach(function(sl,i){
      var c=document.createElement("canvas"); c.width=270; c.height=480; var x=c.getContext("2d"); x.scale(270/W,480/H); drawSlide(x,sl,99);
      var d=document.createElement("div"); d.className="thumb";
      var img=document.createElement("img"); img.src=c.toDataURL("image/png"); img.alt="Slide "+(i+1)+": "+slideAlt(sl);
      var b=document.createElement("button"); b.type="button"; b.className="btn small"; b.textContent="Save slide "+(i+1);
      b.onclick=function(){ $("zipStatus").textContent="Preparing slide "+(i+1)+"…"; renderPNG(i).then(function(bl){ return saveFile("hltb-wrapped-"+CUR+"-"+slideFile(i),bl,$("zipStatus")); }); };
      d.appendChild(img); d.appendChild(b); box.appendChild(d);
    });
  });
}
$("zipBtn").onclick=function(){
  var st=$("zipStatus"), btn=this;
  if(typeof JSZip==="undefined"){ st.textContent="The zip tool didn’t load. Save slides one by one below instead."; return; }
  btn.disabled=true; st.textContent="Rendering slides…";
  fontsReady().then(function(){
    var zip=new JSZip(), chain=Promise.resolve();
    SLIDES.forEach(function(_,i){ chain=chain.then(function(){ st.textContent="Rendering slide "+(i+1)+" of "+SLIDES.length+"…"; return renderPNG(i).then(function(b){ zip.file(slideFile(i),b); }); }); });
    return chain.then(function(){ st.textContent="Zipping…"; return zip.generateAsync({type:"blob"}); })
      .then(function(blob){ return saveFile("hltb-wrapped-"+CUR+"-slides.zip",blob,st); });
  }).catch(function(){ st.textContent="Something went wrong building the zip. Try saving slides one by one."; }).then(function(){ btn.disabled=false; });
};

// video
var VDUR=4200, VLAST=5200, rec=null, recBlob=null, recExt="webm", recCancelled=false;
function pickMime(){
  if(typeof MediaRecorder==="undefined") return null;
  var c=[["video/mp4;codecs=avc1.42E01E","mp4"],["video/mp4;codecs=avc1","mp4"],["video/mp4","mp4"],["video/webm;codecs=vp9","webm"],["video/webm;codecs=vp8","webm"],["video/webm","webm"]];
  for(var i=0;i<c.length;i++) if(MediaRecorder.isTypeSupported(c[i][0])) return c[i];
  return null;
}
(function(){ var rc=$("recCanvas"); if(!pickMime()||!rc.captureStream){ $("recBtn").disabled=true; $("recStatus").textContent="This browser can’t record video. Try Chrome, Edge or Safari, or save the slides as images."; } })();
$("recBtn").onclick=function(){
  var mime=pickMime(), rc=$("recCanvas"); if(!mime||!rc.captureStream) return;
  recBlob=null; recCancelled=false; recExt=mime[1];
  $("recBtn").hidden=true; $("recSave").hidden=true; $("recCancel").hidden=false;
  var st=$("recStatus"), prog=$("recProg"), x=rc.getContext("2d");
  var total=VDUR*(SLIDES.length-1)+VLAST;
  fontsReady().then(function(){
    var stream=rc.captureStream(30), chunks=[];
    try{ rec=new MediaRecorder(stream,{mimeType:mime[0],videoBitsPerSecond:10000000}); }catch(e){ rec=new MediaRecorder(stream); recExt=(rec.mimeType||"").indexOf("mp4")>-1?"mp4":"webm"; }
    rec.ondataavailable=function(e){ if(e.data&&e.data.size) chunks.push(e.data); };
    rec.onstop=function(){
      stream.getTracks().forEach(function(t){t.stop();});
      $("recCancel").hidden=true; $("recBtn").hidden=false; $("recBtn").textContent="Record again";
      if(recCancelled||!chunks.length){ st.textContent="Recording stopped."; prog.style.width="0"; return; }
      recBlob=new Blob(chunks,{type:rec.mimeType||mime[0]}); prog.style.width="100%";
      $("recSave").hidden=false; st.textContent="Your video is ready ("+(recBlob.size/1048576).toFixed(1)+" MB, ."+recExt+").";
      saveFile("hltb-wrapped-"+CUR+"."+recExt,recBlob,st);
    };
    var start=performance.now(), hiddenWarned=false;
    function frame(){
      if(!rec||rec.state!=="recording") return;
      var el=performance.now()-start;
      if(el>=total){ x.setTransform(1,0,0,1,0,0); drawSlide(x,SLIDES[SLIDES.length-1],99); setTimeout(function(){ if(rec.state==="recording") rec.stop(); },120); return; }
      var i=Math.min(SLIDES.length-1,Math.floor(el/VDUR)), lt=(el-i*VDUR)/1000;
      x.setTransform(1,0,0,1,0,0); drawSlide(x,SLIDES[i],lt);
      prog.style.width=(el/total*100)+"%";
      st.textContent="Recording slide "+(i+1)+" of "+SLIDES.length+" · "+Math.ceil((total-el)/1000)+" s left. Keep this tab in front.";
      requestAnimationFrame(frame);
    }
    x.setTransform(1,0,0,1,0,0); drawSlide(x,SLIDES[0],0);
    rec.start(500); start=performance.now(); requestAnimationFrame(frame);
  });
};
$("recCancel").onclick=function(){ recCancelled=true; if(rec&&rec.state==="recording") rec.stop(); };
$("recSave").onclick=function(){ if(recBlob) saveFile("hltb-wrapped-"+CUR+"."+recExt,recBlob,$("recStatus")); };
$("closeExp").onclick=function(){ $("exportDlg").close(); };
$("exportDlg").addEventListener("close",function(){ if(rec&&rec.state==="recording"){ recCancelled=true; rec.stop(); } if(wasPlaying&&!$("story").hidden&&!playing) $("pauseBtn").click(); });

/* =================== wiring =================== */
document.addEventListener("click",function(e){
  var a=e.target.closest("[data-act]"); if(!a) return;
  if(a.dataset.act==="story") openStory();
  else if(a.dataset.act==="export") openExport();
});
$("content").addEventListener("click",function(e){
  var b=e.target.closest("th button[data-sort]"); if(!b) return;
  var k=b.dataset.sort; if(sortKey===k) sortDir=-sortDir; else { sortKey=k; sortDir=(k==="title"||k==="platform")?1:(k==="end"?1:-1); }
  renderTable();
});
$("yearSel").onchange=function(){ setYear(+this.value); };
var drop=$("drop");
["dragenter","dragover"].forEach(function(ev){ drop.addEventListener(ev,function(e){ e.preventDefault(); drop.classList.add("over"); }); });
["dragleave","drop"].forEach(function(ev){ drop.addEventListener(ev,function(e){ e.preventDefault(); drop.classList.remove("over"); }); });
drop.addEventListener("drop",function(e){ var f=e.dataTransfer&&e.dataTransfer.files[0]; readFile(f,$("landErr")); });
$("fileIn").onchange=function(e){ readFile(e.target.files[0],$("landErr")); e.target.value=""; };
$("fileIn2").onchange=function(e){ var f=e.target.files[0]; e.target.value="";
  if(!f) return; var rd=new FileReader(); rd.onload=function(){ var err=loadText(String(rd.result),f.name,true); if(err){ $("fileInfo").textContent=err; } }; rd.readAsText(f); };
$("forget").onclick=function(){ try{ localStorage.removeItem(STORE_KEY); }catch(e){} GAMES=[]; $("report").hidden=true; $("landing").hidden=false; $("landErr").textContent=""; window.scrollTo(0,0); };

$("sampleBtn").onclick=function(){
  var err=$("landErr"); err.textContent="";
  fetch("example/HLTB_Games_example.csv").then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); })
    .then(function(t){ var e=loadText(t,"Sample data",false); if(e) err.textContent=e; })
    .catch(function(){ err.textContent="Couldn’t load the sample file. If you opened index.html straight from your computer, run it from a local web server instead (see the README)."; });
};

// boot
var saved=null; try{ saved=JSON.parse(localStorage.getItem(STORE_KEY)||"null"); }catch(e){ saved=null; }
if(saved&&saved.text&&!loadText(saved.text,saved.name,false)){} else { $("landing").hidden=false; }
})();
