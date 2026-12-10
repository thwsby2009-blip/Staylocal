import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  translateText,
  resetConverterCacheForTests,
  shouldRelayViaEnglish,
  fixShortInputTranslation,
  fixPhrasesInTranslation,
  preprocessSourceText,
  fixResidualSimplified,
} from './translationService'

// Mock Capacitor 插件層（原生橋接在單元測試不存在）
vi.mock('@capacitor-mlkit/translation', () => ({
  Translation: {
    translate: vi.fn(),
  },
  Language: {
    Chinese: 'zh',
    English: 'en',
    Japanese: 'ja',
  },
}))

import { Translation } from '@capacitor-mlkit/translation'

const mockTranslate = Translation.translate as ReturnType<typeof vi.fn>

describe('translateText', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetConverterCacheForTests()
  })

  it('目標為中文時，ML Kit 簡體輸出要經 OpenCC cn→twp 繁化（含詞彙轉換）', async () => {
    mockTranslate.mockResolvedValueOnce({ text: '这个软件很好用' })
    const result = await translateText('hello', 'en', 'zh')
    // s2twp：简→簡、体→體，且 软件→軟體（台灣詞彙）
    expect(result).toBe('這個軟體很好用')
    expect(mockTranslate).toHaveBeenCalledWith({
      text: 'hello',
      sourceLanguage: 'en',
      targetLanguage: 'zh',
    })
  })

  it('目標非中文時，直接回傳 ML Kit 結果（不經 OpenCC）', async () => {
    mockTranslate.mockResolvedValueOnce({ text: 'MLKIT_RAW_OUTPUT' })
    const result = await translateText('hello', 'en', 'ja')
    expect(result).toBe('MLKIT_RAW_OUTPUT')
  })

  it('空字串直接回傳空字串，不呼叫插件', async () => {
    const result = await translateText('', 'en', 'zh')
    expect(result).toBe('')
    expect(mockTranslate).not.toHaveBeenCalled()
  })

  it('非英文語言對走英文中繼（X→en→Y），並回報中間英文給 UI', async () => {
    mockTranslate.mockResolvedValueOnce({ text: 'MID_EN' })
    mockTranslate.mockResolvedValueOnce({ text: '这个软件很好用' })
    const seen: string[] = []
    const result = await translateText('こんにちは', 'ja', 'zh', {
      onIntermediate: (en) => seen.push(en),
    })
    expect(mockTranslate).toHaveBeenNthCalledWith(1, {
      text: 'こんにちは',
      sourceLanguage: 'ja',
      targetLanguage: 'en',
    })
    expect(mockTranslate).toHaveBeenNthCalledWith(2, {
      text: 'MID_EN',
      sourceLanguage: 'en',
      targetLanguage: 'zh',
    })
    expect(seen).toEqual(['MID_EN'])
    expect(result).toBe('這個軟體很好用')
  })

  it('shouldRelayViaEnglish：任一邊是英文就直翻（不中繼）', () => {
    expect(shouldRelayViaEnglish('ja', 'zh')).toBe(true)
    expect(shouldRelayViaEnglish('ko', 'zh')).toBe(true)
    expect(shouldRelayViaEnglish('ja', 'en')).toBe(false)
    expect(shouldRelayViaEnglish('en', 'zh')).toBe(false)
  })

  it('插件拋錯時，錯誤向上傳播', async () => {
    mockTranslate.mockRejectedValueOnce(new Error('model not downloaded'))
    await expect(translateText('hello', 'en', 'zh')).rejects.toThrow(
      'model not downloaded',
    )
  })
})

