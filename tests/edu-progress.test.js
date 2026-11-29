'use strict';
// 실행: node tests/edu-progress.test.js   (진도 올리기: 어떤 값을 뽑는지, 로그인·켜짐 확인, 쉬는 규칙. 서버는 가짜)
const assert = require('assert');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] };
globalThis.location = { pathname: '/educations/balance/index.html', search: '' };
let calls = [], reply = { status: 200, body: true };
globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify(reply.body), { status: reply.status }); };
require('../edu-progress.js'); const E = globalThis.FFEduProgress;
const get = (k) => (k in store ? store[k] : null);

(async () => {
  ok(E.appOf('/educations/balance/') === 'balance' && E.appOf('/balance/index.html') === 'balance' && E.appOf('/educations/make/') === 'make', '앱 이름');
  ok(E.appOf('/educations/') === null && E.appOf('/educations/gravity/') === null && E.appOf('/games/stickseum/') === null && E.appOf('/educations/munjang/') === null, '진도 없는 앱은 제외');

  store['balance.best'] = JSON.stringify({ 1: 80, 2: 120, 'x y': 5, 3: -4, 4: 'abc' });
  store['balance.name'] = '홍길동'; store['balance.token'] = 'ROOMTOKEN';
  let o = E.collect('balance', get, Object.keys(store));
  ok(JSON.stringify(o) === JSON.stringify({ s1: 80, s2: 120, sxy: 5 }), '밸런스 최고 기록만, 이름·토큰 제외: ' + JSON.stringify(o));
  store['proverb.best'] = JSON.stringify({ 7: 9, m2: 1 }); ok(JSON.stringify(E.collect('proverb', get, [])) === '{"s7":9}', '속담');
  store['speedcode.soloLv'] = '5'; ok(E.collect('speedcode', get, [])['soloLv'] === 5, '스피드코드');
  store['planet-search-v2'] = JSON.stringify({ best: 300, runs: 4, secret: 'x' }); ok(JSON.stringify(E.collect('planetsearch', get, [])) === '{"best":300,"runs":4}', '행성 탐사');
  store['timeline.v1'] = JSON.stringify({ best: { easy: 700, 'hard!': 90 }, name: 'x' }); ok(JSON.stringify(E.collect('timeline', get, [])) === '{"best.easy":700,"best.hard":90}', '타임라인');
  store['ffq.best.abc'] = '500'; store['ffq.best.def'] = '900'; store['ffq.quizzes'] = '[{"id":"abc","q":"정답은?"}]';
  o = E.collect('make', get, Object.keys(store)); ok(JSON.stringify(o) === '{"quizzes":2,"bestMax":900,"bestSum":1400}', '퀴즈는 개수·최고·합만(퀴즈 내용 제외): ' + JSON.stringify(o));
  ok(E.collect('balance', () => '{bad json', []) && Object.keys(E.collect('balance', () => '{bad json', [])).length === 0, '깨진 값은 빈 결과');
  ok(Object.keys(E.collect('balance', () => JSON.stringify(Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i, i]))), [])).length <= 30, '키 개수 상한');

  // 로그인 없으면 아무것도 안 부른다
  ok((await E.push(false)) === false && calls.length === 0, '로그인 안 했으면 안 올림');
  // 로그인 + 켜짐: 올린다
  store['sb-kebsbuvuutilitwlvxzv-auth-token'] = JSON.stringify({ access_token: 'tok123', expires_at: Math.floor(Date.now() / 1000) + 3600 });
  ok((await E.push(true)) === true && calls.length === 1, '올림');
  const c = calls[0], body = JSON.parse(c.init.body);
  ok(/rpc\/ff_edu_progress_set$/.test(c.url) && c.init.headers.Authorization === 'Bearer tok123' && c.init.keepalive === true && body.p_app === 'balance' && body.p_data.s2 === 120, '호출 모양');
  ok(!JSON.stringify(body).includes('홍길동') && !JSON.stringify(body).includes('ROOMTOKEN'), '이름·토큰은 안 나감');
  ok((await E.push(false)) === false && calls.length === 1, '같은 값이면 다시 안 올림');
  store['balance.best'] = JSON.stringify({ 1: 90 }); reply = { status: 200, body: false };
  ok((await E.push(false)) === false && calls.length === 2, '켜지 않은 사람: 서버가 false');
  store['balance.best'] = JSON.stringify({ 1: 95 });
  ok((await E.push(false)) === false && calls.length === 2, '10분 쉰다(다시 묻지 않음)');
  store['ffedu.off'] = '0'; reply = { status: 404, body: {} }; store['balance.best'] = JSON.stringify({ 1: 99 });
  ok((await E.push(false)) === false && calls.length === 3 && Number(store['ffedu.off']) > Date.now(), '서버 함수가 없으면 1시간 쉼');
  // 만료된 토큰
  store['ffedu.off'] = '0'; store['sb-kebsbuvuutilitwlvxzv-auth-token'] = JSON.stringify({ access_token: 'old', expires_at: 1 }); store['balance.best'] = JSON.stringify({ 1: 100 });
  ok((await E.push(false)) === false && calls.length === 3, '만료된 로그인으로는 안 올림');
  console.log('edu-progress.test.js: ' + n + ' checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
