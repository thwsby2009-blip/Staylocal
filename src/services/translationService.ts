import { Translation, Language } from '@capacitor-mlkit/translation'
import * as OpenCC from 'opencc-js'
import { PLACE_FIXES } from './taiwanPlaces'
import {
  getExtraShortInput,
  getExtraPhrases,
  getExtraSourceFixes,
} from './fixesStore'

/**
 * 翻譯服務：ML Kit 端側翻譯 + OpenCC 繁化。
 *
 * ML Kit 的中文輸出固定是簡體，因此目標語言為中文時，
 * 一律經 OpenCC cn→twp（台灣用字 + 詞彙轉換，如 软件→軟體）。
 */

// OpenCC converter 建立成本高（載詞庫），模組級快取重複使用
let twConverter: ((text: string) => string) | null = null

function getTwConverter(): (text: string) => string {
  if (!twConverter) {
    twConverter = OpenCC.Converter({ from: 'cn', to: 'twp' })
  }
  return twConverter

}

/**
 * OpenCC twp 詞彙轉換的殘餘簡體修正表。
 *
 * 背景：OpenCC 採最長匹配，像「太多面包」會把「多面包」當成一個詞條查表，
 * 查不到就整段原樣輸出——「面包」的字元轉換機會被長詞匹配吃掉。
 * （單獨「面包」會轉成「麵包」，但句中就不轉——opencc-js 的已知行為。）
 * 這些是 ML Kit 輸出殘餘簡體的高頻案例，譯文已是繁體時這些替換無副作用。
 */
const RESIDUAL_SIMPLIFIED_FIXES: Array<[RegExp, string]> = [
  [/面包/g, '麵包'], // 2026-12-06 釣魚 vlog：「餵過太多面包」——OpenCC 長詞匹配漏網
]

/** 譯文繁化後的殘餘簡體兜底（見 RESIDUAL_SIMPLIFIED_FIXES 說明） */
export function fixResidualSimplified(text: string): string {
  let out = text
  for (const [wrong, right] of RESIDUAL_SIMPLIFIED_FIXES) {
    out = out.replace(wrong, right)
  }
  return out
}

export function isChinese(lang: string): boolean {
  return lang === Language.Chinese || lang.startsWith('zh')
}

/** 需要 CJK 空白清理的語言（日文／中文／粵語） */
export function isCjkLang(lang: string): boolean {
  return lang === 'ja' || lang.startsWith('zh') || lang === 'yue'
}

/**
 * 非英文語言對固定「經英文中繼」：X → 英文 → Y（最終輸出仍是 Y，通常是中文）。
 *
 * 為什麼明示中繼（實測 ML Kit 內部本來就經英文、結果一字不差）：
 * 使用者的需求是「日韓→英文→中文」——最終輸出中文，但**英文那一步要看得見**。
 * 因為中繼英文往往是整條鏈裡最可信的一段（實測韓→英 明顯優於任何中文路徑），
 * 中文讀不通時可以直接讀那一行英文，所以把英文透過 onIntermediate 交給 UI 顯示。
 */
export type TranslateOptions = {
  /** 走英文中繼時，取得中間英文（供 UI 顯示） */
  onIntermediate?: (english: string) => void
}

/** 是否走英文中繼：來源與目標都不是英文時 */
export function shouldRelayViaEnglish(source: string, target: string): boolean {
  return source !== Language.English && target !== Language.English
}

export async function translateText(
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
  options: TranslateOptions = {},
): Promise<string> {
  if (!text) return ''

  // 來源預處理：修正 ASR 系統性錯聽（依語境），讓 ML Kit 拿到正確英文
  const processed = preprocessSourceText(text)

  let output: string
  if (shouldRelayViaEnglish(sourceLanguage, targetLanguage)) {
    const viaEn = await Translation.translate({
      text: processed,
      sourceLanguage: sourceLanguage as Language,
      targetLanguage: Language.English,
    })
    options.onIntermediate?.(viaEn.text)
    const result = await Translation.translate({
      text: viaEn.text,
      sourceLanguage: Language.English,
      targetLanguage: targetLanguage as Language,
    })
    output = result.text
  } else {
    const result = await Translation.translate({
      text: processed,
      sourceLanguage: sourceLanguage as Language,
      targetLanguage: targetLanguage as Language,
    })
    output = result.text
  }

  if (isChinese(targetLanguage)) {
    output = fixResidualSimplified(getTwConverter()(output))
  }
  // 極短輸入（單一英文詞）的詞義修正：ML Kit 短輸入會選錯最高頻詞義（Move→搬家）
  const shortFix = fixShortInputTranslation(processed, output)
  if (shortFix) output = shortFix
  // 片語級修正（慣用語直譯）：來源與譯文都命中才替換
  output = fixPhrasesInTranslation(text, output)
  return output
}

