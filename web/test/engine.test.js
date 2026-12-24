// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Noel Chan
/* Regression tests for the calculator engine and the Solve tab's maths.
   Run from web/ after `npm ci`:  node test/engine.test.js
   Uses only Node's built-in modules plus the nerdamer package the app already bundles. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const WEB = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(WEB, 'src', 'index.html'), 'utf8');
const engine = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];

/* one context holding nerdamer, the engine and the non-UI half of solve.js, as in the app */
const ctx = { console, window: {}, setTimeout, require: undefined, module: undefined };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WEB, 'node_modules', 'nerdamer', 'all.min.js'), 'utf8'), ctx);
vm.runInContext(engine.replace("if(typeof module!=='undefined') module.exports=", 'globalThis.__E='), ctx);
vm.runInContext(fs.readFileSync(path.join(WEB, 'src', 'solve.js'), 'utf8').replace("if(typeof module!=='undefined') module.exports=", 'globalThis.__S='), ctx);
const R = s => vm.runInContext(s, ctx);
const E = ctx.__E, Sv = ctx.__S;
R('getNJ(); PV="x";');

let pass = 0, fail = 0;
function check(name, got, want) {
  const ok = typeof want === 'function' ? want(got) : JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass++; else { fail++; console.log('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + (typeof want === 'function' ? '' : '\n  want: ' + JSON.stringify(want))); }
}
const near = (want, tol = 1e-9) => got => typeof got === 'number' && Math.abs(got - want) <= tol * (1 + Math.abs(want));
const ev = x => { try { return E.evaluate(E.chars(x)); } catch (e) { return 'ERR:' + (e.kind || e.message); } };
const text = r => r.map(n => n.t === 'c' ? n.v : n.t === 'frac' ? '(' + text(n.a) + ')/(' + text(n.b) + ')' : n.t === 'sqrt' ? '√(' + text(n.a) + ')' : n.t === 'pow' ? '^(' + text(n.a) + ')' : '[' + n.t + ']').join('');
const shown = q => { const v = ev(q); return typeof v === 'string' ? v : text(E.valueRow(v, { exact: true, src: q })); };
function mode(o) { Object.assign(E.S, { ang: 'deg', cplx: false, fmt: 'norm' }, o); }

/* ---- results the deep test pass confirmed; keep them working ---- */
mode({});
check('nCr(50,25)', ev('nCr(50,25)'), 126410606437752);
check('nPr(10,3)', ev('nPr(10,3)'), 720);
check('0.5!', ev('0.5!'), near(Math.sqrt(Math.PI) / 2, 1e-12));
check('sin 45° exact', shown('sin(45)'), '(√(2))/(2)');
check('DMS rollover', text(E.dmsRow(1.9999999)), '2°0′0″');
check('DMS negative', text(E.dmsRow(-1.505)), '−1°30′18″');
check('integral of sin', E.integrateAny(Math.sin, 0, Math.PI), near(2));
check('lim sin(x)/x (rad)', (mode({ ang: 'rad' }), ev('lim(sin(x)/x,0)')), 1);
check('lim 1/x does not exist', ev('lim(1/x,0)'), 'ERR:math');
check('lim |x|/x does not exist', ev('lim(abs(x)/x,0)'), 'ERR:math');
check('lim 1/x² = ∞', ev('lim(1/x^2,0)'), Infinity);
check('lim sin(1/x) does not exist', ev('lim(sin(1/x),0)'), 'ERR:math');

/* ---- fixed in this round ---- */
// limits that approach slowly, like √h
mode({ ang: 'rad' });
check('lim √x at 0', ev('lim(sqrt(x),0)'), 0);
check('lim √x + 1 at 0', ev('lim(sqrt(x)+1,0)'), 1);
check('lim x^0.25 at 0', ev('lim(x^0.25,0)'), 0);
check('lim x·ln x at 0', ev('lim(x*ln(x),0)'), 0);
// complex rounding noise and π multiples
mode({ ang: 'rad', cplx: true });
check('e^(iπ)+1 = 0', ev('e^(iπ)+1'), 0);
check('e^(iπ/2) = i', ev('e^(iπ/2)'), { re: 0, im: 1 });
check('ln(−1) shows πi', shown('ln(-1)'), 'πi');
check('ln(i) shows π/2 i', shown('ln(i)'), '(π)/(2)i');
check('sinh(iπ) = 0', ev('sinh(iπ)'), 0);
check('(3+4i)/(1−2i)', ev('(3+4i)/(1-2i)'), v => v && Math.abs(v.re + 1) < 1e-12 && Math.abs(v.im - 2) < 1e-12);
// a matrix power of 2³¹ used to loop forever
mode({});
check('[[1,1],[0,1]]^(2^31)', ev('mat(2,2,1,1,0,1)^(2^31)'), { m: [[1, 2147483648], [0, 1]] });
check('identity^(2^40)', ev('mat(2,2,1,0,0,1)^(2^40)'), { m: [[1, 0], [0, 1]] });
check('matrix ^ −3', ev('mat(2,2,2,1,1,1)^(-3)'), { m: [[5, -8], [-8, 13]] });
check('overflowing matrix power is a Math error', ev('mat(2,2,2,0,0,2)^(2^31)'), 'ERR:math');
// equations true for every x used to list 12 made-up roots
check('x = x', shown('x=x'), 'true for every x');
check('2(x+1) = 2x+2', shown('2(x+1)=2x+2'), 'true for every x');
check('sin²x + cos²x = 1', shown('sin(x)^2+cos(x)^2=1'), 'true for every x');
check('2x+4 = 2x+5 has no solution', shown('2x+4=2x+5'), 'no real solution found');
check('x² = 4 still solved', ev('x^2=4').sol.length, 2);

/* ---- second round: hangs, overflow, display ---- */
mode({});
{ const t0 = Date.now(); check('nCr(10^12,10^11) overflows quickly', ev('nCr(10^12,10^11)'), 'ERR:math'); check('…in under a second', Date.now() - t0, ms => ms < 1000); }
{ const t0 = Date.now(); check('nPr(10^15,10^14) overflows quickly', ev('nPr(10^15,10^14)'), 'ERR:math'); check('…in under a second', Date.now() - t0, ms => ms < 1000); }
check('sum of a million terms still works', ev('sum(x,1,10^6)'), 500000500000);
{ const t0 = Date.now(); check('a billion-term nested sum stops with "too slow"', ev('sum(sum(x,1,1000),1,10^6)'), 'ERR:slow'); check('…after the time budget, not forever', Date.now() - t0, ms => ms < 6000); }
check('equation with a huge sum stops with "too slow"', ev('sum(x,1,10^6)=x'), 'ERR:slow');
check('after a slow one, normal sums work again', ev('sum(x,1,10)'), 55);
mode({ fmt: 'fix', digits: 2 });
check('FIX 2 of −0.0001 has no minus sign', text(E.decRow(-0.0001)), '0.00');
check('FIX 2 of −1.234', text(E.decRow(-1.234)), '−1.23');
mode({});

/* ---- Solve tab (non-UI parts of solve.js) ---- */
const steps = src => R('(()=>{ const s=[]; D(parseCAS(' + JSON.stringify(src) + '),"x",s); return s.map(o=>o.label); })()');
check('√(x−10) steps go outside-in', steps('sqrt(x-10)')[0], l => /Derivative of √/.test(l));
check('cube-root derivative has worked steps', steps('nroot(3,x)').length, n => n >= 1);
const stepsMatch = src => R('(()=>{ const s=[]; const m=D(parseCAS(' + JSON.stringify(src) + '),"x",s); return sameFn(m,parseCAS(NJ("diff(' + src + ',x)").toString()),"x"); })()');
for (const f of ['sqrt(x-10)', 'nroot(3,x^2+1)', 'x^2*sin(x)', '(x+1)/(x-1)', 'x^x', 'e^(2*x)*cos(3*x)', 'log10(x)', '1/(x^2+1)'])
  check('derivative steps verified: ' + f, stepsMatch(f), true);
check('cube root shown as a root, not nroot(…)', R('P(parseCAS("nroot(3,x)"))[0].t'), 'root');
check('cube root evaluates', R('evalAst(parseCAS("nroot(3,x)"),{x:-8})'), -2);
check('∫₀⁸ ∛x dx = 12', R('integrateAny(x=>evalAst(parseCAS("nroot(3,x)"),{x}),0,8)'), near(12));
check('∫ log₁₀ x dx has a closed form', R('NJ("integrate("+forInt("log10(x)")+",x)").toString()'), s => !/integrate/.test(s));
check('log10 rewrite keeps nesting', R('forInt("log10(log10(x)+1)")'), '(log((log(x)/log(10))+1)/log(10))');
check('sector over 360° rejected', (() => { try { Sv.GEO.sector.run({ r: 1, t: 400 }); return 'ok'; } catch (e) { return e.message; } })(), m => /360/.test(m));
check('full-circle sector allowed', Sv.GEO.sector.run({ r: 1, t: 360 }).out[0][1], near(2 * Math.PI));
// matrix fractions are exact BigInt: 6-decimal 3 × 3 determinants used to come out wrong past 2⁵³
check('exact 3×3 determinant of 6-decimal entries', R('(()=>{ const d=fdet([["0.123457","0.234561","0.345671"],["0.456781","0.567891","0.678912"],["0.789123","0.891234","0.912345"]].map(r=>r.map(parseCell))); return String(d.n)+"/"+String(d.d); })()'), '2992736694761181/1000000000000000000');
check('long fractions shown as decimals', R('fstr(fr(2992736694761181n,1000000000000000000n))'), '≈0.002992736695');
check('det of [[1/2,1/3],[1/4,1/5]]', R('fstr(fdet([["1/2","1/3"],["1/4","1/5"]].map(r=>r.map(parseCell))))'), '1/60');
check('matrix cells: −2.5, .5, 7., −3/4', R('["-2.5",".5","7.","−3/4"].map(x=>fstr(parseCell(x)))'), ['−5/2', '1/2', '7', '−3/4']);
check('matrix cells rejected: 3/0, abc, ., -', R('["3/0","abc",".","-"].map(parseCell)'), [null, null, null, null]);
check('row reduction still exact', R('rref([["2","1","-1","8"],["-3","-1","2","-11"],["-2","1","2","-3"]].map(r=>r.map(parseCell)),[]).M.map(r=>r.map(fstr))'), [['1', '0', '0', '2'], ['0', '1', '0', '3'], ['0', '0', '1', '−1']]);
check('isosceles triangle labels', Sv.GEO.iso.run({ a: 5, b: 6 }).triNames, ['a', 'a', 'b']);

// geometry accuracy and messages (Dec 2026 debug pass)
const geoErr = (id, v) => { try { Sv.GEO[id].run(v); return 'ok'; } catch (e) { return e.message; } };
const outOf = (r, name) => r.out.find(x => x[0] === name)[1];
check('thin triangle keeps its tiny angle (half-angle formula)', Sv.GEO.tri.run({ a: 1e-6, b: 1e6, c: 1e6 }).out[3][1], near(2 * Math.asin(5e-13) * 180 / Math.PI, 1e-9));
check('triAngle agrees with the cosine rule for 3-4-5', Sv.triAngle(5, 3, 4), near(90));
check('two sides and a tiny included angle', Sv.GEO.tri.run({ a: 1, b: 1, C: 1e-6 }).out[2][1], near(2 * Math.sin(1e-6 * Math.PI / 360), 1e-9));
check('segment area for a tiny angle (no cancellation)', outOf(Sv.GEO.sector.run({ r: 1, t: 1e-6 }), 'Segment area'), near(Math.pow(1e-6 * Math.PI / 180, 3) / 12, 1e-9));
check('very wide isosceles keeps its base angles', outOf(Sv.GEO.iso.run({ b: 10, h: 1e-9 }), 'Base angles'), near(Math.atan(2e-10) * 180 / Math.PI, 1e-9));
check('isosceles base too long: message gives the numbers', geoErr('iso', { a: 1, b: 5 }), m => /1 \+ 1 = 2/.test(m) && /less than 2/.test(m));
check('Pythagoras message names the leg that was entered', geoErr('pyth', { b: 5, c: 3 }), m => /leg b \(5\)/.test(m));
check('triangle sides message gives the numbers', geoErr('tri', { a: 1, b: 2, c: 5 }), m => /1 \+ 2 = 3/.test(m));
check('geometry input: numbers and fractions', ['2.5', '−4', '3/4', '1e3', ' 7 ', '.5'].map(Sv.geoNum), [2.5, -4, 0.75, 1000, 7, 0.5]);
check('geometry input: junk refused, not half-read', ['3abc', '1,5', '3/4/5', '−', 'abc', ''].map(Sv.geoNum).map(Number.isNaN), [true, true, true, true, true, true]);

// fixes from the Gemini review (Dec 2026)
check('full-circle sector: chord is exactly 0', outOf(Sv.GEO.sector.run({ r: 5, t: 360 }), 'Chord length'), 0);
check('geometry input: mixed numbers and spaced fractions', ['1 1/2', '−1 1/2', '3 / 4', '11/2'].map(Sv.geoNum), [1.5, -1.5, 0.75, 5.5]);
check('geometry input: spaces never merge numbers', ['1 000', '2 3'].map(Sv.geoNum).map(Number.isNaN), [true, true]);
check('geometry input: dividing by zero is named', (() => { try { Sv.geoNum('3/0'); return 'ok'; } catch (e) { return e.message; } })(), m => /0 underneath/.test(m));
check('obtuse angle not between the sides: needs the longest side', geoErr('tri', { a: 4.5, b: 5, A: 120 }), m => /longer than b \(5\)/.test(m));
check('obtuse angle not between the sides: valid case still solves', Sv.GEO.tri.run({ a: 6, b: 5, A: 120 }).out[5][1], near(180 - 120 - Math.asin(5 * Math.sin(Math.PI * 2 / 3) / 6) * 180 / Math.PI));

// drawings: no NaN, no label outside the picture, no labels on top of each other (normal sizes)
function svgProblems(svg) {
  const vb = svg.match(/viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/), out = [];
  if (!vb || /NaN|Infinity|undefined/.test(svg)) return ['bad svg'];
  const [x0, y0, W, H] = vb.slice(1).map(Number), boxes = [], re = /<text x="([^"]+)" y="([^"]+)"(?: text-anchor="([^"]+)")?>([^<]*)<\/text>/g; let m;
  while ((m = re.exec(svg))) { const x = +m[1], y = +m[2], w = m[4].length * 6.4 + 2, a = m[3] === 'middle' ? x - w / 2 : m[3] === 'end' ? x - w : x;
    if (a < x0 || a + w > x0 + W || y - 10 < y0 || y + 3 > y0 + H) out.push('clipped: ' + m[4]); boxes.push([a, a + w, y - 9, y + 2, m[4]]); }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const p = boxes[i], q = boxes[j];
    if (p[0] < q[1] && p[1] > q[0] && p[2] < q[3] && p[3] > q[2]) out.push('overlap: ' + p[4] + ' / ' + q[4]); }
  return out;
}
const drawn = (id, v) => { const r = Sv.GEO[id].run(v); return r.tri ? Sv.triSvg(r.tri, r.triNames, r.triOpt) : Sv.FIG[id](r.fig); };
const normal = { pyth: [{ a: 3, b: 4 }], tri: [{ a: 3, b: 4, c: 5 }, { a: 8, b: 3, c: 6 }, { a: 1, b: 1, C: 120 }], iso: [{ a: 5, b: 6 }, { a: 6, b: 3 }, { b: 100, h: 2 }],
  circle: [{ r: 2 }, { r: 1.2345678e-50 }], sector: [10.123456, 60, 90, 180, 270, 330.123456, 360].map(t => ({ r: 5, t })), rect: [{ w: 4, h: 3 }, { w: 0.00012345, h: 100 }],
  poly: [{ n: 3, s: 2 }, { n: 6, s: 2 }, { n: 1e9, s: 1 }], sphere: [{ r: 3 }, { r: 1.2345678e-50 }], cyl: [{ r: 2, h: 5 }, { r: 0.00012345, h: 1e5 }],
  cone: [{ r: 3, h: 4 }, { r: 100, h: 1.2345678e-50 }], box: [{ l: 4, w: 3, h: 2 }, { l: 5, w: 1.2345678e-50, h: 1.2345678e-50 }, { l: 0.12345, w: 0.12345, h: 100 }] };
