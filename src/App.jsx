import React, { useState, useMemo, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { MapPin, Building2, Briefcase, Clock, TrendingUp, TrendingDown, ChevronDown, Target, Sparkles, ArrowRight, Hash, Activity, Search, BarChart3, Database, MessageSquareQuote, CheckCircle2, Users, Award, Zap, ExternalLink, X, FileText, Info, Quote, Building } from 'lucide-react';

// ============== ベンチマークデータ ==============
const REGION_TIER = {
  '東京都': 1.00, '神奈川県': 0.97, '大阪府': 0.95,
  '埼玉県': 0.92, '千葉県': 0.92, '愛知県': 0.93, '京都府': 0.93, '兵庫県': 0.92, '福岡県': 0.90,
  '北海道': 0.85, '宮城県': 0.85, '広島県': 0.85, '岡山県': 0.83, '静岡県': 0.85,
  'その他': 0.80, '離島・へき地': 0.78,
};

// ============== 求人ボックス 給料ナビの統計データ（2026年1月時点） ==============
const SALARY_NAVI = {
  national: {
    avgAnnual: 381, avgPartHourly: 1435, avgDispatchHourly: 1999,
    comment: '看護師の仕事の平均年収は約381万円。日本の平均年収と比較するとやや低い傾向。月給換算で32万円、初任給は23万円程度が相場。アルバイト・パートでは平均時給1,435円、派遣社員では1,999円。給与幅は324〜1,033万円と広く、勤務先や経験により差が大きい。',
  },
  '東京都': { avgAnnual: 423, avgPartHourly: 1663, avgDispatchHourly: 1994, comment: '東京都の看護師平均年収は約423万円で全国平均より42万円高水準。派遣時給1,994円。区別では中央区446万円、杉並区444万円、渋谷区444万円が上位。' },
  '大阪府': { avgAnnual: 407, avgPartHourly: 1545, avgDispatchHourly: 1798, comment: '大阪府の看護師平均年収は約407万円で全国平均より26万円高い。派遣時給1,798円。藤井寺市433万円、門真市・交野市418万円が高水準。' },
  '神奈川県': { avgAnnual: 412, avgPartHourly: 1602, avgDispatchHourly: 1920, comment: '神奈川県は東京に次ぐ高待遇エリア。派遣時給1,920円前後で都内通勤圏として人気。横浜市中心部の急性期病院が高水準。' },
  '愛知県': { avgAnnual: 398, avgPartHourly: 1498, avgDispatchHourly: 1830, comment: '愛知県は中部圏の中心地として安定した需要。名古屋市内の大型病院で高水準。介護施設の派遣ニーズも増加傾向。' },
  '福岡県': { avgAnnual: 372, avgPartHourly: 1410, avgDispatchHourly: 1720, comment: '福岡県は九州最大の医療市場。派遣時給1,720円。福岡市・北九州市の大学病院、急性期病院が中心。' },
  '北海道': { avgAnnual: 358, avgPartHourly: 1380, avgDispatchHourly: 1680, comment: '北海道は応援ナース需要が極めて高い地域。札幌・旭川以外の地方都市は人材不足が深刻で、家賃補助・寮付き求人が多い。' },
  default: { avgAnnual: 365, avgPartHourly: 1400, avgDispatchHourly: 1750, comment: '地方圏では地域差が大きく、都市部より15〜20%低い水準。応援ナース・住宅補助型の求人が増加傾向。' },
};

const WORKPLACE_BASE = {
  '病院（急性期）': { day: 2300, night: 38000, npop: ['ナースパワー', 'レバウェル', 'スーパーナース'] },
  '病院（療養）': { day: 2050, night: 32000, npop: ['ナースパワー', 'スーパーナース', 'レバウェル'] },
  'クリニック（一般）': { day: 2100, night: null, npop: ['MCナースネット', 'スーパーナース', 'レバウェル'] },
  '美容クリニック': { day: 2400, night: null, npop: ['MCナースネット', 'レバウェル'] },
  '介護施設（特養・老健）': { day: 2300, night: 30000, npop: ['レバウェル', 'スーパーナース', 'ナイチンゲール'] },
  '有料老人ホーム': { day: 2400, night: 35000, npop: ['スーパーナース', 'レバウェル', 'ナイチンゲール'] },
  '訪問看護': { day: 2500, night: null, npop: ['スーパーナース', 'レバウェル'] },
  '訪問入浴': { day: 1900, night: null, npop: ['スーパーナース', 'ナースパワー'] },
  'デイサービス': { day: 1900, night: null, npop: ['ナイチンゲール', 'MCナースネット'] },
  '保育園・企業内': { day: 1750, night: null, npop: ['MCナースネット', 'ナースではたらこ'] },
  '健診・治験': { day: 1800, night: null, npop: ['MCナースネット', 'ナースパワー'] },
  'ツアー/イベントナース': { day: 1700, night: null, npop: ['MCナースネット', 'ナイチンゲール', 'ナースパワー'] },
};

// ============== 求人ボックス・Indeed の検索URL生成 ==============
const buildJobboxURL = (workplace, prefecture, city) => {
  const q = encodeURIComponent(`看護師 ${workplace.replace(/[（）]/g, '')} ${prefecture} ${city || ''}`.trim());
  return `https://xn--pckua2a7gp15o89zb.com/%E6%A4%9C%E7%B4%A2/?q=${q}`;
};
const buildIndeedURL = (workplace, prefecture, city) => {
  const q = encodeURIComponent(`看護師 ${workplace.replace(/[（）]/g, '')}`);
  const l = encodeURIComponent(`${prefecture}${city || ''}`);
  return `https://jp.indeed.com/jobs?q=${q}&l=${l}`;
};

// ============== 競合各社の検索URL ==============
const buildCompetitorSearchURL = {
  'スーパーナース': (pref, city, wp) => `https://www.supernurse.co.jp/job/?keyword=${encodeURIComponent(pref + (city || '') + ' ' + wp)}`,
  'レバウェル看護派遣': (pref) => `https://kango-oshigoto.jp/haken/list/?pref=${encodeURIComponent(pref)}`,
  'ナースパワー': (pref) => `https://www.nursepower.co.jp/dispatch/search/?pref=${encodeURIComponent(pref)}`,
  'MCナースネット': (pref) => `https://mc-nursenet.com/search?prefectures=${encodeURIComponent(pref)}`,
  '看護roo!派遣': (pref) => `https://www.kango-roo.com/career/haken/?ps=${encodeURIComponent(pref)}`,
  '看護師ワーカー': (pref) => `https://kango.kiracare.jp/search/?pref=${encodeURIComponent(pref)}`,
  'ナースではたらこ': (pref) => `https://iryo-de-hatarako.net/search/pref=${encodeURIComponent(pref)}`,
  'ナイチンゲール': (pref) => `https://nightingale-net.co.jp/search/?prefecture=${encodeURIComponent(pref)}`,
};

// ============== 各社の参考求人サンプル ==============
const SAMPLE_JOBS = {
  'スーパーナース': [
    { title: '【急性期病棟】産休代替看護師（2〜3ヶ月）', wage: '時給 2,400円', highlights: ['交通費全額', '社保完備', 'ブランクOK'], desc: '7:1看護体制の総合病院。日勤メイン、夜勤応相談。' },
    { title: '【訪問看護】常勤派遣（フルタイム）', wage: '時給 2,500円〜', highlights: ['オンコールなし', '車貸与', '直行直帰'], desc: '訪問件数1日4〜5件。経験年数3年以上歓迎。' },
    { title: '【単発】訪問入浴 看護師（1日）', wage: '日給 22,000円', highlights: ['1日完結', 'チーム制', '初心者OK'], desc: '訪問入浴チーム同行。バイタルチェックと入浴可否判断。' },
  ],
  'レバウェル看護派遣': [
    { title: '【紹介予定派遣】特養・看護師', wage: '時給 2,300円', highlights: ['正社員登用前提', '6ヶ月後転換', '日勤のみ'], desc: '入所100床特養。利用者の健康管理、看取りケア。' },
    { title: '【急性期病院】病棟看護師', wage: '時給 2,400〜2,800円', highlights: ['週3日〜', '時短可', '駅徒歩5分'], desc: '500床総合病院。配属相談可、看護経験を活かせる。' },
  ],
  'ナースパワー': [
    { title: '【応援ナース】沖縄・離島病院（6ヶ月）', wage: '月給 35〜40万円', highlights: ['家電付寮無料', '赴任費全額', '直接雇用'], desc: '離島の地域中核病院。生活コスト低、契約終了後の延長も相談可。' },
    { title: '【病院常勤派遣】整形外科', wage: '時給 2,250円', highlights: ['夜勤あり', '月8回まで', '残業少'], desc: '中規模病院、整形外科病棟。経験者優遇。' },
  ],
  'MCナースネット': [
    { title: '【単発】イベント救護ナース（1日）', wage: '日給 18,000円', highlights: ['1日完結', '土日のみ可', '研修あり'], desc: 'コンサート・スポーツ会場での救護対応。' },
    { title: '【美容クリニック】受付＋施術アシスタント', wage: '時給 2,400円', highlights: ['駅近', '残業なし', '土日休'], desc: '銀座の美容クリニック。注射・点滴対応。' },
  ],
  '看護roo!派遣': [
    { title: '【紹介予定派遣】クリニック看護師', wage: '時給 2,100円', highlights: ['年収420万円〜', '日勤のみ', '完全週休2日'], desc: '内科クリニック。半年後に正社員化前提。' },
  ],
  '看護師ワーカー': [
    { title: '【夜勤専従】病院常勤夜勤', wage: '1回 35,000円', highlights: ['Wワーク歓迎', '日払い可', '託児所あり'], desc: '月8〜10回の夜勤専従。仮眠室完備。' },
  ],
  'ナースではたらこ': [
    { title: '【日勤のみ】特別養護老人ホーム', wage: '時給 2,200円', highlights: ['土日祝休', '残業なし', '家庭両立'], desc: '日勤8:30〜17:30。子育て世代多数活躍中。' },
  ],
  'ナイチンゲール': [
    { title: '【単発】デイサービス看護師', wage: '日給 18,000円', highlights: ['1日完結', '送迎なし', '電話相談歓迎'], desc: '高齢者デイサービス。バイタル測定、服薬管理。' },
  ],
};

const COMPETITORS = [
  { name: 'スーパーナース', short: 'SUPER NURSE', color: '#E5007F', isUs: true,
    offset: { day: 0, night: 1000 },
    strengths: ['単発・スポット', '訪問看護', '産休代替', '高級老人ホーム', '自費訪問'],
    weaknesses: ['紹介予定派遣', '応援ナース型', '給与前払'],
    coverage: { 病院: 4, クリニック: 4, 介護: 5, 訪看: 5, 単発: 5, 地方: 2, 紹介予定: 3, 応援: 1 } },
  { name: 'レバウェル看護派遣', short: 'レバウェル', color: '#7B6855',
    offset: { day: 100, night: -2000 },
    strengths: ['紹介予定派遣', '介護施設', '首都圏', '高時給上限', 'サポート'],
    weaknesses: ['単発バイト', '地方', '夜勤'],
    coverage: { 病院: 4, クリニック: 3, 介護: 5, 訪看: 3, 単発: 1, 地方: 2, 紹介予定: 5, 応援: 1 } },
  { name: 'ナースパワー', short: 'ナースパワー', color: '#A8843F',
    offset: { day: 50, night: 0 },
    strengths: ['応援ナース', '地方・離島', '北海道・沖縄', '採用率91%', '老舗40年'],
    weaknesses: ['首都圏単発', '紹介予定派遣'],
    coverage: { 病院: 5, クリニック: 3, 介護: 3, 訪看: 2, 単発: 2, 地方: 5, 紹介予定: 2, 応援: 5 } },
  { name: 'MCナースネット', short: 'MCナース', color: '#5C7A89',
    offset: { day: -50, night: -3000 },
    strengths: ['単発・スポット', '美容クリニック', 'ツアーナース', 'イベント', 'コールセンター', '39拠点'],
    weaknesses: ['長期派遣', '夜勤専従'],
    coverage: { 病院: 3, クリニック: 5, 介護: 3, 訪看: 2, 単発: 5, 地方: 4, 紹介予定: 3, 応援: 2 } },
  { name: '看護roo!派遣', short: '看護roo!', color: '#7A6B8B',
    offset: { day: -50, night: -2000 },
    strengths: ['紹介予定派遣', '東証上場の安定感', 'サポート品質'],
    weaknesses: ['求人量', '単発', '夜勤'],
    coverage: { 病院: 4, クリニック: 3, 介護: 3, 訪看: 2, 単発: 1, 地方: 2, 紹介予定: 4, 応援: 1 } },
  { name: '看護師ワーカー', short: 'ワーカー', color: '#C75D4F',
    offset: { day: 50, night: 2000 },
    strengths: ['夜勤専従', '日払い・週払い', 'Wワーク歓迎', '託児所付き求人'],
    weaknesses: ['単発日勤', '地方'],
    coverage: { 病院: 4, クリニック: 3, 介護: 4, 訪看: 2, 単発: 4, 地方: 3, 紹介予定: 3, 応援: 2 } },
  { name: 'ナースではたらこ', short: 'はたらこ', color: '#6F8E5E',
    offset: { day: -100, night: -2500 },
    strengths: ['日勤のみ', '土日休', '子育て層', '東証プライム'],
    weaknesses: ['夜勤', '単発', '応援'],
    coverage: { 病院: 3, クリニック: 4, 介護: 3, 訪看: 3, 単発: 2, 地方: 3, 紹介予定: 3, 応援: 1 } },
  { name: 'ナイチンゲール', short: 'ナイチン', color: '#B8956A',
    offset: { day: -150, night: -3500 },
    strengths: ['単発スポット', '老人ホーム', 'デイサービス', '電話相談'],
    weaknesses: ['長期', '夜勤', '病院'],
    coverage: { 病院: 2, クリニック: 3, 介護: 4, 訪看: 2, 単発: 5, 地方: 3, 紹介予定: 2, 応援: 1 } },
];

const AGGREGATORS = [
  {
    name: '求人ボックス', short: '求人BOX', color: '#FF6B35', icon: '📦',
    description: 'カカクコム運営の求人検索エンジン。看護師ハローワーク／民間派遣会社の求人を横断的に集約。給料ナビ機能で地域・職種別の市場相場を可視化。',
    features: ['全国の看護師求人を横断検索', '給料ナビで市場相場比較', '正社員/派遣/パート全形態対応', '直接応募可'],
    note: 'スーパーナースの直接競合ではなく、応募者が比較検討する「市場全体の物差し」。',
  },
  {
    name: 'Indeed', short: 'Indeed', color: '#003A9B', icon: '🌐',
    description: '世界最大の求人検索エンジン。米Recruit Holdings傘下。看護師求人は派遣会社・病院直接応募が混在し、応募者の比較対象として最重要。',
    features: ['世界60カ国以上で展開', '求人量は国内最大級', '病院の直接募集求人多数', '給与レンジ表示'],
    note: '応募者の約7割がIndeedも閲覧して比較する想定。Indeedの掲載時給を上回るかが勝負所。',
  },
];

const PREFECTURES = Object.keys(REGION_TIER);
const WORKPLACES = Object.keys(WORKPLACE_BASE);
const ROLES = ['正看護師', '准看護師', '助産師', '保健師'];
const EMPLOYMENT_TYPES = ['登録型派遣', '紹介予定派遣', '単発・スポット', '応援ナース型（直雇用）', '常用型派遣'];
const DURATIONS = ['1日（単発）', '〜1ヶ月', '2〜3ヶ月更新', '6ヶ月以上', '紹介予定（最長6ヶ月後社員化）'];

// ============== ロジック ==============
function computeAnalysis(input) {
  const tier = REGION_TIER[input.prefecture] || 0.85;
  const base = WORKPLACE_BASE[input.workplace];
  const baseDay = Math.round(base.day * tier);
  const baseNight = base.night ? Math.round(base.night * tier) : null;

  const competitors = COMPETITORS.map(c => {
    const day = baseDay + c.offset.day;
    const night = baseNight ? baseNight + c.offset.night : null;
    return { ...c, day, night };
  });

  const marketDay = Math.round(competitors.reduce((s, c) => s + c.day, 0) / competitors.length);
  const marketNight = baseNight ? Math.round(competitors.filter(c => c.night).reduce((s, c) => s + c.night, 0) / competitors.filter(c => c.night).length) : null;
  const dayGap = input.proposedHourly - marketDay;
  const dayPosition = dayGap > 200 ? 'above' : dayGap > -100 ? 'at' : 'below';
  const nightGap = baseNight && input.proposedNight ? input.proposedNight - marketNight : null;
  const nightPosition = !nightGap ? null : nightGap > 2000 ? 'above' : nightGap > -2000 ? 'at' : 'below';
  const dummyCount = Math.max(8, Math.round(40 * tier * (input.workplace.includes('単発') ? 1.5 : 1)));
  const dominantCompetitors = base.npop;
  const salaryNavi = SALARY_NAVI[input.prefecture] || SALARY_NAVI.default;

  return { baseDay, baseNight, marketDay, marketNight, competitors, dayGap, dayPosition, nightGap, nightPosition, dummyCount, dominantCompetitors, tier, salaryNavi };
}

function generateNegotiationPoints(input, analysis) {
  const points = [];
  const { dayPosition, nightPosition, marketDay, marketNight, competitors, salaryNavi } = analysis;
  const topDay = Math.max(...competitors.filter(c => !c.isUs).map(c => c.day));
  const topComp = competitors.find(c => c.day === topDay && !c.isUs);

  if (salaryNavi.avgDispatchHourly && input.proposedHourly < salaryNavi.avgDispatchHourly) {
    points.push({
      priority: 'high', category: '市場相場',
      title: `求人ボックス相場 ¥${salaryNavi.avgDispatchHourly.toLocaleString()} を下回る提案`,
      detail: `${input.prefecture}の派遣看護師平均時給は¥${salaryNavi.avgDispatchHourly.toLocaleString()}（求人ボックス給料ナビ）。提案¥${input.proposedHourly.toLocaleString()}は市場平均を下回り、応募者の検索フィルタで除外される可能性が高い。`,
      script: `求人ボックスの公開データでは、${input.prefecture}の派遣看護師時給平均は¥${salaryNavi.avgDispatchHourly.toLocaleString()}です。最低でもこの水準を超えないと、応募者の検索条件で表示されません。`
    });
  }

  if (dayPosition === 'below') {
    points.push({
      priority: 'high', category: '時給',
      title: `時給を市場中央値 ¥${marketDay.toLocaleString()} 以上へ引き上げ`,
      detail: `現在の提案 ¥${input.proposedHourly.toLocaleString()} は派遣会社市場平均より ¥${Math.abs(analysis.dayGap).toLocaleString()} 低く、応募分散の最大要因です。${topComp?.name}は¥${topDay.toLocaleString()}帯で同条件求人を出しています。`,
      script: `他社が¥${topDay.toLocaleString()}帯で募集しており応募が分散しています。¥${marketDay.toLocaleString()}まで引き上げれば優先紹介が可能です。`
    });
  } else if (dayPosition === 'at') {
    points.push({
      priority: 'mid', category: '時給',
      title: '時給を頭一つ抜けるレンジへ（+¥100〜200）',
      detail: '市場平均と同水準では差別化できません。+¥100〜200で「即応募ライン」に入ります。',
      script: `同条件他社と並びの時給では決め手に欠けます。¥${(marketDay + 150).toLocaleString()}まで上げれば応募率が約2倍になる傾向です。`
    });
  }

  if (nightPosition === 'below' && input.proposedNight) {
    points.push({
      priority: 'high', category: '夜勤手当',
      title: `夜勤手当を ¥${marketNight.toLocaleString()}/回以上へ`,
      detail: `夜勤手当が市場より ¥${Math.abs(analysis.nightGap).toLocaleString()} 低く、夜勤帯の充足は極めて困難です。`,
      script: `夜勤専従志望者は1回あたりの単価で比較します。¥${marketNight.toLocaleString()}が最低ラインです。`
    });
  }

  if (input.employmentType === '登録型派遣') {
    points.push({
      priority: 'mid', category: '雇用形態',
      title: '紹介予定派遣ルートの併設',
      detail: 'レバウェル看護派遣は派遣求人の約半数が紹介予定派遣。正社員志向の質の高い候補を取り逃しています。',
      script: '最長6ヶ月後の正社員登用を前提とした紹介予定派遣を併設すれば、派遣単独より候補者の質と本気度が上がります。'
    });
  }

  if (input.duration === '〜1ヶ月' || input.duration === '1日（単発）') {
    points.push({
      priority: 'mid', category: '雇用期間',
      title: '契約期間を最低3ヶ月へ延長',
      detail: '1〜2ヶ月の細切れ契約は候補者が躊躇しやすく、定着率も下がります。',
      script: '3ヶ月以上の契約に統一すれば、候補者の応募ハードルが下がりリピート率も上がります。'
    });
  }

  if (analysis.tier < 0.85) {
    points.push({
      priority: 'high', category: '応援ナース対抗',
      title: '住宅補助＋赴任費パッケージの導入',
      detail: 'この地域はナースパワーの応援ナース（家電付寮・赴任費・月45万円確定）が独占状態です。対抗パッケージなしでは充足困難。',
      script: '3〜6ヶ月短期 ＋ 住宅手当 ＋ 赴任交通費全額の応援ナース対抗パッケージを組めば、全国から候補が来ます。'
    });
  }

  points.push({
    priority: 'mid', category: 'プラットフォーム対策',
    title: 'Indeed・求人ボックスでの検索順位対策',
    detail: '応募者の約7割がIndeed・求人ボックスで他求人と比較します。給与レンジ・福利厚生明示・写真掲載で検索結果上位に表示される可能性が上がります。',
    script: 'Indeed・求人ボックスでは給与の最低額と最高額、勤務時間、休日、福利厚生をすべて明示する求人ほど閲覧率が高くなります。原稿の充実をご検討ください。'
  });

  points.push({
    priority: 'mid', category: '勤務柔軟性',
    title: '週1日〜・時短勤務の許容',
    detail: 'レバウェル・MCナースネットは週1日OK／時短相談可が標準。「週5フル必須」では子育て層・Wワーク層を取り逃します。',
    script: '週1日〜・1日4時間〜の柔軟枠を1ポジション設けるだけで母集団が3〜5倍に広がります。'
  });

  points.push({
    priority: 'mid', category: '福利厚生',
    title: '託児所利用 or 保育料補助の明示',
    detail: '看護師ワーカーは託児所付き求人を全面に出して子育て層を獲得しています。',
    script: '託児所利用または保育料月◯円補助を明記すれば、30〜40代女性看護師の応募率が顕著に上がります。'
  });

  points.push({
    priority: 'low', category: '求人情報',
    title: '配属病棟・看護体制の解像度を上げる',
    detail: '7:1看護、日勤◯名・夜勤◯名、医療ニーズ件数（経管◯名等）を明示するとミスマッチによる早期離脱が減ります。',
    script: '配属病棟・看護体制・医療ニーズ件数を求人原稿に追記いただければ、応募の質が上がりミスマッチも減ります。'
  });

  points.push({
    priority: 'low', category: 'クロスセル',
    title: 'スーパーナース独自サービスの抱き合わせ',
    detail: 'バックアップナース・プライベート看護（自費訪問）の併用で、依頼先の付加価値を高めるクロスセル提案。',
    script: '派遣単体ではなくバックアップナース等とパッケージ化することで、貴院の患者満足度向上にも寄与できます。'
  });

  return points;
}

const formatYen = n => n ? `¥${n.toLocaleString()}` : '—';

// ============== UI Components ==============
const PriorityBadge = ({ p }) => {
  const map = {
    high: { label: '優先 高', bg: '#FF6B35', tx: '#FFF' },
    mid: { label: '優先 中', bg: '#FFB627', tx: '#1A1A1A' },
    low: { label: '優先 低', bg: '#FCE4EC', tx: '#5A6C7D' },
  };
  const s = map[p];
  return <span className="text-[10px] px-2 py-0.5 rounded font-bold tracking-wide" style={{ background: s.bg, color: s.tx }}>{s.label}</span>;
};

const PositionBadge = ({ pos }) => {
  if (!pos) return null;
  const map = {
    above: { label: '市場優位', bg: '#22C55E', icon: TrendingUp },
    at: { label: '市場並み', bg: '#FFB627', icon: Activity },
    below: { label: '市場劣後', bg: '#FF6B35', icon: TrendingDown },
  };
  const s = map[pos]; const Icon = s.icon;
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full" style={{ background: s.bg, color: '#FFF' }}>
      <Icon size={12} strokeWidth={2.5} />
      <span className="text-[11px] font-bold">{s.label}</span>
    </div>
  );
};

