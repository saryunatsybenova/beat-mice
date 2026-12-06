import { getTheme } from './theme';

export const LANGUAGES = [
  { id: 'ru', name: 'Русский' },
  { id: 'zh-CN', name: '简体中文' },
] as const;

export type Language = typeof LANGUAGES[number]['id'];

// В каждой паре сначала русский текст, затем упрощённый китайский.
export const MESSAGES = {
  gameTitle: ['Бей мышей', '打老鼠'],
  language: ['Язык игры', '游戏语言'],
  theme: ['Тема оформления', '游戏主题'],
  'theme.summer': ['Лето', '夏季'],
  'theme.winter': ['Зима', '冬季'],
  settings: ['Настройки', '设置'],
  'settings.language': ['Язык', '语言'],
  'settings.theme': ['Тема', '主题'],
  'settings.sound': ['Звуковые эффекты', '音效'],
  'settings.music': ['Музыка', '音乐'],
  'underwater.title': ['Подводный час', '海底一小时'],
  'underwater.weekends': ['По выходным', '每逢周末'],
  'underwater.now': ['Идёт сейчас', '进行中'],
  'underwater.next': ['{time} · по Владивостоку', '{time} · 符拉迪沃斯托克时间'],
  'underwater.active': ['До {time} · по Владивостоку', '{time} 结束 · 符拉迪沃斯托克时间'],
  'underwater.preview': ['Предпросмотр', '预览'],
  'sea.legend': ['Рыбки и предметы', '鱼与道具'],
  'sea.mice': ['Рыбки', '鱼'],
  'sea.menuHint': ['Нажимай на рыбок,', '快点击小鱼，'],
  'sea.pauseMessage': ['Рыбки отдыхают.', '小鱼们歇一会儿。'],
  'sea.phaseSubtitle.2': ['Рыбки наступают!', '鱼群来袭！'],
  'sea.phaseSubtitle.4': ['Море полно сюрпризов!', '海底惊喜不断！'],
  'sea.phaseSubtitle.5': ['Рыбки набирают темп!', '小鱼加快速度了！'],
  'sea.phaseSubtitle.6': ['Рыбки появляются чаще!', '小鱼出现得更频繁了！'],
  'sea.phaseSubtitle.7': ['Рыбки прячутся быстрее!', '小鱼藏得更快了！'],
  'sea.event.invasion': ['Нашествие', '鱼群来袭'],
  'sea.glassesNotice': ['Видишь, кто появится!', '提前看见下一条鱼！'],
  'sea.cloverNotice': ['Три золотых шанса!', '三次变成金鱼的机会！'],
  'sea.flowerNotice': ['Следующая рыбка с цветком поможет!', '下一条带花的鱼会帮你！'],
  'sea.friendlyNotice': ['Рыбка с сердцем — нажимай!', '快点带爱心的小鱼！'],
  'sea.coinNotice': ['Следующая рыбка принесёт +{bonus}!', '下一次抓到鱼额外 +{bonus} 分！'],
  'sea.decoyWarning': ['Не нажимай на ложную рыбку!', '别点假鱼！'],
  'sea.waitingForHoles': ['Ожидаем свободные углубления', '等待空沙坑'],
  'sea.blocked': ['Закрыто углублений: {closed} · Осталось появлений: {remaining}', '封堵沙坑：{closed} 个 · 剩余出场：{remaining}'],
  'sea.bigCheeseNotice': ['Закрываем три углубления!', '封住三个沙坑！'],
  'sea.holeBlocked': ['Углубление закрыто!', '沙坑封住了！'],
  'sea.itemDetail.cheese': ['Закрывает {holes} на {duration} рыбок.', '封堵 {holes}，持续 {duration}。'],
  'sea.itemDetail.glasses': ['Заранее показывают тип следующих рыбок ({amount} предсказаний).', '提前显示接下来出现的鱼类，共 {amount} 次。'],
  'sea.itemDetail.clover': ['Превращает обычных рыбок в золотых ({changes}).', '把普通鱼变成金鱼，可用 {changes}。'],
  'sea.itemDetail.coin': ['Даёт ещё {points} за следующую поимку.', '下次抓到鱼时额外获得 {points}。'],
  'sea.itemDetail.flower': ['Превращает следующую ложную рыбку в дружественную.', '把下一条假鱼变成友善鱼。'],
  'sea.taskLabel.normal': ['Обычные рыбки', '普通鱼'],
  'sea.taskLabel.golden': ['Золотые рыбки', '金鱼'],
  'sea.taskLabel.helmet': ['Рыбки в касках', '头盔鱼'],
  'sea.taskGoal.normal': ['Поймай обычных рыбок — {goal}.', '抓住 {goal} 条普通鱼。'],
  'sea.taskGoal.golden': ['Поймай золотых рыбок — {goal}.', '抓住 {goal} 条金鱼。'],
  'sea.taskGoal.helmet': ['Поймай рыбок в касках — {goal}.', '抓住 {goal} 条头盔鱼。'],
  'fish.normal': ['Обычная рыбка', '普通鱼'],
  'fish.decoy': ['Ложная рыбка', '假鱼'],
  'fish.golden': ['Золотая рыбка', '金鱼'],
  'fish.helmet': ['Рыбка в каске', '头盔鱼'],
  'fish.friendly': ['Дружественная рыбка', '友善鱼'],
  'sea.mouseDetail.helmet': ['Сбей каску и поймай рыбку. Базовая награда — {points}.', '先打掉头盔，再抓住它。基础得分为 {points}。'],
  soundOn: ['Вкл.', '开'],
  soundOff: ['Выкл.', '关'],
  menuHint: ['Нажимай на мышек,', '快点击老鼠，'],
  menuHintEnd: ['пока они не спрятались!', '别让它们溜回洞里！'],
  record: ['Рекорд', '最高分'],
  total: ['Общие очки', '累计得分'],
  play: ['Играть', '开始游戏'],
  gameSections: ['Разделы игры', '游戏栏目'],
  legend: ['Мыши и предметы', '老鼠与道具'],
  garden: ['Мой сад', '我的花园'],
  collection: ['Коллекция', '收藏'],
  controls: ['Мышь / касание · P или Esc — пауза', '鼠标点击或轻触 · P 或 Esc 暂停'],
  pause: ['Пауза', '暂停'],
  pauseTitle: ['ПАУЗА', '游戏暂停'],
  pauseKey: ['Пауза (P или Esc)', '暂停（P 或 Esc）'],
  pauseMessage: ['Мышки отдыхают.', '老鼠们歇一会儿。'],
  pauseSaved: ['Счёт, жизни и серия сохранены.', '得分、生命和连击均已保留。'],
  pauseStats: ['Счёт: {score} · Жизни: {lives}', '得分：{score} · 生命：{lives}'],
  continue: ['Продолжить', '继续'],
  menu: ['В меню', '返回菜单'],
  continueKey: ['P или Esc — продолжить', '按 P 或 Esc 继续'],
  abandonQuestion: ['Прервать партию?', '要退出本局吗？'],
  abandonWarning: ['Очки этой партии не будут добавлены к общей сумме', '本局得分不会计入累计得分'],
  abandon: ['Прервать партию', '退出本局'],
  cancel: ['Отмена', '取消'],
  ephemeralProgress: ['Прогресс действует до закрытия страницы', '进度仅保留到页面关闭'],
  gameOver: ['Игра окончена', '游戏结束'],
  newRecord: ['Новый рекорд!', '新纪录！'],
  roundScore: ['СЧЁТ ЗА ПАРТИЮ', '本局得分'],
  bestStreak: ['Максимальная серия: {streak}', '最长连击：{streak}'],
  highestPhase: ['Достигнутая фаза: {stage}', '最高阶段：{stage}'],
  resultSummary: ['Рекорд: {best} · Общие очки: {total}', '最高分：{best} · 累计得分：{total}'],
  newReward: ['Новый сюрприз!', '解锁新惊喜！'],
  taskComplete: ['Задание выполнено', '任务完成'],
  restart: ['Заново', '再来一局'],
  backToResult: ['К результату', '返回结算'],
  hudScore: ['СЧЁТ', '得分'],
  hudRecord: ['РЕКОРД', '最高分'],
  hudLives: ['ЖИЗНИ', '生命'],
  phase: ['ФАЗА {stage}', '第 {stage} 阶段'],
  phaseFour: ['Фаза 4', '第 4 阶段'],
  'phaseSubtitle.2': ['Мыши наступают!', '老鼠来袭！'],
  'phaseSubtitle.4': ['Сад полон сюрпризов!', '花园惊喜不断！'],
  'phaseSubtitle.5': ['Мыши набирают темп!', '老鼠加快速度了！'],
  'phaseSubtitle.6': ['Мыши появляются чаще!', '老鼠出现得更频繁了！'],
  'phaseSubtitle.7': ['Мыши прячутся быстрее!', '老鼠藏得更快了！'],
  'event.goldRush': ['Золотая лихорадка', '淘金热'],
  'event.invasion': ['Нашествие', '鼠群来袭'],
  appearances: ['Появлений: {remaining}', '剩余出场：{remaining}'],
  taskTargetReached: ['Цель достигнута — завершите партию', '已达成目标，结束本局后结算'],
  taskPreview: ['{task} · {amount}/{goal}', '{task} · {amount}/{goal}'],
  streakSummary: ['Серия: {streak} · {detail}', '连击：{streak} · {detail}'],
  streakRemaining: ['До {multiplier}: ещё {remaining}', '距 {multiplier} 还差 {remaining} 次'],
  waitingForHoles: ['Ожидаем свободные норы', '等待空鼠洞'],
  blockedCompact: ['Закрыто нор: {closed} · Появлений: {remaining}', '封堵：{closed} 个 · 剩余出场：{remaining}'],
  blocked: ['Закрыто нор: {closed} · Осталось появлений: {remaining}', '封堵鼠洞：{closed} 个 · 剩余出场：{remaining}'],
  bigCheeseNotice: ['Закрываем три норы!', '封住三个鼠洞！'],
  streakBonus: ['Серия! Очки ×{multiplier}', '连击！得分 ×{multiplier}'],
  streakBroken: ['Серия прервана', '连击中断'],
  lifeRestored: ['+1 жизнь', '+1 生命'],
  livesFull: ['Жизни полные', '生命已满'],
  predictionCounter: ['Очки: {remaining}', '魔法眼镜：{remaining}'],
  glassesNotice: ['Видишь, кто появится!', '提前看见下一只老鼠！'],
  cloverCounter: ['Клевер: {remaining}', '四叶草：{remaining}'],
  cloverNotice: ['Три золотых шанса!', '三次变成金鼠的机会！'],
  flowerNotice: ['Следующая мышка с цветком поможет!', '下一只带花的老鼠会帮你！'],
  friendlyNotice: ['Мышка с сердцем — нажимай!', '快点带爱心的老鼠！'],
  coinNotice: ['Следующая мышь принесёт +{bonus}!', '下一次抓到老鼠额外 +{bonus} 分！'],
  coinCounter: ['Следующая поимка +{bonus}', '下次捕获 +{bonus} 分'],
  shieldNotice: ['Защищает от одной ошибки и сохраняет серию', '抵消一次失误并保留连击'],
  shieldActive: ['Щит уже активен', '护盾已生效'],
  shieldSaved: ['Щит спас!', '护盾挡住了！'],
  decoyWarning: ['Не нажимай на ложную мышь!', '别点假老鼠！'],
  helmetHint: ['Ещё одно попадание!', '再打一下！'],
  holeBlocked: ['Нора закрыта!', '鼠洞封住了！'],
  close: ['Закрыть', '关闭'],
  legendNavigation: ['Раздел легенды', '图鉴分类'],
  mice: ['Мыши', '老鼠'],
  items: ['Предметы', '道具'],
  'mouse.normal': ['Обычная мышь', '普通老鼠'],
  'mouse.decoy': ['Ложная мышь', '假老鼠'],
  'mouse.golden': ['Золотая мышь', '金鼠'],
  'mouse.helmet': ['Мышь в каске', '头盔鼠'],
  'mouse.friendly': ['Дружественная мышь', '友善鼠'],
  'mouseDetail.normal': ['Базовая награда — {points}. Пропуск отнимает жизнь.', '基础得分为 {points}。漏掉会失去一条生命。'],
  'mouseDetail.decoy': ['У неё сердитая мордочка. Нажатие отнимает жизнь.', '它一脸生气。点到就会失去一条生命。'],
  'mouseDetail.golden': ['Базовая награда — {points}. Можно пропустить.', '基础得分为 {points}。漏掉也不会扣生命。'],
  'mouseDetail.helmet': ['Сбей каску и поймай мышь. Базовая награда — {points}.', '先打掉头盔，再抓住它。基础得分为 {points}。'],
  'mouseDetail.friendly': ['Возвращает {lives} при нажатии.', '点击可恢复 {lives}。'],
  'item.cheese': ['Маленький сыр', '小奶酪'],
  'item.bigCheese': ['Большой сыр', '大奶酪'],
  'item.heart': ['Сердечко', '爱心'],
  'item.shield': ['Щит', '护盾'],
  'item.glasses': ['Волшебные очки', '魔法眼镜'],
  'item.clover': ['Клевер', '四叶草'],
  'item.coin': ['Сырная монета', '奶酪金币'],
  'item.flower': ['Волшебный цветок', '魔法花'],
  'itemDetail.cheese': ['Закрывает {holes} на {duration} мышей.', '封堵 {holes}，持续 {duration}。'],
  'itemDetail.bigCheese': ['Закрывает до {holes} нор на {duration} мышей.', '最多封堵 {holes} 个洞，持续 {duration}。'],
  'itemDetail.heart': ['Возвращает потерянную жизнь.', '恢复一条失去的生命。'],
  'itemDetail.shield': ['Поглощает {errors} и сохраняет серию.', '抵消 {errors}并保留连击。'],
  'itemDetail.glasses': ['Заранее показывают тип следующих мышей ({amount} предсказаний).', '提前显示接下来出现的老鼠类型，共 {amount} 次。'],
  'itemDetail.clover': ['Превращает обычных мышей в золотых ({changes}).', '把普通老鼠变成金鼠，可用 {changes}。'],
  'itemDetail.coin': ['Даёт ещё {points} за следующую поимку.', '下次抓到老鼠时额外获得 {points}。'],
  'itemDetail.flower': ['Превращает следующую ложную мышь в дружественную.', '把下一只假老鼠变成友善鼠。'],
  count: ['{value} {unit}', '{value} {unit}'],
  'unit.point.one': ['очко', '分'], 'unit.point.few': ['очка', '分'], 'unit.point.many': ['очков', '分'],
  'unit.life.one': ['жизнь', '条生命'], 'unit.life.few': ['жизни', '条生命'], 'unit.life.many': ['жизней', '条生命'],
  'unit.hole.one': ['нору', '个洞'], 'unit.hole.few': ['норы', '个洞'], 'unit.hole.many': ['нор', '个洞'],
  'unit.appearance.one': ['появление', '次出场'], 'unit.appearance.few': ['появления', '次出场'], 'unit.appearance.many': ['появлений', '次出场'],
  'unit.error.one': ['ошибку', '次失误'], 'unit.error.few': ['ошибки', '次失误'], 'unit.error.many': ['ошибок', '次失误'],
  'unit.change.one': ['превращение', '次变换'], 'unit.change.few': ['превращения', '次变换'], 'unit.change.many': ['превращений', '次变换'],
  gardenProgress: ['Прогресс следующего сюрприза', '下一个惊喜的解锁进度'],
  gardenDecor: ['Декор в саду', '花园装饰'],
  gardenRewards: ['Сюрпризы сада', '花园惊喜'],
  gardenNotice: ['Открыто за накопленные очки: {rewards}.', '累计得分解锁了：{rewards}。'],
  gardenTotal: ['Общие очки — {total}', '累计得分：{total}'],
  gardenNext: ['Дальше — {reward} · Осталось {remaining}', '下一个：{reward} · 还差 {remaining} 分'],
  gardenAllUnlocked: ['Все сюрпризы открыты!', '所有惊喜已解锁！'],
  gardenGoal: ['{threshold} общих очков', '累计 {threshold} 分'],
  gardenUnlocked: ['Открыто · {goal}', '已解锁 · {goal}'],
  gardenLocked: ['Закрыто · {goal}', '未解锁 · {goal}'],
  gardenOpenedAt: ['Открыто за {goal}', '已解锁（{goal}）'],
  gardenRequirement: ['Условие открытия — {goal}', '解锁条件：{goal}'],
  gardenToggleLabel: ['{action} — {reward}', '{action}：{reward}'],
  show: ['Показать', '显示'], hide: ['Скрыть', '隐藏'],
  'reward.flowerbed': ['Клумба с цветами', '花坛'],
  'reward.bench': ['Скамейка', '长椅'],
  'reward.fountain': ['Небольшой фонтан', '小喷泉'],
  'reward.hedgehogHome': ['Домик для ёжика', '刺猬小屋'],
  'reward.sleepingCat': ['Спящий кот', '熟睡的猫'],
  'reward.fireflies': ['Светлячки и вечернее освещение', '萤火虫与夜灯'],
  collectionNav: ['Раздел коллекции', '收藏分类'],
  collectionContent: ['Содержимое коллекции', '收藏内容'],
  looks: ['Образы', '外观'],
  task: ['Задание', '任务'],
  choose: ['Выбрать', '选择'],
  chooseLook: ['Выбрать образ «{look}»', '选择外观“{look}”'],
  lookUnlocked: ['Открыт', '已解锁'],
  lookSelected: ['Открыт · выбран', '已解锁 · 已选中'],
  lookLocked: ['Закрыт', '未解锁'],
  lookRequirement: ['Закрыт · «{task}». {requirement}', '未解锁 · “{task}”：{requirement}'],
  allTasksDone: ['Все задания выполнены!', '所有任务已完成！'],
  taskCumulative: ['Суммарно за завершённые партии.', '在已结束的对局中累计。'],
  taskSingle: ['Цель нужно выполнить за одну партию.', '须在一局内完成。'],
  recorded: ['Зафиксировано — {amount} / {goal}', '已记录：{amount} / {goal}'],
  recordedLabel: ['Зафиксированный прогресс', '已记录的进度'],
  lookReward: ['Награда — «{look}»', '奖励：“{look}”'],
  'look.standard': ['Стандартный', '默认'],
  'look.spotted': ['Панда', '熊猫'],
  'look.freckles': ['Печенька', '巧克力曲奇'],
  'look.rosy': ['Градиент', '紫色渐变'],
  'look.striped': ['Зебра', '斑马'],
  'look.fluffy': ['Облачко', '小云朵'],
  'look.starry': ['Звездочёт', '观星者'],
  'look.split': ['Половинка', '双色'],
  'look.meme67': ['67', '67'],
  'look.verity': ['Верити', 'Verity'],
  'lookDetail.standard': ['Серо-бежевая шерсть и розовые уши.', '灰米色毛发，配粉色耳朵。'],
  'lookDetail.spotted': ['Кремовая шерсть, тёмные уши и пятна вокруг глаз.', '奶油色毛发，配深色耳朵和黑眼圈。'],
  'lookDetail.freckles': ['Песочная шерсть с шоколадными крапинками.', '沙色毛发上撒着巧克力豆般的斑点。'],
  'lookDetail.rosy': ['Светло-лавандовая мордочка и фиолетовая макушка.', '浅薰衣草色脸颊渐变为深紫色头顶。'],
  'lookDetail.striped': ['Светлая шерсть с широкими тёмными полосами.', '浅色毛发上有醒目的深色宽条纹。'],
  'lookDetail.fluffy': ['Голубая шерсть с белыми облачками.', '天蓝色毛发上飘着白云。'],
  'lookDetail.starry': ['Тёмно-синяя шерсть со звёздами на лбу и ушах.', '深蓝色毛发，额头和耳朵点缀着星星。'],
  'lookDetail.split': ['Кремовая и серо-сиреневая половинки.', '一半奶油色，一半灰紫色。'],
  'lookDetail.meme67': ['Две поднятые лапки: 6 слева, 7 справа.', '举起两只前爪，左边是 6，右边是 7。'],
  'lookDetail.verity': ['Лимонная мордочка с широкой зубастой улыбкой.', '柠檬黄的圆脸，露出一排白牙。'],
  'taskTitle.firstCatches': ['Первые успехи', '初露身手'],
  'taskTitle.goldenCatch': ['Золотой улов', '金鼠大丰收'],
  'taskTitle.steadyAim': ['Меткий садовник', '神准园丁'],
  'taskTitle.hardNut': ['Крепкий орешек', '硬骨头'],
  'taskTitle.gardenHelp': ['Помощь сада', '花园助力'],
  'taskTitle.gardenMaster': ['Мастер сада', '花园大师'],
  'taskLabel.normal': ['Обычные мыши', '普通老鼠'],
  'taskLabel.golden': ['Золотые мыши', '金鼠'],
  'taskLabel.helmet': ['Мыши в касках', '头盔鼠'],
  'taskLabel.items': ['Полезные предметы', '道具'],
  'taskLabel.streak': ['Серия', '连击'],
  'taskLabel.score': ['Очки за партию', '单局得分'],
  'taskGoal.normal': ['Поймай обычных мышей — {goal}.', '抓住 {goal} 只普通老鼠。'],
  'taskGoal.golden': ['Поймай золотых мышей — {goal}.', '抓住 {goal} 只金鼠。'],
  'taskGoal.helmet': ['Поймай мышей в касках — {goal}.', '抓住 {goal} 只头盔鼠。'],
  'taskGoal.items': ['Подбери полезные предметы — {goal}.', '拾取 {goal} 个道具。'],
  'taskGoal.streak': ['Дойди до серии {goal} в одной партии.', '单局达到 {goal} 连击。'],
  'taskGoal.score': ['Набери {goal} очков в одной партии.', '单局获得 {goal} 分。'],
} as const satisfies Record<string, readonly [string, string]>;

