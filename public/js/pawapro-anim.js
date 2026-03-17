function animatePawapro() {
  // EXPバー
  const expFill = document.getElementById('ppExpFill');
  if (expFill) { expFill.style.width = '0'; setTimeout(() => expFill.style.width = '82%', 100); }

  // パワプロバー（data-w属性から目標幅を読み取り）
  document.querySelectorAll('#screen-2 .pp-bar-fill').forEach(bar => {
    bar.style.width = '0';
    setTimeout(() => bar.style.width = bar.dataset.w, 120);
  });

  // 数値カウントアップ
  document.querySelectorAll('#screen-2 .pp-val[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    let cur = 0;
    el.textContent = '0';
    const iv = setInterval(() => {
      cur += Math.ceil(target / 25);
      if (cur >= target) { cur = target; clearInterval(iv); }
      el.textContent = cur;
    }, 30);
  });

  // レーダーチャートSVGアニメーション
  setTimeout(() => {
    const vals = [82, 75, 90, 68, 78, 85];
    const cx = 130, cy = 130, r = 100;
    const pts = vals.map((v, i) => {
      const a = (Math.PI * 2 * i / 6) - Math.PI / 2;
      const d = r * v / 100;
      return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
    });
    const polyEl = document.getElementById('pp-radar-poly');
    if (polyEl) polyEl.setAttribute('points', pts.map(p => p.join(',')).join(' '));
    const dotsEl = document.getElementById('pp-radar-dots');
    if (dotsEl) {
      dotsEl.innerHTML = pts.map(p =>
        '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5" fill="var(--p2)"/>'
      ).join('');
    }
  }, 250);
}

// ════════════════════════════════════════
//  称号獲得ポップアップ（演出デモ踏襲）
// ════════════════════════════════════════
function showTitlePopup(icon, name, desc, rarity) {
  playChord();
  document.getElementById('tpIcon').textContent = icon;
  document.getElementById('tpName').textContent = name;
  document.getElementById('tpDesc').textContent = desc;
  const r = document.getElementById('tpRarity');
  const colors = {
    gold:   'background:rgba(255,215,0,0.15);color:#FFD700;',
    silver: 'background:rgba(10,143,110,0.15);color:#12C294;',
    bronze: 'background:rgba(217,65,90,0.15);color:var(--p1);'
  };
  const labels = { gold:'★★★ 金', silver:'★★☆ 銀', bronze:'★☆☆ 銅' };
  r.style.cssText = colors[rarity] || colors.gold;
  r.textContent = labels[rarity] || labels.gold;
  document.getElementById('titleOverlay').classList.add('show');
}
function closeTitlePopup() {
  document.getElementById('titleOverlay').classList.remove('show');
}

// ════════════════════════════════════════
//  スキルツリーアニメーション（画面⑦ - 横並び版）
// ════════════════════════════════════════
function animateSkillTree() {
  // ノードをスタッガーで出現（スケール＋フェード）
  const nodes = document.querySelectorAll('#screen-7 .stree-node');
  gsap.fromTo(nodes,
    { opacity: 0, scale: 0.7 },
    { opacity: 1, scale: 1, duration: 0.4, stagger: 0.08, delay: 0.2, ease: 'back.out(1.4)' }
  );
  // lockedは薄く
  document.querySelectorAll('#screen-7 .stree-node.locked').forEach(n => {
    gsap.to(n, { opacity: 0.45, delay: 0.8 });
  });

  // コネクター（接続線）を順次表示
  const connectors = document.querySelectorAll('#screen-7 .stree-vline');
  connectors.forEach((line, i) => {
    gsap.fromTo(line,
      { scaleY: 0 },
      { scaleY: 1, duration: 0.4, delay: 0.2 * i + 0.3, ease: 'power2.out', transformOrigin: 'top center' }
    );
  });

  // 進捗バーアニメーション
  document.querySelectorAll('#screen-7 .stree-prog-fill').forEach(bar => {
    const target = bar.style.width;
    bar.style.width = '0%';
    gsap.to(bar, { width: target, duration: 0.8, delay: 0.4, ease: 'power2.out' });
  });

  // スコアカウントアップ
  document.querySelectorAll('#screen-7 .stree-count[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    let cur = 0;
    el.textContent = '0';
    const iv = setInterval(() => {
      cur += Math.ceil(target / 20);
      if (cur >= target) { cur = target; clearInterval(iv); }
      el.textContent = cur;
    }, 40);
  });
}
