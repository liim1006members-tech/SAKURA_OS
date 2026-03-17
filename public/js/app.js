const annotations = [
  {t:"ログイン画面のポイント", d:"3種のロール（管理者・現場責任者・一般社員）を選択してログイン。JWTトークン＋RBACで権限管理。ログインボタンでダッシュボードへ遷移デモ。"},
  {t:"ダッシュボードのポイント", d:"管理者向けトップ画面。KPIカード4枚+進行中クエスト一覧+今日の活動タイムライン+獅子丸からの提案を1画面に集約。"},
  {t:"社員プロフィールのポイント", d:"レーダーチャート（6軸）で可視化。称号バッジは★の数でデザイン変化。さくら獅子丸が目標達成に必要なアクションを提案。"},
  {t:"現場クエスト入力のポイント", d:"タブレット最適化UI。大きなボタンで手袋着用時でも操作可能。PWAオフライン対応。送信後5秒以内にモニター反映（WebSocket）。"},
  {t:"現場マップのポイント", d:"マリオ風ワールドマップで全現場の配置・班割当・進捗を俯瞰。各ノードをクリックで現場詳細へ。ゲーム感覚で現場状況を把握。"},
  {t:"ボスHPモニターのポイント", d:"現場の大型モニターに全画面表示。出来高入力後リアルタイムでHPゲージ更新。達成率により獅子丸の表情が変化。"},
  {t:"ポイント管理のポイント", d:"社員の獲得ポイント履歴・交換所を管理。ポイントは出来高・安全コンボ・称号取得などで獲得。報酬との交換機能。"},
  {t:"幹部育成のポイント", d:"スキルツリー形式でキャリアパスを可視化。各スキルの習得状況・必要条件を表示。獅子丸がおすすめの育成プランを提案。"},
  {t:"レポートのポイント", d:"日次・週次・月次レポートの自動生成。部署別・現場別・個人別のフィルタ。PDF/Excel出力対応。"},
  {t:"管理のポイント", d:"社員マスタ（CRUD＋ロール権限）・現場＆クエスト管理・報酬アイテム設定・スキルツリー定義を一元管理。管理者ロール専用画面。全データのソースと設定場所を集約。"},
  {t:"全社員一覧のポイント", d:"全社員のパラメータ（技術力・判断力・安全・報連相・体力・責任感）を一覧比較。6段階ランク（S/A/B/C/D/E）で能力を可視化。部署・ランク別フィルタ対応。"}
];

let currentScreen = 0;

function showScreen(idx) {
  if (idx === currentScreen) return;
  playPop();

  const screens = document.querySelectorAll('.screen');
  const tabs = document.querySelectorAll('.tab');
  const prevIdx = currentScreen; // クロージャ用に旧インデックスを保持

  // 前の画面をフェードアウト
  gsap.to(screens[prevIdx], {
    opacity: 0, duration: 0.25, onComplete() {
      screens[prevIdx].classList.remove('active');
      screens[prevIdx].style.opacity = '';
    }
  });

  // タブの切り替え（onclick属性のshowScreen引数でマッチ）
  tabs.forEach(function(t) {
    var onclick = t.getAttribute('onclick') || '';
    var match = onclick.match(/showScreen\((\d+)\)/);
    var tabTarget = match ? parseInt(match[1]) : -1;
    t.classList.toggle('active', tabTarget === idx);
  });

  // 新しい画面をフェードイン
  screens[idx].classList.add('active');
  screens[idx].style.opacity = '0';
  gsap.to(screens[idx], { opacity: 1, duration: 0.35, delay: 0.15 });

  // カード要素をスタッガーアニメーション
  const cards = screens[idx].querySelectorAll('.stat-card, .card, .title-badge, .monitor-stat, .note-item');
  if (cards.length > 0) {
    gsap.fromTo(cards,
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.35, stagger: 0.04, delay: 0.2, ease: 'power2.out' }
    );
  }

  // プログレスバーをアニメーション
  const bars = screens[idx].querySelectorAll('.progress-bar-fill, .param-bar-fill');
  bars.forEach(bar => {
    const target = bar.style.width;
    bar.style.width = '0%';
    gsap.to(bar, { width: target, duration: 0.8, delay: 0.3, ease: 'power2.out' });
  });

  // HP mega fill (画面⑦ ボスHPモニター = screen-5)
  if (idx === 5) {
    const megaFill = screens[idx].querySelector('.hp-mega-fill');
    if (megaFill) {
      megaFill.style.width = '0%';
      gsap.to(megaFill, { width: '62%', duration: 1.2, delay: 0.3, ease: 'power2.out' });
    }
    // コンボ数字カウントアップ
    const comboNum = screens[idx].querySelector('.combo-num');
    if (comboNum) {
      gsap.fromTo(comboNum, { textContent: 0 }, {
        textContent: 47, duration: 1, delay: 0.4, ease: 'power2.out',
        onUpdate() { comboNum.textContent = Math.round(gsap.getProperty(comboNum, 'textContent')); }
      });
    }
  }

  // 獅子丸ルール分析を再生成（ダッシュボード表示時）
  if (idx === 1) generateShishimaruAdvice();

  // パワプロ風ステータスアニメーション（画面②）
  if (idx === 2) animatePawapro();

  // マップノードアニメーション（画面④）
  if (idx === 4) animateMapNodes();

  // スキルツリーリングアニメーション（画面⑦）
  if (idx === 7) animateSkillTree();

  // ポイント履歴バーアニメーション（画面⑥）
  if (idx === 6) {
    const ptBars = screens[idx].querySelectorAll('.pt-bar');
    ptBars.forEach(bar => {
      const h = bar.style.height;
      bar.style.height = '0%';
      gsap.to(bar, { height: h, duration: 0.6, delay: 0.3, ease: 'power2.out' });
    });
  }

  // 注釈パネル更新
  if (annotations[idx]) {
    document.getElementById('ann-title').textContent = '📌 ' + annotations[idx].t;
    document.getElementById('ann-desc').textContent = annotations[idx].d;
  }

  currentScreen = idx;
}

function selectRole(el) {
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  playBlip();
}

// ════════════════════════════════════════
//  トースト通知（共通）
// ════════════════════════════════════════
function showToast(icon, title, desc, type) {
  playPop();
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' toast-' + type : '');
  toast.innerHTML = '<div class="toast-icon">' + icon + '</div><div class="toast-body"><div class="toast-title">' + title + '</div><div class="toast-desc">' + desc + '</div></div>';
  container.appendChild(toast);
  gsap.fromTo(toast, { opacity:0, x:60, scale:0.9 }, { opacity:1, x:0, scale:1, duration:0.35, ease:'back.out(1.4)' });
  setTimeout(() => {
    gsap.to(toast, { opacity:0, x:60, duration:0.3, ease:'power2.in', onComplete:() => toast.remove() });
  }, 3500);
}

// ════════════════════════════════════════
//  通知ドロップダウン（ダッシュボード）
// ════════════════════════════════════════
function toggleNotifDropdown() {
  playBlip();
  const dd = document.getElementById('notifDropdown');
  if (dd.classList.contains('show')) {
    gsap.to(dd, { opacity:0, y:-8, duration:0.2, ease:'power2.in', onComplete:() => { dd.classList.remove('show'); dd.style.opacity=''; dd.style.transform=''; } });
  } else {
    dd.classList.add('show');
    gsap.fromTo(dd, { opacity:0, y:-8 }, { opacity:1, y:0, duration:0.25, ease:'power2.out' });
  }
}
function markAllRead() {
  playChord();
  document.querySelectorAll('.notif-item.unread').forEach(item => item.classList.remove('unread'));
  const badge = document.getElementById('notifBadge');
  badge.textContent = '0';
  badge.style.background = 'var(--muted)';
  showToast('✅', 'すべて既読にしました', '通知5件を既読にマークしました', '');
}
// ドロップダウン外クリックで閉じる
document.addEventListener('click', function(e) {
  const dd = document.getElementById('notifDropdown');
  const btn = document.getElementById('notifBtn');
  if (dd && dd.classList.contains('show') && !dd.contains(e.target) && !btn.contains(e.target)) {
    gsap.to(dd, { opacity:0, y:-8, duration:0.2, ease:'power2.in', onComplete:() => { dd.classList.remove('show'); dd.style.opacity=''; dd.style.transform=''; } });
  }
});

// ════════════════════════════════════════
//  獅子丸ルールベース分析エンジン（ダッシュボード）
// ════════════════════════════════════════
/*
 * 分析ロジック（本番では SQL クエリ → バックエンドAPI）
 * ────────────────────────────────────────
 * ルール①【遅延検出】
 *   条件: sites WHERE cumulative_progress < 30% AND progress > 0
 *   → 「{現場名}が遅延（{progress}%）。{team}へ応援を提案」
 *
 * ルール②【安全コンボ危険】
 *   条件: safety_checks WHERE consecutive_days <= 5（コンボ途切れ寸前）
 *   → 「{team}の安全コンボが{n}日、KY活動を確認」
 *
 * ルール③【納期逼迫】
 *   条件: sites WHERE 残日数 <= 30 AND progress < 90%
 *   → 「{現場名}は残り{n}日で{progress}%。ペースアップが必要」
 *
 * ルール④【未着手警告】
 *   条件: sites WHERE progress = 0 AND team = '未割当'
 *   → 「{現場名}が未着手・未割当。班の割当を検討」
 *
 * ルール⑤【好調称賛】
 *   条件: sites WHERE progress >= 85% AND status = '順調'
 *   → 「{現場名}は{progress}%で絶好調！」
 *
 * 結果を優先度（遅延→安全→納期→未着手→称賛）でソートし
 * 獅子丸の口調で動的メッセージ生成 + 対応アクションボタン表示
 */