for (const [id, list] of Object.entries(normal)) for (const v of list) check('drawing ' + id + ' ' + JSON.stringify(v), svgProblems(drawn(id, v)), []);
// random sizes: never NaN or clipped (overlaps allowed in extreme shapes)
{ let bad = []; const L = () => Math.exp((Math.random() * 2 - 1) * 23);
  for (let n = 0; n < 3000; n++) { const t = 0.5 + Math.random() * 359, c = [['circle', { r: L() }], ['sector', { r: L(), t }], ['rect', { w: L(), h: L() }], ['poly', { n: 3 + Math.floor(Math.random() * 50), s: L() }],
      ['sphere', { r: L() }], ['cyl', { r: L(), h: L() }], ['cone', { r: L(), h: L() }], ['box', { l: L(), w: L(), h: L() }], ['pyth', { a: L(), b: L() }], ['iso', { a: 1, t: Math.min(t, 179) }]][n % 10];
    const p = svgProblems(drawn(c[0], c[1])).filter(x => !x.startsWith('overlap')); if (p.length) bad.push(c[0] + JSON.stringify(c[1]) + ' ' + p[0]); }
  check('3000 random drawings: no NaN, no clipped labels', bad.slice(0, 3), []); }

/* ---- faults found in review (Dec 2026); keep them fixed ---- */
mode({});
E.V.Ans = 1e-7;
check('Ans 1e-7 in Solve reads as a number', Sv.casStr([E.C('Ans'), E.C('+'), E.C('x')]), '(1*10^(-7))+x');
check('Ans 1e-7 parses', R('evalAst(parseCAS(casStr([C("Ans"),C("+"),C("x")])),{x:0})'), near(1e-7));
E.V.Ans = 0;
check('plainNum big', Sv.plainNum(-2.5e+21), '-2.5*10^(21)');
check('randint(10,1) in range', Array.from({ length: 200 }, () => ev('randint(10,1)')).every(v => Number.isInteger(v) && v >= 1 && v <= 10), true);
check('randint(10,1) reaches 1', Array.from({ length: 400 }, () => ev('randint(10,1)')).includes(1), true);
check('randint(1.5,2.5) is an error', ev('randint(1.5,2.5)'), 'ERR:math');
mode({ ang: 'rad', cplx: true });
check('sec(i) in complex mode', ev('sec(i)'), near(1 / Math.cosh(1)));
check('csc(i) in complex mode', ev('csc(i)').im, near(-1 / Math.sinh(1)));
check('cot(i) in complex mode', ev('cot(i)').im, near(-Math.cosh(1) / Math.sinh(1)));
check('exp(i)', ev('exp(i)').im, near(Math.sin(1)));
mode({});
check('exp(2)', ev('exp(2)'), near(Math.exp(2)));
check('re of a matrix is a type error', ev('re(mat(2,2,1,2,3,4))'), 'ERR:dim');
check('huge exact fraction as a decimal', R('fnum(fr(10n**305n,1n))'), 1e305);
check('tiny exact fraction as a decimal', R('fnum(fr(1n,10n**305n))'), 1e-305);
for (const f of ['asinh(x)', 'acosh(x)', 'atanh(x)', 'logb(2,x)', 'exp(x^2)']) check('worked steps for ' + f, stepsMatch(Sv.casStr(E.chars(f))), true);