describe('fixShortInputTranslation（極短輸入詞義修正）', () => {
  it('表內單字：Move → 移動（ML Kit 短輸入最高頻詞義「搬家」的修正）', () => {
    expect(fixShortInputTranslation('Move', '搬家')).toBe('移動')
  })

  it('帶標點也適用：Move! → 移動', () => {
    expect(fixShortInputTranslation('Move!', '搬家！')).toBe('移動')
  })

  it('句子級輸入不適用（語境詞義該由句子決定）', () => {
    expect(fixShortInputTranslation("I'm moving next week", '我下週搬家')).toBeNull()
  })

  it('兩詞以上不適用', () => {
    expect(fixShortInputTranslation('Move forward', '向前移動')).toBeNull()
  })

  it('表外單字回 null（沿用 ML Kit 原譯文）', () => {
    expect(fixShortInputTranslation('hello', '你好')).toBeNull()
  })

  it('大小寫不限：STOP → 停', () => {
    expect(fixShortInputTranslation('STOP', '停止')).toBe('停')
  })

  it('大小寫不限：Extremely → 非常（2026-11-29 電影實測）', () => {
    expect(fixShortInputTranslation('Extremely.', '極。')).toBe('非常')
  })
})

describe('preprocessSourceText（來源預處理：ASR 錯聽修正）', () => {
  it('釣魚語境：grass car(f)/cart/grasses → grass carp', () => {
    expect(preprocessSourceText('I saw a big grass car swimming up')).toBe(
      'I saw a big grass carp swimming up',
    )
    expect(preprocessSourceText('some nice big grasses')).toBe('some nice big grass carp')
    expect(preprocessSourceText('a big grass cart here')).toBe('a big grass carp here')
  })

  it('grassy 單獨出現不修（grassy area 草地是真的）', () => {
    expect(preprocessSourceText('a grassy area next to the river')).toBe(
      'a grassy area next to the river',
    )
  })

  it('釣魚語境：catching a few car → catching a few carp', () => {
    expect(
      preprocessSourceText('catching a few car in a couple of different species'),
    ).toBe('catching a few carp in a couple of different species')
  })

  it('非釣魚語境的 car 不動手（真的在講汽車）', () => {
    expect(preprocessSourceText('I drive a nice car to work')).toBe('I drive a nice car to work')
  })

  it('釣魚語境（bread 訊號詞）：find a few cars → carps（2026-12-05 實測句）', () => {
    expect(
      preprocessSourceText(
        'Get some bread in and see if we can find a few cars. Absolutely roasting now.',
      ),
    ).toContain('a few carps')
  })

  it('誤傷檢查：my car（非 few/the/a 前綴）不動', () => {
    expect(preprocessSourceText('I caught the bus and took my car to the river')).not.toContain(
      'carp',
    )
  })

  it('cichlid 錯聽變體：redhead sicklets → redhead cichlid', () => {
    expect(preprocessSourceText('ram full of redhead sicklets')).toBe(
      'ram full of redhead cichlid',
    )
  })

  it('hoovering 錯聽：powering anything up → eating anything up（2026-12-06 句；12-07 改導向 eating，ML Kit 不認得 hoovering）', () => {
    expect(
      preprocessSourceText(
        "the fish is there and obviously he's just powering anything up that enters the water",
      ),
    ).toContain('eating anything up')
  })

  it('hoovering 變體 poovering：poovering anything else → eating anything else（2026-12-07 實測句）', () => {
    expect(
      preprocessSourceText(
        'the fish is there and honestly just poovering anything else that enters the water',
      ),
    ).toContain('eating anything else')
  })

  it('ASR 正確聽出 hoovering 也導向 eating（2026-12-07：譯文「蹄子和蹦蹦跳跳」證明 ML Kit 不認得 hoovering）', () => {
    expect(
      preprocessSourceText(
        'while I was fishing I saw it hoovering bits and bobs up off the surface',
      ),
    ).toContain('eating bits and bobs')
  })

  it('非釣魚語境的 hoovering 不動（真的在講吸塵器）', () => {
    expect(preprocessSourceText('she was hoovering the living room')).toBe(
      'she was hoovering the living room',
    )
  })

  it('非釣魚語境的 powering up 不動（機器/引擎）', () => {
    expect(preprocessSourceText('the car is powering up right now')).toBe(
      'the car is powering up right now',
    )
  })

  it('cichlid 錯聽變體：red head signals → redhead cichlid（2026-12-07「紅頭訊號」）', () => {
    expect(preprocessSourceText("We're just gonna catch a few red head signals")).toBe(
      "We're just gonna catch a few redhead cichlid",
    )
  })

  it('car/carp 前綴擴充：some／this front／fish for（2026-12-07 實測句）', () => {
    expect(preprocessSourceText('trying to find some car in the river')).toContain('some carp')
    expect(preprocessSourceText("see if we can catch this front car")).toContain('front carp')
    expect(preprocessSourceText("today we're going to fish for car for two")).toContain(
      'fish for carp',
    )
  })

  it('grassy 句尾名詞（釣魚圈對 grass carp 的暱稱）→ grass carp；形容詞用法不動', () => {
    expect(
      preprocessSourceText(
        'Great fun catching a few cars in a couple of different species, topping it off with some nice big grassy.',
      ),
    ).toContain('big grass carp.')
    expect(preprocessSourceText('a grassy area next to the river')).toContain('grassy area')
  })

  // ── 2026-12-07 晚間輪（截圖 25 張 OCR）──
  it('redhead sickly 變體 → redhead cichlid（12-07「targeting redhead sickly」→「瞄紅女郎」）', () => {
    expect(preprocessSourceText('I was targeting redhead sickly and I could not catch one')).toBe(
      'I was targeting redhead cichlid and I could not catch one',
    )
  })

  it('car 前綴補 one：I have seen one car → one carp（12-07「我見過一車」）', () => {
    expect(
      preprocessSourceText('I have seen one car but there is no way I can get a bait to it'),
    ).toContain('one carp')
  })

  it('car fish → carp fish（12-07「proper surface car fish」→「地面車魚」）；跨句「car. Fish」不命中', () => {
    expect(preprocessSourceText("that's proper surface car fish on that")).toContain('carp fish')
    expect(preprocessSourceText('He drove a car. Fish were everywhere.')).toContain('a carp. Fish')
    expect(preprocessSourceText('He drove a car to the shop.')).toContain('a car to the shop')
  })

  it('choking bread → chucking bread（12-07「一直在室息麵包」＝拋麵包打窩）', () => {
    expect(preprocessSourceText("I've been choking a bit of bread in")).toBe(
      "I've been chucking a bit of bread in",
    )
  })

  it('lurk fishing → lure fishing（12-07 路亞釣法錯聽「伏的魚」）', () => {
    expect(preprocessSourceText('I came to do some lurk fishing')).toBe(
      'I came to do some lure fishing',
    )
  })

  it('salvage/savage in it → savaging it（12-07 瘋搶語境，piranhas/water 訊號詞）；無訊號詞不動', () => {
    expect(preprocessSourceText("they're just salvage in it like piranhas")).toContain(
      'savaging it',
    )
    expect(
      preprocessSourceText("Anything that touches the water, they're just savage in it"),
    ).toContain('savaging it')
    expect(preprocessSourceText('the salvage in it was done by pirates')).toBe(
      'the salvage in it was done by pirates',
    )
  })

  it('句尾 big grass → big carp（12-07「漂亮的大草」）；句中 big grass 不動', () => {
    expect(preprocessSourceText('Nice big grass. We can catch it.')).toContain('big carp.')
    expect(preprocessSourceText('sitting on the big grass area by the river')).toContain(
      'big grass area',
    )
  })

  it('片語級：nice big grass＋譯文「漂亮的大草。」→ 大鯉魚（12-07 實測段無釣魚訊號詞的救援路徑）；大草坪不誤傷', () => {
    expect(
      fixPhrasesInTranslation(
        'I want. Nice big grass. Do not think it is easy, I think.',
        '漂亮的大草。我為，不要以為這很容易。',
      ),
    ).toContain('大鯉魚')
    expect(fixPhrasesInTranslation('cutting the nice big grass today', '今天修剪漂亮的大草坪')).toBe(
      '今天修剪漂亮的大草坪',
    )
  })

  it('a warm this → a whopper this（12-07 大傢伙錯聽 warm）；一般 warm 用法不動', () => {
    expect(preprocessSourceText("That's a warm this time.")).toContain('a whopper this')
    expect(preprocessSourceText('it was warm this morning')).toBe('it was warm this morning')
  })

  it('car 前綴補 nice big（12-07 replay 真實句：靠 river 過門檻）', () => {
    expect(
      preprocessSourceText(
        "It's where a small tide screen joins the main river. And there's a nice big car down in the margin down here, the grass car.",
      ),
    ).toContain('a nice big carp down in the margin')
  })

  it('the breath I have been putting in → the bread（12-07 replay，實測段無釣魚訊號詞＝免語境）；一般 breath 不動', () => {
    expect(
      preprocessSourceText('feeding on the breath I have been putting in'),
    ).toContain("the bread I've been putting in")
    expect(preprocessSourceText('catching my breath after the walk')).toBe(
      'catching my breath after the walk',
    )
  })

  it('storm bowled in → rolled in（12-07 replay「巨大的風暴保齡球」）；無 storm 語境不動', () => {
    expect(preprocessSourceText('A massive storm bowled in and I had to seek cover')).toBe(
      'A massive storm rolled in and I had to seek cover',
    )
    expect(preprocessSourceText('he bowled in the cricket match')).toBe(
      'he bowled in the cricket match',
    )
  })

  it('滷肉飯錯聽四變體（12-08 同段兩輪實測：brain call／grain pork 免語境；bread for／graphics 需 gravy 語境）', () => {
    expect(
      preprocessSourceText('a Michelin star restaurant for the brain call rice'),
    ).toContain('braised pork rice')
    expect(
      preprocessSourceText('a mission restaurant for the grain pork rice'),
    ).toContain('braised pork rice')
    expect(
      preprocessSourceText('the gravy on this bread for rice is so different'),
    ).toContain('braised pork rice')
    expect(
      preprocessSourceText('the flavours of the gravy on this graphics'),
    ).toContain('braised pork rice')
    expect(preprocessSourceText('I traded bread for rice at the market')).toContain(
      'bread for rice',
    )
  })

  it('Michelin 錯聽 mission restaurant（12-08「它是任務餐廳」）；一般 mission 不動', () => {
    expect(preprocessSourceText('We found the mission restaurant downtown')).toContain(
      'Michelin star restaurant',
    )
    expect(preprocessSourceText('the church mission helps people')).toBe(
      'the church mission helps people',
    )
  })

  it('Taiwanese 錯聽 Halloween tea（12-08 兩輪皆現「萬聖節茶」）；無 tea 語境不動', () => {
    expect(preprocessSourceText("We've got the black tea to try Halloween tea")).toContain(
      'Taiwanese tea',
    )
    expect(preprocessSourceText('the Halloween party last night')).toBe(
      'the Halloween party last night',
    )
  })

  it('YouBike 錯聽：台灣交通語境 u bike → public bike（ML Kit 不認得 YouBike，hoovering 教訓）；一般 bike 不動', () => {
    expect(
      preprocessSourceText('And the U bike, the orange bikes. The electric one.'),
    ).toContain('public bike, the orange')
    expect(preprocessSourceText('I rode my bike to the station')).toBe(
      'I rode my bike to the station',
    )
  })

  it('台灣地名：Kaohsiung 錯聽變體全修（12-08 全片零次正確——Gaution/Gaoxiang/Giaoxiang）', () => {
    expect(preprocessSourceText('Sadly we need Gaution tomorrow')).toContain(
      'we need Kaohsiung tomorrow',
    )
    expect(preprocessSourceText('From Giaoxiang. Gaoxiang. Is that right?')).toContain(
      'From Kaohsiung. Kaohsiung.',
    )
    expect(preprocessSourceText('the Gaution harbor night view')).toContain('Kaohsiung')
  })

  it('台灣地名：12-10 輪南台灣/東部變體（Sophie Nadeau 環島片，122 段）', () => {
    // 花蓮 Hualien 四變體（全片零次正確）
    expect(preprocessSourceText('a beautiful road for Nequalian region')).toContain('Hualien')
    expect(preprocessSourceText('what we thought yesterday in Falian')).toContain('in Hualien')
    expect(preprocessSourceText('the earthquake which affected Balian in 2024')).toContain('Hualien')
    expect(preprocessSourceText('which we from Balia, Dans, and Paito')).toContain('Hualien')
    // 台東 Taitung：Hunten 需 hotel 語境；Paito 免語境
    expect(preprocessSourceText('drove to our hotel in Hunten')).toContain('hotel in Taitung')
    expect(preprocessSourceText('which we from Balia, Dans, and Paito')).toContain('Taitung')
    // 太魯閣/天祥
    expect(preprocessSourceText('the city close the Toroper National Park')).toContain('Taroko')
    expect(preprocessSourceText('open for businesses in the town of Garrington')).toContain('town of Tianxiang')
    // 三仙台四變體
    expect(preprocessSourceText('one of the fun things will probably be is a sunshine high bridge')).toContain('Sansiantai Bridge')
    expect(preprocessSourceText('The A Archite Bridge is over 300 meters long')).toContain('Sansiantai Bridge')
    expect(preprocessSourceText('Very outfit bridge is quite far from anything else')).toContain('Sansiantai Bridge')
    expect(preprocessSourceText("Sandai Island doesn't have any attractions")).toContain('Sansiantai Island')
    // 池上＋paddy fields
    expect(preprocessSourceText('the gorgeous pound check of Q Shine')).toContain('paddy fields of Chishang')
    // 鹿野：in Louis 需 water bridge 語境
    expect(preprocessSourceText('on the way to my home in Louis. This area is well known for its two-story water bridge')).toContain('in Luye')
    // 佛光山
    expect(preprocessSourceText('on the way at the Fur Guaran Shan Food Museum')).toContain('Fo Guang Shan')
    // 高雄新變體
    expect(preprocessSourceText('from Taichung this morning all the way to Kao Sun')).toContain('Kaohsiung')
    expect(preprocessSourceText('one of the most spectacular temples in Kalun')).toContain('Kaohsiung')
    expect(preprocessSourceText('iconic places to visit in all of Halsio')).toContain('Kaohsiung')
    expect(preprocessSourceText('I traveled around the island and Gaussian just accounts as a place')).toContain('Kaohsiung')
    // 旗津
    expect(preprocessSourceText('We are going to head to Season Island. This island is 8.5 kilometers long')).toContain('Cijin Island')
    expect(preprocessSourceText('You come to Season Oakry, which is where you can rent bikes')).toContain('Cijin Old Street')
    expect(preprocessSourceText('coming out to our series lighthouse which has incredible views over the port')).toContain('Cihou Lighthouse')
    expect(preprocessSourceText('I lived in Taiwan for a few years. I now live in Galaxy for two months')).toContain('live in Cijin')
    // 石門洞/北回歸線
    expect(preprocessSourceText('the really cool thing about War\u2019s Cape is that the sea carved the rock')).toContain('Shimen Cave')
    expect(preprocessSourceText('we passed the Chopin Panzer landmark yesterday afternoon')).toContain('Tropic of Cancer')
    expect(preprocessSourceText('ever since we crossed the Tropical Canaline yesterday')).toContain('Tropic of Cancer line')
  })

  it('台灣地名：12-10 台中輪（Taichung 7 變體＋漫畫博物館，71 段）', () => {
    // Taichung 7 變體（單片收齊；拼對的 Taichung 譯「臺中」正確，導向成立）
    expect(preprocessSourceText('Tai Chu, a city where cartoon characters have taken over')).toContain('Taichung')
    expect(preprocessSourceText('Our journey to Tai Chun began the previous year')).toContain('Taichung began')
    expect(preprocessSourceText('we rolled into Tai Chun, the only thing')).toBe(preprocessSourceText('we rolled into Taichung, the only thing'))
    expect(preprocessSourceText('notice that Tai Chun had a bit of a personality')).toContain('Taichung')
    expect(preprocessSourceText('good itinerary for Taicha. There was an earthquake museum')).toContain('Taichung')
    expect(preprocessSourceText('Before arriving in Taichun, we asked some of you')).toContain('Taichung')
    expect(preprocessSourceText('Now let\u2019s get back to Type Chip.')).toContain('Taichung')
    expect(preprocessSourceText('is Tai Chum worth visiting?')).toContain('Taichung')
    // 漫畫博物館：Muse of Comics → Museum of Comics（需 museum of comics 語境）
    expect(preprocessSourceText('the preparatory office of the National Taiwanese Muse of Comics')).toContain('Museum of Comics')
    // 九份/金瓜石（新北首樣）：Jiufen 拼對不動；Jifen/Jiwashi/Jinghua Shi 修正
    expect(preprocessSourceText('exploring Jiufen and Jiufen Old Street')).toBe('exploring Jiufen and Jiufen Old Street')
    expect(preprocessSourceText('exploring Jifen and Jiwashi, which meant')).toContain('Jiufen and Jinguashi')
    expect(preprocessSourceText('spent longer exploring Jinghua Shi')).toContain('Jinguashi')
    // 負例：muse of 無 museum 語境不動（the muse of poetry）
    expect(preprocessSourceText('the muse of poetry inspired him')).toBe('the muse of poetry inspired him')
  })

  it('九份：Jiufen/Jifen 兩路來源都命中九芬→九份（fixPhrases 對原始來源比對）', () => {
    expect(fixPhrasesInTranslation('exploring Jiufen and Jiufen Old Street', '探索九芬和九芬老街')).toBe('探索九份和九芬老街')
    expect(fixPhrasesInTranslation('exploring Jifen and Jiwashi', '探索九芬和九・什')).toBe('探索九份和九・什')
    // 來源沒有九份就不動手
    expect(fixPhrasesInTranslation('we had nine fans', '我們有九個粉絲')).toBe('我們有九個粉絲')
  })

  it('台灣地名負例：真實英文詞不誤傷（Louis/Gaussian/Galaxy/food museum/Hunten）', () => {
    expect(preprocessSourceText('St. Louis is a city in Missouri')).toBe('St. Louis is a city in Missouri')
    expect(preprocessSourceText('a Gaussian distribution curve')).toBe('a Gaussian distribution curve')
    expect(preprocessSourceText('I lived in Galaxy for years')).toBe('I lived in Galaxy for years')
    expect(preprocessSourceText('the food museum was interesting')).toBe('the food museum was interesting')
    expect(preprocessSourceText('Hunten is a rare surname')).toBe('Hunten is a rare surname')
    expect(preprocessSourceText('a war zone is dangerous')).toBe('a war zone is dangerous')
    // 12-10 台中輪負例：珠寶業 eye-clean（無瑕）無 ice cream 語境不動；manion 單獨出現（無 trees）不動
    expect(preprocessSourceText('this diamond is eye clean and flawless')).toBe('this diamond is eye clean and flawless')
    expect(preprocessSourceText('Manion is a rare surname')).toBe('Manion is a rare surname')
  })
})

