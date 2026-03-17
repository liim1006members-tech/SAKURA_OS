// ══════════════════════════════════════
// SAKURA OS ─ Supabase データ管理レイヤー
// ══════════════════════════════════════

const SUPABASE_URL = 'https://grjmvkeacjnufpszfdph.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdyam12a2VhY2pudWZwc3pmZHBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3NDUzNDIsImV4cCI6MjA4OTMyMTM0Mn0.qk7UywfbkwUszap5cQ0dt0lCNoGlMjNjRmtQGRJUjmo';

let supabase = null;

// Supabase初期化
function initSupabase() {
  if (window.supabase && window.supabase.createClient) {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('✅ Supabase初期化完了');
    return true;
  }
  console.warn('⚠️ Supabase SDK未読み込み');
  return false;
}

// ══════════════════════════════════════
//  データ取得関数群
// ══════════════════════════════════════

// 全社員取得
async function fetchEmployees() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('employees')
    .select('*, employee_params(*)')
    .order('employee_id');
  if (error) { console.error('社員取得エラー:', error); return []; }
  return data;
}

// 社員1名 + パラメータ + 称号
async function fetchEmployeeDetail(employeeId) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('employees')
    .select(`
      *,
      employee_params(*),
      employee_titles(*, titles(*)),
      certifications(*),
      attendance(*)
    `)
    .eq('employee_id', employeeId)
    .single();
  if (error) { console.error('社員詳細取得エラー:', error); return null; }
  return data;
}

// 全現場取得
async function fetchSites() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('sites')
    .select('*')
    .order('site_id');
  if (error) { console.error('現場取得エラー:', error); return []; }
  return data;
}

// クエスト取得
async function fetchQuests() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('quests')
    .select('*, sites(name, icon)')
    .order('created_at', { ascending: false });
  if (error) { console.error('クエスト取得エラー:', error); return []; }
  return data;
}

// 活動ログ取得（最新20件）
async function fetchActivityLogs(limit = 20) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*, employees(name)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) { console.error('活動ログ取得エラー:', error); return []; }
  return data;
}

// 称号マスタ取得
async function fetchTitles() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('titles')
    .select('*')
    .order('rarity');
  if (error) { console.error('称号取得エラー:', error); return []; }
  return data;
}

// ポイント台帳取得
async function fetchPointLedger(employeeUuid) {
  if (!supabase) return [];
  let query = supabase
    .from('point_ledger')
    .select('*, employees(name)')
    .order('created_at', { ascending: false });
  if (employeeUuid) query = query.eq('employee_id', employeeUuid);
  const { data, error } = await query;
  if (error) { console.error('ポイント台帳取得エラー:', error); return []; }
  return data;
}

// 報酬アイテム取得
async function fetchRewardItems() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('reward_items')
    .select('*')
    .eq('is_active', true)
    .order('cost_points');
  if (error) { console.error('報酬アイテム取得エラー:', error); return []; }
  return data;
}

// アラート取得（未解決のみ）
async function fetchAlerts() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('alerts')
    .select('*, sites(name), employees(name)')
    .eq('is_resolved', false)
    .order('created_at', { ascending: false });
  if (error) { console.error('アラート取得エラー:', error); return []; }
  return data;
}

// ══════════════════════════════════════
//  データ書き込み関数群
// ══════════════════════════════════════

// 出来高入力
async function submitWorkLog(employeeUuid, questUuid, siteUuid, quantity, unit) {
  if (!supabase) return null;
  const points = Math.round(quantity * 10);

  // 1. work_logs に INSERT
  const { data: log, error: logErr } = await supabase
    .from('work_logs')
    .insert({ employee_id: employeeUuid, quest_id: questUuid, site_id: siteUuid, quantity, unit, points_earned: points })
    .select()
    .single();
  if (logErr) { console.error('出来高登録エラー:', logErr); return null; }

  // 2. ポイント台帳に加算
  await supabase
    .from('point_ledger')
    .insert({ employee_id: employeeUuid, amount: points, reason: '出来高入力 ' + quantity + unit, category: 'work' });

  // 3. 活動ログに記録
  await supabase
    .from('activity_logs')
    .insert({ employee_id: employeeUuid, action: '出来高入力', description: '出来高 +' + quantity + unit + ' を入力（+' + points + 'pt）', icon: '📝' });

  console.log('✅ 出来高送信完了:', quantity, unit, '→', points, 'pt');
  return log;
}

