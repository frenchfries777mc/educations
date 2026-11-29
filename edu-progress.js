/* Frenchfries777: Educations 진도 올리기. 로그인했고 Taloric 설정의 "내 활동으로 답하기"를 켠 사람만, 이 브라우저에 저장된
   최고 기록·단계 같은 숫자 몇 개를 본인 전용 표(ff_edu_progress)에 올려요. 그러면 Taloric 이 "내 기록 보고 다음에 뭐 해?"에 답할 수 있어요.
   - 올리는 것: 아래 표의 키에서 뽑은 숫자뿐이에요. 이름·방 토큰·퀴즈 내용·선생님 코드는 읽지도 올리지도 않아요.
   - 서버 함수(ff_edu_progress_set)가 켜 둔 사람인지 다시 확인하고, 꺼져 있으면 아무것도 저장하지 않아요. 로그인하지 않았으면 아무것도 안 해요.
   - ping.js 가 이 파일을 불러와요(앱마다 따로 고칠 일 없음). */
(function(root){
'use strict';
if(root.FFEduProgress) return;
var URL_='https://kebsbuvuutilitwlvxzv.supabase.co', KEY='sb_publishable_4Egu0zm3p6cxWGvP_-GlIw_mlCpO1Nf', SKEY='sb-kebsbuvuutilitwlvxzv-auth-token';
var APPS={balance:1,proverb:1,speedcode:1,planetsearch:1,timeline:1,make:1};
var OFFKEY='ffedu.off', LASTKEY='ffedu.last.';

function lsGet(k){ try{ return root.localStorage.getItem(k); }catch(e){ return null; } }
function lsSet(k,v){ try{ root.localStorage.setItem(k,v); }catch(e){} }
function jp(s){ try{ var v=JSON.parse(s); return v&&typeof v==='object'?v:null; }catch(e){ return null; } }
function num(x){ x=Number(x); return isFinite(x)&&x>=0?Math.min(Math.round(x),1e9):null; }
function key(k){ return String(k).replace(/[^A-Za-z0-9_.-]/g,'').slice(0,24); }
function put(o,k,v){ var n=num(v), kk=key(k); if(n!=null&&kk&&Object.keys(o).length<40) o[kk]=n; }

/* 이 주소가 어느 앱인지: /educations/<앱>/ (허용 목록에 있는 것만) */
function appOf(path){ var m=/\/educations\/([a-z0-9_-]+)\//i.exec(path||'')||/^\/([a-z0-9_-]+)\//i.exec(path||''); var a=m&&m[1].toLowerCase(); return a&&APPS[a]?a:null; }

/* 앱마다 "진도"로 볼 값만 뽑는다. get(키) 는 localStorage 읽기(시험하기 쉽게 넘겨 받는다). */
function collect(app,get,keys){
  var o={}, v, k;
  if(app==='balance'){ v=jp(get('balance.best')); if(v) Object.keys(v).slice(0,30).forEach(function(s){ put(o,'s'+s,v[s]); }); }
  else if(app==='proverb'){ v=jp(get('proverb.best')); if(v) Object.keys(v).slice(0,30).forEach(function(s){ if(s!=='m2') put(o,'s'+s,v[s]); }); }
  else if(app==='speedcode'){ put(o,'soloLv',get('speedcode.soloLv')); }
  else if(app==='planetsearch'){ v=jp(get('planet-search-v2')); if(v){ put(o,'best',v.best); put(o,'runs',v.runs); } }
  else if(app==='timeline'){ v=jp(get('timeline.v1')); if(v&&v.best&&typeof v.best==='object') Object.keys(v.best).slice(0,20).forEach(function(d){ put(o,'best.'+d,v.best[d]); }); }
  else if(app==='make'){
    var n=0, mx=0, sum=0;
    (keys||[]).forEach(function(kk){ if(kk.indexOf('ffq.best.')===0){ var b=num(get(kk)); if(b){ n++; sum+=b; if(b>mx) mx=b; } } });
    if(n){ put(o,'quizzes',n); put(o,'bestMax',mx); put(o,'bestSum',sum); }
  }
  return o;
}

function okTok(raw){ var s=jp(raw); return s&&s.access_token&&(!s.expires_at||s.expires_at*1000>Date.now()+5000)?s.access_token:null; }
function token(){
  var t=okTok(lsGet(SKEY)); if(t) return Promise.resolve(t);
  var c=root.FFAuthClient||root.sb; if(!c||!c.auth||!c.auth.getSession) return Promise.resolve(null);
  try{ return Promise.resolve(c.auth.getSession()).then(function(r){ return r&&r.data&&r.data.session&&r.data.session.access_token||null; },function(){ return null; }); }catch(e){ return Promise.resolve(null); }
}

var busy=false;
function push(keepalive){
  var app=appOf(root.location&&root.location.pathname); if(!app||busy||!root.fetch) return Promise.resolve(false);
  var off=Number(lsGet(OFFKEY)||0); if(off>Date.now()) return Promise.resolve(false);   // 꺼져 있거나 서버가 아직 준비 안 됨: 한동안 묻지 않는다
  var keys=[]; try{ for(var i=0;i<root.localStorage.length;i++) keys.push(root.localStorage.key(i)); }catch(e){}
  var data=collect(app,lsGet,keys), json=JSON.stringify(data);
  if(json==='{}'||lsGet(LASTKEY+app)===json) return Promise.resolve(false);   // 올릴 것이 없거나 바뀐 게 없다
  busy=true;
  return token().then(function(t){
    if(!t){ busy=false; return false; }   // 로그인하지 않았다
    return root.fetch(URL_+'/rest/v1/rpc/ff_edu_progress_set',{method:'POST',keepalive:!!keepalive,headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({p_app:app,p_data:data})})
      .then(function(r){
        busy=false;
        if(r.status===404){ lsSet(OFFKEY,String(Date.now()+3600000)); return false; }   // 서버 함수가 아직 없다: 1시간 쉼
        if(!r.ok) return false;
        return r.json().then(function(ok){
          if(ok===true){ lsSet(LASTKEY+app,json); return true; }
          lsSet(OFFKEY,String(Date.now()+600000)); return false;   // 켜지 않은 사람: 10분 쉼
        },function(){ return false; });
      },function(){ busy=false; return false; });
  });
}

root.FFEduProgress={collect:collect,appOf:appOf,push:push};
if(root.document&&root.addEventListener&&appOf(root.location&&root.location.pathname)){
  if(/[?&]dedicated=1(&|$)/.test(root.location.search||'')||(root.navigator&&root.navigator.webdriver)) return;
  setTimeout(function(){ push(false); },5000);
  setInterval(function(){ if(root.document.visibilityState==='visible') push(false); },60000);
  root.addEventListener('pagehide',function(){ push(true); });
}
})(typeof window!=='undefined'?window:globalThis);