// the algebra engine gets some derivatives wrong; derivCheck must catch them so the app shows the worked-steps result
for (const f of ['acos(2*x)*3', '3*sqrt(e*x)', 'log(x^x/2)']) {
  const eng = Sv.parseCAS(R('NJ("diff(' + f + ',x)").toString()')), mine = Sv.D(Sv.parseCAS(f), 'x', []);
  check('derivCheck catches the engine on ' + f, [Sv.derivCheck(Sv.parseCAS(f), eng, 'x'), Sv.derivCheck(Sv.parseCAS(f), mine, 'x')], ['bad', 'ok']);
}
check('derivCheck agrees with a correct engine answer', Sv.derivCheck(Sv.parseCAS('sin(x)*x^2'), Sv.parseCAS(R('NJ("diff(sin(x)*x^2,x)").toString()')), 'x'), 'ok');

// the engine's simplify can return a non-equal expression; agrees() must reject it but accept a correct one
check('agrees rejects a wrong simplification', Sv.agrees(Sv.parseCAS('((x+1)+(sqrt(x)-1/2))/(9*(1/2-(x-2)))'), Sv.parseCAS('(1/9)*(-5+2*x)^(-1)*(1+2*sqrt(x)+2*x)'), 'x'), false);
check('agrees accepts a correct one', Sv.agrees(Sv.parseCAS('(x+1)^2-(x-1)^2'), Sv.parseCAS('4*x'), 'x'), true);
check('agrees allows a domain change', Sv.agrees(Sv.parseCAS('sqrt(x)^2'), Sv.parseCAS('x'), 'x'), true);

