/* Frenchfries777: Educations 접속 신호. 신호는 공용 ff-presence.js 가 보내요 (로그인한 사람은 'educations' 사이트로, 손님은 손님으로 허브 "지금 접속 중"에 따로 잡혀요). */
(function(){
'use strict';
try{ if(!window.FFPresence){ var ps=document.createElement('script'); ps.src='https://frenchfries777.com/games/ff-presence.js?v=20261126b'; ps.async=true; (document.head||document.documentElement).appendChild(ps); } }catch(e){}
/* 진도 올리기(edu-progress.js): 진도가 있는 앱 화면에서만 불러와요 */
try{ if(!window.FFEduProgress&&/\/(balance|proverb|speedcode|planetsearch|timeline|make)\//i.test(location.pathname)){ var cs=document.currentScript, pe=document.createElement('script'); pe.src=(cs&&cs.src?cs.src.replace(/ping\.js[^\/]*$/,''):'../')+'edu-progress.js'; pe.async=true; (document.head||document.documentElement).appendChild(pe); } }catch(e){}
})();