/** 簡體 → 台灣繁體（含詞彙轉換）：離線語音模型輸出簡體時使用 */
export function toTaiwanTraditional(text: string): string {
  return getTwConverter()(text)
}

/**
 * 極短片段（單字／兩詞以下）的 ML Kit 詞義修正表。
 *
 * 背景：ML Kit 是統計翻譯，輸入越短越依賴訓練語料的最高頻詞義。
 * 單獨出現的「Move」在生活語料裡最高頻的詞義是「搬家」，但字幕／對白場景
 * 單獨一句的「Move!」幾乎都是祈使句（移動／走開）。只對「極短、無上下文」
 * 的片段套用此表——句子級翻譯不碰（語境詞義該由句子決定，靜態替換會把
 * 「I'm moving next week」的 moving 改錯）。
 *
 * 維護方式：從實測的 livePair log（logcat 可拉原文＋譯文對照）發現單字
 * 高頻錯譯就加一條；只收「錯譯明顯多於正譯」的條目，寧缺勿濫。
 */
const SHORT_INPUT_FIXES: Record<string, string> = {
  // 英文原詞（小寫比對）→ 修正譯文
  move: '移動',
  run: '跑',
  drive: '開車',
  play: '播放',
  watch: '看',
  mean: '意思是',
  right: '對',
  left: '左邊',
  stop: '停',
  wait: '等等',
  extremely: '非常',
  no: '不',
  // 12-11 台南輪（e_2Q9_3vExA，截圖驗收譯文層錯誤）
  shallots: '蔥頭', // seg 18 fried shallots→「青蔥」
  fattiness: '油膩', // seg 18 fattiness→「肥胖」
  tart: '酸', // seg 31 tart→「酸撻/餡餅」
  blowtorch: '噴槍', // seg 39 blowtorch→「吹乾」
}

/**
 * 片語級修正（2026-11-29 電影實測第二批）：慣用語直譯是譯文不通的主因
 * （如 on the line →「放在那裡」）。雙門檻保險：英文來源含該片語「且」
 * ML Kit 譯文含對應壞譯法，才替換——兩道條件都成立才動手，不會誤傷
 * 其他語境。比單字表寬（片語本身帶語境），但仍只收慣用語，不收一般詞。
 */
type PhraseFix = { en: string; bad: string[]; good: string }