describe('fixResidualSimplified（OpenCC 長詞匹配漏網兜底）', () => {
  it('句中「面包」→「麵包」（OpenCC twp 對「太多面包」整段漏轉）', () => {
    expect(fixResidualSimplified('餵過太多面包，因為你知道魚是在那裡')).toBe(
      '餵過太多麵包，因為你知道魚是在那裡',
    )
  })

  it('已是繁體的譯文不受影響', () => {
    expect(fixResidualSimplified('軟體資訊麵包機這個東西')).toBe('軟體資訊麵包機這個東西')
  })
})

describe('fixPhrasesInTranslation（片語級慣用語修正）', () => {
  it('雙門檻都命中：put your life on the line +「放在那裡」→ 冒生命危險', () => {
    expect(
      fixPhrasesInTranslation(
        'you never have to put your life on the line ever again',
        '你永遠不必再次把你的生命放在那裡',
      ),
    ).toBe('你永遠不必再次冒生命危險')
  })

  it('來源沒有片語就不動手（譯文撞到壞字串也一樣）', () => {
    expect(fixPhrasesInTranslation('hello world', '把你的生命放在那裡')).toBe(
      '把你的生命放在那裡',
    )
  })

  it('來源有片語但譯文沒有壞譯法就不動手（ML Kit 譯對了）', () => {
    expect(fixPhrasesInTranslation('this kind of money', '這樣的錢')).toBe('這樣的錢')
  })

  it('for a reason：有理由 → 是有原因的', () => {
    expect(fixPhrasesInTranslation('those are new zones for a reason', '那些是新區，有理由')).toBe(
      '那些是新區，是有原因的',
    )
  })

  it("isn't himself：不是他自己 → 狀態不太對", () => {
    expect(fixPhrasesInTranslation("Felix isn't himself today", '菲利克斯不是他自己')).toBe(
      '菲利克斯狀態不太對',
    )
  })

  it('12-10 台中輪四條：food court/star fruit/fault line/easy card（譯對不動手）', () => {
    expect(
      fixPhrasesInTranslation('we began our exploration of Taichung at a place famous for its food. It\u2019s like a food court', '這就像食品院'),
    ).toBe('這就像美食街')
    expect(
      fixPhrasesInTranslation('Smoked Rose tea with star fruit juice', '熏製的玫瑰茶與星果汁'),
    ).toBe('熏製的玫瑰茶與楊桃汁')
    expect(
      fixPhrasesInTranslation('You can actually see the fault line there', '你實際上可以看到那裡的故障線'),
    ).toBe('你實際上可以看到那裡的斷層線')
    expect(
      fixPhrasesInTranslation('We also finally picked up some easy cards', '我們終於拿起了一些易消化的卡片'),
    ).toBe('我們終於拿起了一些悠遊卡')
    // 譯對了就不動手
    expect(fixPhrasesInTranslation('the mall has a big food court', '這家商場有美食街')).toBe('這家商場有美食街')
    expect(fixPhrasesInTranslation('the fault line runs through the valley', '斷層線穿過山谷')).toBe('斷層線穿過山谷')
  })

  it('backwater 的不穩定譯法 → 回水（12-07 三輪實測「後來的水」「水背」）；正確譯文與非水路語境不動', () => {
    expect(
      fixPhrasesInTranslation(
        "this river's tidal and I'm on a little bit of a backwater here",
        '這條河的潮汐，我在這裡有一點點後來的水',
      ),
    ).toBe('這條河的潮汐，我在這裡有一點點回水')
    expect(
      fixPhrasesInTranslation("I'm on a bit of a backwater, found the water's nice and slack", '水背'),
    ).toBe('回水')
    expect(fixPhrasesInTranslation('a little backwater behind an island', '島後面的一個回水')).toBe(
      '島後面的一個回水',
    )
    expect(fixPhrasesInTranslation('the backwater regulations', '死水法規')).toBe('死水法規')
  })
})
