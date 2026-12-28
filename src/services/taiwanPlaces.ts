/**
 * 台灣地名表（taiwanPlaces）——2026-12-10 自 translationService.ts 抽離。
 *
 * 背景：Parakeet TDT 0.6B v3 的 25 歐語訓練集不含台灣地名，錯聽是系統性缺口
 * （實測：Kaohsiung/Hualien 全片零次正確，且變體與 YouTube 自家 ASR 完全不同
 * ——Hualien：YT 聽成 Halian、Parakeet 聽成 Nequalian/Balian/Falian/Balia）。
 *
 * 收錄紀律（比 SOURCE_FIXES 更嚴）：
 * 1. `wrong` 只收實測變體（從 livePair log 抄）——不能參考 YT 逐字稿、不能預造
 * 2. 非英文詞（Kao Sun/Kalun/Sandai/Toroper）context: null；
 *    真實英文詞必掛語境（Gaussian、Louis、Galaxy、food museum 都是活詞）
 * 3. context 是對「原始來源」測試——真實段裡地名還是錯聽拼法，門檻必須含錯聽拼法
 *    （12-10 踩過：佛光山門檻只寫 fo guang shan，實測段是 Fur Guaran Shan，不發動）
 * 4. `right` 導向 TAIWAN_COUNTIES 的官方拼法（地標類除外：Sansiantai Bridge、
 *    Tianxiang、Cijin Old Street、Cihou Lighthouse、Shimen Cave、Tropic of Cancer）
 *
 * 尚未編入：368 個鄉鎮市區（第二級行政區）。正確拼音清單待從內政部/官方來源
 * 抓取後存為參考資料表；**變體仍須逐個實測才能收錄**——預造 wrong 即死碼，
 * 且小地名 ML Kit 多半不認得（YouBike/hoovering 教訓：修對來源它也譯不出）。
 */

/** 台灣第一級行政區（22 縣市）官方羅馬拼音（內政部 Tongyong 拼法基準） */
export const TAIWAN_COUNTIES = [
  // 6 直轄市
  'Taipei',
  'New Taipei',
  'Taoyuan',
  'Taichung',
  'Tainan',
  'Kaohsiung',
  // 13 縣
  'Yilan',
  'Hsinchu County',
  'Miaoli',
  'Changhua',
  'Nantou',
  'Yunlin',
  'Chiayi County',
  'Pingtung',
  'Taitung',
  'Hualien',
  'Penghu',
  'Kinmen',
  'Lienchiang',
  // 3 市
  'Keelung',
  'Hsinchu City',
  'Chiayi City',
] as const;

/**
 * 台灣語境偵測：出現任一縣市核心詞或 taiwan/taiwanese 即視為台灣話題。
 * 供未來 context 門檻使用（如變體撞上常見英文詞時，可改掛此門檻縮小誤傷面）。
 */
export const TAIWAN_CONTEXT =
  /\b(taiwan|taiwanese|taipei|new taipei|taoyuan|taichung|tainan|kaohsiung|yilan|hsinchu|miaoli|changhua|nantou|yunlin|chiayi|pingtung|taitung|hualien|penghu|keelung|kinmen|lienchiang)\b/i

/** 地名修正條目（結構與 translationService 的 SourceFix 相容，直接 spread 進 SOURCE_FIXES） */
export type PlaceFix = {
  /** 來源含此語境才啟用（null = 錯聽組合本身夠特殊，無需語境） */
  context: RegExp | null
  /** ASR 錯聽變體（只收實測） */
  wrong: RegExp
  /** 修正目標（官方拼法或地標名） */
  right: string
}

/** 來自遠端 JSON 的原始地名條目（未轉 RegExp） */
export type RawPlaceFix = {
  context: string | null        // null 或 RegExp 來源字串，如 "\\b(warehouse|galler|cafe|street)\\b/i"
  wrong_pattern: string         // RegExp 來源字串，如 "\\b(gaution|gaoxiang|giaoxiang)\\b"
  wrong_flags: string           // 'gi' 或 'i' 等
  right: string
}

/**
 * 本地預設地名條目（編譯進 APK，無法隨時更新）。
 * 遠端條目會合併進來，見 loadRemotePlaceFixes / mergeRemotePlaceFixes。
 */