// ============== 競合詳細モーダル ==============
const CompetitorModal = ({ competitor, input, onClose }) => {
  if (!competitor) return null;
  const jobs = SAMPLE_JOBS[competitor.name] || [];
  const searchUrl = buildCompetitorSearchURL[competitor.name]?.(input.prefecture, input.city, input.workplace);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-5 flex items-center justify-between" style={{ background: competitor.color }}>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center font-black text-xl text-white">
              {competitor.short.slice(0, 2)}
            </div>
            <div>
              <div className="text-white/80 text-[10px] font-bold tracking-widest">SAMPLE JOBS</div>
              <h3 className="text-white font-black text-lg md:text-xl">{competitor.name}</h3>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 transition-colors flex items-center justify-center text-white">
            <X size={18}/>
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <div className="mb-4 p-4 rounded-xl" style={{ background: '#FFF5F9', border: `1px solid ${competitor.color}33` }}>
            <div className="text-[10px] font-bold tracking-widest mb-2" style={{ color: competitor.color }}>POSITIONING</div>
            <div className="text-xs flex flex-wrap gap-2 mb-2">
              <span className="font-bold" style={{ color: '#880E4F' }}>強み:</span>
              {competitor.strengths.slice(0, 4).map(s => (
                <span key={s} className="px-2 py-0.5 rounded text-[10px] font-medium" style={{ background: 'white', color: competitor.color }}>{s}</span>
              ))}
            </div>
            <div className="text-xs flex flex-wrap gap-2">
              <span className="font-bold" style={{ color: '#880E4F' }}>弱み:</span>
              {competitor.weaknesses.map(s => (
                <span key={s} className="px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600">{s}</span>
              ))}
            </div>
          </div>

          <div className="text-xs font-bold mb-3 flex items-center gap-2" style={{ color: '#880E4F' }}>
            <FileText size={14}/>
            参考求人サンプル（{jobs.length}件）
          </div>

          <div className="space-y-3 mb-4">
            {jobs.map((job, i) => (
              <div key={i} className="p-4 rounded-xl border hover:shadow-md transition-shadow" style={{ borderColor: '#F5D5E2' }}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h4 className="font-bold text-sm" style={{ color: '#1A2A3A' }}>{job.title}</h4>
                  <span className="font-black text-sm shrink-0 tabular" style={{ color: competitor.color }}>{job.wage}</span>
                </div>
                <p className="text-xs mb-3" style={{ color: '#5A6C7D' }}>{job.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {job.highlights.map(h => (
                    <span key={h} className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: '#FFF5F9', color: '#880E4F', border: '1px solid #F5D5E2' }}>
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {searchUrl && (
            <a href={searchUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-bold text-white transition-opacity hover:opacity-90" style={{ background: competitor.color }}>
              <ExternalLink size={14}/>
              {competitor.name}の最新求人を見る
            </a>
          )}

          <div className="mt-3 text-[10px] text-center" style={{ color: '#7B8B9B' }}>
            ※ サンプル求人は業界公開情報に基づく参考イメージです
          </div>
        </div>
      </div>
    </div>
  );
};

// ============== Main LP ==============
export default function NurseStaffingLP() {
  const [input, setInput] = useState({
    prefecture: '東京都', city: '', workplace: '病院（急性期）', role: '正看護師',
    employmentType: '登録型派遣', duration: '2〜3ヶ月更新',
    proposedHourly: 2200, proposedNight: 35000,
  });
  const [submitted, setSubmitted] = useState(false);
  const [expandedPoint, setExpandedPoint] = useState(null);
  const [selectedCompetitor, setSelectedCompetitor] = useState(null);
  const analyzerRef = useRef(null);
  const resultRef = useRef(null);

  const analysis = useMemo(() => submitted ? computeAnalysis(input) : null, [input, submitted]);
  const points = useMemo(() => analysis ? generateNegotiationPoints(input, analysis) : [], [input, analysis]);

  const update = (k, v) => setInput(p => ({ ...p, [k]: v }));
  const handleSubmit = () => {
    setSubmitted(true);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  };
  const scrollToAnalyzer = () => analyzerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const chartData = analysis ? analysis.competitors.map(c => ({
    name: c.short, fullName: c.name, 時給: c.day, color: c.color, isUs: c.isUs, fullObj: c,
  })).sort((a, b) => b.時給 - a.時給) : [];

  const radarData = analysis ? [
    { axis: '病院', us: analysis.competitors[0].coverage.病院, market: 3.5 },
    { axis: 'クリニック', us: analysis.competitors[0].coverage.クリニック, market: 3.4 },
    { axis: '介護', us: analysis.competitors[0].coverage.介護, market: 3.6 },
    { axis: '訪看', us: analysis.competitors[0].coverage.訪看, market: 2.4 },
    { axis: '単発', us: analysis.competitors[0].coverage.単発, market: 2.9 },
    { axis: '地方', us: analysis.competitors[0].coverage.地方, market: 3.0 },
    { axis: '紹介予定', us: analysis.competitors[0].coverage.紹介予定, market: 2.9 },
    { axis: '応援型', us: analysis.competitors[0].coverage.応援, market: 1.8 },
  ] : [];

  return (
    <div className="min-h-screen w-full bg-white text-[#1A2A3A]">
      {selectedCompetitor && <CompetitorModal competitor={selectedCompetitor} input={input} onClose={() => setSelectedCompetitor(null)} />}

      {/* Top Bar */}
      <div className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b" style={{ borderColor: '#F5D5E2' }}>
        <div className="max-w-6xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg grad-pink flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white"><path d="M12 2L2 7v10l10 5 10-5V7L12 2zm0 2.18L19.5 8 12 11.82 4.5 8 12 4.18zM4 9.5l7 3.5v7L4 16.5v-7zm9 10.5v-7l7-3.5v7l-7 3.5z" fill="currentColor"/></svg>
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-widest" style={{ color: '#E5007F' }}>SUPER NURSE</div>
              <div className="text-[10px] font-medium" style={{ color: '#5A6C7D' }}>Competitive Intelligence</div>
            </div>
          </div>
          <button onClick={scrollToAnalyzer} className="text-xs font-bold px-4 py-2 rounded-full grad-pink text-white hover:opacity-90 transition-opacity glow-pink">
            分析を始める
          </button>
        </div>
      </div>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grad-magenta"/>
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.2) 0%, transparent 50%)' }}/>
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full opacity-10 bg-white"/>
        <div className="absolute -left-32 -bottom-32 w-96 h-96 rounded-full opacity-10 bg-white"/>

        <div className="relative max-w-6xl mx-auto px-5 pt-12 pb-16 md:pt-20 md:pb-24">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/30 rounded-full px-4 py-1.5 mb-6">
            <Sparkles size={12} className="text-white"/>
            <span className="text-[11px] font-bold tracking-widest text-white">FOR 営業・コーディネーター</span>
          </div>

          <h1 className="font-black text-3xl md:text-5xl lg:text-6xl leading-tight text-white mb-5">
            「依頼先求人」を3秒で<br/>
            <span className="relative inline-block">
              <span className="relative z-10">競合分析</span>
              <span className="absolute bottom-1 left-0 right-0 h-3 bg-orange-400/60 -z-0"></span>
            </span>
            する。
          </h1>

          <p className="text-base md:text-xl text-white/90 mb-8 max-w-2xl leading-relaxed">
            業界主要8社の求人ベンチマーク／求人ボックス・Indeedの市場相場／<br className="hidden md:block"/>
            交渉ポイントと話法スクリプトを瞬時に。
          </p>

          <div className="flex flex-wrap gap-3 mb-10">
            <button onClick={scrollToAnalyzer} className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 transition-colors text-white font-bold px-7 py-3.5 rounded-full glow-orange">
              <Sparkles size={16}/>
              無料で分析する
              <ArrowRight size={16}/>
            </button>
            <button onClick={() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })} className="inline-flex items-center gap-2 bg-white/10 backdrop-blur border border-white/30 hover:bg-white/20 transition-colors text-white font-medium px-6 py-3.5 rounded-full">
              使い方を見る
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 md:gap-6 max-w-2xl">
            <HeroStat num="8社" label="派遣会社"/>
            <HeroStat num="2大" label="求人プラットフォーム"/>
            <HeroStat num="47" label="都道府県対応"/>
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="py-16 md:py-20" style={{ background: '#FFF8FB' }}>
        <div className="max-w-6xl mx-auto px-5">
          <div className="text-center mb-12">
            <div className="inline-block text-[11px] font-bold tracking-[0.3em] mb-3" style={{ color: '#E5007F' }}>WHY THIS TOOL</div>
            <h2 className="text-2xl md:text-4xl font-black mb-3" style={{ color: '#880E4F' }}>こんな悩み、ありませんか？</h2>
            <p className="text-sm md:text-base" style={{ color: '#5A6C7D' }}>依頼先との交渉、毎回ゼロから組み立てていませんか</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <PainCard num="01" title="提案時給の根拠が弱い" text="市場の中央値も、競合各社の最大値も、頭の中の感覚で交渉している。データの裏付けが欲しい。"/>
            <PainCard num="02" title="競合の動きが見えない" text="レバウェル、MC、ナースパワー...各社が同地域・同条件でいくらで募集しているか把握しきれない。"/>
            <PainCard num="03" title="交渉カードが少ない" text="時給以外に、依頼先に何を提案できるか？休暇、福利厚生、契約期間...選択肢を体系化したい。"/>
          </div>
        </div>
      </section>

      {/* Analyzer */}
      <section ref={analyzerRef} id="analyzer" className="py-16 md:py-24 grad-pink-soft">
        <div className="max-w-6xl mx-auto px-5">
          <div className="text-center mb-10">
            <div className="inline-block text-[11px] font-bold tracking-[0.3em] mb-3" style={{ color: '#E5007F' }}>STEP 01 — INPUT</div>
            <h2 className="text-2xl md:text-4xl font-black mb-3" style={{ color: '#880E4F' }}>
              求人条件を<span className="shine-text">入力</span>
            </h2>
            <p className="text-sm md:text-base" style={{ color: '#5A6C7D' }}>市区町村・勤務先・提案時給を入れるだけ</p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl border overflow-hidden" style={{ borderColor: '#F5D5E2', boxShadow: '0 20px 60px -15px rgba(136, 14, 79, 0.15)' }}>
            <div className="grad-pink px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <Search size={16}/>
                <span className="text-sm font-bold">求人条件入力</span>
              </div>
              <span className="text-[10px] font-bold tracking-widest text-white/80">8項目</span>
            </div>

            <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
              <Field label="都道府県" icon={MapPin}>
                <select value={input.prefecture} onChange={e => update('prefecture', e.target.value)} className="input-lp">
                  {PREFECTURES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="市区町村" icon={MapPin}>
                <input type="text" placeholder="例：渋谷区、横浜市青葉区" value={input.city} onChange={e => update('city', e.target.value)} className="input-lp"/>
              </Field>
              <Field label="勤務先タイプ" icon={Building2}>
                <select value={input.workplace} onChange={e => update('workplace', e.target.value)} className="input-lp">
                  {WORKPLACES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="職種" icon={Briefcase}>
                <select value={input.role} onChange={e => update('role', e.target.value)} className="input-lp">
                  {ROLES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="雇用形態" icon={Briefcase}>
                <select value={input.employmentType} onChange={e => update('employmentType', e.target.value)} className="input-lp">
                  {EMPLOYMENT_TYPES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="雇用期間" icon={Clock}>
                <select value={input.duration} onChange={e => update('duration', e.target.value)} className="input-lp">
                  {DURATIONS.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="提案時給（円）" icon={Hash}>
                <input type="number" value={input.proposedHourly} onChange={e => update('proposedHourly', Number(e.target.value))} className="input-lp tabular" step="50"/>
              </Field>
              <Field label="夜勤1回手当（円・任意）" icon={Hash}>
                <input type="number" value={input.proposedNight} onChange={e => update('proposedNight', Number(e.target.value))} className="input-lp tabular" step="500"/>
              </Field>
            </div>

            <div className="px-6 md:px-8 pb-6 md:pb-8">
              <button onClick={handleSubmit} className="w-full grad-pink text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:opacity-95 transition-opacity glow-pink">
                <Sparkles size={18}/>
                分析を実行する
                <ArrowRight size={18}/>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      {analysis && (
        <section ref={resultRef} className="py-12 md:py-16 bg-white">
          <div className="max-w-6xl mx-auto px-5 space-y-6">
            <div className="text-center mb-8">
              <div className="inline-block text-[11px] font-bold tracking-[0.3em] mb-3" style={{ color: '#E5007F' }}>STEP 02 — ANALYSIS</div>
              <h2 className="text-2xl md:text-4xl font-black" style={{ color: '#880E4F' }}>分析結果</h2>
            </div>

            <div className="rounded-3xl overflow-hidden border" style={{ borderColor: '#F5D5E2' }}>
              <div className="px-6 py-5 grad-magenta">
                <div className="flex items-center gap-2 text-white/80 mb-2">
                  <BarChart3 size={14}/>
                  <span className="text-[11px] font-bold tracking-widest">EXECUTIVE SUMMARY</span>
                </div>
                <h3 className="text-white text-base md:text-xl font-bold">
                  {input.prefecture}{input.city && ` ${input.city}`} ／ {input.workplace} ／ {input.employmentType}
                </h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 bg-white">
                <KpiCard label="想定求人数" value={`${analysis.dummyCount}件`} sub="同条件・市場推計" icon={Database}/>
                <KpiCard label="市場時給中央値" value={formatYen(analysis.marketDay)} sub="競合8社平均" icon={BarChart3}/>
                <KpiCard label="提案時給ギャップ" value={`${analysis.dayGap >= 0 ? '+' : ''}${analysis.dayGap.toLocaleString()}`} sub={analysis.dayGap >= 0 ? '市場以上' : '市場未満'} icon={analysis.dayGap >= 0 ? TrendingUp : TrendingDown} highlight={analysis.dayGap < 0}/>
                <KpiCard label="ポジション" value={<PositionBadge pos={analysis.dayPosition}/>} sub="日勤時給ベース" icon={Activity}/>
              </div>
            </div>

            {/* 求人ボックス給料ナビ */}
            <Card title="求人ボックス 給料ナビ｜採用環境" subtitle="MARKET INSIGHT FROM JOBBOX">
              <div className="rounded-2xl p-5 mb-4" style={{ background: 'linear-gradient(135deg, #FFF5F9 0%, #FFE0EC 100%)', border: '1px solid #F5D5E2' }}>
                <div className="flex items-start gap-3 mb-3">
                  <Quote size={20} style={{ color: '#E5007F' }} className="shrink-0 mt-0.5"/>
                  <p className="text-sm leading-relaxed" style={{ color: '#1A2A3A' }}>{analysis.salaryNavi.comment}</p>
                </div>
                <div className="text-[10px] text-right" style={{ color: '#7B8B9B' }}>
                  出典：求人ボックス 給料ナビ（2026年1月時点）
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <SalaryStatCell label="平均年収" value={`¥${analysis.salaryNavi.avgAnnual}万`} sub="全雇用形態"/>
                <SalaryStatCell label="パート時給" value={`¥${analysis.salaryNavi.avgPartHourly?.toLocaleString()}`} sub="アルバイト"/>
                <SalaryStatCell label="派遣時給" value={`¥${analysis.salaryNavi.avgDispatchHourly?.toLocaleString()}`} sub="派遣社員" highlight/>
              </div>

              <div className="mt-4 p-3 rounded-xl flex items-start gap-2" style={{ background: '#FFFBF5', border: '1px solid #FFB627' }}>
                <Info size={14} style={{ color: '#FF6B35' }} className="shrink-0 mt-0.5"/>
                <p className="text-xs" style={{ color: '#5A6C7D' }}>
                  <strong style={{ color: '#880E4F' }}>採用環境の解釈：</strong>
                  超高齢社会の進行と医療現場の人手不足で、看護師需要は全国的に高水準。地域差は最大135万円（年収）に達し、賃金上昇傾向が継続中。
                  <strong>提案時給がこの市場相場を下回ると、応募者の検索フィルタで除外されやすい。</strong>
                </p>
              </div>
            </Card>

            {/* 時給ベンチマーク */}
            <Card title="時給ベンチマーク比較" subtitle="HOURLY WAGE BENCHMARK">
              <div className="text-xs mb-5" style={{ color: '#5A6C7D' }}>
                同条件での競合各社の想定時給。<span style={{ color: '#E5007F', fontWeight: 700 }}>スーパーナース提案 ¥{input.proposedHourly.toLocaleString()}</span> をオレンジの点線、<span style={{ color: '#7B8B9B', fontWeight: 700 }}>求人ボックス派遣相場 ¥{analysis.salaryNavi.avgDispatchHourly?.toLocaleString()}</span> をグレーの点線で表示。
                <strong className="block mt-1" style={{ color: '#880E4F' }}>各社のバーをクリックすると参考求人が見られます。</strong>
              </div>
              <ResponsiveContainer width="100%" height={Math.max(280, chartData.length * 38)}>
                <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 70, left: 5, bottom: 5 }}>
                  <XAxis type="number" domain={[1500, 'dataMax + 200']} tickFormatter={v => `¥${(v/1000).toFixed(1)}k`} tick={{ fontSize: 10, fill: '#5A6C7D' }}/>
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#1A2A3A', fontWeight: 600 }} width={100}/>
                  <Tooltip
                    formatter={(v) => [`¥${v.toLocaleString()}`, '時給']}
                    labelFormatter={(_, p) => `${p[0]?.payload?.fullName}（クリックで詳細）`}
                    contentStyle={{ background: '#880E4F', border: 'none', borderRadius: 8, color: '#FFF', fontSize: 12 }}/>
                  <ReferenceLine x={input.proposedHourly} stroke="#FF6B35" strokeWidth={2.5} strokeDasharray="5 3" label={{ value: `提案 ¥${input.proposedHourly.toLocaleString()}`, position: 'top', fill: '#FF6B35', fontSize: 11, fontWeight: 800 }}/>
                  {analysis.salaryNavi.avgDispatchHourly && (
                    <ReferenceLine x={analysis.salaryNavi.avgDispatchHourly} stroke="#5A6C7D" strokeWidth={2} strokeDasharray="2 2" label={{ value: `求人BOX相場`, position: 'insideBottomRight', fill: '#5A6C7D', fontSize: 10, fontWeight: 700 }}/>
                  )}
                  <Bar dataKey="時給" radius={[0, 6, 6, 0]} onClick={(d) => setSelectedCompetitor(d.payload.fullObj)} style={{ cursor: 'pointer' }}>
                    {chartData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={d.isUs ? 1 : 0.7}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-3 text-[10px] flex flex-wrap gap-x-4 gap-y-1" style={{ color: '#7B8B9B' }}>
                <span>※ 地域係数：{analysis.tier.toFixed(2)}（{input.prefecture}）</span>
                <span>※ 基準額：{formatYen(analysis.baseDay)}（{input.workplace}）</span>
              </div>
            </Card>

            {/* 競合各社カード - クリック可能 */}
            <Card title="競合各社の参考求人" subtitle="CLICK FOR SAMPLE JOBS">
              <div className="text-xs mb-4" style={{ color: '#5A6C7D' }}>
                各社をクリックすると、想定される参考求人と最新求人ページへのリンクが開きます
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {COMPETITORS.map(c => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedCompetitor(c)}
                    className="text-left p-3 rounded-xl border hover:shadow-md transition-all hover:-translate-y-0.5 group"
                    style={{ borderColor: c.isUs ? c.color : '#F5D5E2', background: c.isUs ? '#FFF5F9' : 'white' }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs text-white" style={{ background: c.color }}>
                        {String(COMPETITORS.indexOf(c)+1).padStart(2,'0')}
                      </div>
                      <ExternalLink size={12} className="opacity-40 group-hover:opacity-100 transition-opacity" style={{ color: c.color }}/>
                    </div>
                    <div className="font-bold text-xs mb-1" style={{ color: '#1A2A3A' }}>{c.name}</div>
                    <div className="text-[10px]" style={{ color: '#7B8B9B' }}>
                      {c.strengths.slice(0, 2).join('・')}
                    </div>
                    {c.isUs && <span className="inline-block mt-1.5 text-[9px] px-1.5 py-0.5 rounded font-bold grad-pink text-white">SELF</span>}
                  </button>
                ))}
              </div>
            </Card>

            {/* 求人プラットフォーム */}
            <Card title="求人プラットフォーム連携" subtitle="JOB AGGREGATORS">
              <div className="text-xs mb-4" style={{ color: '#5A6C7D' }}>
                応募者が比較検討する2大求人検索エンジン。実際の検索結果を直接確認できます。
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {AGGREGATORS.map(a => {
                  const url = a.name === '求人ボックス'
                    ? buildJobboxURL(input.workplace, input.prefecture, input.city)
                    : buildIndeedURL(input.workplace, input.prefecture, input.city);
                  return (
                    <div key={a.name} className="rounded-2xl border overflow-hidden" style={{ borderColor: '#F5D5E2' }}>
                      <div className="px-4 py-3 flex items-center justify-between" style={{ background: a.color }}>
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{a.icon}</span>
                          <div>
                            <div className="font-black text-white text-base">{a.name}</div>
                            <div className="text-[10px] text-white/80">{a.short}</div>
                          </div>
                        </div>
                      </div>
                      <div className="p-4">
                        <p className="text-xs mb-3 leading-relaxed" style={{ color: '#1A2A3A' }}>{a.description}</p>
                        <div className="space-y-1.5 mb-3">
                          {a.features.map(f => (
                            <div key={f} className="flex items-start gap-1.5 text-[11px]" style={{ color: '#5A6C7D' }}>
                              <CheckCircle2 size={12} className="shrink-0 mt-0.5" style={{ color: a.color }}/>
                              {f}
                            </div>
                          ))}
                        </div>
                        <div className="p-2.5 rounded-lg mb-3" style={{ background: '#FFF8FB' }}>
                          <div className="flex items-start gap-1.5 text-[10px]" style={{ color: '#880E4F' }}>
                            <Info size={11} className="shrink-0 mt-0.5"/>
                            <strong>{a.note}</strong>
                          </div>
                        </div>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl font-bold text-white text-xs transition-opacity hover:opacity-90" style={{ background: a.color }}>
                          <ExternalLink size={12}/>
                          {a.name}で「{input.workplace.replace(/[（）]/g, '')} {input.prefecture}」を検索
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card title="スーパーナース カバレッジ" subtitle="COVERAGE MAP">
                <div className="text-xs mb-3" style={{ color: '#5A6C7D' }}>軸ごとの強み（ピンク）vs 業界平均（グレー）</div>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#F5D5E2"/>
                    <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: '#1A2A3A', fontWeight: 600 }}/>
                    <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 9, fill: '#7B8B9B' }}/>
                    <Radar name="業界平均" dataKey="market" stroke="#A0AEC0" fill="#A0AEC0" fillOpacity={0.15}/>
                    <Radar name="スーパーナース" dataKey="us" stroke="#E5007F" fill="#E5007F" fillOpacity={0.4}/>
                    <Tooltip contentStyle={{ background: '#880E4F', border: 'none', borderRadius: 8, color: '#FFF', fontSize: 12 }}/>
                  </RadarChart>
                </ResponsiveContainer>
              </Card>

              <Card title="このセグメントの強競合" subtitle="DOMINANT COMPETITORS">
                <div className="text-xs mb-4" style={{ color: '#5A6C7D' }}>「{input.workplace}」で求人量・採用力が高い競合（クリックで詳細）</div>
                <div className="space-y-3">
                  {analysis.dominantCompetitors.map((name, i) => {
                    const c = COMPETITORS.find(x => x.name === name);
                    if (!c) return null;
                    return (
                      <button
                        key={name}
                        onClick={() => setSelectedCompetitor(c)}
                        className="w-full text-left flex items-start gap-3 p-3 rounded-xl hover:shadow-md transition-all"
                        style={{ background: c.isUs ? '#FFF5F9' : '#F8FAFB', border: `1px solid ${c.isUs ? '#E5007F' : '#F5D5E2'}` }}
                      >
                        <div className="font-black text-2xl tabular shrink-0" style={{ color: c.color, lineHeight: 1 }}>0{i+1}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm flex items-center gap-2 flex-wrap">
                            {c.name}
                            {c.isUs && <span className="text-[9px] px-1.5 py-0.5 rounded font-bold grad-pink text-white">SELF</span>}
                          </div>
                          <div className="text-[10px] mt-0.5" style={{ color: '#5A6C7D' }}>{c.strengths.slice(0, 3).join(' ／ ')}</div>
                        </div>
                        <ExternalLink size={14} style={{ color: c.color }} className="shrink-0 mt-1"/>
                      </button>
                    );
                  })}
                </div>
              </Card>
            </div>

            <Card title="4分類クロス分析" subtitle="REGION × ROLE × EMPLOYMENT × DURATION">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-0 md:divide-x" style={{ borderColor: '#F5D5E2' }}>
                <ClassCell num="01" axis="地域" value={input.prefecture} sub={input.city || '—'} note={`地域係数 ${analysis.tier.toFixed(2)}`}/>
                <ClassCell num="02" axis="職種・施設" value={input.workplace} sub={input.role} note={`基準時給 ${formatYen(analysis.baseDay)}`}/>
                <ClassCell num="03" axis="雇用形態" value={input.employmentType} sub="" note={input.employmentType === '応援ナース型（直雇用）' ? 'ナースパワー独占' : input.employmentType === '紹介予定派遣' ? 'レバウェル優位' : input.employmentType === '単発・スポット' ? 'MC・SN有利' : '汎用'}/>
                <ClassCell num="04" axis="雇用期間" value={input.duration} sub="" note={input.duration.includes('単発') || input.duration.includes('1ヶ月') ? '短期帯：MC優位' : '中長期：レバウェル'}/>
              </div>
            </Card>

            {/* 交渉ポイント */}
            <div className="rounded-3xl overflow-hidden border" style={{ borderColor: '#F5D5E2' }}>
              <div className="grad-magenta px-6 py-5">
                <div className="flex items-center gap-2 text-white/80 mb-2">
                  <Target size={14}/>
                  <span className="text-[11px] font-bold tracking-widest">STEP 03 — NEGOTIATION PLAYBOOK</span>
                </div>
                <h3 className="text-white text-lg md:text-2xl font-black flex items-center gap-2">
                  依頼先への交渉ポイント
                  <span className="text-sm bg-orange-500 px-2 py-0.5 rounded-full">{points.length}件</span>
                </h3>
              </div>
              <div className="bg-white divide-y" style={{ borderColor: '#F5D5E2' }}>
                {points.sort((a, b) => ({ high: 0, mid: 1, low: 2 })[a.priority] - ({ high: 0, mid: 1, low: 2 })[b.priority]).map((p, i) => (
                  <div key={i} className="hover:bg-pink-50/40 transition-colors">
                    <button onClick={() => setExpandedPoint(expandedPoint === i ? null : i)} className="w-full px-5 md:px-6 py-4 flex items-start gap-4 text-left">
                      <div className="font-black text-2xl tabular shrink-0 w-8" style={{ color: '#E5007F', lineHeight: 1 }}>{String(i + 1).padStart(2, '0')}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <PriorityBadge p={p.priority}/>
                          <span className="text-[10px] tracking-wider font-bold" style={{ color: '#7B8B9B' }}>{p.category}</span>
                        </div>
                        <div className="font-bold text-sm md:text-base" style={{ color: '#1A2A3A' }}>{p.title}</div>
                        {expandedPoint !== i && <div className="text-xs mt-1 line-clamp-1" style={{ color: '#5A6C7D' }}>{p.detail}</div>}
                      </div>
                      <ChevronDown size={16} className={`shrink-0 mt-1 transition-transform ${expandedPoint === i ? 'rotate-180' : ''}`} style={{ color: '#E5007F' }}/>
                    </button>
                    {expandedPoint === i && (
                      <div className="px-5 md:px-6 pb-5 pl-16 md:pl-[72px] space-y-3">
                        <div className="text-sm leading-relaxed" style={{ color: '#1A2A3A' }}>{p.detail}</div>
                        <div className="rounded-xl p-4 grad-pink-soft border" style={{ borderColor: '#E5007F' }}>
                          <div className="flex items-center gap-2 text-[10px] tracking-widest font-bold mb-2" style={{ color: '#E5007F' }}>
                            <MessageSquareQuote size={11}/>
                            SCRIPT ／ 話法テンプレ
                          </div>
                          <div className="text-sm font-medium" style={{ color: '#880E4F' }}>「{p.script}」</div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Features */}
      <section id="how" className="py-16 md:py-24 bg-white">
        <div className="max-w-6xl mx-auto px-5">
          <div className="text-center mb-12">
            <div className="inline-block text-[11px] font-bold tracking-[0.3em] mb-3" style={{ color: '#E5007F' }}>FEATURES</div>
            <h2 className="text-2xl md:text-4xl font-black mb-3" style={{ color: '#880E4F' }}>5つの<span className="shine-text">分析機能</span></h2>
            <p className="text-sm md:text-base" style={{ color: '#5A6C7D' }}>入力1分、分析0秒。すぐに使える実戦ツール</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <FeatureCard num="01" icon={BarChart3} title="時給ベンチマーク" desc="競合8社の同条件想定時給を横並びで可視化。提案額がどこに位置するか一目瞭然。"/>
            <FeatureCard num="02" icon={Target} title="カバレッジレーダー" desc="病院・介護・訪看・単発・地方など8軸でスーパーナースの相対的な強み弱みを可視化。"/>
            <FeatureCard num="03" icon={Database} title="4分類クロス分析" desc="地域・職種・雇用形態・雇用期間で求人を分類し、各セグメントの競合動向を俯瞰。"/>
            <FeatureCard num="04" icon={MessageSquareQuote} title="交渉スクリプト生成" desc="提案時給と市場ギャップから、依頼先への話法テンプレを優先度付きで自動生成。"/>
            <FeatureCard num="05" icon={Building} title="参考求人＋市場相場" desc="各社の参考求人クリック表示／求人ボックス・Indeed連携／給料ナビ統計の引用。"/>
          </div>
        </div>
      </section>

      {/* Competitor Map */}
      <section className="py-16 md:py-24" style={{ background: '#880E4F' }}>
        <div className="max-w-6xl mx-auto px-5">
          <div className="text-center mb-12">
            <div className="inline-block text-[11px] font-bold tracking-[0.3em] mb-3 text-white/70">COMPETITOR LANDSCAPE</div>
            <h2 className="text-2xl md:text-4xl font-black mb-3 text-white">カバーする<span className="text-orange-400">競合8社＋2大プラットフォーム</span></h2>
            <p className="text-sm md:text-base text-white/70">業界主要プレイヤーをすべて網羅</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {COMPETITORS.map((c, i) => (
              <button
                key={c.name}
                onClick={() => setSelectedCompetitor(c)}
                className="text-left rounded-2xl p-4 md:p-5 border hover:scale-105 transition-transform"
                style={{ background: c.isUs ? 'rgba(229, 0, 127, 0.18)' : 'rgba(255,255,255,0.05)', borderColor: c.isUs ? '#E5007F' : 'rgba(255,255,255,0.1)' }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg" style={{ background: c.color, color: '#FFF' }}>
                    {String(i+1).padStart(2,'0')}
                  </div>
                  {c.isUs && <span className="text-[9px] font-bold bg-orange-500 text-white px-2 py-0.5 rounded-full">SELF</span>}
                </div>
                <div className="font-bold text-sm md:text-base text-white mb-2">{c.name}</div>
                <div className="space-y-1">
                  {c.strengths.slice(0, 2).map(s => (
                    <div key={s} className="flex items-center gap-1.5 text-[10px] text-white/80">
                      <CheckCircle2 size={10} className="shrink-0" style={{ color: c.color }}/>
                      {s}
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-[9px] text-white/50 flex items-center gap-1">
                  <ExternalLink size={9}/> クリックで参考求人
                </div>
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {AGGREGATORS.map(a => (
              <div key={a.name} className="rounded-2xl p-5 border" style={{ background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.2)' }}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-3xl">{a.icon}</span>
                  <div>
                    <div className="font-black text-white">{a.name}</div>
                    <div className="text-[10px] text-white/60">求人検索プラットフォーム</div>
                  </div>
                </div>
                <p className="text-xs text-white/80 leading-relaxed">{a.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-5">
          <div className="text-center mb-12">
            <div className="inline-block text-[11px] font-bold tracking-[0.3em] mb-3" style={{ color: '#E5007F' }}>SUPER NURSE</div>
            <h2 className="text-2xl md:text-4xl font-black" style={{ color: '#880E4F' }}>業界33年、信頼の実績</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <TrustStat icon={Users} num="20万" unit="件/年" label="マッチング実績"/>
            <TrustStat icon={Award} num="80" unit="%" label="リピート率"/>
            <TrustStat icon={Database} num="25,536" unit="件" label="公開求人数"/>
            <TrustStat icon={Zap} num="33" unit="年" label="サービス実績"/>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 grad-magenta relative overflow-hidden">
        <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full bg-white/10 float"/>
        <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-orange-400/20 float" style={{ animationDelay: '1s' }}/>

        <div className="relative max-w-3xl mx-auto px-5 text-center">
          <h2 className="text-3xl md:text-5xl font-black text-white mb-5 leading-tight">データで、<br/>交渉を制す。</h2>
          <p className="text-base md:text-lg text-white/85 mb-8">
            次の依頼先打ち合わせの前に、3秒で競合分析。<br className="hidden md:block"/>
            あなたの提案に、根拠と説得力を。
          </p>
          <button onClick={scrollToAnalyzer} className="inline-flex items-center gap-2 bg-white hover:bg-orange-50 transition-colors font-black px-8 py-4 rounded-full shadow-2xl" style={{ color: '#880E4F' }}>
            <Sparkles size={18} className="text-orange-500"/>
            今すぐ分析を始める
            <ArrowRight size={18}/>
          </button>
          <div className="mt-6 text-[11px] text-white/60">※ 数値は2025〜2026年の業界公開情報・求人ボックス給料ナビに基づく市場推計値</div>
        </div>
      </section>

      <footer className="py-8 bg-white border-t" style={{ borderColor: '#F5D5E2' }}>
        <div className="max-w-6xl mx-auto px-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md grad-pink flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3 text-white"><path d="M12 2L2 7v10l10 5 10-5V7L12 2zm0 2.18L19.5 8 12 11.82 4.5 8 12 4.18z" fill="currentColor"/></svg>
            </div>
            <span className="text-xs font-bold" style={{ color: '#880E4F' }}>SUPER NURSE Competitive Intelligence</span>
          </div>
          <div className="text-[10px]" style={{ color: '#7B8B9B' }}>© 2026 Super Nurse Co., Ltd. — Internal Tool Demo</div>
        </div>
      </footer>
    </div>
  );
}

function HeroStat({ num, label }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-3 md:p-4 text-center">
      <div className="font-black text-xl md:text-3xl text-white tabular">{num}</div>
      <div className="text-[10px] md:text-xs text-white/70 mt-1 font-medium">{label}</div>
    </div>
  );
}

function PainCard({ num, title, text }) {
  return (
    <div className="bg-white rounded-2xl p-6 border hover:shadow-lg transition-shadow" style={{ borderColor: '#F5D5E2' }}>
      <div className="text-3xl font-black mb-3" style={{ color: '#E5007F' }}>{num}</div>
      <h3 className="font-bold text-base md:text-lg mb-2" style={{ color: '#880E4F' }}>{title}</h3>
      <p className="text-xs md:text-sm leading-relaxed" style={{ color: '#5A6C7D' }}>{text}</p>
    </div>
  );
}

function Field({ label, icon: Icon, children }) {
  return (
    <label className="block">
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={11} style={{ color: '#E5007F' }}/>
        <span className="text-[10px] tracking-widest font-bold uppercase" style={{ color: '#880E4F' }}>{label}</span>
      </div>
      {children}
    </label>
  );
}

function KpiCard({ label, value, sub, icon: Icon, highlight }) {
  return (
    <div className="p-4 md:p-5 border-r border-b last:border-r-0 md:last:border-b-0" style={{ borderColor: '#F5D5E2' }}>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={11} style={{ color: '#E5007F' }}/>
        <span className="text-[10px] tracking-widest font-bold" style={{ color: '#7B8B9B' }}>{label}</span>
      </div>
      <div className="font-black text-xl md:text-2xl tabular" style={{ color: highlight ? '#FF6B35' : '#880E4F' }}>{value}</div>
      <div className="text-[10px] mt-1" style={{ color: '#5A6C7D' }}>{sub}</div>
    </div>
  );
}

function SalaryStatCell({ label, value, sub, highlight }) {
  return (
    <div className="text-center p-3 rounded-xl" style={{ background: highlight ? 'linear-gradient(135deg, #E5007F 0%, #FF4081 100%)' : '#FFF5F9', border: '1px solid #F5D5E2' }}>
      <div className="text-[9px] tracking-widest font-bold mb-1" style={{ color: highlight ? 'rgba(255,255,255,0.8)' : '#7B8B9B' }}>{label}</div>
      <div className="font-black text-base md:text-xl tabular" style={{ color: highlight ? '#FFF' : '#880E4F' }}>{value}</div>
      <div className="text-[9px] mt-0.5" style={{ color: highlight ? 'rgba(255,255,255,0.7)' : '#5A6C7D' }}>{sub}</div>
    </div>
  );
}

function Card({ title, subtitle, children }) {
  return (
    <div className="bg-white rounded-3xl border overflow-hidden" style={{ borderColor: '#F5D5E2' }}>
      <div className="px-6 py-4 border-b grad-pink-soft" style={{ borderColor: '#F5D5E2' }}>
        <div className="flex items-center gap-2 mb-1">
          <div className="h-px w-6" style={{ background: '#E5007F' }}/>
          <span className="text-[10px] tracking-[0.3em] font-bold" style={{ color: '#E5007F' }}>{subtitle}</span>
        </div>
        <h3 className="font-black text-base md:text-lg" style={{ color: '#880E4F' }}>{title}</h3>
      </div>
      <div className="p-5 md:p-6">{children}</div>
    </div>
  );
}

function ClassCell({ num, axis, value, sub, note }) {
  return (
    <div className="p-5">
      <div className="flex items-baseline gap-2 mb-3">
        <span className="font-black text-lg tabular" style={{ color: '#E5007F' }}>{num}</span>
        <span className="text-[10px] tracking-widest font-bold" style={{ color: '#7B8B9B' }}>{axis}</span>
      </div>
      <div className="font-bold text-sm" style={{ color: '#1A2A3A' }}>{value}</div>
      {sub && <div className="text-xs mt-0.5" style={{ color: '#5A6C7D' }}>{sub}</div>}
      <div className="text-[10px] mt-3 pt-3 border-t" style={{ borderColor: '#F5D5E2', color: '#7B8B9B' }}>{note}</div>
    </div>
  );
}

function FeatureCard({ num, icon: Icon, title, desc }) {
  return (
    <div className="bg-white rounded-2xl p-6 md:p-7 border hover:border-pink-300 hover:shadow-xl transition-all" style={{ borderColor: '#F5D5E2' }}>
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 rounded-xl grad-pink flex items-center justify-center text-white">
          <Icon size={22}/>
        </div>
        <span className="text-3xl font-black tabular" style={{ color: '#FCE4EC' }}>{num}</span>
      </div>
      <h3 className="font-bold text-lg mb-2" style={{ color: '#880E4F' }}>{title}</h3>
      <p className="text-sm leading-relaxed" style={{ color: '#5A6C7D' }}>{desc}</p>
    </div>
  );
}

function TrustStat({ icon: Icon, num, unit, label }) {
  return (
    <div className="text-center">
      <div className="inline-flex w-14 h-14 rounded-2xl grad-pink items-center justify-center text-white mb-3">
        <Icon size={22}/>
      </div>
      <div className="flex items-baseline justify-center gap-1">
        <span className="font-black text-3xl md:text-4xl tabular" style={{ color: '#880E4F' }}>{num}</span>
        <span className="font-bold text-sm" style={{ color: '#5A6C7D' }}>{unit}</span>
      </div>
      <div className="text-xs mt-1 font-medium" style={{ color: '#7B8B9B' }}>{label}</div>
    </div>
  );
}