// second review: huge or tiny exact fractions, narrow-domain derivatives
check('fnum (10^315+1)/10^10', R('fnum(fr(10n**315n+1n,10n**10n))'), near(1e305, 1e-12));
check('fnum 10^500/(3·10^499)', R('fnum(fr(10n**500n,3n*10n**499n))'), near(10 / 3, 1e-12));
check('fnum 1/3', R('fnum(fr(1n,3n))'), near(1 / 3, 1e-15));
check('fnum -7/2', R('fnum(fr(-7n,2n))'), -3.5);
check('frow 10^310 is shown in powers of ten', text(R('frow(fr(10n**310n,1n))')), '1×10^(310)');
check('frow −2·10^−400', text(R('frow(fr(-2n,10n**400n))')), '−2×10^(−400)');
check('fstr 10^310/3', R('fstr(fr(10n**310n,3n))'), '≈3.333333333×10^309');
check('decRow never shows Infinity×10^NaN', text(E.decRow(Infinity)), '∞');
{ const f = Sv.parseCAS('acos(5*x)*3'), eng = Sv.parseCAS(R('NJ("diff(acos(5*x)*3,x)").toString()'));
  check('derivCheck sees inside a narrow domain', [Sv.derivCheck(f, eng, 'x'), Sv.derivCheck(f, Sv.D(f, 'x', []), 'x')], ['bad', 'ok']); }