type MessageKey = keyof typeof MESSAGES;

export function themeText(key: MessageKey, values?: Record<string, string | number>): string {
  const seaKey = `sea.${key}` as MessageKey;
  return t(getTheme() === 'sea' && seaKey in MESSAGES ? seaKey : key, values);
}
type Unit = 'point' | 'life' | 'hole' | 'appearance' | 'error' | 'change';
const LANGUAGE_KEY = 'whack-a-mouse.language';
let language: Language = 'ru';
let numbers = new Intl.NumberFormat(language);
const russianPlurals = new Intl.PluralRules('ru');

export const CHINESE_FONT = 'Beat Mice Chinese';
export const UI_FONT_FAMILY = `Trebuchet MS, Arial, "${CHINESE_FONT}", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif`;

export function getLanguage(): Language { return language; }
export function formatNumber(value: number): string { return numbers.format(value); }

export function t(key: MessageKey, values: Record<string, string | number> = {}): string {
  return MESSAGES[key][language === 'ru' ? 0 : 1].replace(/\{(\w+)\}/g, (placeholder, key: string) => {
    const value = values[key];
    return typeof value === 'number' ? formatNumber(value) : value ?? placeholder;
  });
}

export function count(unit: Unit, value: number): string {
  const form = language === 'ru' ? russianPlurals.select(value) : 'many';
  return t('count', { value, unit: t(`unit.${unit}.${form === 'one' || form === 'few' ? form : 'many'}`) });
}

function applyLanguage(next: Language): void {
  language = next;
  numbers = new Intl.NumberFormat(next);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
    document.title = t('gameTitle');
  }
}

export function readLanguage(): void {
  let saved: string | null = null;
  try { saved = globalThis.localStorage.getItem(LANGUAGE_KEY); } catch { /* use the default */ }
  applyLanguage(saved === 'zh-CN' ? saved : 'ru');
}

export function selectLanguage(next: Language): void {
  applyLanguage(next);
  try { globalThis.localStorage.setItem(LANGUAGE_KEY, next); } catch { /* keep the in-memory choice */ }
}