function generateShishimaruAdvice() {
  const alerts = [];

  mapSites.forEach(s => {
    // ルール① 遅延検出: progress < 30% かつ稼働中
    if (s.progress > 0 && s.progress < 30 && s.status.includes('遅延')) {
      alerts.push({
        priority: 1,
        type: 'delay',
        icon: '🔴',
        msg: s.icon + ' ' + s.name + 'が遅延しておるぞ（' + s.progress + '%）！' + s.team.split('（')[0] + 'に応援を投入すればリカバリーできるじゃろう。',
        actionLabel: '応援手配する',
        actionType: 'reinforce',
        site: s
      });
    }

    // ルール② 安全コンボ危険: safety に ⚠️ が含まれる（コンボ5日以下）
    if (s.safety.includes('⚠️')) {
      const days = parseInt(s.safety.match(/\d+/)) || 0;
      alerts.push({
        priority: 2,
        type: 'safety',
        icon: '🛡️',
        msg: s.team.split('（')[0] + 'の安全コンボがたった' + days + '日じゃ！KY活動の実施状況を確認するのじゃ！',
        actionLabel: 'KY実施を指示',
        actionType: 'ky',
        site: s
      });
    }

    // ルール③ 納期逼迫: 残り30日以内 かつ 90%未達
    const deadlineMatch = s.deadline.match(/残り\s*(\d+)/);
    if (deadlineMatch) {
      const daysLeft = parseInt(deadlineMatch[1]);
      if (daysLeft <= 30 && s.progress < 90) {
        alerts.push({
          priority: 3,
          type: 'deadline',
          icon: '⏰',
          msg: s.icon + ' ' + s.name + 'は残り' + daysLeft + '日で' + s.progress + '%じゃ。ペースを上げぬと間に合わんぞ！',
          actionLabel: '工程を確認',
          actionType: 'schedule',
          site: s
        });
      }
    }

    // ルール④ 未着手・未割当
    if (s.progress === 0 && s.team === '未割当') {
      alerts.push({
        priority: 4,
        type: 'unassigned',
        icon: '📋',
        msg: s.icon + ' ' + s.name + 'がまだ未着手・未割当じゃ。班の割当を早めに検討するのじゃ。',
        actionLabel: '班を割当',
        actionType: 'assign',
        site: s
      });
    }

    // ルール⑤ 好調称賛
    if (s.progress >= 85 && s.status.includes('順調')) {
      alerts.push({
        priority: 5,
        type: 'praise',
        icon: '🌟',
        msg: s.icon + ' ' + s.name + 'は' + s.progress + '%で絶好調じゃ！' + s.team.split('（')[0] + '、よくやっておる！',
        actionLabel: null,
        actionType: null,
        site: s
      });
    }
  });

  // 優先度順ソート
  alerts.sort((a, b) => a.priority - b.priority);

  // 表示は上位3件まで
  const top = alerts.slice(0, 3);

  // ── メッセージ組み立て ──
  const msgParts = top.map(a => a.msg);
  const fullMsg = '「' + msgParts.join('　') + '」';

  // ── アクションボタン組み立て ──
  const actions = top.filter(a => a.actionLabel);

  // ── HTML生成 ──
  const body = document.getElementById('shishimaruBody');
  if (!body) return;

  let actionsHtml = '';
  actions.forEach((a, i) => {
    const btnClass = i === 0 ? 'btn btn-success' : 'btn btn-ghost';
    actionsHtml += '<button class="' + btnClass + '" style="font-size:11px;padding:5px 12px;" onclick="executeShishimaruAction(this,\'' + a.actionType + '\',\'' + a.site.siteId + '\')">' + a.actionLabel + '</button>';
  });

  // 検出サマリーバッジ
  const delayCount = alerts.filter(a => a.type === 'delay').length;
  const safetyCount = alerts.filter(a => a.type === 'safety').length;
  const deadlineCount = alerts.filter(a => a.type === 'deadline').length;
  const praiseCount = alerts.filter(a => a.type === 'praise').length;

  let badgesHtml = '';
  if (delayCount > 0) badgesHtml += '<span style="font-size:9px;background:var(--p1-light);color:var(--p1);padding:2px 6px;border-radius:6px;font-weight:600;">遅延 ' + delayCount + '件</span>';
  if (safetyCount > 0) badgesHtml += '<span style="font-size:9px;background:var(--p2-light);color:var(--p2);padding:2px 6px;border-radius:6px;font-weight:600;">安全注意 ' + safetyCount + '件</span>';
  if (deadlineCount > 0) badgesHtml += '<span style="font-size:9px;background:rgba(37,99,235,0.1);color:#2563EB;padding:2px 6px;border-radius:6px;font-weight:600;">納期注意 ' + deadlineCount + '件</span>';
  if (praiseCount > 0) badgesHtml += '<span style="font-size:9px;background:var(--p3-light);color:var(--p3);padding:2px 6px;border-radius:6px;font-weight:600;">好調 ' + praiseCount + '件</span>';

  body.innerHTML =
    '<div style="font-size:48px;animation:float 3s ease infinite;flex-shrink:0;">🦁</div>' +
    '<div style="flex:1;">' +
      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">' +
        '<span style="font-size:13px;font-weight:900;color:var(--ink);">さくら獅子丸からの提案</span>' +
        '<span style="font-size:9px;background:var(--p2-light);color:var(--p2);padding:2px 6px;border-radius:6px;font-weight:600;">ルールベース分析</span>' +
        badgesHtml +
      '</div>' +
      '<div style="font-size:11px;color:var(--muted);margin-bottom:6px;">📊 分析対象: sites ' + mapSites.length + '件 / work_logs / safety_checks → アラート ' + alerts.length + '件検出（上位3件表示）</div>' +
      '<div style="font-size:12px;color:var(--sub);line-height:1.7;">' + fullMsg + '</div>' +
      (actionsHtml ? '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">' + actionsHtml + '</div>' : '') +
    '</div>';
}

// ── アクション実行（ワークフロー可視化版） ──
var workflowDefs = {
  reinforce: {
    title: '🚀 応援手配ワークフロー',
    headerBg: 'linear-gradient(135deg,var(--p3),#0CBD8B)',
    btnDoneText: '✅ 手配済み',
    steps: [
      { icon: '📝', label: 'DB書き込み', desc: 'support_requests テーブルに INSERT', detail: '{ site_id: "{siteId}", type: "reinforce", requested_count: 2, status: "pending" }', duration: 800 },
      { icon: '🔍', label: '余力班を自動検索', desc: 'site_assignments で稼働率の低い班を照会', detail: '→ {reliefTeam}（{reliefSite} {reliefPct}%完了）に空きあり', duration: 1000 },
      { icon: '📲', label: '現場責任者へプッシュ通知', desc: '{teamLeader}のスマホに通知送信', detail: '「{siteName}に応援2名を依頼されました。承認しますか？」', duration: 800 },
      { icon: '📲', label: '応援候補班へ確認通知', desc: '{reliefLeader}のスマホに通知送信', detail: '「{reliefSite}の工期に余裕あり。{siteName}への応援は可能ですか？」', duration: 800 },
      { icon: '⏳', label: '応答待ち → 自動リマインド', desc: '24h以内に未応答ならリマインド通知を自動送信', detail: 'status: "pending" → cron job が1時間ごとにチェック', duration: 600 },
      { icon: '✅', label: 'ステータス更新・反映', desc: '承認後、site_assignments に応援メンバー追加', detail: 'ダッシュボード / ボスHPモニター / クエスト画面に即時反映（WebSocket）', duration: 700 }
    ]
  },
  ky: {
    title: '🛡️ KY実施指示ワークフロー',
    headerBg: 'linear-gradient(135deg,var(--p2),#E69500)',
    btnDoneText: '✅ 指示済み',
    steps: [
      { icon: '📝', label: 'DB書き込み', desc: 'safety_checks テーブルに INSERT', detail: '{ site_id: "{siteId}", check_type: "KY", status: "not_started", deadline: "本日中" }', duration: 800 },
      { icon: '📲', label: '現場責任者へ通知送信', desc: '{teamLeader}にKY実施指示をプッシュ通知', detail: '「安全管理者より：{siteName}にて本日中にKY活動を実施してください」', duration: 800 },
      { icon: '📋', label: '現場タブレットに表示', desc: '該当現場のタブレット画面にKY実施タスクが出現', detail: 'クエスト入力画面の上部に赤帯で「⚠ KY活動 未実施」と表示', duration: 700 },
      { icon: '📸', label: '現場で実施・記録', desc: '責任者がKY実施後、写真+チェックリストを送信', detail: 'safety_checks.status → "completed"、写真は S3 にアップロード', duration: 900 },
      { icon: '✅', label: 'ダッシュボード自動更新', desc: '安全注意アラートが自動消滅', detail: '獅子丸の提案から該当項目が消え、「安全注意 0件」に更新', duration: 700 }
    ]
  },
  schedule: {
    title: '⏰ 工程確認ワークフロー',
    headerBg: 'linear-gradient(135deg,#2563EB,#3B82F6)',
    btnDoneText: '✅ 確認中',
    steps: [
      { icon: '📝', label: 'DB書き込み', desc: 'schedule_reviews テーブルに INSERT', detail: '{ site_id: "{siteId}", type: "progress_check", status: "requested" }', duration: 800 },
      { icon: '📲', label: '現場責任者へ確認依頼', desc: '{teamLeader}に工程表の再提出を依頼', detail: '「{siteName}の工程に遅れが検出されました。最新の工程表を提出してください」', duration: 800 },
      { icon: '📊', label: '工程表データ受領', desc: '責任者がアプリから更新済み工程表をアップロード', detail: 'schedule_reviews.status → "submitted"、Excelまたはアプリ内入力', duration: 900 },
      { icon: '🔄', label: '進捗率を自動再計算', desc: '新しい工程データでボスHPゲージを更新', detail: 'SUM(work_logs.quantity) ÷ 新target × 100 → sites.progress 更新', duration: 800 },
      { icon: '✅', label: '結果をダッシュボードに反映', desc: '遅延アラートの消滅、または継続を自動判定', detail: '再計算後も遅延なら「工程遅延（要対策）」にエスカレーション', duration: 700 }
    ]
  },
  assign: {
    title: '📋 班割当ワークフロー',
    headerBg: 'linear-gradient(135deg,var(--p4),#7C3AED)',
    btnDoneText: '✅ 割当中',
    steps: [
      { icon: '📝', label: 'DB書き込み', desc: 'assignment_requests テーブルに INSERT', detail: '{ site_id: "{siteId}", type: "team_assign", status: "pending" }', duration: 800 },
      { icon: '🔍', label: 'リソース自動マッチング', desc: '全班の稼働率・スキル適性・距離を計算', detail: 'スコア算出: 稼働余力 ×0.4 + スキル適合度 ×0.35 + 距離 ×0.25', duration: 1000 },
      { icon: '📊', label: '候補リスト生成', desc: '管理者に候補3班をスコア順で提示', detail: '1位: {reliefTeam}（スコア92）/ 2位: 高橋班（87）/ 3位: 山本班（81）', duration: 800 },
      { icon: '👆', label: '管理者が最終決定', desc: '候補から1班を選択して割当確定', detail: 'site_assignments に INSERT → 班メンバー全員のクエスト画面に反映', duration: 700 },
      { icon: '📲', label: '関係者全員に通知', desc: '割当班の責任者＋メンバーにプッシュ通知', detail: '「{siteName}への配属が決定しました。詳細はアプリを確認してください」', duration: 800 },
      { icon: '✅', label: 'マップ・ダッシュボード更新', desc: '現場マップの未割当マーカーが消滅', detail: '該当現場のステータス: "未割当" → "稼働中" に自動更新', duration: 700 }
    ]
  }
};