/* ---- after 1.2.0: integrals, slopes and equations that used to give confident wrong answers ---- */
mode({ ang: 'rad', cplx: false });
for (const bad of ['int(1/x,0,1)', 'int(1/x,−1,1)', 'int(1/x^2,−1,1)', 'int(1/x,1,∞)', 'int(sin(x),0,∞)', 'int(x,0,∞)', 'int(sin(x)/x,0,∞)', 'int(tan(x),0,π)']) check(bad + ' has no reliable value', ev(bad), 'ERR:conv');
check('∫√(5−x) to ∞ leaves the domain', ev('int(sqrt(5−x),0,∞)'), 'ERR:math');
for (const [s, w] of [['int(1/x^2,1,∞)', 1], ['int(x^2e^(−x),0,∞)', 2], ['int(e^x/(1+e^x)^2,−∞,∞)', 1], ['int(e^(−(x−3)^2),0,10000)', 1.772434273712], ['int(1/sqrt(x),0,1)', 2], ['int(ln(x),0,1)', -1], ['int(floor(x),0,10)', 45], ['int(cos(100x),0,1)', Math.sin(100) / 100], ['int(sin(x),0,2π)', 0], ['int(int(x,0,x),0,2)', 4 / 3]]) check(s, ev(s), near(w, 1e-8));
check('small integrals keep their accuracy', ev('int(6.6×10^(−34)sin(9x),0,1)') / 6.6e-34, near((1 - Math.cos(9)) / 9));
for (const [s, w] of [['diff(sin(x),1000000)', Math.cos(1e6)], ['diff(ln(x),0.0001)', 1e4], ['diff(1/x,0.001)', -1e6], ['diff(sqrt(x),0.0005)', 0.5 / Math.sqrt(0.0005)], ['diff(x^2,3)', 6], ['diff(cos(x),0)', 0], ['diff(5,2)', 0], ['diff(x abs(x),0)', 0], ['diff(x^3/7,1)', 3 / 7]]) check(s, ev(s), near(w, 1e-8));
for (const bad of ['diff(abs(x),0)', 'diff(1/x,0)', 'diff(floor(x),2)', 'diff(ln(x),−1)', 'diff(sqrt(x),0)']) check(bad + ' has no slope there', ev(bad), 'ERR:math');
check('lim e^x/x² at ∞', ev('lim(e^x/x^2,∞)'), Infinity);
const roots = w => got => got && Array.isArray(got.sol) && !got.sol.all && !got.sol.range && got.sol.length === w.length && got.sol.every((v, i) => Math.abs(v - w[i]) <= 1e-7 * Math.abs(w[i]));
for (const [s, w] of [['e^x=0', []], ['tanh(x)=1', []], ['e^(−x^2)=0', []], ['sqrt(x^2+1)=x', []], ['x^2+10^(−10)=0', []], ['x=1×10^(9)', [1e9]], ['0.0000001x=1', [1e7]], ['x=1×10^(−12)', [1e-12]], ['ln(x)=−30', [Math.exp(-30)]], ['log(x)=8', [1e8]], ['x^2−10^(6)x+1=0', [1.000000000001e-6, 999999.999999]], ['(x−3)^2=10^(−8)', [2.9999, 3.0001]], ['(x−1)^4=0', [1]], ['e^x=x+1', [0]], ['cosh(x)=1', [0]], ['x^10=0', [0]], ['x^3=x', [-1, 0, 1]]]) check(s, ev(s), roots(w));
check('1 − cos x = 0 finds 0 and 2π', ev('1−cos(x)=0').sol.filter(v => v >= 0 && v < 7).map(v => +v.toFixed(6)), [0, 6.283185]);
for (const s of ['abs(x)=x', 'floor(x)=2', 'max(x,1)=1']) check(s + ' holds over a range', shown(s), 'true for a range of x');
{ const anti = src => Sv.antiCheck(R('NJ(' + JSON.stringify('integrate(' + src + ',x)') + ').toString()'), x => Sv.evalAst(Sv.parseCAS(src), { x }), 'x').ok;
  check('wrong antiderivative of x·e^x·4/(x+1) is caught', anti('(x*exp(x))*(4/(x+1))'), false);
  check('right antiderivative of x·e^x is accepted', anti('x*exp(x)'), true); }

