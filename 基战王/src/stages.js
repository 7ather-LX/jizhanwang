/* 基战王 · 关卡表
   线性推进：战前剧情 → 战斗 → 战后剧情 → 下一关。
   五关对手由 LX 指定：耄耋老师 / 叮咚鸡 / 溺捞鼠 / 大狗嚼 / 大运。
*/
'use strict';

var STAGES = [
  {
    id: 1,
    title: '第一关 · 耄耋老师',
    place: '后巷 · 夜晚',
    scene: 'alley',
    tint: null,
    foe: { key: 'maodie', name: '耄耋老师', hp: 130, speed: 118, jump: 520, scale: 0.90,
          bodyW: 122, ai: 'counter', dmgMul: 1.08 },
    storyBgm: 'maodie',
    todo: ''
  },
  {
    id: 2,
    title: '第二关 · 叮咚鸡',
    place: '菜市场 · 夜晚',
    scene: 'market',
    tint: 'rgba(240,190,110,.13)',
    foe: { key: 'dingdongji', name: '叮咚鸡', hp: 125, speed: 252, jump: 560, scale: 0.86,
          bodyW: 106, ai: 'harass', dmgMul: 0.98 },
    storyBgm: 'dingdongji',
  },
  {
    id: 3,
    title: '第三关 · 溺捞鼠',
    place: '健身房 · 夜晚',
    scene: 'gym',
    tint: 'rgba(150,120,200,.15)',
    foe: { key: 'nilao', name: '溺捞鼠', hp: 175, speed: 108, jump: 460, scale: 1.0, spriteH: 245,
          bodyW: 204, ai: 'tank', dmgMul: 1.5 },
    storyBgm: 'nilao',
  },
  {
    id: 4,
    title: '第四关 · 大狗嚼',
    place: '工地 · 夜晚',
    scene: 'site',
    tint: 'rgba(230,150,80,.15)',
    foe: { key: 'dagoujiao', name: '大狗嚼', hp: 180, speed: 118, jump: 520, scale: 0.98, spriteH: 185,
          bodyW: 138, ai: 'rush', dmgMul: 1.2 },
    storyBgm: 'dagoujiao',
  },
  {
    id: 5,
    adaptive: true,   // Boss 越打越聪明
    title: '第五关 · 大运',
    place: '环城路 · 夜晚',
    scene: 'road',
    tint: 'rgba(80,110,180,.18)',
    foe: { key: 'dayun', name: '大运', hp: 260, speed: 78, jump: 260, scale: 1, spriteH: 230,
          bodyW: 562, ai: 'tank', dmgMul: 1.2 },
    hidden: true, boss: true, rounds: 1, todo: ''
  },

  /* ===== 第二阶段 · 旷野（星空）—— 大运篇之后 ===== */
  {
    id: 6,
    adaptive: true,   // Boss 越打越聪明
    title: '第六关 · 外星龙',
    place: '旷野 · 星夜',
    scene: 'wild',
    tint: 'rgba(50,80,170,.13)',
    foe: { key: 'wailong', name: '外星龙', hp: 190, speed: 132, jump: 520, scale: 1.0, spriteH: 218,
          bodyW: 176, ai: 'rush', dmgMul: 1.22 },
    storyBgm: 'battle'
  },
  {
    id: 7,
    adaptive: true,   // Boss 越打越聪明
    title: '第七关 · 鱼人众',
    place: '旷野 · 星夜',
    scene: 'wild',
    tint: 'rgba(40,130,150,.14)',
    foe: { key: 'yuren', name: '鱼人众', hp: 60, speed: 260, jump: 560, scale: 0.88, spriteH: 178,
          bodyW: 104, ai: 'fishMelee', dmgMul: 0.85 },
    /* 波次战：一局一胜；2+2+3 共 7 人、七元素各登场一次。
       2 人波 = 1 近战 + 1 远程；3 人波 = 1 近战 + 2 远程 */
    waves: [
      [ { elem: 'fire', role: 'melee' },  { elem: 'water', role: 'ranged' } ],
      [ { elem: 'rock', role: 'melee' },  { elem: 'thunder', role: 'ranged' } ],
      [ { elem: 'ice', role: 'melee' },   { elem: 'grass', role: 'ranged' }, { elem: 'wind', role: 'ranged' } ]
    ],
    rounds: 1,
    storyBgm: 'yuren',
    battleBgm: 'battle'   // 剧情专属曲 → 战斗随机池，别沿用同一首
  },
  {
    id: 8,
    adaptive: true,   // Boss 越打越聪明
    title: '第八关 · 古神',
    place: '旷野 · 星夜',
    scene: 'wild',
    tint: 'rgba(110,55,150,.16)',
    foe: { key: 'gushen', name: '古神', hp: 175, speed: 148, jump: 560, scale: 1.05, spriteH: 238,
          bodyW: 152, ai: 'tank', dmgMul: 1.22 },
    storyBgm: 'gushen',
    battleBgm: 'battle'   // 剧情专属曲 → 战斗随机池
  },
  {
    id: 9,
    adaptive: true,   // Boss 越打越聪明
    title: '第九关 · 送葬的弗利撒',
    place: '旷野 · 深夜',
    scene: 'wild',
    tint: 'rgba(95,40,115,.18)',
    foe: { key: 'flisa', name: '送葬的弗利撒', hp: 205, speed: 236, jump: 640, scale: 1.02, spriteH: 216,
          bodyW: 132, ai: 'counter', dmgMul: 1.32 },
    /* 剧本战：第一战必输 → 图演出（爆炸/舔灰/炸毛+严肃曲）→ 金身无限血反杀 → 终幕 */
    script: 'flisa',
    noPerfect: true,   // 第一战必定失败，这一关不计入"全关卡 Perfect"
    rounds: 1,
    storyBgm: 'flisa_story',
    battleBgm: 'battle'
  },
  {
    id: 10,
    adaptive: true,
    title: '第十关 · 讲解石',
    place: '旷野 · 雷夜',
    scene: 'wild',
    tint: 'rgba(120,70,190,.20)',
    foe: { key: 'jiangjieshi', name: '讲解石', hp: 520, speed: 92, jump: 360, scale: 1.0,
          spriteH: 220, bodyW: 190, ai: 'tank', dmgMul: 1.0 },
    script: 'jiangjieshi',
    rounds: 1,
    storyBgm: 'flisa_story',
    postBgm: 'stone_ending',
    battleBgm: 'battle'
  }
];