const PHRASE_FIXES: PhraseFix[] = [
  {
    en: 'put your life on the line',
    bad: ['把你的生命放在那裡'],
    good: '冒生命危險',
  },
  { en: 'this kind of money', bad: ['這種金錢'], good: '這筆錢' },
  { en: 'for a reason', bad: ['有理由'], good: '是有原因的' },
  { en: 'go there and die', bad: ['去那裡死亡'], good: '去那裡送死' },
  { en: "isn't himself", bad: ['不是他自己'], good: '狀態不太對' },
  { en: 'good faith gesture', bad: ['善良的姿態'], good: '善意的表示' },
  {
    // 2026-11-29 TED（Meg Jay）實測：全片高頻詞，ML Kit 拆開亂譯成多種變體——
    // 一條修全片。bad 列表會隨實測繼續補。
    en: '20 somethings',
    bad: ['20個人', '20個小', '20個東西', '20件事', '20個的東西', '20 歲的一些事情'],
    good: '二十多歲的人',
  },
  { en: 'weak ties', bad: ['弱領帶'], good: '弱連結' }, // 社會學術語（Granovetter）
  {
    // 2026-11-30 Waldinger TED 實測：lean in 全輪 4 次（lean in to work、
    // leaning into relationships×2），ML Kit 直譯「傾向於」
    en: 'lean',
    bad: ['傾向於上班', '傾向於關係', '傾向於與家人'],
    good: '投入',
  },
  { en: 'quick fix', bad: ['快速修復'], good: '速效解方' },
  { en: 'quote', bad: ['報價'], good: '名言' }, // a quote from Mark Twain 誤入商業語感
  { en: 'toll', bad: ['可怕收費'], good: '代價沉重' }, // the terrible toll of...
  { en: 'day in and day out', bad: ['在當天和一天中'], good: '日復一日' },
  { en: 'speak ill of', bad: ['生病'], good: '說壞話' }, // 2026-11-30 Treasure TED：ill 誤譯「生病」
  { en: 'perfectly well', bad: ['完美地知道'], good: '心知肚明' },
  {
    // 2026-11-30 Huffington TED：sleep our way to the top 慣用語被字面化
    en: 'sleep our way to the top',
    bad: ['為了睡個好覺'],
    good: '一路睡上頂層',
  },
  { en: 'getting enough sleep', bad: ['睡得很快'], good: '睡足覺' }, // enough 被誤譯
  { en: 'deaf and dumb', bad: ['聾人和愚蠢'], good: '聾啞人士' }, // 2026-12-01 Hyeonseo Lee TED：dumb 誤譯「愚蠢」（過時歧視語）
  { en: 'half the battle', bad: ['只有一半更好'], good: '成功的一半' },
  { en: 'step back', bad: ['踩回來'], good: '退一步看' }, // 2026-12-01 Puddicombe TED：比喻字面化
  { en: 'round and round', bad: ['圓滿'], good: '轉個不停' }, // goes round and round 誤譯
  { en: 'left a very demanding job', bad: ['留下了'], good: '離開了' }, // left 雙向（leave a message=留言是對的），必須綁定 job 語境
  { en: 'out of the air', bad: ['從空氣中拉出來'], good: '憑空捏造' }, // 2026-12-02 Levitin TED：pulled this number out of the air
  { en: 'American Express', bad: ['美國快遞'], good: '美國運通' }, // 2026-12-04 BBC：品牌名誤譯（信用卡巨頭→快遞）
  { en: 'engage with', bad: ['搞'], good: '接洽' }, // engage with management 誤譯成粗俗語
  { en: 'market share', bad: ['市場份額'], good: '市占率' }, // 台灣用語（中國用語「份額」）
  { en: 'received a tip', bad: ['小費'], good: '線報' }, // 2026-12-04 BBC：tip=線報非小費（記者語境）
  { en: 'duty of care', bad: ['有理養'], good: '照護責任' }, // 2026-12-04 BBC Newscast：法律詞完全崩壞（有理養不是中文）
  { en: 'documentary', bad: ['檔案'], good: '紀錄片' }, // documentary 誤譯「檔案」（臺灣說紀錄片）
  { en: 'taking your family', bad: ['服用你的家人'], good: '建立你的家庭' }, // take 誤譯
  { en: 'so relieved', bad: ['被釋放'], good: '鬆了一口氣' },
  { en: 'walking down the aisle', bad: ['走在走道上'], good: '步上紅毯' },
  // ── 2026-12-07 釣魚 vlog（b9bQk3Q8eKE）──
  { en: 'roasting hot', bad: ['烤燙', '燒烤'], good: '熱得嚇人' }, // absolutely roasting hot now＝天氣熱翻了（12-05 roasting 案的 hot 變體；12-07 晚間輪實測 bad 變體「燒烤」）
  { en: 'going nuts', bad: ['快速的堅果', '堅果'], good: '快瘋了' }, // this fish is going nuts fast
  { en: 'rod up', bad: ['標籤'], good: '魚竿' }, // set our rod up：rod 被譯「標籤」（rod 是釣魚高頻詞）
  { en: 'really rocky', bad: ['真正搖滾'], good: '到處是石頭' }, // it's really rocky：河岸亂石
  { en: 'a few car', bad: ['幾碳水化合物'], good: '幾條鯉魚' }, // 來源修成 carps 後 ML Kit 仍偶爾把 carp 當 carbs 翻；en 用子字串同時涵蓋單複數（12-07 intro 段「a few car」單數漏接）
  { en: 'skate eggs', bad: ['碳水蛋'], good: '魟魚卵' }, // 2026-12-07 Blue Planet III：skate（魟）被 ML Kit 譯成碳水（來源正確、譯文崩）；skate 單字不收（滑冰語境成立）
  // ── 2026-12-07 釣魚 vlog intro 段（安靜旁白，新錯誤型態：ML Kit 對釣魚術語/生活片語的直譯）──
  { en: 'ram full', bad: ['RAM充滿'], good: '擠滿' }, // absolutely ram full＝擠滿（12-05 rammed 掛案，bad 字串今日實測到手）
  // ── 2026-12-07 晚間輪（截圖 25 張，OCR 抽取）──
  { en: 'backwater', bad: ['後來的水', '水背'], good: '回水' }, // ML Kit 對 backwater 不穩定：同日三輪分別譯「水背」「後來的水」×2（正確譯「回水」也出現過）；雙門檻擋誤傷
  { en: 'nice big grass', bad: ['漂亮的大草。'], good: '漂亮的大鯉魚。' }, // 句尾 big grass＝grass carp 暱稱；實測段無釣魚訊號詞（來源級規則掛不到），片語級雙門檻救援。en 用小寫（比對在 toLowerCase 後的來源上）；bad 帶句號避免誤傷「大草坪」
  { en: 'really patient', bad: ['真的很病'], good: '真的很有耐心' }, // I've been really patient：patient 病人義誤譯
  { en: 'nice and slack', bad: ['良好和弛'], good: '緩流很舒服' }, // water's nice and slack（釣魚術語緩流）
  { en: 'get this fish back', bad: ['恢復這條魚'], good: '把這條魚放回去' }, // 放流語境；restore 誤譯
  { en: 'bucket list', bad: ['桶名單'], good: '人生清單' }, // 桶名單＝bucket list 直譯
  { en: 'put this one back', bad: ['把這個抱在一起'], good: '把這條放回去' }, // 放流語境；bad 字串夠特殊不誤傷
  { en: 'slack pole', bad: ['鬆弛杆'], good: '緩流區' }, // slack pool（緩流水域）ASR 聽成 pole
  { en: 'slack areas', bad: ['懈怠的地方'], good: '緩流區' }, // slack areas＝緩流區（釣魚術語）
  { en: 'absolutely rose', bad: ['完全升起'], good: '熱翻了' }, // roasting 錯聽 rose（12-05 roasting→烤 同族）
  // ── 2026-12-10 台中旅遊 vlog（Mike and Ashley）──
  { en: 'food court', bad: ['食品院'], good: '美食街' }, // 美食街直譯成「食品院」（12-10 實測；院≠街）
  { en: 'star fruit', bad: ['星果汁'], good: '楊桃汁' }, // star fruit juice＝楊桃汁（12-10 實測壞譯「星果汁」；只收實測）
  { en: 'fault line', bad: ['故障線'], good: '斷層線' }, // 地震博物館語境的 fault＝斷層，非故障
  { en: 'easy card', bad: ['易消化的卡片', '易卡'], good: '悠遊卡' }, // 悠遊卡（EasyCard）官方英文名直譯（12-10 實測；12-14 補「易卡」變體）
  // ── 12-10 九份（新北首樣）：ASR 拼對 Jiufen，ML Kit 照樣譯「九芬」——地名翻譯層錯誤，片語雙門檻救援。
  // en 要兩條：fixPhrases 對「原始來源」比對（translateText 傳入的是預處理前的 text），
  // ASR 聽成 Jifen 時原始來源只有 jifen、聽成 Jiufen 時只有 jiufen；兩種拼法預處理後都進 Jiufen，
  // ML Kit 譯文同為「九芬」，故 bad 相同。金瓜石（Jinguashi）的譯文待實測後再補
  { en: 'jiufen', bad: ['九芬'], good: '九份' },
  { en: 'jifen', bad: ['九芬'], good: '九份' },
  // move up to（語序錯置「向巴貝多搬到」）沒有安全的短 bad 字串——單字「向」會誤傷
  // 「向前移動」等正常譯文。等收集到更長的實際壞譯法再加。
  // ── 12-11 台南輪（e_2Q9_3vExA，截圖驗收譯文層錯誤）──
  { en: 'head on over', bad: ['終止'], good: '前往' }, // seg 8 "we gotta head on over to the next spot"→"終止到下一個地方"
  // ── 12-11 台南輪 2（Z_IhLFJdBhM，截圖驗收譯文層錯誤）──
  { en: 'hayashi department store', bad: ['海莎百貨商店', 'Hayashi百貨商店', '哈亞西百貨商店'], good: '林百貨' }, // seg 21/59 Hayashi Department Store→「海莎百貨商店/Hayashi百貨商店」（ML Kit 保留羅馬拼音變體）
  // ── 12-14 高雄輪 9（VmKZV0xQz1s，譯文層）──
  { en: 'spring and autumn pavilions', bad: ['春秋的涼亭'], good: '春秋閣' }, // seg 36 Spring and Autumn Pavilions→「春秋的涼亭」（ASR 聽對 ML Kit 直譯）
  { en: 'guanyin', bad: ['關吟'], good: '觀音' }, // seg 36 Guan Yin→「關吟，菩薩的同情」
  // ── 12-14 日文輪 2（r0AVDzWdHjQ）──
  { en: '東方美人', bad: ['東方美女'], good: '東方美人茶' }, // seg 63 東方美人（茶）→「東方美女」——en 綁日文來源「東方美人女」也命中
  // ── 12-14 高雄輪 5（fUkV29rGvmE，log 驗收譯文層）──
  { en: 'holafly', bad: ['橄欖'], good: 'Holafly（eSIM）' }, // 來源層已修 Olifly→Holafly，ML Kit 仍當 olive 譯「橄欖」；en 綁定擋真 olive 誤傷
  { en: 'chicken fat plants', bad: ['雞肉脂肪植物'], good: '雞肉飯糰' }, // chicken fan tuan（飯糰）錯聽 fat plants
  // ── 12-14 高雄輪 6（4qsqNZ2mQT0，log 驗收譯文層）──
  { en: 'love river', bad: ['愛情河'], good: '愛河' }, // 高雄愛河：ML Kit 直譯「愛情河」（12-14 實測）
  { en: 'dragon and tiger pagodas', bad: ['龍和老虎塔', '龍池塘和老虎塔'], good: '龍虎塔' }, // 蓮池潭龍虎塔（12-14 實測兩種壞譯）
  { en: 'an easy car', bad: ['一輛輕鬆的車'], good: '一張悠遊卡' }, // EasyCard 錯聽 easy car（12-14 實測）
]