/* ---- a wide table of tricky integrals, equations and slopes: [input, expected]. 'math'/'conv' are errors, 'range' holds over a range ---- */
for (const [s, w] of [
  ["int(e^x,800,∞)", "conv|math"],
  ["int(x^200,1000,∞)", "conv|math"],
  ["int(e^(−x),−∞,−800)", "conv|math"],
  ["int(sqrt(1000−x),0,∞)", "math"],
  ["int(ln(500−x),0,∞)", "math"],
  ["int(sqrt(1×10^9−x),0,∞)", "math"],
  ["int(x^2e^(−x),0,∞)", "2"],
  ["int(x^100e^(−x),0,∞)", "9.332621544394415e157"],
  ["int(e^x/(1+e^x)^2,−∞,∞)", "1"],
  ["int(e^x/(e^(2x)+1),0,∞)", "0.785398163397"],
  ["int(x/(e^x−1),0,∞)", "1.6449340668482"],
  ["int(x^3/(e^x−1),0,∞)", "6.4939394022668"],
  ["int(1/cosh(x),−∞,∞)", "3.14159265359"],
  ["int(e^(−x^2),−∞,∞)", "1.77245385090552"],
  ["int(e^(−x^2),500,∞)", "0"],
  ["int(x^2e^(−x^2),−∞,∞)", "0.886226925452758"],
  ["int(1/x^2,1000,∞)", "0.001"],
  ["int(ln(x)/x^2,1,∞)", "1"],
  ["int(e^(−x),800,∞)", "0"],
  ["int(sinh(x)/cosh(x)^3,0,∞)", "0.5"],
  ["int(1/(x ln(x)^2),2,∞)", "conv"],
  ["int(cosh(x)e^(−2x),0,∞)", "0.6666666666667"],
  ["int(e^(−x)/sqrt(x),0,∞)", "1.77245385090552"],
  ["int(1/(1+x^2),0,∞)", "1.5707963267949"],
  ["int(e^(2x)/(1+e^x)^4,−∞,∞)", "0.16666666666667"],
  ["e^(x−1000)=0", "[]"],
  ["e^(−x−1000)=0", "[]"],
  ["tanh(x+50)=1", "[]"],
  ["e^(−(x−1)^2×10^4)=0", "[]"],
  ["(abs(x)−x)^2=0", "range"],
  ["max(x,0)^2=0", "range"],
  ["(abs(x)+x)^2=0", "range"],
  ["max(x,3)^2=9", "range"],
  ["abs(x)=x", "range"],
  ["x(x−10^(−10))=0", "[0,1e-10]"],
  ["x^2−10^(−10)x=0", "[0,1e-10]"],
  ["x(x−10^(−12))=0", "[0,1e-12]"],
  ["x=10^12", "[1000000000000]"],
  ["x=−10^12", "[-1000000000000]"],
  ["x^2=10^24", "[-1000000000000,1000000000000]"],
  ["x^200=0", "[0]"],
  ["(x−1)^200=0", "[1]"],
  ["(x−1000)^100=0", "[1000]"],
  ["x^2(x−1)^2=0", "[0,1]"],
  ["cosh(x)=1", "[0]"],
  ["e^x=x+1", "[0]"],
  ["sqrt(x^2+1)=x", "[]"],
  ["tanh(x)=1", "[]"],
  ["e^(−x)+1=1", "[]"],
  ["e^(−x^2)=0", "[]"],
  ["e^x=10^(−300)", "[-690.77552789821]"],
  ["floor(x)=0", "range"],
  ["floor(x)=2", "range"],
  ["x^3e^(−x)=0", "[0]"],
  ["x e^x=0", "[0]"],
  ["x^2e^(x)=0", "[0]"],
  ["diff(abs(x−10^10),10^10)", "math"],
  ["diff(abs(x−1000),1000)", "math"],
  ["diff(abs(x)+10000x,0)", "math"],
  ["diff(abs(x)+10^7x,0)", "math"],
  ["diff(x^2+10^12,1)", "2"],
  ["diff(x^2+10^9,1)", "2"],
  ["diff(abs(x−2)+x^2,2)", "math"],
  ["diff(max(x,0),0)", "math"],
  ["diff(x^2,10^10)", "20000000000"],
  ["diff(1/x,10^8)", "-1e-16"],
  ["diff(e^x,20)", "485165195.40979"],
  ["diff(x^3,1)", "3"],
  ["diff(floor(x),2)", "math"],
  ["diff(floor(x)+10^12,2)", "math"],
  ["diff(x abs(x),0)", "0"],
  ["diff(sqrt(abs(x)),0)", "math"],
  ["diff(abs(x)^1.5,0)", "0"],
  ["diff(ln(x),10^(−8))", "100000000"],
  ["(x−0.3)^6=0", "[0.3]"],
  ["(x−0.3)^12=0", "[0.3]"],
  ["sqrt(x−2)=0", "[2]"],
  ["atanh(32−x^2)=1", "[-5.58913283471,5.58913283471]"],
  ["ceil(tan(x))^4=−1", "[]"],
  ["tan(x)^2=−1", "[]"],
  ["1/sqrt(x−2)=0", "[]"],
  ["sqrt(x^2+1)−x=0", "[]"],
  ["tanh(x)−1=0", "[]"],
  ["abs(x)−x=0", "range"],
  ["floor(x)−2=0", "range"],
  ["1−cosh(x)=0", "[0]"],
  ["ln(x)=20", "[485165195.4097903]"],
  ["int(e^(−3x^2),5,∞)", "8.87041717697044e-35"]]) {
  const g = ev(s);
  check(s, g, /^(math|conv)/.test(w) ? () => w.split('|').some(k => g === 'ERR:' + k) : w === 'range' ? () => !!(g.sol && g.sol.range)
    : w[0] === '[' ? got => { const a = JSON.parse(w); return !!got.sol && !got.sol.all && !got.sol.range && got.sol.length === a.length && got.sol.every((v, i) => Math.abs(v - a[i]) <= 1e-6 * Math.abs(a[i])); }
    : () => typeof g === 'number' && Math.abs(g - w) <= 1e-6 * Math.max(Math.abs(w), +w ? 0 : 1e-9));
}
check('narrow-domain antiderivative is really checked', Sv.antiCheck('acos(5*x)*x', x => Math.acos(5 * x), 'x').ok, false);