export const PLACE_FIXES: PlaceFix[] = [
  // ── 12-08 高雄旅遊 vlog 輪 ──
  // Kaohsiung（高雄）：全片在高雄拍攝，ASR 零次正確——Gaution（「we leave Kaution tomorrow」
  // 整句重組成「we need Gaution」→ ML Kit 譯「需要妥協」）、Gaoxiang/Giaoxiang（片尾刻意講中文發音的拼音亂碼）。
  // 已知但未收：同輪第二變體「the outside」（we need the outside tomorrow）——the outside 太常見，誤傷風險大
  { context: null, wrong: /\b(gaution|gaoxiang|giaoxiang)\b/gi, right: 'Kaohsiung' },
  // ── 12-10 Sophie Nadeau 台灣環島輪（bJeZkfJ8qW8，122 段全捕，全片配樂＋海風）──
  // 花蓮 Hualien：全片零次正確——Nequalian/Balian/Falian/Balia 四變體（YT 自家 ASR 也錯成 Halian）
  { context: null, wrong: /\b(nequalian|balian|falian|balia)\b/gi, right: 'Hualien' },
  // 台東 Taitung：Hunten（drove to our hotel in Hunten）需 hotel 語境；Paito（from Balia, Dans, and Paito
  // ← from Hualien down to the south in Taitung 整句重組）
  { context: /\bhotel\b/i, wrong: /\bhunten\b/gi, right: 'Taitung' },
  { context: null, wrong: /\bpaito\b/gi, right: 'Taitung' },
  // 太魯閣 Taroko：Toroper（close the Toroper National Park）
  { context: null, wrong: /\btoroper\b/gi, right: 'Taroko' },
  // 天祥 Tianxiang：Garrington（the town of Garrington ← the town of Tiang Xang）
  { context: null, wrong: /\bgarrington\b/gi, right: 'Tianxiang' },
  // 三仙台 Sansiantai：四變體——sunshine high bridge／A Archite Bridge／Very outfit bridge／Sandai Island
  { context: null, wrong: /\b(sunshine high|a archite|very outfit) bridge\b/gi, right: 'Sansiantai Bridge' },
  { context: null, wrong: /\bsandai island\b/gi, right: 'Sansiantai Island' },
  // 池上 Chishang：Q Shine（the gorgeous pound check of Q Shine ← paddy fields of Chishang）＋pound check→paddy fields
  { context: null, wrong: /\bq shine\b/gi, right: 'Chishang' },
  { context: null, wrong: /\bpound check\b/gi, right: 'paddy fields' },
  // 鹿野 Luye：「my home in Louis」——Louis 為真名（St. Louis），掛 two-story water bridge（鹿野地標）語境
  { context: /\bwater bridge\b/i, wrong: /\bin louis\b/gi, right: 'in Luye' },
  // 佛光山 Fo Guang Shan：Fur Guaran Shan；Buddha Museum 錯聽 Food Museum。
  // 注意：context 是對「原始來源」測試——真實段還是錯聽的 Fur Guaran Shan，門檻必須含兩種拼法
  { context: null, wrong: /\bfur guaran shan\b/gi, right: 'Fo Guang Shan' },
  { context: /\b(fur guaran|fo guang) shan\b/i, wrong: /\bfood museum\b/gi, right: 'Buddha Museum' },
  // 高雄 Kaohsiung 新變體：Kao Sun／Kalun／Halsio 非英文詞免語境；Gaussian 是真實數學詞，掛 island/taiwan 語境
  { context: null, wrong: /\b(kao sun|kalun|halsio)\b/gi, right: 'Kaohsiung' },
  { context: /\b(island|taiwan|music|port|art|metro|station|pagodas?|city)\b/i, wrong: /\bgaussian\b/gi, right: 'Kaohsiung' }, // 12-14 高雄輪 5 放寬：Music Centre/Port/Art Centre/Metro 實例皆無 taiwan 字眼
  // 旗津 Cijin：Season Island／Season Oakry（Old Street）／series lighthouse（Cihou Lighthouse）；
  // Galaxy 為真詞（lived in Galaxy ← lived in Cijin），掛 taiwan 語境
  { context: null, wrong: /\bseason island\b/gi, right: 'Cijin Island' },
  { context: null, wrong: /\bseason oakry\b/gi, right: 'Cijin Old Street' },
  { context: null, wrong: /\bseries lighthouse\b/gi, right: 'Cihou Lighthouse' },
  { context: /\btaiwan\b/i, wrong: /\bin galaxy\b/gi, right: 'in Cijin' },
  // 石門洞 Shimen Cave：War's Cape（the really cool thing about War's Cape）
  { context: null, wrong: /\bwar['\u2019]?s cape\b/gi, right: 'Shimen Cave' },
  // 北回歸線 Tropic of Cancer：Tropic of Panzer／Chopin Panzer／Tropical Canaline（皆非英文組合）
  { context: null, wrong: /\b(tropic of panzer|chopin panzer)\b/gi, right: 'Tropic of Cancer' },
  { context: null, wrong: /\btropical canaline\b/gi, right: 'Tropic of Cancer line' },
  // ── 12-10 台中輪（PbQdKxE3hDI，Mike and Ashley Taichung Itinerary，71 段全捕）──
  // Taichung（台中）：全片拼錯 7 變體——Tai Chu/Tai Chun/Tai Chung/Tai Chum/Type Chip/Taicha/Taichun。
  // ML Kit 行為隨拼法分裂：Tai Chun→泰春/太春/大春/太太、Tai Chung→太極、Tai Chum→太極拳、
  // Type Chip→型晶片、Taicha/Taichun 原樣保留不譯；拼對的 Taichung 譯「臺中」正確（導向成立）。
  // 皆非英文詞免語境；「type chip」的型別晶片語感在科技語境理論存在，但三連出現於本片實測段皆為台中，
  // 先收實測樣式（tai chum/type chip），常見拼法 tai chun/tai chung 保守收 tai chu/tai chun/tai chung。
  { context: null, wrong: /\b(tai chu|tai chun|tai chung|tai chum|type chip|taicha|taichun)\b/gi, right: 'Taichung' },
  // 國家漫畫博物館 National Taiwan Museum of Comics：Muse 錯聽（the National Taiwanese Muse of Comics
  // →「臺灣樂觀漫畫」，muse=謬思被 ML Kit 譯「樂觀」）。
  // ⚠️ context 對「原始來源」測試——原始來源是錯聽拼法 Muse of Comics，門檻必須含錯聽拼法
  // （12-10 Food Museum/Fur Guaran Shan 案同型教訓，寫門檻時二踩）
  { context: /\bmuse of comics\b/i, wrong: /\bmuse of\b/gi, right: 'Museum of' },
  // ── 12-10 新北（九份/金瓜石）首樣：台中片開頭回顧段（用戶錄影重播發現＋同片上午 log）──
  // 九份 Jiufen：重播輪 ASR 拼對 Jiufen，但 ML Kit 照樣譯「九芬」（片語層修譯文，見 PHRASE_FIXES）；
  // 上午輪錯聽 Jifen→「吉倫」。Jiufen 本身是正確拼法不修。
  { context: null, wrong: /\bjifen\b/gi, right: 'Jiufen' },
  // 金瓜石 Jinguashi：兩輪兩種錯聽——Jiwashi（重播輪→「九・什」）、Jinghua Shi（上午輪→「靖華詩」）。
  // 皆非英文組合免語境；ML Kit 對正確拼法 Jinguashi 的譯法未實測，下輪看 dst 再決定要不要片語層
  { context: null, wrong: /\bjiwashi\b/gi, right: 'Jinguashi' },
  { context: null, wrong: /\bjinghua shi\b/gi, right: 'Jinguashi' },
  // ── 12-11 嘉義/阿里山輪（YMVxgXwmE3M，Xzar Lim 6D5N 行程片，40 段全捕）──
  // 阿里山 Alishan：三變體——Ali Shen（→「阿里沉」）、Alishine（→「阿利琳尼」）、Alicean（→「Alicean」原樣）。
  // 正確拼法 Alishan 全片命中「阿里山」（seg 10/15 實證導向成立）。皆非英文詞免語境
  { context: null, wrong: /\b(ali shen|alishine|alicean)\b/gi, right: 'Alishan' },
  // 嘉義 Chiayi：chiai（小寫殘留→ML Kit 不譯）、Chi AE CD（Chiayi 錯聽＋HSA 站縮寫亂碼，
  // 「go straight to Chi AE CD who is my luggage」）——皆非英文詞
  { context: null, wrong: /\bchi ai\b/gi, right: 'Chiayi' },
  { context: null, wrong: /\bchi ae cd\b/gi, right: 'Chiayi' },
  // 嘉義市區 Downtown Chiayi：Downton Chi（Downton Abbey 劇名錯聽＋Chi 截斷）——非英文組合
  { context: null, wrong: /\bdownton chi\b/gi, right: 'Downtown Chiayi' },
  // 高雄 Kaohsiung 新變體（第三部片）：Gaussong（→「之前的gaussong」原樣）、Caushu（→「曹山」）、
  // Gaucho（→「被害羞和Gaucho」，gaucho=南美牧人真實詞，掛 visit 語境）
  { context: null, wrong: /\b(gaussong|caushu)\b/gi, right: 'Kaohsiung' },
  { context: /\bvisit\b/i, wrong: /\bgaucho\b/gi, right: 'Kaohsiung' },
  // 旗津 Cijin：Xi Jin Island（→「西安金島」）、Sichin（→「Sichin」原樣，正確為 Cijin）——皆非英文詞
  { context: null, wrong: /\bxi jin island\b/gi, right: 'Cijin Island' },
  { context: null, wrong: /\bsichin\b/gi, right: 'Cijin' },
  // 西子灣 Sizihwan：Sichuan Fish（sizihwan→「四川魚」！ML Kit 對錯聽拼音強行起義譯成菜名）
  { context: null, wrong: /\bsichuan fish\b/gi, right: 'Sizihwan' },
  // 哈瑪星 Hamas：ML Kit 對正確地名直接譯「哈馬斯」（武裝組織），是翻譯層錯誤——
  // 掛倉庫/畫廊語境擋中東新聞誤傷（real segment: 「all the warehouses galleries and cafes」）
  { context: /\b(warehouse|galler|cafe|street)\b/i, wrong: /\bhamas\b/gi, right: 'Hamasen' },
  // 駁二 Pier-2 Art Center：Pierre to Art Center（Pier-2 錯聽成法國人名 Pierre）
  { context: null, wrong: /\bpierre to art center\b/gi, right: 'Pier-2 Art Center' },
  // 九份 Jiufen：Juffan（→「臺北湖廢蘭五快」句內）——非英文詞；修成 Jiufen 後由既有 PHRASE_FIXES
  // （Jiufen→九份）接手譯文層
  { context: null, wrong: /\bjuffan\b/gi, right: 'Jiufen' },
  // 檜意森活村 Hinoki Village：Nokan village（→「諾坎村」）。haoke/nookan 皆非英文詞；
  // 掛 village 語境擋 haoke 誤傷
  { context: /\b(village|japanese|wooden)\b/i, wrong: /\b(hinoki|nokan|no kan) village\b/gi, right: 'Hinoki Village' },
  // 台鐵 TRA station：DRE/PRE station（TRA 錯聽）——掛 shuttle/bus/free 語境擋誤傷
  { context: /\b(bus|shuttle|free)\b/i, wrong: /\b(dre|pre) station\b/gi, right: 'TRA station' },
  // ── 12-11 小琉球輪（03HzxRptk5I，Brandi & Alan Xiaoliuqiu 25 things，117 段全捕）──
  // 島名 Xiaoliuqiu（小琉球）：Yao Yo Cho（姚友町，seg 1）、Jao Yoko（濟洋島，seg 116）——皆非英文組合免語境
  { context: null, wrong: /(yao yo cho|jao yoko)/gi, right: 'Xiaoliuqiu' },
  // 高雄 Kaohsiung：Kaohjong（→「高中」，seg 1）——非英文組合免語境
  { context: null, wrong: /kaohjong/gi, right: 'Kaohsiung' },
  // 聽聽岩 Vase Rock：Base Rock（→「基石」「基地岩石」，seg 6/12）——非英文組合免語境
  { context: null, wrong: /base rock/gi, right: 'Vase Rock' },
  // 山福 Shanfu：Shenfucker（→「神府」，seg 14）——非英文組合免語境
  { context: null, wrong: /shenfucker/gi, right: 'Shanfu' },
  // 常路 beaten path：Taurus path（→「金牛座道路」，seg 43）——非英文組合免語境
  { context: null, wrong: /taurus path/gi, right: 'beaten path' },
  // 觀音岩 Guanyin Rock：Guanyan Raw（→「觀音原始」，seg 77）——非英文組合免語境
  { context: null, wrong: /guanyan raw/gi, right: 'Guanyin Rock' },
  // 古榕樹 Ancient Banyan Tree：ancient volume tree（→「古代卷樹」，seg 83）——非英文組合免語境
  { context: null, wrong: /ancient volume tree/gi, right: 'Ancient Banyan Tree' },
  // ── 12-11 台南輪（e_2Q9_3vExA，Brandi & Alan Tainan 8 things，44 段全捕）──
  // 台南 Tainan：Taian（→「泰安」，seg 1/33 "Taianan Grand Mazu Temple"）、Zhao（→「趙」，seg 1 "came from Zhao"）、
  // Chaosheng（→「山城/潮城」，seg 1 "from Chaosheng"）——皆非英文組合免語境
  { context: null, wrong: /\b(taian|zhao|chaosheng)\b/gi, right: 'Tainan' },
  // Anping Tree House：hand being tree house（→「一隻手中」，seg 2）——非英文組合免語境
  { context: null, wrong: /\bhand being tree house\b/gi, right: 'Anping Tree House' },
  // Fort Zeelandia：Port Zealandia（→「港口北部」，seg 8）——非英文組合免語境
  { context: null, wrong: /\bport zealandia\b/gi, right: 'Fort Zeelandia' },
  // Anping Street：Anting Street（→「安寧街」，seg 12）——非英文組合免語境
  { context: null, wrong: /\banting street\b/gi, right: 'Anping Street' },
  // Shennong Street：Shenong Street（→「深街」，seg 20）——非英文組合免語境
  { context: null, wrong: /\bshenong street\b/gi, right: 'Shennong Street' },
  // Taijiang Harbor：Tai Jiang harbor（→「太疆港」，seg 9）——非英文組合免語境
  { context: null, wrong: /\btai jiang harbor\b/gi, right: 'Taijiang Harbor' },
  // 赤嵌樓 Chikan Tower：cork chikan / Chikan（→「木Chikan」「荷蘭軟木塞」，seg 36）——非英文組合免語境
  { context: null, wrong: /\bcork chikan\b/gi, right: 'Chikan Tower' },
  { context: null, wrong: /\bchikan\b/gi, right: 'Chikan Tower' },
  // ── 12-11 Liam Part 2 小琉球/高雄/佛光山/台中（LBdFGwozxK4，26 分鐘，75 段全捕）──
  // 墾丁 Kenting：Kanting（seg 3/4「直到Kanting」「離開Kanting」）——非英文組合免語境
  { context: null, wrong: /kanting/gi, right: 'Kenting' },
  // 壽山 Shoushan：Susan（seg 3「Susan National Park」）→「蘇珊·國家公園」——非英文組合免語境
  { context: null, wrong: /susan/gi, right: 'Shoushan' },
  // 高雄 Kaohsiung：Kachu（seg 3「我們要去kachu」）——非英文組合免語境
  { context: null, wrong: /kachu/gi, right: 'Kaohsiung' },
  // 草山 Caoshan：Calcium（seg 17「Calcium. Calcium.」）→「鈣」——非英文詞免語境
  { context: null, wrong: /calcium/gi, right: 'Caoshan' },
  // 佛光山 Fo Guang Shan：Fu Sheng Sim Fo（seg 46）、Sun Fong（seg 47）、Sun foam（seg 47）、Fu Gong Shan（seg 53「傅恭山」）、Fog Guang Shang（seg 54「霧中尚寺」）——
  // 多變體收齊一條，皆非英文組合免語境；ML Kit 對正確拼法 Fo Guang Shan 的譯法未實測，下輪看 dst
  { context: null, wrong: /(fu sheng sim fo|sun fong|sun foam|fu gong shan|fog guang shang)/gi, right: 'Fo Guang Shan' },
  // 台中 Taichung：Tai Shun（seg 70「泰順」）——非英文組合免語境
  { context: null, wrong: /\btai shun\b/gi, right: 'Taichung' },  // ── 12-11 台南輪 2（Z_IhLFJdBhM，Sweet Ketchup 48 Hours in Tainan，35 段全捕）──
  // 台南 Tainan：Thailand（→「泰國」，seg 1）、Tyan/Tynan/Thainan（seg 1/35）→「泰國」——
  // ASR 對 Tainan 極不穩定，多變體收齊一條，非英文組合免語境
  { context: null, wrong: /(thailand|tyan|tynan|thainan)/gi, right: 'Tainan' },
  // 赤嵌樓 Chihkan Tower：Shukan Tower（→「舒峰塔」「分享塔」，seg 16/17）——非英文組合免語境
  { context: null, wrong: /shukan tower/gi, right: 'Chihkan Tower' },
  // 神農街 Shennong Street：Shongong Street（→「和鏡街」，seg 18）——非英文組合免語境
  { context: null, wrong: /shongong street/gi, right: 'Shennong Street' },
  // 十鼓文化村 Ten Drum Cultural Village：Tendron（→「肌腱文化村」，seg 25/29）——非英文組合免語境
  { context: null, wrong: /tendron/gi, right: 'Ten Drum Cultural Village' },
  // 大成門 Da Chungman：Dachon（→「大茶島」，seg 6）——非英文組合免語境
  { context: null, wrong: /dachon/gi, right: 'Da Chungman' },
  // Holafly eSIM：Olifly（seg 8）——品牌名免語境
  { context: null, wrong: /olifly/gi, right: 'Holafly' },
  // ── 12-14 台南輪 3（757xm2JzdAc，Meljean Solon FoodTrip，63 段全捕，菲式口音）──
  // 台南 Tainan 更多變體：Tai Nan（→「大楠」，seg 2/63）、Tinan（seg 5）、Thaine（→「泰恩」，seg 29）、
  // Haina（→「海娜」，seg 46；多明尼加有同名城但此 App 語境極罕）——皆非常用英文組合
  { context: null, wrong: /\b(tai nan|tinan|thaine|haina)\b/gi, right: 'Tainan' },
  // 府中街 Fuzhong Street：Fhong/Fojang/Harrison street(s)（→「Fhong街」「佛像街」「哈里森街」，seg 1/8/11）
  { context: null, wrong: /\b(fhong|fojang|harrison) streets?\b/gi, right: 'Fuzhong Street' },
  // 神農街另一錯聽 Chignol Street（seg 56 誠實商店段）
  { context: null, wrong: /\bchignol street\b/gi, right: 'Shennong Street' },
  // 孔廟 Confucius 錯聽 Gonfucius Temp Hole／Gunificus Temple（seg 3/5）——皆非英文詞
  { context: null, wrong: /\b(gonfucius|gunificus)\b/gi, right: 'Confucius' },
  // 泮宮石坊 Pan Gong Shu Peng（→「潘宮鵬」，seg 2，孔廟前石坊）
  { context: null, wrong: /\bpan gong shu peng\b/gi, right: 'Pan Gong stone arch' },
  // Bobati＝bubble tea 錯聽（seg 3 「在 Bobati 之前」→ ML Kit 原樣保留）
  { context: null, wrong: /\bbobati\b/gi, right: 'bubble tea' },
  // 國華街商圈：Goha/Go Wan（→「Goha」「Go Wan區」，seg 43/46）——掛 commercial/district/street 語境
  { context: /\b(commercial|district|street)\b/i, wrong: /\b(goha|go wan)\b/gi, right: 'Guohua' },
  // 客家 Haka people（→「議員的人」「員的人」，seg 22 擂茶段）
  { context: null, wrong: /\bhaka people\b/gi, right: 'Hakka people' },
  // 擂茶 Lei Sha（→「雷沙」，seg 22；Lei Cha 為正確拼法）
  { context: null, wrong: /\blei sha\b/gi, right: 'Lei Cha' },
  // 割包 Guaba Bao（→「古巴保安」，seg 33 割包段）
  { context: null, wrong: /\bguaba bao\b/gi, right: 'Gua Bao' },
  // 花生糖 Peanut Riddle（→「花生謎語」，seg 46 進福花生糖段）
  { context: null, wrong: /\bpeanut riddle\b/gi, right: 'peanut brittle' },
  // Asia's 50 Best Bars：Aisha（→「Aisha的50個最佳酒吧」，seg 63）——掛 bars 語境擋人名誤傷
  { context: /\bbars?\b/i, wrong: /\baisha\b/gi, right: 'Asia' },
  // eco friendly 錯聽 echo friendly（→「回聲友好」「呼應」，seg 9/10/11 環保商店段）
  { context: null, wrong: /\becho friendly\b/gi, right: 'eco friendly' },
  // milk tea 錯聽 mil tea（→「米爾茶」，seg 10）
  { context: null, wrong: /\bmil tea\b/gi, right: 'milk tea' },
  // lactose intolerant 錯聽 laptoes（→「易溶性」，seg 44 椰子甜點段）
  { context: null, wrong: /\blaptoes\b/gi, right: 'lactose' },
  // oolong tea 錯聽 ovalone tea（→「卵子茶」，seg 49 gelato 段）
  { context: null, wrong: /\bovalone tea\b/gi, right: 'oolong tea' },
  // Tainan 錯聽 a time one（→「一個是」，seg 10 「Tainan 是珍珠奶茶出生地」）——非英文組合
  { context: null, wrong: /\ba time one\b/gi, right: 'Tainan' },
  // ── 12-14 高雄輪 5（fUkV29rGvmE，Sweet Ketchup 48h Kaohsiung，25 段全捕）──
  // Kaohsiung 變體大爆發（第五部片）：Gaosong 系 8 種拼法一條收齊——
  // Gao Seong（→「高力」）、Galsiong（→「吉拉尼夫」）、Gaosong/Gaoseong/Gaooseong（→「高索」）、
  // Gaussel（→「gaussel」原樣）、Godas（→「戈斯」）、Gaos on（→「高斯」）。皆非英文詞免語境
  { context: null, wrong: /\b(gaosong|gao song|gao seong|galsiong|gaoseong|gaooseong|gaussel|godas|gaos on)\b/gi, right: 'Kaohsiung' },
  // in Gauss（seg 20 「第二天 in Gauss」）：gauss 是物理單位（高斯），單獨不收；in gauss 非正常英文免語境
  { context: null, wrong: /\bin gauss\b/gi, right: 'in Kaohsiung' },
  // 台北 Taipei 首樣：Taihei（seg 1/5 「Taihei 101」→原樣）——非英文詞免語境
  { context: null, wrong: /\btaihei\b/gi, right: 'Taipei' },
  // Tai Hang（seg 25 「travel guide of Tai Hang」→「大掛」）——香港有同名大坑，掛 capital/guide/compare 語境
  { context: /\b(capital|guide|compare)\b/i, wrong: /\btai hang\b/gi, right: 'Taipei' },
  // 哈瑪星 Hammerson Railway Cultural Park（seg 11 →「hammerson鐵路文化公園」）——非英文詞免語境
  { context: null, wrong: /\bhammerson\b/gi, right: 'Hamasen' },
  // 壽山 Shann Mountain（seg 13 →「山山」）——非英文組合免語境
  { context: null, wrong: /\bshann mountain\b/gi, right: 'Shoushan Mountain' },
  // Formosa Boulevard 錯聽 Formosa Bavar（seg 15 →「Formosa Bavar Station」原樣）——綁定特殊免語境
  { context: null, wrong: /\bformosa bavar\b/gi, right: 'Formosa Boulevard' },
  // 吉林街 Jilin Street 錯聽 Dling Street（seg 24）——非英文組合免語境
  { context: null, wrong: /\bdling street\b/gi, right: 'Jilin Street' },
  // Moomin 錯聽 Moonin（seg 9，Pier-2 快閃店）——非英文詞免語境
  { context: null, wrong: /\bmoonin\b/gi, right: 'Moomin' },
  // Formosan rock macaque 錯聽 formos and rock macros（seg 13 →「福爾摩斯和岩石宏」）——非英文組合免語境
  { context: null, wrong: /\bformos and rock macros?\b/gi, right: 'formosan rock macaques' },
  // ── 12-14 高雄輪 6（4qsqNZ2mQT0，WeWanderlustCo 15 Things Kaohsiung，50 段全捕）──
  // Kaohsiung 變體（第六部片，雙人旁白）：Kaohjiang/Kajiang/Kahjong/Kajon/Kajan/Kau Jan/Kao Zheng/
  // Cao Jung（→「曹操」！）/Coj/Phaiang/Piang——皆非英文組合免語境
  { context: null, wrong: /\b(kaohjiang|kajiang|kahjong|kajon|kajan|kau jan|kao zheng|cao jung|coj|phaiang|piang)\b/gi, right: 'Kaohsiung' },
  // 真實詞撞名需語境：Kaizen（改善）、Cajun（克里奧菜系）、Cauchy（數學家柯西）、Cushing——
  // 本片實測語境：Kaizen 後接 Taiwan、Cajun 前有 water、Cauchy/Cushing 後接 felt
  { context: /\btaiwan\b/i, wrong: /\bkaizen\b/gi, right: 'Kaohsiung' },
  { context: /\bwater\b/i, wrong: /\bcajun\b/gi, right: 'Kaohsiung' },
  { context: /\bfelt\b/i, wrong: /\b(cauchy|cushing)\b/gi, right: 'Kaohsiung' },
  // 旗津新變體：Sigeon Island（seg 22 兩次）、Sitten Island（seg 47 →「他的島嶼」）——非英文組合
  { context: null, wrong: /\b(sigeon|sitten) island\b/gi, right: 'Cijin Island' },
  // 夜市：Reefang（瑞豐夜市 Ruifeng；注意瑞芳 Ruifang 在新北，掛 night market 語境）、
  // Louis/Louie night market（六合夜市 Liuhe）
  { context: /\bnight market\b/i, wrong: /\breefang\b/gi, right: 'Ruifeng' },
  { context: null, wrong: /\b(louis|louie) night market\b/gi, right: 'Liuhe Night Market' },
  // 蓮池潭 Lotus Pond 錯聽：Lotus Pine（→「蓮花杉木」）、Lotus pot（→「蓮花盆」）——非正常英文組合
  { context: null, wrong: /\blotus (pine|pot)\b/gi, right: 'Lotus Pond' },
  // Klook 客路錯聽 Clube（seg 1 租車段）——非英文詞
  { context: null, wrong: /\bclube\b/gi, right: 'Klook' },
  // Family Mart 錯聽：Family Mars（→「家庭火星」）/family marks（→「家族痕跡」）/family mind——皆非常用組合
  { context: null, wrong: /\bfamily (mars|marks|mind)\b/gi, right: 'Family Mart' },
  // MRT 錯聽 MIT（→「麻省理工學院」，seg 2/30 兩次）——MIT 是真實縮寫，掛 station/lrt/metro/card/payment 語境
  { context: /\b(station|lrt|metro|card|payment)\b/i, wrong: /\bmit\b/gi, right: 'MRT' },
  // ── 12-14 阿里山輪 2（YpQtjxz40kM，Mike and Ashley Alishan 專片，87 段全捕）──
  // 阿里山 Alishan 再 +8 變體（第二部片）：Alasan（seg 1 原樣）、Ali Son（seg 2→「阿里的兒子」！）、
  // Ali San（seg 3/76→「阿里聖」）、Ali Song（seg 81→「阿里歌」）、Ali Sonic（seg 42→「阿里聲波」）、
  // Ali shot（seg 5→「衚衕射門」）、Hallystan（seg 40→「Hallystan休閒區」）——皆非英文組合免語境
  { context: null, wrong: /\b(alasan|ali son|ali san|ali song|ali sonic|ali shot|hallystan)\b/gi, right: 'Alishan' },
  // A Star（seg 52 「只能在 A Star 地區買的啤酒」→「星空」）——A* 是搜尋演算法真實詞，掛 beer/area 語境
  { context: /\b(beer|area)\b/i, wrong: /\ba star\b/gi, right: 'Alishan' },
  // 奮起湖 Fenqihu 首輪 5 變體：Fenji（seg 3→「芬吉」）、Fenjihu（seg 70→「汾濟湖」）、
  // Fanchihu（seg 7→「阜南」「菲施湖」）、Ben Chihu（seg 6 原樣）、Fenchy Goo（seg 20→「騙子」）——皆非英文組合
  { context: null, wrong: /\b(fenji|fenjihu|fanchihu|ben chihu|fenchy goo)\b/gi, right: 'Fenqihu' },
  // 嘉義 Chiayi 又一變體：Shi'i Yi（seg 3/70→「石伊易」，撇號錯插）——非英文組合
  { context: null, wrong: /\bshi'?i yi\b/gi, right: 'Chiayi' },
  // 神木站 Shenmu Station：Shenyu Station（seg 81→「沉宇站」）——阿里山林鐵神木站
  { context: null, wrong: /\bshenyu station\b/gi, right: 'Shenmu Station' },
  // 山葵 wasabi：Masabi（seg 44-46→原樣「斯巴比」）——非英文詞免語境
  { context: null, wrong: /\bmasabi\b/gi, right: 'wasabi' },
  // 榻榻米 tatami：Titani（seg 38 「on a Titani with a mattress on the floor」→「泰坦尼」）——掛 japanese 語境
  { context: /\bjapanese\b/i, wrong: /\btitani\b/gi, right: 'tatami' },
  // 肉鬆 pork floss：pork five（seg 59 「we've got pork five」→「豬肉五」）——非正常英文
  { context: null, wrong: /\bpork five\b/gi, right: 'pork floss' },
  // 香杉 incense cedar：insect cedar（seg 16 「insect cedar forest」→「昆蟲雪松林」）——incense→insects 已知混淆；
  // 掛 forest/cedar 語境（insect cedar 非正常英文其實夠特殊，保守掛語境）
  { context: /\b(forest|cedar)\b/i, wrong: /\binsect cedar\b/gi, right: 'incense cedar' },
  // ── 12-14 墾丁輪（KJtHARi2aNk，Max and Jacqui Biking Taiwan Day 9，44 段全捕）──
  // 墾丁 Kenting 首樣（路線圖最後的南台灣空白）：Kielung National Park（seg 1→「kielung國家公園」——
  // ASR 拿基隆 Kielung 的拼法套到 Kenting 上！Kielung 為真實地名，掛 national park 語境）
  { context: /\bnational park\b/i, wrong: /\bkielung\b/gi, right: 'Kenting' },
  // 台南 Tainan 再 +1：Thayman（seg 9→原樣）——非英文組合免語境
  { context: null, wrong: /\bthayman\b/gi, right: 'Tainan' },
  // 台灣最南端 southern tip：Salytip（seg 22→「Salytip」原樣）——非英文組合免語境
  { context: null, wrong: /\bsalytip\b/gi, right: 'southern tip' },
  // 枋寮 Fang-Liao Station：從上下文（train station going further south）推斷，本段 ASR 只出 R train
  // station——R train 非正常英文，掛 station 語境導向 TRA（台鐵）
  { context: /\bstation\b/i, wrong: /\br train\b/gi, right: 'TRA train' },
  // 螃蟹 crab：cuffy bow（seg 38「I'm touching a real life cuffy bow」→「貓貓弓」）——非英文組合免語境
  { context: null, wrong: /\bcuffy bow\b/gi, right: 'crab' },
  // ── 12-14 花蓮輪 2（wNeDOKTmrc8，Keith & Dev Hualien Coastal Bike Loop，56 段全捕）──
  // 花蓮 Hualien 變體（第二部片，與 Sophie 輪 Nequalian/Balian/Falian/Balia 完全不同）：
  // Walen（seg 47→「瓦倫」）、Paul Yann（seg 43→「保羅yann」）、volume（seg 46 bike loop of volume）
  // ——Walen 是德文常見姓氏、Paul Yann 像人名，皆掛 bike/loop/coast/southshore 語境
  { context: /\b(bike|loop|coast|southshore|shore)\b/i, wrong: /\b(walen|paul yann)\b/gi, right: 'Hualien' },
  // Hualien 導向正確拼法後 ML Kit 仍譯對「花蓮」（seg 1 實證），故只修錯聽
  // 太魯閣 Taroko（seg 56 正確拼法存活）；瑞穗/玉里方向：Rufen（seg 2→「rufen」原樣，
  // 上下文「from Rufin...take a bus」）——掛 from 語境
  { context: /\bfrom\b/i, wrong: /\brufen\b/gi, right: 'Ruisui' },
  // 瑞穗 Rueifeng/Jupin（seg 2→「朱賓」，出發地瑞穗方向的另一錯聽）——掛 train 語境
  { context: /\btrain\b/i, wrong: /\bjupin\b/gi, right: 'Ruisui' },
  // 七星潭 Chihsingtan／Pacific Ocean Park（seg 1 正確拼法存活）
  // 七星潭周邊：Cenaco Park（seg 47→「cenaco公園」）——非英文組合免語境
  { context: null, wrong: /\bcenaco park\b/gi, right: 'Qixingtan Park' },
  // ── 12-14 高雄輪 7（g6tvCWNnLQM，Hannah Flitcroft First 3 Days，73 段全捕）──
  // Kaohsiung 變體（第七部片）：Cow Song（seg 1→「牛歌」）、Kawson（seg 2）、Ksung（seg 73→「高歌」）、
  // Kao Song（seg 73）——皆非英文組合免語境
  { context: null, wrong: /\b(cow song|kawson|ksung|kao song)\b/gi, right: 'Kaohsiung' },
  // 旗津 Cijin 變體：Sari（seg 21 「got off the Sari」→「薩利」——渡輪語境下的島名）
  { context: /\b(ferry|island|off)\b/i, wrong: /\bsari\b/gi, right: 'Cijin' },
  { context: null, wrong: /\bsigin island\b/gi, right: 'Cijin Island' },
  // 蓮池潭 Lotus Pond 變體：Lotus Home（seg 38→「蓮花家」）——掛 temple/pagoda 語境
  { context: /\b(temple|pagoda)\b/i, wrong: /\blotus home\b/gi, right: 'Lotus Pond' },
  // ── 12-14 台南輪 5（xXVBiBp-m1c，Mike and Ashley First Time Tainan，89 段全捕，來源語言正確重放）──
  // Tainan 變體（第五部片，th 系統再 +3）：Thainan（seg 14「填土」）、Tinyan（seg 30/40「Tinyan最大市場」）、
  // Titan（seg 18/48/64→「泰坦」）、Tiny Anne（seg 83→「小的安妮」）、Tang（seg 76→「唐時」）、
  // China→中國（seg 2 「China is one of those places」＝Tainan 錯聽）——皆免語境或掛 taiwan
  { context: null, wrong: /\b(thainan|tinyan|titan|tiny anne|tang)\b/gi, right: 'Tainan' },
  { context: /\btaiwan\b/i, wrong: /\bchina\b/gi, right: 'Tainan' },
  // Anping 變體：Antan Tree House（seg 21→「安踏樹屋」）、An Ping（seg 30 拆開）、
  // Yan Ping fort（seg 30/45→「閻平堡壘」）、Mamping（seg 31 「Mamping used to be an island」）——
  // Yan Ping/Mamping 非英文組合免語境；Antan 掛 tree house 語境
  { context: /\btree house\b/i, wrong: /\bantan\b/gi, right: 'Anping' },
  { context: null, wrong: /\b(yan ping|mamping)\b/gi, right: 'Anping' },
  // 赤嵌樓 Chihkan Tower 變體：Sikan Tower（seg 76→「錫克塔塔」）、Chian Tower（seg 95→「Chian Tower」）——非英文組合
  { context: null, wrong: /\b(sikan|chian) tower\b/gi, right: 'Chihkan Tower' },
  // 神農街 Shennong Street 變體：Shannon Street（seg 85→「夏農街」，Shannon 是真實愛爾蘭姓氏，掛 street 語境）
  { context: /\bstreet\b/i, wrong: /\bshannon street\b/gi, right: 'Shennong Street' },
  // 太疆灣 Taijiang Bay（seg 31「Taijiang Bay」）：已收 Taijiang Harbor，Bay 為同族——非英文組合免語境
  { context: null, wrong: /\btaijiang bay\b/gi, right: 'Taijiang Bay' },
  // 安平古堡 Fort Zeelandia 變體：Zeelandia→「撒利達亞州」（seg 31）——Zeelandia 拼對 ML Kit 譯「澤蘭迪亞」不修
  // 鳥居 torii gate：Tory gate（seg 63→「Tory Gate」，Tory 是真實英國政黨名，掛 gate/pray 語境）
  { context: /\b(gate|pray)\b/i, wrong: /\btory gate\b/gi, right: 'torii gate' },
  // ── 12-14 高雄輪 8（f05AQHLtV0M，WorldFrame Expeditions TTS 配音，34 段全捕）──
  // Kaohsiung 變體（第八部片，TTS 咬字）：Kaoshan（→「陶山」，seg 2/5/6/27/29）、Kao Sheng（seg 3→「高盛」）、
  // Kaohsheng（seg 4→「高聲」）、Kaosheng（seg 5）、Kao Shun（seg 8→「高順」）、Kaoshen（seg 11→「卡松」）、
  // Kaoshun（seg 13）、Kaoxhing/Kaoxhhing（seg 15/17→「高雄」譯對但拼錯）、Kaohcheng（seg 20→「高中」）、
  // Kao Shang（seg 22→「高尚」）、Kaohsiang（seg 30→「高山」）、Kao Shu（seg 31→「高舒」）、
  // Chaoshun（seg 32→「查加」）、Couchun（seg 33）——皆非英文組合免語境
  { context: null, wrong: /\b(kaoshan|kao sheng|kaohsheng|kaosheng|kao shun|kaoshen|kaoshun|kaox?h+ing|kaohcheng|kao shang|kaohsiang|kao shu|chaoshun|couchun)\b/gi, right: 'Kaohsiung' },
  // 打狗 British Consulate at Takao（舊名打狗）：Tacao（seg 8/9→「塔科」）——非英文詞免語境
  { context: null, wrong: /\btacao\b/gi, right: 'Takao' },
  // 旗津 Chi Jin 變體：Chi Jin Island（seg 11→「智金島」）、Qi Jin Lighthouse（seg 12→「齊金燈塔」）——
  // 皆非英文組合免語境（正確官方拼法 Cijin）
  { context: null, wrong: /\b(chi jin|qi jin)\b/gi, right: 'Cijin' },
  // 瑞豐夜市變體：Reethang（seg 13→「雷迪桑夜市」）、Refang（seg 13→「煉油夜市」）——掛 night market 語境
  { context: /\bnight market\b/i, wrong: /\b(reethang|refang)\b/gi, right: 'Ruifeng' },
  // 佛光山 Fo Guang Shan 變體：Fog Guangshan／Fog Wang Shan（seg 22→「霧廣山」）——掛 buddha/museum 語境
  { context: /\b(buddha|museum)\b/i, wrong: /\bfog (guang|wang) ?shan\b/gi, right: 'Fo Guang Shan' },
  // 壽山 Shoushan 變體：Shoshan（seg 24「Monkey Mountain, Shoshan」→「汕頭山」）、Shoshen（seg 24→「申長」）——
  // 掛 monkey/mountain 語境
  { context: /\b(monkey|mountain)\b/i, wrong: /\bshosh[ae]n\b/gi, right: 'Shoushan' },
  // 獼猴 macaque 變體：macacs（seg 25→「力學」）——非英文詞免語境
  { context: null, wrong: /\bmacacs\b/gi, right: 'macaques' },
  // ── 12-14 高雄輪 9（VmKZV0xQz1s，Maddie Tsang two days，40 段全捕）──
  // Kaohsiung 變體（第九部片）：Gaxiang（seg 4→「古興」）、Gaosheng 連寫（seg 33→「雨生」！）、
  // Daoshan（seg 16→「達山」）、Gaoshang（seg 17/37→「高尚/高聲」）、Dalsham（seg 19）、
  // Galson（seg 20→「甘森」）、Gaohensg（seg 34→「高州」）、Mao Teng（seg 33→「毛騰」）——皆非英文組合免語境
  { context: null, wrong: /\b(gaxiang|gaosheng|daoshan|gaoshang|dalsham|galson|gaohensg|mao teng)\b/gi, right: 'Kaohsiung' },
  // 瑞豐夜市瘋狂錯聽：Brave Ball（seg 6→「勇敢的舞會夜市」）——掛 night market 語境
  { context: /\bnight market\b/i, wrong: /\bbrave ball\b/gi, right: 'Ruifeng' },
  // 哈瑪星 Hamasen 新錯聽：Hummusin（seg 20→「hummusin鐵路文化公園」，hummus 鷹嘴豆泥撞音）——非英文詞免語境
  { context: null, wrong: /\bhummusin\b/gi, right: 'Hamasen' },
  // 三民區首樣：Sanman District（seg 17→「桑曼區」）——掛 district 語境
  { context: /\bdistrict\b/i, wrong: /\bsanman\b/gi, right: 'Sanmin' },
  // 哪吒 Nezha：Noja（seg 30「dedicated to Noja, a Taoist deity」）——非英文詞免語境
  { context: null, wrong: /\bnoja\b/gi, right: 'Nezha' },
  // 糖葫蘆 tanghulu：Tongaloo/Tungaloo（seg 14→「大羅布/巨大的伎倆」）——非英文詞免語境
  { context: null, wrong: /\bt(ong|ung)aloo\b/gi, right: 'tanghulu' },
  // 花蓮空軍基地（seg 11）：Balian（→「花蓮」譯對但 Balian 是 Sophie 輪已收的錯聽變體，重複出現＝穩定錯聽）
  // 已收，免重複
]

/**
 * 將遠端 JSON 中的 RawPlaceFix[] 轉為 PlaceFix[]（字串還原為 RegExp）。
 * context 欄位若是 'null' 字串 → null；若是 RegExp 來源（如 "\\b(warehouse|galler|cafe|street)\\b/i"）→ new RegExp(...)
 */
export function parseRemotePlaceFixes(raw: RawPlaceFix[]): PlaceFix[] {
  return raw.map((r) => {
    let context: RegExp | null = null
    if (r.context !== null && r.context !== 'null') {
      // 去掉頭尾的斜線與 flags："/pattern/flags" → pattern, flags
      const m = r.context.match(/^\/(.+)\/([gi]*)$/)
      context = m ? new RegExp(m[1], m[2]) : new RegExp(r.context)
    }
    const m = r.wrong_pattern.match(/^\/(.+)\/([gi]*)$/)
    const wrong = m ? new RegExp(m[1], m[2]) : new RegExp(r.wrong_pattern, r.wrong_flags || undefined)
    return { context, wrong, right: r.right }
  })
}

/** 把遠端條目合併進 PLACE_FIXES（遠端補充，本地條目不覆蓋） */
export function mergeRemotePlaceFixes(raw: RawPlaceFix[]): PlaceFix[] {
  const remote = parseRemotePlaceFixes(raw)
  return [...PLACE_FIXES, ...remote]
}