function executeShishimaruAction(btn, actionType, siteId) {
  playPop();
  var site = mapSites.find(function(s) { return s.siteId === siteId; });
  var siteName = site ? site.name : siteId;
  var teamName = site ? site.team : '担当班';
  btn.disabled = true;
  btn.style.cursor = 'default';

  var def = workflowDefs[actionType];
  if (!def) return;

  // 応援候補班を動的に選定（余力のある班）
  var reliefSite = mapSites.find(function(s) { return s.siteId !== siteId && s.progress > 85; });
  if (!reliefSite) reliefSite = { name: '山本班現場', team: '山本班', progress: 91, siteId: 'site_004' };
  var reliefTeam = reliefSite.team || '山本班';
  var reliefLeader = reliefTeam.replace('班','') + ' 班長';
  var teamLeader = teamName.replace('班','').replace('（','').split('名')[0] + ' 班長';

  // テンプレート変数の置換
  function fillTemplate(str) {
    return str.replace(/\{siteName\}/g, siteName)
              .replace(/\{siteId\}/g, siteId)
              .replace(/\{teamLeader\}/g, teamLeader)
              .replace(/\{reliefTeam\}/g, reliefTeam)
              .replace(/\{reliefSite\}/g, reliefSite.name)
              .replace(/\{reliefPct\}/g, reliefSite.progress)
              .replace(/\{reliefLeader\}/g, reliefLeader)
              .replace(/\{teamName\}/g, teamName);
  }

  // モーダルヘッダー設定
  document.getElementById('workflowHeader').style.background = def.headerBg;
  document.getElementById('workflowTitle').textContent = def.title;
  document.getElementById('workflowSubtitle').textContent = siteName + ' — さくら獅子丸が処理をナビゲート';

  // ステップHTML生成
  var stepsHtml = '<div style="position:relative;padding-left:32px;">';
  def.steps.forEach(function(step, i) {
    stepsHtml +=
      '<div id="wfStep' + i + '" style="position:relative;margin-bottom:' + (i < def.steps.length - 1 ? '12' : '0') + 'px;opacity:0.3;transition:opacity 0.4s;">' +
        '<div style="position:absolute;left:-32px;top:0;width:22px;height:22px;border-radius:50%;background:var(--panel);border:2px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:11px;transition:all 0.4s;" id="wfIcon' + i + '">' + step.icon + '</div>' +
        (i < def.steps.length - 1 ? '<div style="position:absolute;left:-22px;top:24px;width:2px;height:calc(100% - 2px);background:var(--border);transition:background 0.4s;" id="wfLine' + i + '"></div>' : '') +
        '<div style="padding:1px 0 0 6px;">' +
          '<div style="font-size:12px;font-weight:800;color:var(--ink);">' +
            '<span style="font-size:8px;background:var(--panel);color:var(--muted);padding:1px 5px;border-radius:3px;margin-right:5px;">STEP ' + (i + 1) + '</span>' +
            fillTemplate(step.label) +
            '<span id="wfCheck' + i + '" style="margin-left:5px;display:none;color:var(--p3);">✓</span>' +
          '</div>' +
          '<div style="font-size:10px;color:var(--sub);margin-top:2px;">' + fillTemplate(step.desc) + '</div>' +
          '<div style="font-size:9px;color:var(--muted);margin-top:3px;background:var(--panel);padding:4px 8px;border-radius:5px;border-left:3px solid var(--border);font-family:monospace;line-height:1.5;transition:border-color 0.4s;" id="wfDetail' + i + '">' +
            '<code>' + fillTemplate(step.detail) + '</code>' +
          '</div>' +
        '</div>' +
      '</div>';
  });
  stepsHtml += '</div>';

  document.getElementById('workflowBody').innerHTML = stepsHtml;
  document.getElementById('workflowFooter').innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;">' +
      '<div style="font-size:11px;color:var(--muted);" id="wfProgress">⏳ 処理中... 0/' + def.steps.length + '</div>' +
      '<button class="btn btn-ghost" style="font-size:12px;padding:6px 16px;" onclick="closeWorkflowModal(null,true)">閉じる</button>' +
    '</div>';

  // モーダル表示
  document.getElementById('workflowOverlay').classList.add('show');
  gsap.fromTo('#workflowOverlay .fulllist-popup',
    { scale: 0.9, opacity: 0 },
    { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(1.4)' }
  );

  // ステップを順次アニメーション
  var totalDelay = 300;
  def.steps.forEach(function(step, i) {
    setTimeout(function() {
      var stepEl = document.getElementById('wfStep' + i);
      var iconEl = document.getElementById('wfIcon' + i);
      var checkEl = document.getElementById('wfCheck' + i);
      var detailEl = document.getElementById('wfDetail' + i);
      var lineEl = document.getElementById('wfLine' + i);

      // アクティブ化
      stepEl.style.opacity = '1';
      iconEl.style.background = 'var(--p3-light)';
      iconEl.style.borderColor = 'var(--p3)';
      detailEl.style.borderColor = 'var(--p3)';
      playBlip();

      // 完了処理（duration後）
      setTimeout(function() {
        checkEl.style.display = 'inline';
        iconEl.style.background = 'var(--p3)';
        iconEl.innerHTML = '✓';
        iconEl.style.color = '#fff';
        iconEl.style.fontSize = '11px';
        iconEl.style.fontWeight = '900';
        if (lineEl) lineEl.style.background = 'var(--p3)';
        document.getElementById('wfProgress').textContent = '⏳ 処理中... ' + (i + 1) + '/' + def.steps.length;

        // 最終ステップ完了時
        if (i === def.steps.length - 1) {
          document.getElementById('wfProgress').innerHTML = '<span style="color:var(--p3);font-weight:700;">✅ 全ステップ完了</span>';
          playChord();

          // 元のボタンを更新
          btn.textContent = def.btnDoneText;
          btn.style.background = 'var(--p3-light)';
          btn.style.color = 'var(--p3)';
          btn.style.borderColor = 'var(--p3)';
        }
      }, step.duration * 0.7);

    }, totalDelay);
    totalDelay += step.duration;
  });
}

function closeWorkflowModal(e, force) {
  if (force || (e && e.target === document.getElementById('workflowOverlay'))) {
    document.getElementById('workflowOverlay').classList.remove('show');
  }
}

// ── ダッシュボード表示時に自動実行 ──
document.addEventListener('DOMContentLoaded', () => {
  generateShishimaruAdvice();
  // ポイント履歴の初期描画
  if (document.getElementById('ledgerTableBody')) renderLedgerPage();
});

// ════════════════════════════════════════
//  評価編集モーダル（社員情報画面）
// ════════════════════════════════════════
const evalParams = [
  { key:'技術力',  val:82, color:'var(--p2)' },
  { key:'判断力',  val:75, color:'#60A5FA' },
  { key:'安全',    val:90, color:'#12C294' },
  { key:'報連相',  val:68, color:'#8B5CF6' },
  { key:'体力',    val:78, color:'var(--p2)' },
  { key:'責任感',  val:85, color:'var(--p1)' }
];
function getRank(v) {
  if (v >= 90) return { label:'S', bg:'linear-gradient(135deg,#FFD700,#FFA000)' };
  if (v >= 80) return { label:'A', bg:'linear-gradient(135deg,var(--p1),#E05070)' };
  if (v >= 60) return { label:'B', bg:'linear-gradient(135deg,#2563EB,#60A5FA)' };
  if (v >= 40) return { label:'C', bg:'linear-gradient(135deg,var(--p3),#12C294)' };
  return { label:'D', bg:'var(--muted)' };
}
function openEvalEditModal() {
  playPop();
  const container = document.getElementById('evalSliders');
  container.innerHTML = '';
  evalParams.forEach((p, i) => {
    const r = getRank(p.val);
    container.innerHTML +=
      '<div class="eval-row">' +
        '<div class="eval-label">' + p.key + '</div>' +
        '<input type="range" class="eval-slider" min="0" max="100" value="' + p.val + '" data-idx="' + i + '" oninput="updateEvalSlider(this)">' +
        '<div class="eval-val" id="evalVal' + i + '" style="color:' + p.color + ';">' + p.val + '</div>' +
        '<div class="eval-rank" id="evalRank' + i + '" style="background:' + r.bg + ';">' + r.label + '</div>' +
      '</div>';
  });
  const overlay = document.getElementById('evalEditOverlay');
  overlay.classList.add('show');
  gsap.fromTo('#evalEditOverlay .fulllist-popup', { scale:0.9, opacity:0 }, { scale:1, opacity:1, duration:0.3, ease:'back.out(1.5)' });
}
function updateEvalSlider(el) {
  const idx = el.dataset.idx;
  const v = parseInt(el.value);
  const r = getRank(v);
  document.getElementById('evalVal' + idx).textContent = v;
  const rankEl = document.getElementById('evalRank' + idx);
  rankEl.textContent = r.label;
  rankEl.style.background = r.bg;
}
function closeEvalEdit(e, force) {
  if (!force && e.target !== document.getElementById('evalEditOverlay')) return;
  gsap.to('#evalEditOverlay .fulllist-popup', { scale:0.9, opacity:0, duration:0.2, ease:'power2.in', onComplete:() => document.getElementById('evalEditOverlay').classList.remove('show') });
}
function saveEvalEdit() {
  const sliders = document.querySelectorAll('#evalSliders .eval-slider');
  sliders.forEach((s, i) => { evalParams[i].val = parseInt(s.value); });
  closeEvalEdit(null, true);
  showToast('✅', '評価を保存しました', '山田太郎のパラメータを更新しました。日次バッチで反映されます。', '');
}

// ════════════════════════════════════════
//  称号付与モーダル（社員情報画面）
// ════════════════════════════════════════
const allTitles = [
  { icon:'🔥', name:'現場復旧の神',   desc:'トラブル解決スピード全社1位を3回連続達成', rarity:'gold',   rarityLabel:'★★★ 金', owned:true },
  { icon:'🛡️', name:'安全の番人',     desc:'無事故コンボ180日以上を継続',             rarity:'silver', rarityLabel:'★★☆ 銀', owned:true },
  { icon:'⚡', name:'スピードスター', desc:'月間出来高が目標の150%を達成',             rarity:'bronze', rarityLabel:'★☆☆ 銅', owned:true },
  { icon:'👑', name:'現場の柱',       desc:'同一現場で連続6ヶ月間リーダーとして稼働',   rarity:'gold',   rarityLabel:'★★★ 金', owned:false },
  { icon:'🎯', name:'百発百中',       desc:'クエスト完遂率100%を30日間維持',           rarity:'silver', rarityLabel:'★★☆ 銀', owned:false },
  { icon:'🤝', name:'チームビルダー', desc:'新人育成スコア全社上位10%を達成',           rarity:'silver', rarityLabel:'★★☆ 銀', owned:false },
  { icon:'📊', name:'報告王',         desc:'日報提出率100%を90日間達成',               rarity:'bronze', rarityLabel:'★☆☆ 銅', owned:false },
  { icon:'💪', name:'鉄人',           desc:'欠勤ゼロで12ヶ月連続出勤を達成',           rarity:'gold',   rarityLabel:'★★★ 金', owned:false }
];
let selectedTitleIdx = -1;
function openGrantTitleModal() {
  playPop();
  selectedTitleIdx = -1;
  const container = document.getElementById('titleOptions');
  container.innerHTML = '';
  allTitles.forEach((t, i) => {
    const rarityColor = t.rarity === 'gold' ? 'background:rgba(255,215,0,0.15);color:var(--gold);' : t.rarity === 'silver' ? 'background:rgba(10,143,110,0.15);color:#12C294;' : 'background:rgba(217,65,90,0.15);color:var(--p1);';
    const cls = t.owned ? 'title-option already' : 'title-option';
    const click = t.owned ? '' : ' onclick="selectTitleOption(' + i + ')"';
    const ownedBadge = t.owned ? '<div class="title-opt-owned">✅ 取得済み</div>' : '';
    container.innerHTML +=
      '<div class="' + cls + '" id="titleOpt' + i + '"' + click + '>' +
        '<div class="title-opt-icon">' + t.icon + '</div>' +
        '<div class="title-opt-info"><div class="title-opt-name">' + t.name + '</div><div class="title-opt-desc">' + t.desc + '</div></div>' +
        '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">' +
          '<div class="title-opt-rarity" style="' + rarityColor + '">' + t.rarityLabel + '</div>' +
          ownedBadge +
        '</div>' +
      '</div>';
  });
  document.getElementById('grantTitleBtn').disabled = true;
  const overlay = document.getElementById('grantTitleOverlay');
  overlay.classList.add('show');
  gsap.fromTo('#grantTitleOverlay .fulllist-popup', { scale:0.9, opacity:0 }, { scale:1, opacity:1, duration:0.3, ease:'back.out(1.5)' });
}
function selectTitleOption(idx) {
  playBlip();
  document.querySelectorAll('.title-option:not(.already)').forEach(el => el.classList.remove('selected'));
  document.getElementById('titleOpt' + idx).classList.add('selected');
  selectedTitleIdx = idx;
  document.getElementById('grantTitleBtn').disabled = false;
}
function closeGrantTitle(e, force) {
  if (!force && e.target !== document.getElementById('grantTitleOverlay')) return;
  gsap.to('#grantTitleOverlay .fulllist-popup', { scale:0.9, opacity:0, duration:0.2, ease:'power2.in', onComplete:() => document.getElementById('grantTitleOverlay').classList.remove('show') });
}
function confirmGrantTitle() {
  if (selectedTitleIdx < 0) return;
  const t = allTitles[selectedTitleIdx];
  t.owned = true;
  closeGrantTitle(null, true);
  playChord();
  showToast('🏅', '称号「' + t.name + '」を付与しました', '山田太郎に' + t.rarityLabel.replace(/★|☆/g,'').trim() + '称号を付与。ポイント報酬が自動加算されます。', '');
}

// ════════════════════════════════════════
//  テンキー入力（画面④）
// ════════════════════════════════════════
let numVal = '12';
function numInput(n) {
  playBlip();
  if (numVal === '0') numVal = '';
  if (numVal.length < 4) numVal += n;
  const display = document.getElementById('numDisplay');
  display.textContent = numVal || '0';
  gsap.fromTo(display, { scale: 0.85 }, { scale: 1, duration: 0.15, ease: 'back.out(2)' });
}
function numDel() {
  playBlip();
  numVal = numVal.slice(0, -1);
  document.getElementById('numDisplay').textContent = numVal || '0';
}
function submitQuest() {
  playChord();
  const btn = document.querySelector('.tablet-submit');
  const qty = parseInt(numVal) || 0;
  if (qty === 0) {
    showToast('⚠️', '入力エラー', '出来高を入力してください', 'warn');
    return;
  }
  gsap.to(btn, { scale: 0.96, duration: 0.08, yoyo: true, repeat: 1 });
  if (teamInputMode) {
    // 班モード：班人数分を一括計上
    const teamSize = 8; // 田中班8名（デモ固定値、本番はsessionのteam_idから取得）
    const totalQty = qty * teamSize;
    btn.textContent = '✅ 班一括送信！' + teamSize + '名 × ' + qty + '㎡ = ' + totalQty + '㎡';
    btn.style.background = 'linear-gradient(135deg, #2563EB, #60A5FA)';
    showToast('👥', '班モード送信完了', teamSize + '名分の出来高 ' + totalQty + '㎡ を一括登録しました', 'success');
    // 班全員分のポイントも加算
    const pts = qty * 10;
    showToast('🎁', 'ポイント自動加算', '班員' + teamSize + '名にそれぞれ ' + pts + 'pt を付与', 'info');
  } else {
    btn.textContent = '✅ 送信完了！HPゲージに反映中...';
    btn.style.background = 'linear-gradient(135deg, #12C294, var(--p3))';
    showToast('✅', '出来高送信完了', qty + '㎡ を登録しました（' + (qty * 10) + 'pt 獲得）', 'success');
  }
  setTimeout(() => {
    btn.textContent = '✅ 入力を送信する';
    btn.style.background = '';
    numVal = '0';
    document.getElementById('numDisplay').textContent = '0';
  }, 2500);
}

// ════════════════════════════════════════
//  カードホバーエフェクト（GSAP版）
// ════════════════════════════════════════
document.querySelectorAll('.stat-card, .card').forEach(card => {
  card.addEventListener('mouseenter', () => {
    gsap.to(card, { y: -3, boxShadow: '0 12px 32px rgba(11,31,69,0.18)', duration: 0.25 });
  });
  card.addEventListener('mouseleave', () => {
    gsap.to(card, { y: 0, boxShadow: '0 2px 8px rgba(11,31,69,0.06)', duration: 0.25 });
  });
});

// 初期表示のプログレスバーをアニメーション
document.addEventListener('DOMContentLoaded', () => {
  const activeScreen = document.querySelector('.screen.active');
  if (activeScreen) {
    const bars = activeScreen.querySelectorAll('.progress-bar-fill, .param-bar-fill');
    bars.forEach(bar => {
      const target = bar.style.width;
      bar.style.width = '0%';
      gsap.to(bar, { width: target, duration: 0.8, delay: 0.5, ease: 'power2.out' });
    });
  }
});

// ════════════════════════════════════════
//  管理画面 内部タブ切替
// ════════════════════════════════════════
function switchAdminTab(btn, idx) {
  playBlip();
  document.querySelectorAll('.admin-tab').forEach(t => {
    t.style.color = 'var(--muted)';
    t.style.borderBottomColor = 'transparent';
  });
  btn.style.color = 'var(--p1)';
  btn.style.borderBottomColor = 'var(--p1)';
  for (let i = 0; i < 4; i++) {
    const sec = document.getElementById('adminSec' + i);
    if (sec) sec.style.display = i === idx ? 'block' : 'none';
  }
  // カード出現アニメーション
  const visCards = document.querySelectorAll('#adminSec' + idx + ' .stat-card, #adminSec' + idx + ' .card');
  gsap.fromTo(visCards,
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power2.out' }
  );
}

// ════════════════════════════════════════
//  全件表示モーダル（管理画面）
// ════════════════════════════════════════
function openFullList(type) {
  playPop();
  const overlay = document.getElementById('fullListOverlay');
  const title = document.getElementById('fullListTitle');
  const body = document.getElementById('fullListBody');
  if (type === 'sites') {
    title.textContent = '🏗️ 現場マスタ一覧（全19件）';
    const hd = '<table class="data-table"><thead><tr><th>エリア</th><th>現場ID</th><th>現場名</th><th>所在地</th><th>担当班</th><th>工期</th><th>進捗</th><th>ステータス</th><th>操作</th></tr></thead><tbody>';
    let rows = '';
    mapSites.forEach(s => {
      const pct = s.progress;
      const pColor = pct >= 60 ? 'var(--p3)' : pct >= 30 ? 'var(--p2)' : pct > 0 ? 'var(--p1)' : 'var(--muted)';
      const sColor = s.status.includes('順調') ? 'var(--p3)' : s.status.includes('注意') ? 'var(--p2)' : s.status.includes('遅延') ? 'var(--p1)' : 'var(--muted)';
      const sBg = s.status.includes('順調') ? 'var(--p3-light)' : s.status.includes('注意') ? 'var(--p2-light)' : s.status.includes('遅延') ? 'var(--p1-light)' : 'var(--bg)';
      const area = s.areaGroup === 'tokyo' ? 'W1 東京' : s.areaGroup === 'kanagawa' ? 'W2 神奈川' : 'W3 埼玉';
      const bossTag = s.isBoss ? ' <span class="tag" style="background:rgba(255,215,0,0.15);color:var(--gold);font-size:9px;">BOSS</span>' : '';
      const bossRow = s.isBoss ? ' style="background:rgba(255,215,0,0.04);"' : '';
      const loc = s.loc.split('｜')[0].trim();
      const period = s.loc.includes('｜') ? s.loc.split('｜')[1].trim() : '';
      rows += '<tr' + bossRow + '><td style="font-size:10px;"><span class="tag" style="font-size:9px;">' + area + '</span></td><td style="font-size:11px;color:var(--muted);">' + s.siteId + '</td><td style="font-weight:700;">' + s.icon + ' ' + s.name + bossTag + '</td><td style="font-size:11px;">' + loc + '</td><td>' + s.team + '</td><td style="font-size:11px;">' + period + '</td><td style="font-weight:700;color:' + pColor + ';">' + pct + '%</td><td><span class="tag" style="background:' + sBg + ';color:' + sColor + ';">' + s.status + '</span></td><td><button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;">編集</button></td></tr>';
    });
    body.innerHTML = hd + rows + '</tbody></table>';
  } else if (type === 'quests') {
    title.textContent = '🗡️ クエスト管理（全5件）';
    body.innerHTML = `<table class="data-table">
      <thead><tr><th>クエストID</th><th>クエスト名</th><th>現場（site_id）</th><th>目標値</th><th>単位</th><th>期限</th><th>報酬pt</th><th>ステータス</th><th>操作</th></tr></thead>
      <tbody>
        <tr><td style="font-size:11px;color:var(--muted);">Q-2026-047</td><td style="font-weight:700;">外壁タイル施工</td><td style="font-size:11px;">渋谷マンション新築<br><span style="color:var(--muted);font-size:9px;">site_001</span></td><td style="font-weight:700;color:var(--p2);">50</td><td>㎡</td><td style="font-size:11px;">2026/03/12</td><td style="font-weight:700;color:#7C3AED;">500pt</td><td><span class="tag" style="background:var(--p2-light);color:var(--p2);">⚔️ 進行中 62%</span></td><td><button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;">編集</button></td></tr>
        <tr><td style="font-size:11px;color:var(--muted);">Q-2026-048</td><td style="font-weight:700;">配管敷設作業</td><td style="font-size:11px;">品川オフィスビル<br><span style="color:var(--muted);font-size:9px;">site_002</span></td><td style="font-weight:700;color:var(--p2);">30</td><td>m</td><td style="font-size:11px;">2026/03/12</td><td style="font-weight:700;color:#7C3AED;">300pt</td><td><span class="tag" style="background:var(--p2-light);color:var(--p2);">⚔️ 進行中 45%</span></td><td><button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;">編集</button></td></tr>
        <tr><td style="font-size:11px;color:var(--muted);">Q-2026-046</td><td style="font-weight:700;">基礎コンクリート打設</td><td style="font-size:11px;">世田谷戸建て<br><span style="color:var(--muted);font-size:9px;">site_004</span></td><td style="font-weight:700;color:var(--p2);">20</td><td>㎡</td><td style="font-size:11px;">2026/03/11</td><td style="font-weight:700;color:#7C3AED;">200pt</td><td><span class="tag" style="background:var(--p3-light);color:var(--p3);">✅ 完了</span></td><td><button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;">詳細</button></td></tr>
        <tr><td style="font-size:11px;color:var(--muted);">Q-2026-049</td><td style="font-weight:700;">鉄筋組立 B棟3F</td><td style="font-size:11px;">新宿駅前再開発<br><span style="color:var(--muted);font-size:9px;">site_003</span></td><td style="font-weight:700;color:var(--p2);">80</td><td>本</td><td style="font-size:11px;">2026/03/15</td><td style="font-weight:700;color:#7C3AED;">800pt</td><td><span class="tag" style="background:var(--p2-light);color:var(--p2);">⚔️ 進行中 50%</span></td><td><button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;">編集</button></td></tr>
        <tr><td style="font-size:11px;color:var(--muted);">Q-2026-050</td><td style="font-weight:700;">倉庫屋根防水工事</td><td style="font-size:11px;">目黒倉庫改修<br><span style="color:var(--muted);font-size:9px;">site_005</span></td><td style="font-weight:700;color:var(--p2);">40</td><td>㎡</td><td style="font-size:11px;">2026/03/20</td><td style="font-weight:700;color:#7C3AED;">400pt</td><td><span class="tag" style="background:var(--p1-light);color:var(--p1);">🔴 遅延</span></td><td><button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;">編集</button></td></tr>
      </tbody></table>`;
  }
  overlay.classList.add('show');
  gsap.fromTo('.fulllist-popup', { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.5)' });
}

function closeFullList(e, force) {
  if (!force && e.target !== e.currentTarget) return;
  const overlay = document.getElementById('fullListOverlay');
  gsap.to('.fulllist-popup', { scale: 0.9, opacity: 0, duration: 0.2, ease: 'power2.in', onComplete: () => overlay.classList.remove('show') });
}

// ════════════════════════════════════════
//  現場マップ（画面⑤）
// ════════════════════════════════════════
/*
 * マップノードデータ（ワイヤーフレーム用モック）
 * 本番では以下のテーブルからJOIN取得:
 *   sites                → id, name, icon, location, start_date, end_date, area_group, is_boss_stage, sort_order
 *   site_assignments     → site_id → teams.name, COUNT(members)
 *   work_logs            → site_id, log_date=today → actual_qty/planned_qty, cumulative_progress
 *   safety_checks        → site_id → consecutive days WHERE has_incident=false
 *   (残工期)             → sites.end_date - CURRENT_DATE
 *   (ステータス)         → cumulative_progress: ≥60%=順調, 30-59%=注意, <30%=遅延, 0%=未着手
 */
const mapSites = [
  { siteId:'site_001', icon:'🏠', name:'渋谷マンション新築',   loc:'東京都渋谷区 ｜ 2025/04〜2026/03', areaGroup:'tokyo', isBoss:false, team:'田中班（8名）', today:'12 / 15 本', safety:'🔥 47日連続', deadline:'残り 84日',   progress:78, status:'🟢 順調' },
  { siteId:'site_002', icon:'🏢', name:'品川オフィスビル',     loc:'東京都品川区 ｜ 2025/06〜2026/05', areaGroup:'tokyo', isBoss:false, team:'鈴木班（6名）', today:'8 / 12 本',  safety:'🔥 23日連続', deadline:'残り 142日',  progress:62, status:'🟢 順調' },
  { siteId:'site_003', icon:'🏗️', name:'新宿駅前再開発',       loc:'東京都新宿区 ｜ 2025/01〜2027/03', areaGroup:'tokyo', isBoss:false, team:'佐藤班+高橋班（16名）', today:'20 / 40 本', safety:'🔥 12日連続', deadline:'残り 380日', progress:45, status:'🟡 注意' },
  { siteId:'site_004', icon:'🏡', name:'世田谷戸建て',         loc:'東京都世田谷区 ｜ 2025/08〜2026/01', areaGroup:'tokyo', isBoss:false, team:'山本班（5名）', today:'6 / 6 本',   safety:'🔥 31日連続', deadline:'残り 22日',   progress:91, status:'🟢 順調' },
  { siteId:'site_005', icon:'🏭', name:'目黒倉庫改修',         loc:'東京都目黒区 ｜ 2025/10〜2026/06', areaGroup:'tokyo', isBoss:false, team:'中村班（7名）', today:'3 / 10 本',  safety:'⚠️ 3日連続',  deadline:'残り 205日',  progress:28, status:'🔴 遅延' },
  { siteId:'site_006', icon:'🏰', name:'池袋タワー',           loc:'東京都豊島区 ｜ 2026/04〜2028/03', areaGroup:'tokyo', isBoss:false, team:'未割当',       today:'— / —',     safety:'—',           deadline:'着工前',      progress:0,  status:'⬜ 未着手' },
  { siteId:'site_007', icon:'🌳', name:'上野公園整備',         loc:'東京都台東区 ｜ 2025/09〜2026/04', areaGroup:'tokyo', isBoss:false, team:'伊藤班（6名）', today:'7 / 14 本',  safety:'🔥 18日連続', deadline:'残り 112日',  progress:52, status:'🟡 注意' },
  { siteId:'site_008', icon:'🏯', name:'東京駅前大規模開発',   loc:'東京都千代田区 ｜ 2025/01〜2028/12', areaGroup:'tokyo', isBoss:true,  team:'全班合同（42名）', today:'45 / 80 本', safety:'🔥 8日連続',  deadline:'残り 1020日', progress:15, status:'🟡 注意' },
  // ── WORLD 2: 神奈川エリア (indices 8-13) ──
  { siteId:'site_009', icon:'🏢', name:'横浜駅前ビル',         loc:'神奈川県横浜市 ｜ 2025/05〜2026/06', areaGroup:'kanagawa', isBoss:false, team:'横山班（9名）',   today:'10 / 14 本', safety:'🔥 35日連続', deadline:'残り 148日',  progress:72, status:'🟢 順調' },
  { siteId:'site_010', icon:'🏠', name:'川崎マンション',       loc:'神奈川県川崎市 ｜ 2025/03〜2026/02', areaGroup:'kanagawa', isBoss:false, team:'松田班（7名）',   today:'9 / 10 本',  safety:'🔥 52日連続', deadline:'残り 58日',   progress:85, status:'🟢 順調' },
  { siteId:'site_011', icon:'🏬', name:'藤沢商業施設',         loc:'神奈川県藤沢市 ｜ 2025/07〜2026/09', areaGroup:'kanagawa', isBoss:false, team:'石井班+小林班（14名）', today:'15 / 30 本', safety:'🔥 10日連続', deadline:'残り 270日', progress:38, status:'🟡 注意' },
  { siteId:'site_012', icon:'🏭', name:'相模原倉庫',           loc:'神奈川県相模原市 ｜ 2025/06〜2026/04', areaGroup:'kanagawa', isBoss:false, team:'加藤班（6名）',   today:'8 / 12 本',  safety:'🔥 28日連続', deadline:'残り 115日',  progress:67, status:'🟢 順調' },
  { siteId:'site_013', icon:'⛩️', name:'鎌倉歴史館修復',       loc:'神奈川県鎌倉市 ｜ 2025/09〜2026/08', areaGroup:'kanagawa', isBoss:false, team:'渡辺班（5名）',   today:'2 / 8 本',   safety:'⚠️ 5日連続',  deadline:'残り 240日',  progress:22, status:'🔴 遅延' },
  { siteId:'site_014', icon:'🌉', name:'みなとみらい再開発',   loc:'神奈川県横浜市 ｜ 2025/04〜2029/03', areaGroup:'kanagawa', isBoss:true,  team:'全班合同（38名）', today:'30 / 60 本', safety:'🔥 15日連続', deadline:'残り 1100日', progress:10, status:'🟡 注意' },
  // ── WORLD 3: 埼玉エリア (indices 14-18) ──
  { siteId:'site_015', icon:'🏢', name:'さいたま新都心オフィス', loc:'埼玉県さいたま市 ｜ 2025/06〜2026/07', areaGroup:'saitama', isBoss:false, team:'森班（8名）',     today:'7 / 12 本',  safety:'🔥 20日連続', deadline:'残り 180日',  progress:55, status:'🟡 注意' },
  { siteId:'site_016', icon:'🏠', name:'川口駅前マンション',   loc:'埼玉県川口市 ｜ 2025/04〜2026/03',   areaGroup:'saitama', isBoss:false, team:'清水班（7名）',   today:'11 / 13 本', safety:'🔥 40日連続', deadline:'残り 90日',   progress:80, status:'🟢 順調' },
  { siteId:'site_017', icon:'📦', name:'所沢物流センター',     loc:'埼玉県所沢市 ｜ 2026/06〜2027/05',   areaGroup:'saitama', isBoss:false, team:'未割当',         today:'— / —',     safety:'—',           deadline:'着工前',      progress:0,  status:'⬜ 未着手' },
  { siteId:'site_018', icon:'🏬', name:'越谷レイクタウン増築', loc:'埼玉県越谷市 ｜ 2025/08〜2026/06',   areaGroup:'saitama', isBoss:false, team:'木村班（6名）',   today:'8 / 11 本',  safety:'🔥 25日連続', deadline:'残り 160日',  progress:63, status:'🟢 順調' },
  { siteId:'site_019', icon:'🏯', name:'大宮駅前大規模開発',   loc:'埼玉県さいたま市 ｜ 2025/03〜2028/12', areaGroup:'saitama', isBoss:true,  team:'全班合同（35名）', today:'25 / 50 本', safety:'🔥 6日連続',  deadline:'残り 1050日', progress:8,  status:'🟡 注意' }
];

function switchMapWorld(btn, idx) {
  playBlip();
  document.querySelectorAll('.map-wtab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.map-world').forEach((w, i) => w.classList.toggle('active', i === idx));
  const labels = ['東京エリア','神奈川エリア','埼玉エリア'];
  document.getElementById('mapWorldNum').textContent = idx + 1;
  document.querySelector('.map-world-sub').textContent = '— ' + labels[idx];
}

function openMapDetail(siteIdx) {
  playPop();
  const s = mapSites[siteIdx];
  if (!s) return;
  document.getElementById('mdIcon').textContent = s.icon;
  document.getElementById('mdTitle').textContent = s.name;
  document.getElementById('mdSub').textContent = s.loc;
  document.getElementById('mdProgress').textContent = s.progress + '%';
  document.getElementById('mdTeam').textContent = s.team;
  document.getElementById('mdToday').textContent = s.today;
  document.getElementById('mdSafety').textContent = s.safety;
  document.getElementById('mdDeadline').textContent = s.deadline;
  document.getElementById('mdStatus').textContent = s.status;
  const hpBar = document.getElementById('mdHpBar');
  hpBar.style.width = '0%';
  hpBar.className = 'map-node-hp-fill';
  if (s.progress < 30) hpBar.classList.add('map-hp-danger');
  else if (s.progress < 60) hpBar.classList.add('map-hp-warn');
  document.getElementById('mapDetailOverlay').classList.add('show');
  gsap.to(hpBar, { width: s.progress + '%', duration: 0.8, delay: 0.2, ease: 'power2.out' });
  gsap.fromTo('.map-detail-popup', { scale:0.9, opacity:0 }, { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' });
}

function closeMapDetail(e, force) {
  if (force || e.target === document.getElementById('mapDetailOverlay')) {
    document.getElementById('mapDetailOverlay').classList.remove('show');
  }
}

function animateMapNodes() {
  const nodes = document.querySelectorAll('#screen-4 .map-node');
  gsap.fromTo(nodes,
    { opacity:0, scale:0.7, y:20 },
    { opacity:1, scale:1, y:0, duration:0.4, stagger:0.08, delay:0.2, ease:'back.out(1.4)' }
  );
  // ロックノードは薄く
  document.querySelectorAll('#screen-4 .map-node-locked').forEach(n => {
    gsap.to(n, { opacity:0.5, delay:1 });
  });
  // HPバーアニメーション
  document.querySelectorAll('#screen-4 .map-node-hp-fill').forEach(bar => {
    const w = bar.style.width;
    bar.style.width = '0%';
    gsap.to(bar, { width: w, duration: 0.8, delay: 0.5, ease: 'power2.out' });
  });
}

/* ============================================================
   ④ クエスト入力 — 班で入力トグル
   ============================================================ */
let teamInputMode = false;
function toggleTeamInput(btn) {
  playBlip();
  teamInputMode = !teamInputMode;
  if (teamInputMode) {
    btn.style.background = 'var(--p3)';
    btn.style.color = '#fff';
    btn.textContent = '個人に戻す';
    showToast('👥', '班モード ON', '班全員の出来高をまとめて入力します', 'info');
  } else {
    btn.style.background = '';
    btn.style.color = '';
    btn.textContent = '班で入力';
    showToast('👤', '個人モード', '個人ごとの出来高入力に戻しました', 'info');
  }
}

/* ============================================================
   ⑦ ポイント管理 — 取引履歴データ配列（全ページ分）
   ============================================================ */
const ledgerData = [
  { date:'03/12 09:15', name:'山田 太郎', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 8㎡ × 10pt', amount:'+80pt', amountColor:'var(--p3)', balance:'2,560pt' },
  { date:'03/12 08:00', name:'全社員',     type:'安全', typeBg:'rgba(255,215,0,0.15)', typeColor:'var(--gold)', desc:'安全コンボ48日目 自動付与', amount:'+5pt/人', amountColor:'var(--p3)', balance:'─' },
  { date:'03/11 17:30', name:'山田 太郎', type:'交換', typeBg:'var(--p1-light)', typeColor:'var(--p1)', desc:'有給休暇0.5日交換（申請中）', amount:'-1,000pt', amountColor:'var(--p1)', balance:'2,480pt' },
  { date:'03/11 14:22', name:'鈴木 健二', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 12㎡ × 10pt', amount:'+120pt', amountColor:'var(--p3)', balance:'2,050pt' },
  { date:'03/10 18:00', name:'佐藤 誠一', type:'称号', typeBg:'var(--p4-light)', typeColor:'var(--p4)', desc:'称号「鉄壁の守護者」獲得報酬', amount:'+200pt', amountColor:'var(--p3)', balance:'1,520pt' },
  { date:'03/10 09:00', name:'高橋 美咲', type:'ボーナス', typeBg:'rgba(37,99,235,0.1)', typeColor:'#2563EB', desc:'日報連続20日提出ボーナス', amount:'+100pt', amountColor:'var(--p3)', balance:'2,380pt' },
  { date:'03/08 10:00', name:'田中 次郎', type:'調整', typeBg:'rgba(219,39,119,0.1)', typeColor:'#DB2777', desc:'管理者による手動調整（四半期ボーナス）', amount:'+500pt', amountColor:'var(--p3)', balance:'4,200pt' },
  // ページ2以降のデモデータ
  { date:'03/07 16:45', name:'鈴木 健二', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 10㎡ × 10pt', amount:'+100pt', amountColor:'var(--p3)', balance:'1,930pt' },
  { date:'03/07 08:00', name:'全社員',     type:'安全', typeBg:'rgba(255,215,0,0.15)', typeColor:'var(--gold)', desc:'安全コンボ46日目 自動付与', amount:'+5pt/人', amountColor:'var(--p3)', balance:'─' },
  { date:'03/06 17:00', name:'高橋 美咲', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 6㎡ × 10pt', amount:'+60pt', amountColor:'var(--p3)', balance:'2,280pt' },
  { date:'03/06 12:30', name:'山田 太郎', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 15㎡ × 10pt', amount:'+150pt', amountColor:'var(--p3)', balance:'3,480pt' },
  { date:'03/05 18:00', name:'山田 太郎', type:'交換', typeBg:'var(--p1-light)', typeColor:'var(--p1)', desc:'有給休暇0.5日交換（承認済）', amount:'-1,000pt', amountColor:'var(--p1)', balance:'3,330pt' },
  { date:'03/05 09:00', name:'伊藤 健太', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 9㎡ × 10pt', amount:'+90pt', amountColor:'var(--p3)', balance:'1,780pt' },
  { date:'03/04 17:30', name:'佐藤 誠一', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'出来高達成 7㎡ × 10pt', amount:'+70pt', amountColor:'var(--p3)', balance:'1,320pt' },
  { date:'03/04 08:00', name:'全社員',     type:'安全', typeBg:'rgba(255,215,0,0.15)', typeColor:'var(--gold)', desc:'安全コンボ43日目 自動付与', amount:'+5pt/人', amountColor:'var(--p3)', balance:'─' },
  { date:'03/03 16:00', name:'田中 次郎', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'品質チェック完了ボーナス', amount:'+50pt', amountColor:'var(--p3)', balance:'3,700pt' },
  { date:'03/03 10:00', name:'高橋 美咲', type:'称号', typeBg:'var(--p4-light)', typeColor:'var(--p4)', desc:'称号「スピードスター」獲得報酬', amount:'+50pt', amountColor:'var(--p3)', balance:'2,220pt' },
  { date:'03/02 15:30', name:'鈴木 健二', type:'ボーナス', typeBg:'rgba(37,99,235,0.1)', typeColor:'#2563EB', desc:'新人指導ボーナス（OJT担当）', amount:'+150pt', amountColor:'var(--p3)', balance:'1,830pt' },
  { date:'03/01 08:00', name:'全社員',     type:'安全', typeBg:'rgba(255,215,0,0.15)', typeColor:'var(--gold)', desc:'安全コンボ40日目 自動付与', amount:'+5pt/人', amountColor:'var(--p3)', balance:'─' },
  { date:'02/28 17:00', name:'山田 太郎', type:'獲得', typeBg:'var(--p3-light)', typeColor:'var(--p3)', desc:'月間皆勤ボーナス', amount:'+200pt', amountColor:'var(--p3)', balance:'4,330pt' },
  { date:'02/28 12:00', name:'佐藤 誠一', type:'交換', typeBg:'var(--p1-light)', typeColor:'var(--p1)', desc:'カフェギフトカード交換', amount:'-200pt', amountColor:'var(--p1)', balance:'1,250pt' }
];
const LEDGER_PER_PAGE = 7;

function renderLedgerPage() {
  const start = (ledgerPage - 1) * LEDGER_PER_PAGE;
  const pageData = ledgerData.slice(start, start + LEDGER_PER_PAGE);
  const maxPage = Math.ceil(ledgerData.length / LEDGER_PER_PAGE);
  const tbody = document.querySelector('#ledgerTableBody');
  if (!tbody) return;
  let html = '';
  pageData.forEach(function(r) {
    html += '<tr>';
    html += '<td style="font-size:11px;color:var(--muted);">' + r.date + '</td>';
    html += '<td style="font-weight:700;">' + r.name + '</td>';
    html += '<td><span class="tag" style="background:' + r.typeBg + ';color:' + r.typeColor + ';">' + r.type + '</span></td>';
    html += '<td style="font-size:12px;">' + r.desc + '</td>';
    html += '<td style="font-weight:700;color:' + r.amountColor + ';">' + r.amount + '</td>';
    html += '<td style="font-size:12px;">' + r.balance + '</td>';
    html += '</tr>';
  });
  tbody.innerHTML = html;
  document.getElementById('ledgerPageIndicator').textContent = ledgerPage + ' / ' + maxPage + ' ページ';
  // 行アニメーション
  const rows = tbody.querySelectorAll('tr');
  gsap.fromTo(rows, { opacity:0, x:-10 }, { opacity:1, x:0, duration:0.3, stagger:0.04, ease:'power2.out' });
}

/* ============================================================
   ⑦ ポイント管理 — CSV出力（全データ）
   ============================================================ */
function exportPointsCSV() {
  playBlip();
  const rows = [['日時','社員名','種別','内容','増減','残高']];
  ledgerData.forEach(function(r) {
    rows.push([r.date, r.name, r.type, r.desc, r.amount, r.balance]);
  });
  const csv = rows.map(function(r){ return r.join(','); }).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'points_ledger_' + new Date().toISOString().slice(0,10) + '.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥', 'CSV出力完了', '全' + ledgerData.length + '件のポイント取引履歴をダウンロードしました', 'success');
}

/* ============================================================
   ⑦ ポイント管理 — ボーナスポイント付与モーダル
   ============================================================ */
function openBonusPointModal() {
  playPop();
  document.getElementById('bonusPointOverlay').classList.add('show');
  gsap.fromTo('#bonusPointOverlay .fulllist-popup',
    { scale:0.9, opacity:0 },
    { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' }
  );
}
function closeBonusPointModal(e, force) {
  if (force || (e && e.target === document.getElementById('bonusPointOverlay'))) {
    document.getElementById('bonusPointOverlay').classList.remove('show');
  }
}
function submitBonusPoint() {
  const target = document.getElementById('bonusTarget').value;
  const amount = parseInt(document.getElementById('bonusAmount').value) || 0;
  const reason = document.getElementById('bonusReason').value.trim() || '管理者付与';
  if (amount <= 0) {
    showToast('⚠️', '入力エラー', 'ポイント数は1以上を入力してください', 'warn');
    return;
  }
  playChord();
  const label = target === 'all' ? '全社員' : target;
  // 履歴データの先頭に追加
  const now = new Date();
  const dateStr = ('0'+(now.getMonth()+1)).slice(-2) + '/' + ('0'+now.getDate()).slice(-2) + ' ' + ('0'+now.getHours()).slice(-2) + ':' + ('0'+now.getMinutes()).slice(-2);
  ledgerData.unshift({
    date: dateStr, name: label, type: 'ボーナス',
    typeBg: 'rgba(37,99,235,0.1)', typeColor: '#2563EB',
    desc: reason, amount: '+' + amount + 'pt', amountColor: 'var(--p3)', balance: '─'
  });
  // 1ページ目に戻してテーブル再描画
  ledgerPage = 1;
  renderLedgerPage();
  closeBonusPointModal(null, true);
  showToast('🎁', 'ボーナス付与完了', label + ' に ' + amount + 'pt を付与（' + reason + '）', 'success');
  document.getElementById('bonusAmount').value = '100';
  document.getElementById('bonusReason').value = '';
}

/* ============================================================
   ⑦ ポイント管理 — ポイントルール編集
   ============================================================ */
let editRuleBtn = null;
function editPointRule(btn, category, value) {
  playPop();
  editRuleBtn = btn;
  document.getElementById('editRuleTitle').textContent = 'ルール編集：' + category;
  document.getElementById('editRuleCategory').value = category;
  document.getElementById('editRuleValue').value = value;
  document.getElementById('editRuleOverlay').classList.add('show');
  gsap.fromTo('#editRuleOverlay .fulllist-popup',
    { scale:0.9, opacity:0 },
    { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' }
  );
}
function closeEditRule(e, force) {
  if (force || (e && e.target === document.getElementById('editRuleOverlay'))) {
    document.getElementById('editRuleOverlay').classList.remove('show');
    editRuleBtn = null;
  }
}
function saveEditRule() {
  const category = document.getElementById('editRuleCategory').value;
  const newValue = document.getElementById('editRuleValue').value.trim();
  if (!newValue) {
    showToast('⚠️', '入力エラー', 'ポイント値を入力してください', 'warn');
    return;
  }
  playChord();
  // テーブルの該当行の値セルを更新
  if (editRuleBtn) {
    const row = editRuleBtn.closest('tr');
    if (row) {
      const cells = row.querySelectorAll('td');
      if (cells.length >= 2) {
        cells[1].textContent = newValue;
      }
    }
  }
  closeEditRule(null, true);
  showToast('✅', 'ルール更新', category + ' のポイント値を「' + newValue + '」に変更しました', 'success');
}

/* ============================================================
   ⑦ ポイント管理 — 承認 / 却下
   ============================================================ */
function approveExchange(btn, name, item) {
  playChord();
  const row = btn.closest('tr');
  // ステータス列を更新
  const statusCell = row.querySelector('.tag');
  if (statusCell) {
    statusCell.style.background = 'var(--p3-light)';
    statusCell.style.color = 'var(--p3)';
    statusCell.textContent = '✅ 承認済み';
  }
  // 操作列を「承認者名＋日付」に置換
  const actionCell = btn.closest('td');
  const today = new Date();
  const dateStr = (today.getMonth()+1) + '/' + today.getDate();
  actionCell.innerHTML = '<span style="font-size:10px;color:var(--muted);">田中次郎 ' + dateStr + '</span>';
  // 背景色をリセット
  row.style.background = '';
  showToast('✅', '承認完了', name + ' の「' + item + '」交換申請を承認しました', 'success');
}

function rejectExchange(btn, name, item) {
  playBlip();
  const row = btn.closest('tr');
  const statusCell = row.querySelector('.tag');
  if (statusCell) {
    statusCell.style.background = 'var(--p1-light)';
    statusCell.style.color = 'var(--p1)';
    statusCell.textContent = '❌ 却下';
  }
  const actionCell = btn.closest('td');
  const today = new Date();
  const dateStr = (today.getMonth()+1) + '/' + today.getDate();
  actionCell.innerHTML = '<span style="font-size:10px;color:var(--muted);">田中次郎 ' + dateStr + '</span>';
  row.style.background = '';
  showToast('❌', '却下完了', name + ' の「' + item + '」交換申請を却下しました', 'warn');
}

/* ============================================================
   ⑦ ポイント管理 — ページネーション
   ============================================================ */
let ledgerPage = 1;
function paginateLedger(dir) {
  playBlip();
  const maxPage = Math.ceil(ledgerData.length / LEDGER_PER_PAGE);
  const newPage = ledgerPage + dir;
  if (newPage < 1 || newPage > maxPage) {
    showToast('📄', 'ページ端', dir < 0 ? '最初のページです' : '最後のページです', 'info');
    return;
  }
  ledgerPage = newPage;
  renderLedgerPage();
}

/* ============================================================
   ⑧ 幹部育成 — 育成計画一覧モーダル
   ============================================================ */
/* ── 育成計画データ配列 ── */
const trainingPlans = [
  { name:'山田 太郎', goal:'施工管理部長',     deadline:'2026/09', progress:72, progressColor:'var(--p3)', status:'進行中',   statusBg:'var(--p3-light)', statusColor:'var(--p3)' },
  { name:'高橋 美咲', goal:'現場責任者',       deadline:'2026/12', progress:58, progressColor:'var(--p2)', status:'進行中',   statusBg:'var(--p2-light)', statusColor:'var(--p2)' },
  { name:'伊藤 健太', goal:'現場責任者',       deadline:'2027/03', progress:45, progressColor:'var(--p2)', status:'進行中',   statusBg:'var(--p2-light)', statusColor:'var(--p2)' },
  { name:'中村 花子', goal:'エリアマネージャー', deadline:'2026/06', progress:82, progressColor:'var(--p4)', status:'昇格間近', statusBg:'rgba(219,39,119,0.1)', statusColor:'#DB2777' },
  { name:'鈴木 健二', goal:'現場責任者',       deadline:'2026/03', progress:100, progressColor:'var(--p3)', status:'✅ 昇格済', statusBg:'rgba(255,215,0,0.15)', statusColor:'var(--gold)' },
  { name:'渡辺 裕子', goal:'安全管理責任者',   deadline:'2027/06', progress:30, progressColor:'var(--p2)', status:'計画中',   statusBg:'var(--p2-light)', statusColor:'var(--p2)' }
];

function renderTrainingTable() {
  const tbody = document.querySelector('#trainingListOverlay table.data-table tbody');
  if (!tbody) return;
  let html = '';
  trainingPlans.forEach(function(p) {
    html += '<tr><td style="font-weight:700;">' + p.name + '</td><td>' + p.goal + '</td><td>' + p.deadline + '</td>';
    html += '<td><div style="width:70px;"><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:' + p.progress + '%;background:' + p.progressColor + ';"></div></div></div></td>';
    html += '<td><span class="tag" style="background:' + p.statusBg + ';color:' + p.statusColor + ';">' + p.status + '</span></td></tr>';
  });
  tbody.innerHTML = html;
}

function openTrainingPlanList() {
  playPop();
  renderTrainingTable();
  document.getElementById('trainingListOverlay').classList.add('show');
  gsap.fromTo('#trainingListOverlay .fulllist-popup',
    { scale:0.9, opacity:0 },
    { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' }
  );
}
function closeTrainingList(e, force) {
  if (force || (e && e.target === document.getElementById('trainingListOverlay'))) {
    document.getElementById('trainingListOverlay').classList.remove('show');
  }
}

/* ============================================================
   ⑧ 幹部育成 — 新規育成プラン作成
   ============================================================ */
function openNewTrainingPlan() {
  playPop();
  document.getElementById('newTrainingOverlay').classList.add('show');
  gsap.fromTo('#newTrainingOverlay .fulllist-popup',
    { scale:0.9, opacity:0 },
    { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' }
  );
}
function closeNewTraining(e, force) {
  if (force || (e && e.target === document.getElementById('newTrainingOverlay'))) {
    document.getElementById('newTrainingOverlay').classList.remove('show');
  }
}
function submitNewTraining() {
  const target = document.getElementById('trainingTarget').value;
  const goal = document.getElementById('trainingGoal').value;
  const deadline = document.getElementById('trainingDeadline').value;
  if (!target || !goal) {
    showToast('⚠️', '入力エラー', '対象社員と目標役職を選択してください', 'warn');
    return;
  }
  // データ配列に追加
  trainingPlans.push({
    name: target, goal: goal, deadline: deadline.replace('-','/'),
    progress: 0, progressColor: 'var(--p2)',
    status: '計画中', statusBg: 'var(--p2-light)', statusColor: 'var(--p2)'
  });
  playChord();
  closeNewTraining(null, true);
  showToast('🎓', '育成プラン作成', target + ' → ' + goal + '（期限: ' + deadline + '）を登録しました', 'success');
  // 一覧を自動で開いて結果確認
  setTimeout(function() { openTrainingPlanList(); }, 500);
}

/* ============================================================
   ⑧ 幹部育成 — スキルノード詳細
   ============================================================ */
const skillDetails = {
  '一般社員スキル': { desc: '基礎的な現場作業スキル全般。安全ルールの理解、工具の取り扱い、基本的な施工技術を含む。', items: ['安全ルール理解 ✅','工具取り扱い ✅','基本施工技術 ✅','現場マナー ✅'], source: 'training_records + certification_logs' },
  '安全管理': { desc: 'KY活動の実施率、安全パトロール参加、ヒヤリハット報告、安全資格の保有状況で評価。', items: ['KY活動実施率: 98% ✅','安全パトロール: 月4回 ✅','ヒヤリハット報告: 12件','安全資格: 玉掛け,足場'], source: 'safety_checks + certifications' },
  '現場指揮': { desc: '現場の工程管理、作業員への指示出し、品質チェック、クエスト達成率で評価。', items: ['クエスト達成率: 88%','工程管理精度: 82%','品質チェック: A評価','作業指示: 明確度75pt'], source: 'quests + work_evaluations' },
  '報連相': { desc: '日報提出率、朝礼発言、会議でのフィードバック、改善提案数で評価。', items: ['日報提出率: 92%','朝礼発言: 週3回','改善提案: 月2件','MTGフィードバック: B+'], source: 'daily_reports + meeting_feedbacks' },
  '予算管理': { desc: '工事予算の策定、実行予算管理、原価管理、発注管理のスキル。現場指揮80pt達成で開放。', items: ['🔒 前提スキル未達成','現場指揮 80pt 必要','現在: 75pt（あと5pt）'], source: 'budget_plans + cost_management' },
  '人材育成': { desc: 'OJT指導力、部下の評価・フィードバック、チームビルディング能力。報連相80pt達成で開放。', items: ['🔒 前提スキル未達成','報連相 80pt 必要','現在: 68pt（あと12pt）'], source: 'ojt_records + team_evaluations' }
};

function openSkillDetail(name, icon, score, status) {
  playPop();
  const detail = skillDetails[name] || { desc: 'スキル情報なし', items: [], source: '' };
  const statusLabel = status === 'completed' ? '<span style="color:var(--p3);font-weight:700;">✅ 完了</span>' :
                      status === 'locked' ? '<span style="color:var(--muted);font-weight:700;">🔒 ロック中</span>' :
                      '<span style="color:var(--p2);font-weight:700;">📈 進行中（' + score + '/100）</span>';

  let html = '<div style="text-align:center;font-size:40px;margin-bottom:8px;">' + icon + '</div>';
  html += '<div style="text-align:center;margin-bottom:12px;">' + statusLabel + '</div>';
  html += '<p style="font-size:13px;color:var(--sub);line-height:1.7;margin-bottom:12px;">' + detail.desc + '</p>';

  if (status !== 'locked') {
    html += '<div style="margin-bottom:12px;"><div class="progress-bar-bg" style="height:8px;"><div class="progress-bar-fill" style="width:' + score + '%;background:' + (score >= 80 ? 'var(--p3)' : 'var(--p2)') + ';height:8px;border-radius:4px;"></div></div>';
    html += '<div style="text-align:right;font-size:11px;color:var(--muted);margin-top:2px;">' + score + ' / 100 pt</div></div>';
  }

  html += '<div style="background:var(--panel);border-radius:8px;padding:10px 12px;margin-bottom:10px;">';
  html += '<div style="font-size:11px;font-weight:700;color:var(--sub);margin-bottom:6px;">評価項目</div>';
  detail.items.forEach(function(item) {
    html += '<div style="font-size:12px;color:var(--ink);padding:3px 0;border-bottom:1px solid var(--border);">' + item + '</div>';
  });
  html += '</div>';
  html += '<div style="font-size:10px;color:var(--muted);">💾 データ元: ' + detail.source + '</div>';

  document.getElementById('skillDetailTitle').textContent = icon + ' ' + name;
  document.getElementById('skillDetailBody').innerHTML = html;
  document.getElementById('skillDetailOverlay').classList.add('show');
  gsap.fromTo('#skillDetailOverlay .fulllist-popup',
    { scale:0.9, opacity:0 },
    { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' }
  );
}
function closeSkillDetail(e, force) {
  if (force || (e && e.target === document.getElementById('skillDetailOverlay'))) {
    document.getElementById('skillDetailOverlay').classList.remove('show');
  }
}

/* ============================================================
   ⑨ レポート — PDF出力
   ============================================================ */
/* ── レポート画面からDOM値を動的に取得するヘルパー ── */
function scrapeReportData() {
  const screen = document.getElementById('screen-8');
  if (!screen) return { kpi: [], dept: [], safety: [], labor: [] };
  // KPI
  const kpi = [];
  screen.querySelectorAll('.stat-card').forEach(function(card) {
    const label = card.querySelector('.stat-label');
    const value = card.querySelector('.stat-value');
    const sub = card.querySelector('.stat-sub');
    if (label && value) kpi.push({ label: label.textContent.trim(), value: value.textContent.trim(), sub: sub ? sub.textContent.trim() : '' });
  });
  // テーブルデータを汎用的に取得
  function scrapeTable(tableIdx) {
    const tables = screen.querySelectorAll('.data-table');
    if (!tables[tableIdx]) return [];
    const rows = [];
    tables[tableIdx].querySelectorAll('tbody tr').forEach(function(tr) {
      const cells = [];
      tr.querySelectorAll('td').forEach(function(td) { cells.push(td.textContent.trim()); });
      rows.push(cells);
    });
    return rows;
  }
  return { kpi: kpi, dept: scrapeTable(0), safety: scrapeTable(1), labor: scrapeTable(2) };
}

function exportReportPDF() {
  playBlip();
  const reportType = document.getElementById('reportTypeSelect').value;
  showToast('📄', 'PDF生成中...', reportType + ' のPDFを生成しています', 'info');
  setTimeout(function() {
    const data = scrapeReportData();
    const lines = [];
    lines.push('=== SAKURA OS ' + reportType + ' ===');
    lines.push('出力日時: ' + new Date().toLocaleString('ja-JP'));
    lines.push('');
    lines.push('【KPI要約】');
    data.kpi.forEach(function(k) { lines.push(k.label + ': ' + k.value + (k.sub ? '（' + k.sub + '）' : '')); });
    lines.push('');
    lines.push('【部署別実績】');
    data.dept.forEach(function(r) { lines.push(r.join(' | ')); });
    lines.push('');
    lines.push('【安全報告】');
    data.safety.forEach(function(r) { lines.push(r.join(' | ')); });
    lines.push('');
    lines.push('【労務データ】');
    data.labor.forEach(function(r) { lines.push(r.join(' | ')); });
    lines.push('');
    lines.push('【獅子丸分析】');
    var shishi = document.querySelector('#screen-8 .card:nth-child(3)');
    if (shishi) {
      var txt = shishi.textContent.replace(/\s+/g,' ').trim();
      var match = txt.match(/「(.+?)」/);
      if (match) lines.push(match[0]);
    }
    const text = lines.join('\n');
    const blob = new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SAKURA_OS_' + reportType.replace(/\s/g,'') + '_' + new Date().toISOString().slice(0,10) + '.txt';
    a.click();
    URL.revokeObjectURL(url);
    playChord();
    showToast('✅', 'PDF出力完了', reportType + '（KPI ' + data.kpi.length + '件, 部署 ' + data.dept.length + '件）をダウンロードしました', 'success');
  }, 800);
}

/* ============================================================
   ⑨ レポート — Excel出力（DOM動的取得）
   ============================================================ */
function exportReportExcel() {
  playBlip();
  const reportType = document.getElementById('reportTypeSelect').value;
  showToast('📊', 'Excel生成中...', reportType + ' のExcelを生成しています', 'info');
  setTimeout(function() {
    const data = scrapeReportData();
    const rows = [];
    rows.push(['SAKURA OS ' + reportType, '出力日時: ' + new Date().toLocaleString('ja-JP')]);
    rows.push([]);
    rows.push(['■ KPI要約']);
    data.kpi.forEach(function(k) { rows.push([k.label, k.value, k.sub]); });
    rows.push([]);
    rows.push(['■ 部署別実績']);
    rows.push(['部署・班','達成率','出来高','推移','安全','評価']);
    data.dept.forEach(function(r) { rows.push(r); });
    rows.push([]);
    rows.push(['■ 安全報告']);
    rows.push(['項目','件数/値','前月比','評価']);
    data.safety.forEach(function(r) { rows.push(r); });
    rows.push([]);
    rows.push(['■ 労務データ']);
    rows.push(['社員名','出勤日数','欠勤','有給取得','残業時間','残業評価','出勤率']);
    data.labor.forEach(function(r) { rows.push(r); });
    const csv = rows.map(function(r){ return r.join(','); }).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SAKURA_OS_' + reportType.replace(/\s/g,'') + '_' + new Date().toISOString().slice(0,10) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    playChord();
    showToast('✅', 'Excel出力完了', reportType + '（' + (data.dept.length + data.safety.length + data.labor.length) + '行）をCSVでダウンロードしました', 'success');
  }, 800);
}

/* ============================================================
   ⑩ 管理 — 汎用管理フォームモーダル
   ============================================================ */
let adminFormType = '';
let adminFormTarget = '';

const adminFormConfig = {
  employee: {
    newTitle: '＋ 新規社員登録',
    editTitle: '社員情報編集',
    fields: [
      { label: '社員ID', key: 'id', type: 'readonly', newVal: 'SKR-043（自動採番）' },
      { label: '氏名', key: 'name', type: 'text', placeholder: '例：佐藤 花子', required: true },
      { label: 'メールアドレス', key: 'email', type: 'text', placeholder: '例：sato@sakura.co.jp', required: true },
      { label: 'ロール', key: 'role', type: 'select', options: ['一般社員','現場責任者','管理者'] },
      { label: '所属班', key: 'team', type: 'select', options: ['第一施工班','第二施工班','配管工事班','電気工事班','─'] },
      { label: 'ステータス', key: 'status', type: 'select', options: ['有効','停止中'] }
    ]
  },
  site: {
    newTitle: '＋ 新規現場登録',
    editTitle: '現場情報編集',
    fields: [
      { label: '現場ID', key: 'id', type: 'readonly', newVal: 'site_020（自動採番）' },
      { label: '現場名', key: 'name', type: 'text', placeholder: '例：目黒区戸建て新築', required: true },
      { label: '所在地', key: 'address', type: 'text', placeholder: '例：東京都目黒区' },
      { label: '担当班', key: 'team', type: 'select', options: ['田中班','鈴木班','佐藤班','高橋班','山本班'] },
      { label: '工期開始', key: 'start', type: 'text', placeholder: '2026/04' },
      { label: '工期終了', key: 'end', type: 'text', placeholder: '2027/03' },
      { label: 'ステータス', key: 'status', type: 'select', options: ['順調','注意','遅延','完了'] }
    ]
  },
  quest: {
    newTitle: '＋ 新規クエスト作成',
    editTitle: 'クエスト編集',
    fields: [
      { label: 'クエストID', key: 'id', type: 'readonly', newVal: 'Q-2026-049（自動採番）' },
      { label: 'クエスト名', key: 'name', type: 'text', placeholder: '例：内装仕上げ作業', required: true },
      { label: '対象現場', key: 'site', type: 'select', options: ['渋谷マンション新築','品川オフィスビル','新宿駅前再開発','世田谷戸建て'] },
      { label: '目標値', key: 'target', type: 'text', placeholder: '例：50' },
      { label: '単位', key: 'unit', type: 'select', options: ['㎡','m','本','個','式'] },
      { label: '期限', key: 'deadline', type: 'text', placeholder: '2026/03/15' },
      { label: '報酬pt', key: 'reward', type: 'text', placeholder: '例：500' }
    ]
  },
  reward: {
    newTitle: '＋ 新規アイテム追加',
    editTitle: '報酬アイテム編集',
    fields: [
      { label: 'アイコン', key: 'icon', type: 'text', placeholder: '例：☕ 🎟️ 🛍️' },
      { label: 'アイテム名', key: 'name', type: 'text', placeholder: '例：カフェギフトカード 500円', required: true },
      { label: '必要ポイント', key: 'points', type: 'text', placeholder: '例：200' },
      { label: '在庫/月上限', key: 'stock', type: 'text', placeholder: '例：月10枚、無制限' },
      { label: '承認要否', key: 'approval', type: 'select', options: ['自動承認','要承認'] },
      { label: 'ステータス', key: 'status', type: 'select', options: ['有効','停止中','在庫切れ'] }
    ]
  },
  skillnode: {
    newTitle: '＋ スキルノード追加',
    editTitle: 'スキルノード編集',
    fields: [
      { label: 'ステップ', key: 'step', type: 'select', options: ['STEP 1','STEP 2','STEP 3','GOAL'] },
      { label: 'スキル名', key: 'name', type: 'text', placeholder: '例：品質管理', required: true },
      { label: 'アイコン', key: 'icon', type: 'text', placeholder: '例：🔧' },
      { label: 'スコア算出ロジック', key: 'formula', type: 'textarea', placeholder: '例：AVG(score) × 0.7 + COUNT(certs) × 0.3' },
      { label: 'データソース', key: 'source', type: 'text', placeholder: '例：evaluations + certifications' },
      { label: '開放条件', key: 'unlock', type: 'text', placeholder: '例：安全管理 ≥ 80pt' }
    ]
  },
  title: {
    newTitle: '＋ 新規称号追加',
    editTitle: '称号編集',
    fields: [
      { label: 'アイコン', key: 'icon', type: 'text', placeholder: '例：🔥 🛡️ ⚡' },
      { label: '称号名', key: 'name', type: 'text', placeholder: '例：安全の鬼', required: true },
      { label: 'レアリティ', key: 'rarity', type: 'select', options: ['★★★ 金','★★☆ 銀','★☆☆ 銅'] },
      { label: '獲得条件', key: 'condition', type: 'textarea', placeholder: '例：安全管理スキル Lv.90 到達' },
      { label: '報酬pt', key: 'reward', type: 'text', placeholder: '例：200' }
    ]
  }
};

function openAdminForm(type, target) {
  playPop();
  adminFormType = type;
  adminFormTarget = target;
  const config = adminFormConfig[type];
  if (!config) return;

  const isNew = (target === 'new');
  document.getElementById('adminFormTitle').textContent = isNew ? config.newTitle : config.editTitle + '：' + target;

  let html = '<div style="display:flex;flex-direction:column;gap:12px;">';
  config.fields.forEach(function(f) {
    html += '<div>';
    html += '<label style="font-size:12px;font-weight:700;color:var(--sub);display:block;margin-bottom:4px;">' + f.label;
    if (f.required) html += ' <span style="color:var(--p1);">*必須</span>';
    html += '</label>';

    if (f.type === 'readonly') {
      const val = isNew ? f.newVal : target;
      html += '<div style="background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:8px 12px;font-size:13px;color:var(--muted);">' + val + '</div>';
    } else if (f.type === 'select') {
      html += '<select style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;">';
      f.options.forEach(function(opt) {
        html += '<option>' + opt + '</option>';
      });
      html += '</select>';
    } else if (f.type === 'textarea') {
      html += '<textarea rows="2" placeholder="' + (f.placeholder || '') + '" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;resize:vertical;">' + (isNew ? '' : '') + '</textarea>';
    } else {
      const val = (!isNew && f.key === 'name') ? target : '';
      html += '<input type="text" value="' + val + '" placeholder="' + (f.placeholder || '') + '" style="width:100%;padding:8px 12px;border:1px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;">';
    }
    html += '</div>';
  });
  html += '</div>';

  document.getElementById('adminFormBody').innerHTML = html;
  document.getElementById('adminFormOverlay').classList.add('show');
  gsap.fromTo('#adminFormOverlay .fulllist-popup',
    { scale:0.9, opacity:0 },
    { scale:1, opacity:1, duration:0.3, ease:'back.out(1.4)' }
  );
}

function closeAdminFormModal(e, force) {
  if (force || (e && e.target === document.getElementById('adminFormOverlay'))) {
    document.getElementById('adminFormOverlay').classList.remove('show');
  }
}

function submitAdminForm() {
  playChord();
  var isNew = (adminFormTarget === 'new');
  var typeLabels = {
    employee: '社員', site: '現場', quest: 'クエスト',
    reward: '報酬アイテム', skillnode: 'スキルノード', title: '称号'
  };
  var label = typeLabels[adminFormType] || 'データ';

  /* --- フォームから値を読み取る --- */
  var overlay = document.getElementById('adminFormOverlay');
  var inputs = overlay.querySelectorAll('input, select, textarea');
  var vals = {};
  var config = adminFormConfig[adminFormType];
  if (config) {
    config.fields.forEach(function(f, i) {
      var el = inputs[i];
      vals[f.key] = el ? (el.value || el.textContent || '') : '';
    });
  }

  /* --- 必須チェック --- */
  var missing = false;
  if (config) {
    config.fields.forEach(function(f) {
      if (f.required && (!vals[f.key] || vals[f.key].trim() === '')) missing = true;
    });
  }
  if (missing) {
    showToast('⚠️', '入力エラー', '必須項目を入力してください', 'warn');
    return;
  }

  /* --- テーブル行の生成・更新 --- */
  var tbodyId = 'adminTbody_' + adminFormType;
  var tbody = document.getElementById(tbodyId);

  if (isNew && tbody) {
    var tr = document.createElement('tr');
    tr.innerHTML = buildAdminRow(adminFormType, vals, true);
    tbody.insertBefore(tr, tbody.firstChild);
    gsap.fromTo(tr, { opacity:0, y:-10 }, { opacity:1, y:0, duration:0.4, ease:'back.out(1.4)' });
  } else if (!isNew && tbody) {
    /* 既存行を探して更新 */
    var rows = tbody.querySelectorAll('tr');
    for (var i = 0; i < rows.length; i++) {
      var nameCell = rows[i].querySelector('td:nth-child(2)');
      if (nameCell && nameCell.textContent.indexOf(adminFormTarget) !== -1) {
        rows[i].innerHTML = buildAdminRow(adminFormType, vals, false);
        gsap.fromTo(rows[i], { background:'rgba(10,143,110,0.15)' }, { background:'transparent', duration:1.2 });
        break;
      }
    }
  }

  closeAdminFormModal(null, true);
  if (isNew) {
    showToast('✅', label + '登録完了', '新しい' + label + 'を登録しました', 'success');
  } else {
    showToast('✅', label + '更新完了', '「' + adminFormTarget + '」の情報を更新しました', 'success');
  }
}

/* --- 各タイプ別のHTML行を生成 --- */
function buildAdminRow(type, v, isNew) {
  var name = v.name || '（未入力）';
  var editBtn = '<button class="btn btn-ghost" style="font-size:10px;padding:2px 8px;" onclick="openAdminForm(\'' + type + '\',\'' + name.replace(/'/g, "\\'") + '\')">編集</button>';
  var now = new Date();
  var dateStr = now.getFullYear() + '/' + ('0'+(now.getMonth()+1)).slice(-2) + '/' + ('0'+now.getDate()).slice(-2);

  if (type === 'employee') {
    var roleIcons = { '管理者':'👑 管理者', '現場責任者':'🦺 現場責任者', '一般社員':'👷 一般社員' };
    var role = v.role || '一般社員';
    var roleTag = roleIcons[role] || role;
    var roleBg = role === '管理者' ? 'var(--p1-light);color:var(--p1)' : role === '現場責任者' ? 'var(--p2-light);color:var(--p2)' : 'var(--p3-light);color:var(--p3)';
    var status = v.status || '有効';
    var stBg = status === '有効' ? 'var(--p3-light);color:var(--p3)' : 'rgba(255,215,0,0.15);color:var(--gold)';
    return '<td style="font-size:11px;color:var(--muted);">' + (v.id || 'SKR-043') + '</td>' +
      '<td style="font-weight:700;">' + name + '</td>' +
      '<td><span class="tag" style="background:' + roleBg + ';">' + roleTag + '</span></td>' +
      '<td style="font-size:11px;">' + (v.email || '') + '</td>' +
      '<td>' + (v.team || '─') + '</td>' +
      '<td style="font-size:11px;">' + dateStr + ' 00:00</td>' +
      '<td><span class="tag" style="background:' + stBg + ';">' + status + '</span></td>' +
      '<td>' + editBtn + '</td>';
  }
  if (type === 'site') {
    var st = v.status || '順調';
    var stColors = { '順調':'var(--p3)', '注意':'var(--p2)', '遅延':'var(--p1)', '完了':'var(--muted)' };
    var stIcons = { '順調':'🟢', '注意':'🟡', '遅延':'🔴', '完了':'✅' };
    var c = stColors[st] || 'var(--p3)';
    return '<td style="font-size:11px;color:var(--muted);">' + (v.id || 'site_020') + '</td>' +
      '<td style="font-weight:700;">🏗️ ' + name + '</td>' +
      '<td style="font-size:11px;">' + (v.address || '') + '</td>' +
      '<td>' + (v.team || '') + '</td>' +
      '<td style="font-size:11px;">' + (v.start || '') + '〜' + (v.end || '') + '</td>' +
      '<td style="font-weight:700;color:' + c + ';">0%</td>' +
      '<td><span class="tag" style="background:' + c + '22;color:' + c + ';">' + (stIcons[st]||'') + ' ' + st + '</span></td>' +
      '<td>' + editBtn + '</td>';
  }
  if (type === 'quest') {
    return '<td style="font-size:11px;color:var(--muted);">' + (v.id || 'Q-2026-049') + '</td>' +
      '<td style="font-weight:700;">' + name + '</td>' +
      '<td style="font-size:11px;">' + (v.site || '') + '</td>' +
      '<td style="font-weight:700;color:var(--p2);">' + (v.target || '0') + '</td>' +
      '<td>' + (v.unit || '㎡') + '</td>' +
      '<td style="font-size:11px;">' + (v.deadline || '') + '</td>' +
      '<td style="font-weight:700;color:#7C3AED;">' + (v.reward || '0') + 'pt</td>' +
      '<td><span class="tag" style="background:var(--p2-light);color:var(--p2);">⚔️ 進行中 0%</span></td>' +
      '<td>' + editBtn + '</td>';
  }
  if (type === 'reward') {
    var icon = v.icon || '🎁';
    var stR = v.status || '有効';
    var stRBg = stR === '有効' ? 'var(--p3-light);color:var(--p3)' : stR === '在庫切れ' ? 'rgba(255,215,0,0.15);color:var(--gold)' : 'rgba(255,215,0,0.15);color:var(--gold)';
    var appr = v.approval || '自動承認';
    var apprBg = appr === '自動承認' ? 'var(--p3-light);color:var(--p3)' : 'var(--p1-light);color:var(--p1)';
    return '<td style="font-size:24px;">' + icon + '</td>' +
      '<td style="font-weight:700;">' + name + '</td>' +
      '<td style="font-weight:700;color:#7C3AED;">' + (v.points || '0') + 'pt</td>' +
      '<td style="font-size:12px;">' + (v.stock || '無制限') + '</td>' +
      '<td><span class="tag" style="background:' + apprBg + ';">' + appr + '</span></td>' +
      '<td>0回</td>' +
      '<td><span class="tag" style="background:' + stRBg + ';">' + stR + '</span></td>' +
      '<td>' + editBtn + '</td>';
  }
  if (type === 'skillnode') {
    var step = v.step || 'STEP 1';
    var stepColors = { 'STEP 1':'var(--p3-light);color:var(--p3)', 'STEP 2':'var(--p2-light);color:var(--p2)', 'STEP 3':'var(--p4-light);color:var(--p4)', 'GOAL':'rgba(255,215,0,0.15);color:var(--gold)' };
    var sBg = stepColors[step] || 'var(--p3-light);color:var(--p3)';
    var sIcon = v.icon || '🔧';
    return '<td><span class="tag" style="background:' + sBg + ';">' + step + '</span></td>' +
      '<td style="font-weight:700;">' + sIcon + ' ' + name + '</td>' +
      '<td style="font-size:11px;">' + (v.formula || '') + '</td>' +
      '<td style="font-size:11px;">' + (v.source || '') + '</td>' +
      '<td style="font-size:11px;">' + (v.unlock || '─') + '</td>' +
      '<td>' + editBtn + '</td>';
  }
  if (type === 'title') {
    var icon = v.icon || '🏅';
    var rarity = v.rarity || '★☆☆ 銅';
    var rColor = rarity.indexOf('金') !== -1 ? 'var(--gold)' : rarity.indexOf('銀') !== -1 ? 'var(--p3)' : 'var(--bronze)';
    return '<td style="font-size:20px;">' + icon + '</td>' +
      '<td style="font-weight:700;">' + name + '</td>' +
      '<td><span style="color:' + rColor + ';font-weight:700;">' + rarity + '</span></td>' +
      '<td style="font-size:11px;">' + (v.condition || '') + '</td>' +
      '<td style="font-weight:700;color:#7C3AED;">' + (v.reward || '0') + 'pt</td>' +
      '<td>0名</td>' +
      '<td>' + editBtn + '</td>';
  }
  return '';
}

/* 社員マスタの静的フォームのキャンセル/保存（画面内インラインフォーム用） */
function cancelAdminForm() {
  playBlip();
  showToast('↩️', 'キャンセル', '編集をキャンセルしました', 'info');
}

function saveAdminForm() {
  playChord();
  showToast('✅', '保存完了', '社員情報を保存しました', 'success');
}