/**
 * 來源預處理（ASR 後、翻譯前）：修正 ASR 的系統性錯聽——依語境把錯詞改回正詞，
 * 讓 ML Kit 拿到正確的英文（譯文自然就對）。
 *
 * 案例（2026-12-05 台北釣魚 vlog）：戶外風聲吞掉 carp 的 /p/ 尾音 → car，
 * ML Kit 忠實翻成「汽車」——「捕捉幾輛汽車」「在草車裡」。來源修好，
 * 譯文自動跟著對，比修譯文（要枚舉 car 的所有錯譯）簡單且不誤傷。
 */
type SourceFix = {
  /** 來源含此語境詞才啟用（null = 無需語境，錯聽組合本身夠特殊） */
  context: RegExp | null
  /** ASR 錯聽的詞 */
  wrong: RegExp
  /** 修正為 */
  right: string
}

/** 釣魚語境的訊號詞（出現任一即可視為釣魚話題） */
const FISHING_CONTEXT = /\b(fishing|fish|carp|caught|catch|catching|river|rod|reel|bait|hook|bread)\b/i

const SOURCE_FIXES: SourceFix[] = [
  // 「grass car(f)/cart」這個組合在正常英文幾乎不存在（草地上的車？），
  // ASR 錯聽（carp 的 /p/ 被戶外風聲吞）的特徵夠明顯，無需語境門檻。
  // grasses（grass carp 的釣魚圈複數簡稱，官方字幕如此）單獨成詞，另列一條。
  // grassy 單獨出現不修——"grassy area"（草地）是真的，風險大於收益。
  { context: null, wrong: /\bgrass (car|carf|cart)\b/gi, right: 'grass carp' },
  { context: null, wrong: /\bgrasses\b/gi, right: 'grass carp' },
  // grassy 作句尾名詞（釣魚圈對 grass carp 的暱稱）：2026-12-07「some nice big grassy.」→「大草地」。
  // 只修句尾（後面是標點或字串結尾）；形容詞用法（grassy area 草地）後面有名詞，不會命中。
  { context: FISHING_CONTEXT, wrong: /\bbig grassy(?=\s*[.,!?]|\s*$)/gi, right: 'big grass carp' },
  // 單獨的 car/cars 在釣魚語境 → carp(s)（car 太常見，靠 FISHING_CONTEXT 門檻擋誤傷；
  // 前瞻條件拿掉——同句內有 bread 等釣魚訊號詞即足夠，2026-12-05 "find a few cars" 案例）
  // 2026-12-07 晚間輪補 one（「I've seen one car」→「我見過一車」，數詞前綴漏接）
  // 17:xx replay 補 nice big（「a nice big car down in the margin」→「很好的大車」，形容詞夾在冠詞與 car 之間）
  { context: FISHING_CONTEXT, wrong: /\b(few|the|a|some|this|that|front|one|nice big) cars\b/gi, right: '$1 carps' },
  { context: FISHING_CONTEXT, wrong: /\b(few|the|a|some|this|that|front|one|nice big) car\b/gi, right: '$1 carp' },
  // fish for car（2026-12-07：「fish for car for two」→「去了兩輛車」）
  { context: FISHING_CONTEXT, wrong: /\bfish for cars\b/gi, right: 'fish for carps' },
  { context: FISHING_CONTEXT, wrong: /\bfish for car\b/gi, right: 'fish for carp' },
  // hoovering（吸光/搶食）：2026-12-06 曾導向 hoovering，但 2026-12-07 實測發現
  // ML Kit 根本不認得 hoovering——ASR 即使正確聽出（hoovering bits and bobs），
  // 譯文仍整句崩壞（「蹄子和蹦蹦跳跳」）。改導向 ML Kit 穩定會譯的 eating。
  // 錯聽變體：powering（12-06）、poovering（12-07）；powering 單獨出現（引擎）不動。
  {
    context: FISHING_CONTEXT,
    wrong: /\b(hoovering|poovering|powering) (anything|everything|else|bits and bobs)\b/gi,
    right: 'eating $2',
  },
  { context: FISHING_CONTEXT, wrong: /\b(hoovering|poovering)\b/gi, right: 'eating' },
  // 2026-12-05 補：cichlid 的錯聽變體（redhead sicklets→紅髮病假）
  // 2026-12-07 補：red head signals（redhead cichlids 的又一錯聽變體，→「紅頭訊號」）
  // 2026-12-07 晚間輪補：sickly（targeting redhead sickly→「瞄紅女郎」）
  { context: null, wrong: /\bred ?head (sicklets?|sick l[ea]ts?|signals?|sickly)\b/gi, right: 'redhead cichlid' },
  // 2026-12-07 晚間輪：carp 的 /p/ 被吞的另一型態「car fish」（proper surface car fish→「地面車魚」）；
  // 樣式本身含 fish，context 門檻恆真，直接 context: null（"car. Fish" 跨句有句點不會命中）
  { context: null, wrong: /\bcar fish\b/gi, right: 'carp fish' },
  // 2026-12-07 晚間輪：chucking bread（拋麵包打窩）錯聽 choking（一直在「室息」麵包）
  { context: FISHING_CONTEXT, wrong: /\bchoking (a bit of |some )?bread\b/gi, right: 'chucking $1bread' },
  // 2026-12-07 晚間輪：lure fishing（路亞）錯聽 lurk fishing（「伏的魚」）
  { context: null, wrong: /\blurk fishing\b/gi, right: 'lure fishing' },
  // 2026-12-07 晚間輪：savaging it（瘋搶）被聽成 salvage in it／savage in it（「移動救」「野的」）。
  // 實測段常無標準釣魚訊號詞（「they're like piranhas」），自訂 context：水族/瘋搶訊號
  {
    context: /\b(piranhas?|aquarium|feeding|water)\b/i,
    wrong: /\b(salvage|savages?|savage) in it\b/gi,
    right: 'savaging it',
  },
  // 2026-12-07 晚間輪：句尾 big grass＝grass carp 暱稱（「漂亮的大草」）；同 grassy 句尾規則，僅釣魚語境
  { context: FISHING_CONTEXT, wrong: /\bbig grass(?=\s*[.,!?]|\s*$)/gi, right: 'big carp' },
  // 2026-12-07 晚間輪：whopper（大傢伙）錯聽 warm（「這是一個温暖的這次」）；a warm this 非正常英文
  { context: null, wrong: /\ba warm this\b/gi, right: 'a whopper this' },
  // 2026-12-07 intro 段（安靜旁白）新變體：cichlid 單獨錯聽 ciclets（無 redhead 前綴）＋連音 carblong（carp along）——皆非英文字，無需語境
  { context: null, wrong: /\bciclets?\b/gi, right: 'cichlids' },
  { context: null, wrong: /\bcarblong\b/gi, right: 'carp along' },
  // 2026-12-07：「eyeless car」→「眼盲的車」——eyeless+car 非正常英文搭配
  { context: FISHING_CONTEXT, wrong: /\beyeless car\b/gi, right: 'eyeless carp' },
  // 2026-12-07：pool up 錯聽 cool up（橋後緩流水域）；cool up 非慣用英文
  { context: FISHING_CONTEXT, wrong: /\bcool up\b/gi, right: 'pool up' },
  // 2026-12-07：slack pool（緩流水域）錯聽 slack pole——來源修好比修譯文治本
  { context: FISHING_CONTEXT, wrong: /\bslack pole\b/gi, right: 'slack pool' },
  // 17:xx replay：bread 的錯聽變體 breath（「feeding on the breath I've been putting in」→「餵養了我一直在呼吸」）。
  // 實測段無釣魚訊號詞；「breath ... been putting in」非自然英文（沒人把呼吸放進去），免語境
  { context: null, wrong: /\bthe breath I('ve| have)? been putting in\b/gi, right: "the bread I've been putting in" },
  // 17:xx replay：rolled in 錯聽 bowled in（「Massive storm bowled in」→「巨大的風暴保齡球」）；天氣語境，非釣魚專屬
  { context: /\bstorm\b/i, wrong: /\bbowled in\b/gi, right: 'rolled in' },
  // 12-08 高雄旅遊 vlog：滷肉飯（braised pork rice）的 ASR 錯聽——同段兩輪測出 4 種變體
  // （brain call rice／bread for rice／grain pork rice／graphics），ASR 對 braised 極不穩定。
  // brain call／grain pork 非正常英文組合免語境；bread for 可能是交易語、graphics 太常見，需 gravy 語境
  { context: null, wrong: /\b(brain call|grain pork) rice\b/gi, right: 'braised pork rice' },
  { context: /\bgravy\b/i, wrong: /\bbread for rice\b/gi, right: 'braised pork rice' },
  { context: /\bgravy\b/i, wrong: /\bon this graphics\b/gi, right: 'on this braised pork rice' },
  // 12-08：Michelin 錯聽 mission（「mission restaurant」非正常英文）
  { context: null, wrong: /\bmission restaurant\b/gi, right: 'Michelin star restaurant' },
  // 12-08（兩輪皆現）：Taiwanese 錯聽 Halloween（「Halloween tea」→「萬聖節茶」）；需 tea 語境
  { context: /\btea\b/i, wrong: /\bhalloween tea\b/gi, right: 'Taiwanese tea' },
  // ── 12-10 台中輪（PbQdKxE3hDI，Mike and Ashley，71 段）──
  // 榕樹 banyan：錯聽 manion/banion（banyan trees→「道路樹」，拼對時 ML Kit 譯「榕樹」正確——導向成立）。
  // manion=「豪宅」manor 的生僻拼法風險低；banion 非英文詞
  { context: null, wrong: /\b(manion|banion) trees?\b/gi, right: 'banyan trees' },
  // 吳哥窟 Angkor Wat：錯聽 Anchorwan（the temple the Anchorwan ← Tomb Raider temple 語境）；
  // anchorwan 非英文詞免語境
  { context: null, wrong: /\banchorwan\b/gi, right: 'Angkor Wat' },
  // 眼科診所 eye clinic：錯聽 eye clean（naturally an old eye clean ← ice cream 店語境）。
  // 掛 ice cream 語境避開珠寶業 eye-clean（無瑕）術語；同段 dst「眼睛清潔」實證
  { context: /\bice cream\b/i, wrong: /\beye clean\b/gi, right: 'eye clinic' },
  // 12-08：YouBike（微笑單車）聽成 U bike。第一版導向 YouBike 失敗——ML Kit 不認得這詞，
  // 拆成 you+bike 譯「你是…腳踏車」（hoovering 教訓重演）；改導向 ML Kit 穩定會譯的 public bike
  { context: /\b(orange|electric|taiwan|rental)\b/i, wrong: /\bu ?bikes?\b/gi, right: 'public bike' },
  // ── 台灣地名表：2026-12-10 起獨立模組 taiwanPlaces.ts（條目達拆分門檻後獨立）──
  // 錯聽變體只收實測、right 導向官方拼法（TAIWAN_COUNTIES 22 縣市在模組內），
  // 收錄規則與語境陷阱註解全在模組檔頭。新變體加 taiwanPlaces.ts 的 PLACE_FIXES。
  // ── 12-11 嘉義/阿里山輪（YMVxgXwmE3M，Xzar Lim 6D5N 行程片，40 段全捕）──
  // 「高鐵」系錯聽——high speed real 是最高頻變體（seg 1/5/30 多次），ML Kit 忠實譯成「高速真實」等亂碼；
  // seg 3「high speed rail」譯文證實「高鐵」正確，修對來源即得正確譯文。high speed real 非正常英文組合，
  // seg 6 原文不含 taiwan 字眼（"arrive in Gi high speed real station"），故免語境；誤傷風險低
  { context: null, wrong: /\bhigh speed real\b/gi, right: 'high speed rail' },
  // 「如何讓她上來」how to get her on（介詞＋舶來詞發音錯聽）→ get around（旅行常用詞，seg 1 多次）
  { context: null, wrong: /\bhow to get her on\b/gi, right: 'how to get around' },
  // 「台灣快」Taiwan fast→Taiwan Pass（seg 2/3/29/30 多次）；negative lookahead 擋 fast food 誤傷
  { context: null, wrong: /\btaiwan fast(?! food)\b/gi, right: 'Taiwan Pass' },
  // Daywine Pass→Day Pass（seg 4）；day wine 非英文組合免語境
  { context: null, wrong: /\bdaywine pass\b/gi, right: 'Day Pass' },
  // 台鐵高鐵站 train 錯聽 tree（seg 30 "boarded the next available tree"→「樹」）。
  // tree 為常見詞，掛 train station/boarded 語境避開一般英文
  { context: /\b(train station|boarded)\b/i, wrong: /\bthe next available tree\b/gi, right: 'the next available train' },
  // 自由影子 free shadow→free shuttle（seg 7；seg 7 ASR「free shuttle」的錯聽，ML Kit 譯「自由影子」）
  { context: null, wrong: /\bfree shadow\b/gi, right: 'free shuttle' },
  // ── 12-14 阿里山輪 2（YpQtjxz40kM）──
  // pilsners and lagers（啤酒種類）錯聽 Hilsner's and Laughs（→「希爾德納的笑聲」）——掛 beer 語境
  { context: /\bbeer\b/i, wrong: /\bhilsner'?s and laughs\b/gi, right: 'pilsners and lagers' },
  // bento box（便當）錯聽 mental box（→「心理盒」）——mental box 非正常英文免語境
  { context: null, wrong: /\bmental box\b/gi, right: 'bento box' },
  // 高雄輪 9（VmKZV0xQz1s seg 38）：perfect French toast 錯聽 perfect crunch tooth→「完美的咬傷牙齒」——非正常英文組合免語境
  { context: null, wrong: /\bcrunch tooth\b/gi, right: 'French toast' },
  // ── 12-14 日文基準輪 2（r0AVDzWdHjQ，ねむ清晰旁白型）——日文定調已知限制（兩支片 ASR 皆重度碎，英文變體策略無法平移），
  // 僅收語音學上必然復現的語言無關小修：
  // 道教(どうきょう)被聽成東京(とうきょう)——掛宗教語境（seg 84「佛教和東京等眾神」）
  { context: /(仏教|神様|お寺|祀)/, wrong: /東京/g, right: '道教' },
  // 十分被聽成住分（seg 38「住分エリア」）——非日文常規詞免語境
  { context: null, wrong: /住分/g, right: '十分' },
  // 九份/十分日文近音（きゅう/じゅうふん）皆被聽成 9 分→ML Kit 譯「9分鐘」（seg 1/57/69/70 四現）——
  // 掛台灣語境門檻擋正當的「等9分鐘」；沒掛到的段維持原樣無退化
  { context: /(台湾|臺灣|雨|老街|雰囲気|海)/, wrong: /\b9 ?分\b/g, right: '九份' },
  // ── 12-14 高雄輪 7（g6tvCWNnLQM，臭豆腐段 57-67 全錯聽）──
  // stinky tofu（臭豆腐）系統性錯聽：stingy tofu（→「頑皮的豆腐」）、stinky tackle——非正常英文組合免語境
  { context: null, wrong: /\bstingy tofu\b/gi, right: 'stinky tofu' },
  { context: null, wrong: /\bstinky tackle\b/gi, right: 'stinky tofu' },
  // tofu pudding（豆花）錯聽 Twilight（seg 14 「recommended to Twilight Taiwan」）——
  // Twilight 是真實詞，掛 taiwan 語境
  { context: /\btaiwan\b/i, wrong: /\btwilight\b/gi, right: 'tofu pudding' },
  ...PLACE_FIXES,
]

/** 來源預處理：語境命中才替換（見 SOURCE_FIXES 說明）＋遠端附加條目 */
export function preprocessSourceText(sourceText: string): string {
  let out = sourceText
  const allFixes = [...SOURCE_FIXES, ...getExtraSourceFixes()]
  for (const { context, wrong, right } of allFixes) {
    if (context === null || context.test(sourceText)) {
      out = out.replace(wrong, right)
    }
  }
  return out
}

/** 片語級修正：來源與譯文都命中才替換（見 PHRASE_FIXES 說明）。bad 支援多變體。＋遠端附加條目 */
export function fixPhrasesInTranslation(sourceText: string, translated: string): string {
  let out = translated
  const src = sourceText.toLowerCase()
  const allPhrases = [...PHRASE_FIXES, ...getExtraPhrases()]
  for (const { en, bad, good } of allPhrases) {
    if (!src.includes(en)) continue
    for (const b of bad) {
      if (out.includes(b)) {
        out = out.replace(b, good)
        break
      }
    }
  }
  return out
}

/**
 * 極短輸入的詞義修正：只處理「單一英文詞（可帶標點）」的輸入。
 * 回傳 null 表示不適用（長句、非表內單字），呼叫端沿用 ML Kit 原譯文。
 */
export function fixShortInputTranslation(sourceText: string, _translated: string): string | null {
  const m = sourceText.trim().match(/^[a-zA-Z]+[!.?]?$/)
  if (!m) return null
  const key = sourceText.trim().toLowerCase().replace(/[!.?]$/, '')
  const fix = SHORT_INPUT_FIXES[key] ?? getExtraShortInput()[key]
  return fix ? fix : null
}

/**
 * 清理 CJK 語音辨識輸出：SenseVoice 的日中輸出會夾雜不自然的空格
 * （詞間空白、甚至把詞切開，如「使わ な いから」）。日文與中文正常不這樣寫，
 * 這種字串餵給翻譯模型會明顯拉低品質（時態、漏譯、直譯）。
 * 只移除「非 ASCII 字元之間」的空白，不動拉丁字母（如 YouTube）周圍的空白。
 */
export function tidyCjk(text: string): string {
  if (!text) return ''
  return text
    .replace(/([^\x00-\x7F])[ \t]+(?=[^\x00-\x7F])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/** 僅供測試：重置 converter 快取 */
export function resetConverterCacheForTests(): void {
  twConverter = null
}