// パラメータ更新
async function updateEmployeeParams(employeeUuid, params) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('employee_params')
    .update({
      technical: params.technical,
      judgment: params.judgment,
      safety: params.safety,
      communication: params.communication,
      stamina: params.stamina,
      responsibility: params.responsibility,
      updated_at: new Date().toISOString()
    })
    .eq('employee_id', employeeUuid)
    .select()
    .single();
  if (error) { console.error('パラメータ更新エラー:', error); return null; }
  return data;
}

// 称号付与
async function grantTitle(employeeUuid, titleUuid, grantedByUuid) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('employee_titles')
    .insert({ employee_id: employeeUuid, title_id: titleUuid, granted_by: grantedByUuid })
    .select('*, titles(*)')
    .single();
  if (error) { console.error('称号付与エラー:', error); return null; }

  // 活動ログに記録
  await supabase
    .from('activity_logs')
    .insert({ employee_id: employeeUuid, action: '称号獲得', description: '称号「' + data.titles.name + '」を獲得', icon: '🏅' });

  return data;
}

// 現場進捗更新
async function updateSiteProgress(siteUuid, progress, status) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('sites')
    .update({ progress, status, updated_at: new Date().toISOString() })
    .eq('id', siteUuid)
    .select()
    .single();
  if (error) { console.error('現場進捗更新エラー:', error); return null; }
  return data;
}

// 安全チェック送信
async function submitSafetyCheck(siteUuid, checkedByUuid, notes) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('safety_checks')
    .insert({ site_id: siteUuid, check_type: 'KY', status: 'completed', checked_by: checkedByUuid, checked_at: new Date().toISOString(), notes })
    .select()
    .single();
  if (error) { console.error('安全チェック送信エラー:', error); return null; }
  return data;
}

// ══════════════════════════════════════
//  リアルタイム購読（Supabase Realtime）
// ══════════════════════════════════════

function subscribeToWorkLogs(callback) {
  if (!supabase) return null;
  return supabase
    .channel('work_logs_changes')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'work_logs' }, payload => {
      console.log('📡 新しい出来高:', payload.new);
      if (callback) callback(payload.new);
    })
    .subscribe();
}

function subscribeToActivityLogs(callback) {
  if (!supabase) return null;
  return supabase
    .channel('activity_logs_changes')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_logs' }, payload => {
      console.log('📡 新しい活動:', payload.new);
      if (callback) callback(payload.new);
    })
    .subscribe();
}

// ══════════════════════════════════════
//  KPI集計関数
// ══════════════════════════════════════

async function fetchDashboardKPIs() {
  if (!supabase) return null;

  const [sitesRes, employeesRes, logsRes] = await Promise.all([
    supabase.from('sites').select('progress, status, safety_combo_days').neq('status', '未着手'),
    supabase.from('employees').select('id').neq('role', 'admin'),
    supabase.from('employee_titles').select('id', { count: 'exact', head: true })
  ]);

  const sites = sitesRes.data || [];
  const avgProgress = sites.length > 0 ? Math.round(sites.reduce((s, r) => s + r.progress, 0) / sites.length) : 0;
  const maxSafetyCombo = sites.length > 0 ? Math.max(...sites.map(s => s.safety_combo_days)) : 0;
  const totalEmployees = (employeesRes.data || []).length;
  const titleCount = logsRes.count || 0;

  return { avgProgress, maxSafetyCombo, totalEmployees, titleCount };
}

// ── 初期化実行 ──
document.addEventListener('DOMContentLoaded', () => {
  // Supabase SDKの読み込み待ち
  const checkInterval = setInterval(() => {
    if (initSupabase()) {
      clearInterval(checkInterval);
      console.log('🌸 SAKURA OS Supabase連携アクティブ');
      // リアルタイム購読開始
      subscribeToActivityLogs(null);
      subscribeToWorkLogs(null);
    }
  }, 100);
  // 5秒でタイムアウト
  setTimeout(() => clearInterval(checkInterval), 5000);
});
