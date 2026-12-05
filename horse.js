// At modeli — doru / al / yağız / kır; eklemli bacaklar (kürek-dirsek-diz-bukağı-tırnak, kalça-diz-sakrum/topuk), kavisli boyun, yele, kuyruk,
// baş: alın akı, gözler, kulaklar, burun delikleri; beyaz çoraplar. Tırıs yürüyüşü (çapraz bacak çiftleri). Ön -Z yönünde, kök yerde.
(function () {
const T = THREE, PI = Math.PI, {merge, lathe} = Human, MAT = Human.MAT;
const SPH = (r, w = 12, h = 9) => new T.SphereGeometry(r, w, h);
const COATS = [ // gövde, yele/kuyruk, alt bacak
  ['#7b4220', '#151110', '#1c1512'], ['#8a4b22', '#1a1310', '#211813'], ['#a2552a', '#8a4a24', '#a2552a'], ['#b3652f', '#c9a46a', '#b3652f'],
  ['#4a2a18', '#120e0c', '#18120e'], ['#6a3a1c', '#16110e', '#1e1612'], ['#b9b2a8', '#8e8880', '#9a948c']];
function make(o = {}) {
  const rnd = o.rnd || Math.random, [coat, mane, lower] = o.coat || COATS[Math.floor(rnd() * COATS.length)];
  const dark = new T.Color(coat).multiplyScalar(.78).getStyle(), light = new T.Color(coat).lerp(new T.Color('#e0b080'), .18).getStyle(), hoof = '#3a3430', white = '#f2eee6';
  const socks = [0, 1, 2, 3].map(() => rnd() < .35), blaze = rnd() < .6;
  const G = new T.Group(), J = {};
  const node = (name, parent, x, y, z, geo, rx = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.x = rx; if (geo) g.add(new T.Mesh(geo, MAT)); parent.add(g); J[name] = g; return g; };
  // ---- gövde (fıçı): arkadan öne lathe, yatay
  const bodyP = [[0, .22], [.1, .3], [.25, .33], [.5, .35], [.7, .355], [.86, .33], [.96, .28], [1, .2]];
  const bp = [[lathe(1.4, bodyP, 0, 1, 1, 18), coat, {r: [PI / 2, 0, 0], p: [0, 0, .7], s: [.78, 1, 1]}]];
  bp.push([SPH(.27, 14, 10), coat, {p: [0, -.06, .02], s: [.95, 1.05, 2.0]}]); // karın
  for (const sd of [-1, 1]) {
    bp.push([SPH(.22, 14, 10), coat, {p: [sd * .1, .05, .44], s: [.85, 1.2, 1.1]}]); // sağrı kasları
    bp.push([SPH(.2, 12, 9), light, {p: [sd * .155, -.02, .45], s: [.55, 1.2, 1]}]);
    bp.push([SPH(.18, 12, 9), coat, {p: [sd * .14, -.04, -.5], s: [.7, 1.3, .9]}]); // kürek / omuz
    bp.push([SPH(.16, 10, 8), dark, {p: [sd * .1, -.18, -.62], s: [.8, 1, .8]}]); // göğüs
  }
  bp.push([SPH(.2, 12, 8), coat, {p: [0, .14, .5], s: [1.05, .6, 1.3]}]); // sağrı üstü
  bp.push([SPH(.14, 10, 8), coat, {p: [0, .21, -.45], s: [.75, .6, 1.4]}]); // cidago
  if (o.harness) { // koşum: göğüslük, eyerlik, kayışlar
    bp.push([new T.CylinderGeometry(.35, .35, .1, 18, 1, true), '#2a1d14', {p: [0, 0, -.25], r: [PI / 2, 0, 0], s: [.82, 1, 1.04]}], [new T.BoxGeometry(.5, .06, .25), '#3a2a1c', {p: [0, .33, -.2]}],
      [new T.BoxGeometry(.3, .07, .02), '#c9a24a', {p: [0, .28, -.33]}], [new T.CylinderGeometry(.36, .36, .06, 18, 1, true), '#2a1d14', {p: [0, -.05, .25], r: [PI / 2, 0, 0], s: [.82, 1, 1.04]}]);
    for (const sd of [-1, 1]) bp.push([new T.BoxGeometry(.03, .06, 1.2), '#2a1d14', {p: [sd * .27, -.02, 0]}]);
  }
  const body = node('body', G, 0, 1.18, 0, merge(bp));
  // ---- boyun (kavisli) ve baş
  const np = [[lathe(.8, [[0, .3], [.3, .22], [.7, .16], [1, .13]], 0, 1, 1, 16), coat, {s: [.55, 1, 1.05]}], [SPH(.14, 12, 9), coat, {p: [0, -.35, .07], s: [.55, 1.6, .9]}]];
  np.push([lathe(.72, [[0, .12], [.5, .1], [1, .07]], 0, 1, 1, 10), coat, {p: [0, -.05, .1], s: [.4, 1, .45]}]); // boyun üstü (kret)
  np.push([new T.BoxGeometry(.035, .74, .06), mane, {p: [0, -.4, .15]}]); for (let i = 0; i < 14; i++) np.push([new T.BoxGeometry(.025, .09 + (i % 3) * .015, .16 + (i % 2) * .05), mane, {p: [.05, -.06 - i * .05, .14], r: [.15, 0, .55 + (i % 3) * .08]}]); // yele (bir yana dökülen)
  if (o.harness) np.push([new T.TorusGeometry(.17, .045, 6, 16), '#1e1612', {p: [0, -.66, -.02], r: [PI / 2 - .3, 0, 0], s: [.75, 1, 1.1]}], [new T.TorusGeometry(.17, .012, 4, 16), '#c9a24a', {p: [0, -.66, -.06], r: [PI / 2 - .3, 0, 0], s: [.78, 1, 1.12]}]);
  const neck = node('neck', body, 0, .1, -.55, null, 0); const nk = new T.Group(); nk.rotation.x = PI - .78; neck.add(nk); nk.add(new T.Mesh(merge(np), MAT)); // boyun yukarı-öne
  J.neckTip = new T.Group(); J.neckTip.position.set(0, -.8, 0); nk.add(J.neckTip);
  const hp = [];
  hp.push([SPH(.12, 14, 10), coat, {p: [0, -.01, -.06], s: [.72, .85, 1.0]}]); // kafatası/alın
  hp.push([lathe(.5, [[0, .12], [.35, .1], [.75, .075], [1, .07]], 0, 1, 1, 14), coat, {r: [PI / 2 + .1, 0, 0], p: [0, .01, -.04], s: [.66, 1, .9]}]); // yüz → burun
  hp.push([SPH(.13, 12, 9), dark, {p: [0, -.07, .06], s: [.7, .9, .9]}]); // ganaş
  hp.push([SPH(.075, 12, 9), coat, {p: [0, .03, -.47], s: [.85, 1, 1.05]}], [SPH(.06, 10, 8), '#2a201c', {p: [0, -.015, -.49], s: [.9, .55, .9]}]); // burun ucu, dudak
  for (const sd of [-1, 1]) {
    hp.push([SPH(.018, 8, 6), '#0a0807', {p: [sd * .035, .04, -.535], s: [.6, 1.2, .5]}]); // burun delikleri
    hp.push([SPH(.026, 10, 8), '#0c0806', {p: [sd * .085, .035, -.12]}], [SPH(.008, 6, 4), '#ffffff', {p: [sd * .1, .045, -.135]}], [SPH(.03, 10, 6), dark, {p: [sd * .08, .055, -.115], s: [1, .5, 1]}]); // göz, parıltı, kapak
    hp.push([new T.ConeGeometry(.035, .15, 8), coat, {p: [sd * .055, .17, .03], r: [-.15, 0, sd * -.25], s: [1, 1, .6]}], [new T.ConeGeometry(.02, .1, 6), '#2a1a12', {p: [sd * .055, .165, .02], r: [-.15, 0, sd * -.25], s: [1, 1, .4]}]); // kulaklar
  }
  if (blaze) hp.push([new T.BoxGeometry(.035, .012, .4), white, {p: [0, .06, -.26], r: [.12, 0, 0]}], [SPH(.04, 8, 6), white, {p: [0, .1, -.08], s: [1, .3, 1.2]}]); // alın akı
  for (let i = 0; i < 4; i++) hp.push([new T.BoxGeometry(.05, .02, .12), mane, {p: [(i - 1.5) * .02, .12, -.06 - i * .01], r: [-.5, 0, (i - 1.5) * .3]}]); // perçem
  if (o.harness) hp.push([new T.TorusGeometry(.09, .012, 4, 14), '#1e1612', {p: [0, -.02, -.35], r: [0, PI / 2, 0], s: [1, 1, 1.4]}], [new T.BoxGeometry(.2, .015, .015), '#1e1612', {p: [0, .1, -.05]}], [SPH(.02, 6, 4), '#c9a24a', {p: [.09, 0, -.2]}], [SPH(.02, 6, 4), '#c9a24a', {p: [-.09, 0, -.2]}],
    [new T.BoxGeometry(.012, .012, .7), '#1e1612', {p: [.07, -.08, .2], r: [.6, 0, 0]}], [new T.BoxGeometry(.012, .012, .7), '#1e1612', {p: [-.07, -.08, .2], r: [.6, 0, 0]}]);
  const head = node('head', J.neckTip, 0, 0, 0, null); const hg = new T.Group(); hg.rotation.x = PI + .78 - .75; hg.scale.setScalar(1.22); head.add(hg); hg.add(new T.Mesh(merge(hp), MAT));
  J.headRot = hg;
  // ---- kuyruk
  const tp = [[lathe(.22, [[0, .05], [1, .035]], 0, 1, 1, 8), coat], [lathe(.95, [[0, .05], [.2, .09], [.6, .11], [.9, .08], [1, .03]], 0, 1, 1, 10), mane, {p: [0, -.1, 0], s: [.7, 1, 1]}]];
  const tail = node('tail', body, 0, .2, .66, merge(tp), -.35);
  // ---- bacaklar
  const leg = (name, x, z, front, sock) => {
    const up = front ? merge([[lathe(.42, [[0, .1], [.4, .085], [1, .05]], 0, 1, 1, 10), coat, {s: [.85, 1, 1.1]}]]) : merge([[lathe(.48, [[0, .14], [.35, .12], [1, .06]], 0, 1, 1, 10), coat, {s: [.8, 1, 1.2]}]]);
    const top = node(name, body, x, front ? -.12 : -.05, z, up, front ? 0 : .32);
    let mid;
    if (!front) { const ga = merge([[SPH(.06, 8, 6), coat], [lathe(.42, [[0, .07], [.6, .055], [1, .04]], 0, 1, 1, 10), coat, {s: [.8, 1, 1.15]}]]); mid = node(name + 'g', top, 0, -.48, 0, ga, -.75); }
    const kneeY = front ? -.42 : -.42, host = front ? top : mid;
    const sc = sock ? white : lower;
    const can = merge([[SPH(.05, 8, 6), front ? coat : lower, {s: [.9, 1, 1]}], [lathe(.3, [[0, .045], [.5, .036], [1, .04]], 0, 1, 1, 8), sock ? lower : lower, {s: [.8, 1, 1.15]}], [lathe(.3, [[0, .045], [.5, .036], [1, .04]], .6, 1, 1.04, 8), sc, {s: [.8, 1, 1.15]}]]);
    const knee = node(name + 'k', host, 0, kneeY, 0, can, front ? 0 : .43);
    const pas = merge([[SPH(.048, 8, 6), sc, {s: [.9, 1, 1]}], [lathe(.12, [[0, .04], [1, .036]], 0, 1, 1, 8), sc], [new T.CylinderGeometry(.05, .062, .08, 12), hoof, {p: [0, -.15, 0], r: [.3, 0, 0]}], [new T.CylinderGeometry(.063, .063, .01, 12), '#222', {p: [0, -.19, .01], r: [.3, 0, 0]}]]);
    node(name + 'f', knee, 0, -.3, 0, pas, -.32);
  };
  leg('lf', -.13, -.48, true, socks[0]); leg('rf', .13, -.48, true, socks[1]); leg('lh', -.14, .5, false, socks[2]); leg('rh', .14, .5, false, socks[3]);
  G.scale.setScalar(o.scale || 1);
  const h = {g: G, J, ph: rnd() * 10, t: 0}; pose(h, 0, 0); return h;
}
// tırıs: çapraz çiftler (sol ön + sağ arka) aynı fazda
function pose(h, dt, v) {
  const J = h.J; h.t += dt; const w = Math.min(1, v / 2), stride = 2.4 + Math.min(1.5, v * .15); h.ph += dt * v / stride * PI * 2;
  const p = h.ph, legs = [['lf', 0, 1], ['rf', PI, 1], ['lh', PI, 0], ['rh', 0, 0]];
  for (const [n, o, front] of legs) { const s = Math.sin(p + o), c = Math.cos(p + o), lift = Math.max(0, c);
    if (front) { J[n].rotation.x = s * .38 * w; J[n + 'k'].rotation.x = -lift * 1.25 * w; J[n + 'f'].rotation.x = -.32 + lift * .6 * w - (1 - lift) * .1 * w; }
    else { J[n].rotation.x = .32 + s * .3 * w; J[n + 'g'].rotation.x = -.75 - lift * .5 * w; J[n + 'k'].rotation.x = .43 + lift * .55 * w; J[n + 'f'].rotation.x = -.32 + lift * .5 * w; } }
  J.body.position.y = 1.18 + Math.abs(Math.sin(p)) * .04 * w - .015 * w; J.body.rotation.x = Math.sin(p * 2) * .012 * w;
  J.headRot.rotation.x = PI + .78 - .75 + Math.sin(p * 2) * .06 * w + Math.sin(h.t * .7) * .04 * (1 - w);
  J.neck.rotation.x = Math.sin(p * 2 + .5) * .04 * w; J.tail.rotation.x = -.35 - w * .3 + Math.sin(p * 2) * .05; J.tail.rotation.z = Math.sin(h.t * 1.3) * .12;
}
window.Horse = {make, pose};
})();