/* ---- after 1.3.0: faults found in review (24 Dec 2026) ---- */
mode({ ang: 'rad' });
const mix = w => [{ t: 'mix', w: E.chars(w), a: E.chars('1'), b: E.chars('2') }];
check('minus typed inside a mixed number', E.evaluate(mix('−1')), -1.5);
check('plain mixed number', E.evaluate(mix('1')), 1.5);
check('3 then −1½ subtracts', E.evaluate([...E.chars('3'), ...mix('−1')]), 1.5);
for (const q of ['ln(e^x)=x', 'log(10^x)=x', 'ln(e^(2x))=2x', 'ln(e^(−x))=−x', 'x=x']) check(q + ' holds everywhere', ev(q), g => !!g.sol.all);
for (const q of ['ln(e^x)=x+0.001', 'ln(e^x)=2x', 'e^x=0', 'ln(e^x)=x+e^(−x)']) check(q + ' is not an identity', ev(q), g => !g.sol.all);
check('floor(x) = x', ev('floor(x)=x').sol.filter(x => Math.abs(x) < 5), [-4, -3, -2, -1, 0, 1, 2, 3, 4]);
check('round(x) = x + ½', ev('round(x)=x+0.5').sol.filter(x => Math.abs(x) < 3), [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]);
check('x mod 2 = 0', ev('x mod 2=0').sol.filter(x => Math.abs(x) < 5), [-4, -2, 0, 2, 4]);
/* these said "true for a range of x" up to 1.3.0: every tiny x rounds away beside the 70 */
for (const [q, w] of [['x+70=70', [0]], ['3x+95=95', [0]], ['sqrt(x+4900)=70', [0]], ['(x+3)^2=9', [-6, 0]], ['(x−5)^2+x=25', [0, 9]], ['sqrt(4x+1)=1+x', [0, 2]], ['sqrt(100+x)+sqrt(25−x)=15', [-75, 0]],
  ['x^2+x+100000=100000', [-1, 0]], ['x^3+8=8', [0]], ['x^2.5+70=70', [0]], ['x×sqrt(x)+70=70', [0]], ['ln(1+x)+70=70', [0]], ['x+70000=70000', [0]], ['x+0.001=0.001', [0]]])
  check(q, ev(q).sol, g => !g.range && !g.all && g.length === w.length && g.every((v, i) => Math.abs(v - w[i]) < 1e-9));
for (const q of ['abs(x)=x', '(abs(x)−x)^2=0', 'sqrt(x^2)=x', 'floor(x)=0', 'sign(x)=1']) check(q + ' holds over a range', ev(q).sol.range, true);
check('log base 0', ev('logb(0,5)'), 'ERR:math');
check('log base 2', ev('logb(2,8)'), near(3, 1e-14));
check('lcm of large numbers', ev('lcm(10^160,10^160)'), 1e160);
check('lcm(4,6)', ev('lcm(4,6)'), 12);
check('inverse of a tiny matrix', R('minv({m:[[1e-15,0],[0,2e-15]]})').m, g => near(1e15)(g[0][0]) && near(5e14)(g[1][1]) && g[0][1] === 0);
check('inverse with mixed sizes', R('minv({m:[[1,1e-15],[1,2e-15]]})').m, g => near(2)(g[0][0]) && near(-1)(g[0][1]) && near(1e15)(g[1][1]));
for (const M of ['[[1,2],[2,4]]', '[[0.1,0.2],[0.3,0.6]]', '[[1e20,2e20],[3e20,6e20]]', '[[1,2,3],[4,5,6],[7,8,9]]', '[[0,0],[0,0]]'])
  check('no inverse: ' + M, (() => { try { return R('minv({m:' + M + '})'); } catch (e) { return e.kind; } })(), 'math');
mode({ ang: 'rad', cplx: true });
check('dividing huge complex numbers', ev('(10^200+10^200×i)/(10^200+10^200×i)'), 1);
check('1 ÷ a huge complex number', ev('1/(10^200+10^200×i)'), g => near(5e-201, 1e-9)(g.re) && g.re > 4e-201 && g.im < -4e-201);
check('(3+4i)/(1+2i)', ev('(3+4i)/(1+2i)'), g => near(2.2)(g.re) && near(-0.4)(g.im));
mode({});
check('sec 45° exact', shown('sec(45)'), '√(2)');
check('csc 60° exact', shown('csc(60)'), '(2√(3))/(3)');
check('cot 30° exact', shown('cot(30)'), '√(3)');
mode({ fmt: 'eng', digits: 4 });
check('ENG of a subnormal number', text(E.decRow(1e-323)), '9.8813×10^(−324)');
check('ENG of 12345', text(E.decRow(12345)), '12.3450×10^(3)');
mode({});
check('DMS of a tiny negative', text(E.dmsRow(-1e-7)), '0°0′0″');
check('DMS of ∞', text(E.dmsRow(Infinity)), '∞');
check('DMS of a huge number', text(E.dmsRow(1e305)), '1×10^(305)');
const dcheck = f => Sv.derivCheck(Sv.parseCAS(f), Sv.D(Sv.parseCAS(f), 'x', []), 'x');
for (const f of ['asinh(cosh(x^3))', 'acosh(cosh(2*x))', 'nroot(x,5)', 'logb(x,7)', 'nroot(x,x)', 'logb(x,x^2+1)', 'nroot(3,x)']) check('derivative check: ' + f, dcheck(f), 'ok');
check('a wrong derivative is still caught', Sv.derivCheck(Sv.parseCAS('acosh(cosh(2*x))'), Sv.parseCAS('3'), 'x'), 'bad');
const integ = q => Sv.runTidy(R('NJ')('integrate(' + q + ',x)').toString());
check('∫1/√(1−x²)', text(Sv.casRow(integ('1/sqrt(1-x^2)'))), 'asin(x)');
check('∫1/√(4−x²)', text(Sv.casRow(integ('1/sqrt(4-x^2)'))), 'asin((x)/(2))');
check('√ of a non-square is left alone', Sv.runTidy('sqrt(2)^(-1)*x+asqrt(4)'), 'sqrt(2)^(-1)*x+asqrt(4)');
check('an antiderivative that needs i is dropped', Sv.antiCheck(integ('sqrt(-x^2-1)'), x => Math.sqrt(-x * x - 1), 'x').ok, false);
check('antiderivative far from 0', Sv.antiCheck('(2/3)*(-9000+x)^(3/2)', x => Math.sqrt(x - 9000), 'x').ok, true);
check('Si(x) is not a calculator function', Sv.strange(Sv.casRow('Si(x)+sin(x)')), ['Si']);
check('ordinary results can be sent', Sv.strange(Sv.casRow('log(x)+log10(x)+nroot(3,x)+asinh(x)+exp(x)')), []);
check('two tiny roots stay apart', Sv.polySolve('x^2-3*10^(-9)*x+2*10^(-18)', 'x').sols.length, 2);
/* every real solution of two equations in two unknowns */
const sys = (a, b, n = ['x', 'y']) => { try { return Sv.solvePair([a, b], n).found.map(f => n.map(k => Number(f[k].toFixed(6)) + 0)); } catch (e) { return e.message; } };
for (const [a, b, w] of [
  ['x^2+y^2=25', 'x-y=1', [[-3, -4], [4, 3]]], ['x^2+y^2=5', 'x+y=3', [[1, 2], [2, 1]]], ['x+y=3', 'x*y=2', [[1, 2], [2, 1]]],
  ['x^2+y^2=25', 'x^2-y^2=7', [[-4, -3], [-4, 3], [4, -3], [4, 3]]], ['x*y=0', 'x^2+y^2=1', [[-1, 0], [0, -1], [0, 1], [1, 0]]],
  ['x*y=6', 'x^2+y^2=13', [[-3, -2], [-2, -3], [2, 3], [3, 2]]], ['y=x^2', 'y=2*x-1', [[1, 1]]], ['y=x^2', 'y=x-5', []],
  ['x^2+y^2=1', '(x-2)^2+y^2=1', [[1, 0]]], ['x^2+y^2=1', 'x^2+y^2=4', []], ['x^3+y=0', 'x+y=0', [[-1, 1], [0, 0], [1, -1]]]]) check(a + ', ' + b, sys(a, b), w);
check('overlapping curves', sys('x^2+y^2=1', '2*x^2+2*y^2=2'), g => /infinitely many/.test(g));
for (const [a, b] of [['x*y=0', 'x^2=0'], ['x*y=0', 'x*(y-1)=0'], ['x*y^2=0', 'x^3=0']]) check(a + ', ' + b + ' has endless solutions', sys(a, b), g => /infinitely many/.test(g));
check('x·y = 1, x² = 0 has none', sys('x*y=1', 'x^2=0'), []);
check('x·y² + y = 1, x² = 0', sys('x*y^2+y=1', 'x^2=0'), [[0, 1]]);
check('linear or not', [['x+y', '2*x-y'], ['x*y', 'x+y'], ['x^2', 'y']].map(p => Sv.isLinear(p.map(Sv.parseCAS), ['x', 'y'])), [true, false, false]);

/* ---- typing on a computer keyboard: brackets around boxes (needs the editor, run here without a page) ---- */
{
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
  vm.runInContext(cut('const VERT=', 'let active=null') + 'var active=null;' + cut('function walk(row,out)', 'function setActive(ed)') + cut('const mkNode=', '\n') + ';Editor.prototype.render=()=>{};globalThis.__Ed=Editor;', ctx);
  const typed = keys => { const e = new ctx.__Ed({ addEventListener() {} });
    for (const k of keys) { if (/[a-z]/.test(k)) e.letter(k); else if (k === '/') e.struct('frac'); else if (k === '^') e.struct('pow'); else if (k === '>') e.move(1); else e.type({ '-': '−', '*': '×' }[k] || k); }
    try { return E.evaluate(e.root); } catch (err) { return 'ERR:' + (err.kind || err.message); } };
  mode({});
  for (const [k, w] of [['sqrt(3^2>+16)', 5], ['sqrt(3^2)+1', 4], ['sqrt(1/4)+1', 1.5], ['sqrt(1/4>)', 0.5], ['sqrt(sin(0)+1)', 1], ['abs(cos(0)-3)', 2], ['abs(2^3>-10)', 2],
    ['sqrt(abs(0-9)+7)', 4], ['sqrt((3)+1)', 2], ['sin(180/6)+1', 1.5], ['(1/2)*4', 2], ['(1+2)*3', 9], ['2^(1+2)', 8], ['sqrt4>+1', 3], ['3)', 'ERR:syntax']])
    check('typed ' + k, typed(k), typeof w === 'number' ? near(w, 1e-12) : w);
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
