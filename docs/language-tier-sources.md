# 語言分級來源表 / Language tier sources

> 本表列出 `src/languages.ts` 分級所依據的每個數字、其來源與性質。目的：讓讀者能分辨**哪些結論來自公開基準**、**哪些是 Staylocal 的產品實測**，並可自行重現或檢視判斷。

## 1. 公開基準：Whisper 論文 FLEURS（Table 13）

**來源**：Radford et al., *Robust Speech Recognition via Large-Scale Weak Supervision*, OpenAI, 2022-12。
[https://cdn.openai.com/papers/whisper.pdf](https://cdn.openai.com/papers/whisper.pdf)（附錄 D.2.4，Table 13 "WER (%) on Fleurs"）

**測試條件**：FLEURS 資料集的**朗讀句**（read speech）、H100 GPU、2022 年版模型。這是「理想條件下的上限」——真實使用（噪音、口音、距離、自發語音）會更差。

**注意**：中文/日文/泰文為 **CER**（字元錯誤率），其餘為 WER（詞錯誤率），兩者不可直接比較。WER 可以超過 100%（插入錯誤也計入）。

| 語言 | tiny | base | small | medium | large | large-v2 | 分級依據 |
|---|---|---|---|---|---|---|---|
| 英文 en | 12.4 | 8.9 | **6.1** | 4.4 | 4.5 | 4.2 | small < 25% → good |
| 西班牙文 es | 15.9 | 9.9 | **5.6** | 3.6 | 3.5 | 3.0 | small < 25% → good |
| 葡萄牙文 pt | 20.1 | 13.0 | **7.3** | 5.0 | 4.8 | 4.3 | small < 25% → good |
| 義大利文 it | 29.8 | 17.9 | **9.8** | 5.2 | 4.2 | 4.0 | small < 25% → good |
| 德文 de | 27.8 | 17.9 | **10.2** | 6.5 | 5.5 | 4.5 | small < 25% → good |
| 俄文 ru | 31.1 | 20.5 | **11.4** | 7.2 | 6.4 | 5.6 | small < 25% → good |
| 波蘭文 pl | 45.6 | 30.8 | **14.7** | 8.0 | 7.2 | 5.4 | small < 25% → good |
| 土耳其文 tr | 42.5 | 27.5 | **15.9** | 10.4 | 9.4 | 8.4 | small < 25% → good |
| 荷蘭文 nl | 49.0 | 33.0 | **16.4** | 9.9 | 8.3 | 6.7 | small < 25% → good |
| 印尼文 id | 51.7 | 33.1 | **16.3** | 10.2 | 8.5 | 7.1 | small < 25% → good |
| 烏克蘭文 uk | 51.2 | 37.7 | **19.3** | 11.6 | 10.3 | 8.6 | small < 25% → good |
| 韓文 ko | 36.1 | 27.8 | **19.6** | 16.4 | 15.2 | 14.3 | small < 25% → good（另 SenseVoice 直接支援） |
| 中文 zh (CER) | 40.5 | 34.1 | **20.8** | 12.1 | 19.6 | 14.7 | small < 25% → good（另 SenseVoice 直接支援） |
| 越南文 vi | 60.0 | 40.5 | **21.2** | 12.7 | 10.7 | 10.3 | small < 25% → good |
| 泰文 th (CER) | 58.8 | 38.2 | **21.9** | 15.4 | 13.2 | 11.5 | small < 25% → good |
| 瑞典文 sv | 52.7 | 37.4 | **20.8** | 11.2 | 10.5 | 8.5 | small < 25%，但族群小 → good |
| 芬蘭文 fi | 59.5 | 43.1 | **24.0** | 13.9 | 12.2 | 9.7 | small < 25%，族群小 → edge |
| 挪威文 no | 62.0 | 44.0 | **24.2** | 12.9 | 11.4 | 9.5 | small < 25%，族群小 → edge |
| 羅馬尼亞文 ro | 74.7 | 56.0 | **29.8** | 20.0 | 17.0 | 14.4 | 25–40% → edge |
| 希臘文 el | 67.4 | 53.5 | **30.8** | 19.0 | 18.7 | 12.5 | 25–40% → edge |
| 阿拉伯文 ar | 63.4 | 48.8 | **30.6** | 20.4 | 18.1 | 16.0 | 25–40% → edge（族群大但品質不足） |
| 丹麥文 da | 82.0 | 57.6 | **32.8** | 19.5 | 16.8 | 13.8 | 25–40% → edge |
| 斯洛伐克文 sk | 77.2 | 60.6 | **33.3** | 17.3 | 15.7 | 11.7 | 25–40% → edge |
| 克羅埃西亞文 hr | 79.0 | 59.1 | **33.4** | 19.3 | 16.7 | 13.4 | 25–40% → edge |
| 坦米爾文 ta | 99.9 | 58.7 | **35.2** | 23.1 | 20.6 | 17.5 | > 35% → 移除 |
| 匈牙利文 hu | 83.8 | 65.0 | **38.9** | 24.3 | 21.0 | 17.0 | > 35% → 移除 |
| 印地文 hi | 102.3 | 101.1 | **38.4** | 26.8 | 26.9 | 21.5 | > 35%（small）→ edge（族群大，保留但不掛保證） |
| 烏爾都文 ur | 65.2 | 52.0 | **37.3** | 28.2 | 25.0 | 22.6 | > 35% → 移除 |
| 保加利亞文 bg | 81.0 | 65.1 | **37.3** | 21.4 | 18.4 | 14.6 | > 35% → 移除 |
| 捷克文 cs | 82.8 | 66.0 | **37.6** | 21.3 | 17.4 | 13.3 | > 35% → 移除 |
| 塞爾維亞文 sr | 83.7 | 64.3 | **42.2** | 22.0 | 20.7 | 15.4 | > 35% → 移除 |
| 希伯來文 he | 71.6 | 61.7 | **44.4** | 33.1 | 30.2 | 27.1 | > 35% → 移除 |
| 斯洛維尼亞文 sl | 87.2 | 74.6 | **49.3** | 31.9 | 27.9 | 15.4 | > 35% → 移除 |
| 波斯文 fa | 101.8 | 86.1 | **55.8** | 41.0 | 36.1 | 32.9 | > 35% → 移除 |
| 馬拉地文 mr | 100.3 | 100.3 | **60.2** | 63.2 | 43.7 | 38.3 | > 35% → 移除 |
| 南非荷蘭文 af | 91.2 | 81.5 | **61.1** | 44.9 | 42.6 | 36.7 | > 35% → 移除 |
| 威爾斯文 cy | 101.3 | 85.3 | **59.3** | 40.8 | 36.6 | 33.0 | > 35% → 移除 |
| 立陶宛文 lt | 98.5 | 87.3 | **65.6** | 41.1 | 35.2 | 28.1 | > 35% → 移除 |
| 史瓦希里文 sw | 100.9 | 92.5 | **73.7** | 83.2 | 76.8 | 75.6 | > 35% → 移除 |
| 白俄羅斯文 be | 94.0 | 91.3 | **75.1** | 60.4 | 56.6 | 45.4 | > 35% → 移除 |
| 馬拉雅拉姆文 ml | 101.5 | 107.4 | **100.9** | 101.1 | 101.4 | 100.7 | > 35% → 移除 |
| 坦米爾以外印度語：泰盧固 te | 105.1 | 105.2 | **98.2** | 82.8 | 100.6 | 99.0 | > 35% → 移除 |
| 康納達文 kn | 100.7 | 107.2 | **100.4** | 77.7 | 69.8 | 37.0 | > 35% → 移除 |
| 孟加拉文 bn | 101.6 | 100.6 | **104.4** | 100.6 | 104.9 | 104.1 | > 35% → 移除 |
| 古吉拉特文 gu | 101.2 | 101.4 | **106.4** | 104.8 | 103.9 | 102.7 | > 35% → 移除 |

> 粵語 yue：Whisper 論文未列（v3 才新增 Cantonese token），且 **ML Kit Translation 不支援 Cantonese 翻譯目標**——翻譯層斷鏈，故清單不含。來源：Google ML Kit 文件（見第 3 節）。

**母語人口**：採 Ethnologue 2023 的 L1（第一語言）估計，四捨五入到千萬級，僅用於「good 級 ≥ 2500 萬」的篩選門檻。這是**常識級參考值**，非精確統計：zh 9.2 億、en 3.8 億、es 4.85 億、hi 3.45 億、ar 4.2 億、bn 2.34 億、pt 2.6 億、ru 2.55 億、ja 1.25 億、de 1.35 億、fa 1.1 億、yue 0.85 億、tr 0.88 億、vi 0.85 億、te 0.96 億、ko 0.82 億、mr 0.83 億、th 0.61 億、ta 0.78 億、it 0.65 億、id 2 億、ur 2.32 億、gu 0.6 億、kn 0.58 億、ml 0.36 億、ms 0.77 億、pl 0.41 億、nl 0.25 億、uk 0.33 億、ro 0.24 億。

## 2. Staylocal 產品實測（自己測的，條件見各條）

| 實測 | 日期 | 條件 | 結果 | 用在哪個結論 |
|---|---|---|---|---|
| **瑞典文逐句相似度** | 2026-10 | 丹麥/瑞典影片，SenseVoice 對照 | 逐句相似度 0.64→0.78→0.80（v28→v33）；完全相符約半數 | 「good/edge 級的語音品質只是可用，不是高品質」的證據；README 已知限制節 |
| **AGC 增益對 CER 的影響** | 2026-11 | 同一段韓文三段，AGC 上限 60→150 | CER 0.18–0.39 → **0.092–0.096**（幾乎不動） | 「收音強度決定品質」的定量證據；AGC 上限 150 是實測值 |
| **SenseVoice 25 秒切段 vs 整段** | 2026-11-01 | 與 VoiceNotes 同設定重跑聯集實驗 | 25s 切段缺漏 4.2%、無整句級漏失；整段不切掉 43.7% | 「切長度是漏字主因」，證實 25 秒段設定 |
| **丹麥文模型硬轉瑞典文** | 2026-10 | 強制語言不匹配 | 「腔調像、字不對」 | 「來源語言必須選對」的實測依據 |
| **ML Kit 英文中繼走鐘** | 2026-10 | 韓→中 vs 韓→英→中手動拼接 | 兩者一字不差（證實 ML Kit 內部就是英文中繼）；中繼英文本身常走鐘 | 「鏈上最可信的是原文與中繼英文」 |
| **英→中即時翻譯九支影片校準** | 2026-11-29 ~ 12-02 | TED×6（美式/英式/非母語講者）＋電影×3，逐句 log＋官方逐字稿對照，見下方 ASR 地雷表 | ASR 來源錯誤率梯度：教育 25% < 敘事 33-45% < 醫學 59% < 非母語 67% < 科幻 75%；譯文錯誤分四層（見下） | 詞庫（`SHORT_INPUT_FIXES`／`PHRASE_FIXES`）的收錄依據與「選片策略」 |
| **戶外釣魚 vlog 連日校準（carp/hoovering 系列）** | 2026-12-05 ~ 12-07 | 台北戶外釣魚 vlog（強風噪音＋口語俚語），逐日 livePair log 校準 | 誕生第五層「來源預處理」：風聲吞 /p/ 尾音 → car，修來源一次就對（car 的譯文錯誤要枚舉不完）；12-07 發現 ML Kit 不認得 hoovering（ASR 修回正確生僻詞譯文照樣崩）→ 導向原則：修成 ML Kit 穩定會譯的簡單詞（eating） | `SOURCE_FIXES` 機制與收錄依據；「生僻詞導向原則」 |
| **英文 ASR 引擎升級 Parakeet v3 驗收** | 2026-12-02 ~ 12-04 | Whisper small（RTF 0.41、EN 7.3%）換 NVIDIA Parakeet TDT 0.6B v3 int8（RTF 0.09、EN 7.0%、25 歐語、CC-BY-4.0）；VAD 切段上限依引擎（Parakeet 15s／Whisper 8s） | **六支壓力測試連續通過、重度碎全數 0%**：①愛爾蘭口音＋觀眾互動＋車內實錄（預估 50-60%）→ 22 段全數可用 ②醫學主題滿載（angiogenesis/prostate/Autopsy，舊引擎 59% 地雷區）→ 20 段 0% 重度碎、核心詞存活 ③真實對話 vlog（台灣腔英語＋加拿大人＋餐廳噪音）→ 13 段 7% 且來源本身模糊 ④BBC 財經新聞（Buffett 報導）→ 19 段 0% 重度碎，S&P/value investing/Goldman Sachs 全存活，**專名準度超過 YouTube 官方字幕**（字幕拼錯 Barkshire/Charlie Mer） ⑤BBC 韓國大考（非母語記者＋受訪者＋數字滿載，舊引擎預估 67%）→ 29 段 0% 重度碎 ⑥BBC Newscast 播客（英式三人對談＋敏感司法題材）→ 23 段 0% 重度碎，敏感詞（exploitation of children/duty of care/solicitor）全精確 ⑦台北釣魚 vlog 戶外強風（12-07）→ 35 段，風聲吞尾音使 carp→car 混淆持續（ASR 物理邊界，靠來源預處理救）、專名/重度碎只剩個位數段。**舊梯度是 SenseVoice 英文引擎的極限曲線，不是物理極限**；殘餘死角：數字（100%→10%、60,000→6,000）、否定詞（isn't→is）、同音語義反轉（AI marking→marketing、tip 小費→線報可修） | 英文即時辨識的品質天花板重寫；「旅行翻譯」實際使用場景（嘈雜＋非母語＋自由對話＋敏感題材）全數達成；詞庫角色轉為「ML Kit 對乾淨英文的翻譯錯誤」精修（12 字＋33 片語） |

### 英→中翻譯品質四層歸因（2026-11-29 ~ 12-04，十五支影片實證）

譯文不通的原因分四層，只有第一層能靠詞庫修：

1. **慣用語/短語直譯**（可修）：ML Kit 對慣用語字面化（put your life on the line→「把你的生命放在那裡」、20 somethings→「20個小」）。詞庫雙門檻修正（英文來源含片語**且**譯文含壞譯法才替換）。
2. **ASR 來源錯誤**（翻譯層無解 → **2026-12-02 起 Parakeet 已解**）：SenseVoice 英文模型先聽錯（octogenarian→「oxygen urine」、Titanic→「ourtans」、bribe→drive 系統性混淆）。**地雷梯度（SenseVoice 時代）**：教育/自我成長 25% < 一般敘事 33-45% < 醫學/統計 59% < 非母語講者 67% < 科幻 75%。美式講者比英式好一倍（33% vs 50%）。**Parakeet v3 上線後此層幾乎消滅**——三支壓力測試（愛爾蘭口音互動/醫學滿載/台灣腔餐廳）重度碎全數 0%，殘餘只剩詞級小錯。
3. **切句斷頭**（切句邏輯問題）：VAD 切在字中間（「The.」「It.」），任何翻譯都無法處理。
4. **內容本身不可翻**：發音示範（la la la、警笛音階）、音樂——非語言內容，ASR/翻譯都無解，屬結構性跳過。

詞庫收錄紀律：只收「錯譯明顯多於正譯」且通過**誤傷驗證**的條目（例：left 是雙向詞——leave a message 的「留下」是對的，只有綁定 job 語境才能收「離開了」）。目前 **16 單字＋61 片語＋142 條來源預處理**（`SOURCE_FIXES` 自有 37 條＋`taiwanPlaces` 模組 105 條台灣地名變體，見下），測試 115 條守著觸發邏輯；全量匯出為 repo 根目錄 `fixes.json`（219 條）供 App 遠端更新（見 2026-12-14 節）。

**來源預處理層（2026-12-05 起）與生僻詞導向原則（2026-12-07）**：戶外強風吞掉 carp 的 /p/ 尾音 → car，ML Kit 忠實翻成「汽車」——與其枚舉譯文錯誤，直接在翻譯前把 ASR 錯聽修回正詞（第五層 `SOURCE_FIXES`，語境門檻防誤傷）。但 12-07 釣魚 vlog 發現關鍵限制：ASR 正確聽出 hoovering（吸食）時，ML Kit 照樣整句崩壞——**ML Kit 對生僻詞根本不會譯**。因此來源修正要導向 ML Kit 穩定會譯的簡單詞（eating），不是導向「正確但生僻」的詞。

**修正驗證 replay（2026-12-07）**：同支影片、同段落在新版重播 29 段，四組詞庫/來源修正全部實證發動（`roasting hot` 燒烤→熱得嚇人、`really rocky` 腐爛→到處是石頭、`grass car` 草車→草鯉魚、`a few cars` 幾碳水化合物→幾顆鯉魚；片尾總結段一句連發三條）。修正不是理論——是可重播驗證的行為變化。同日另收錄：ML Kit 對 `backwater` 譯文不穩定（同日三輪分別譯「水背」「後來的水」×2），收雙門檻片語修正導向「回水」。

**旅遊場景首測與同段兩輪對照（2026-12-08，外國人拍高雄 vlog，31 分）**：補上「純語音 vs 全程配樂」之間的旅遊中間梯度。僅捕到後段 20 段（餐廳/廟會/彩蛋段）：重度碎 50%、全對 25%——重度假碎主因＝廟會音樂＋餐廳環境＋雙人搶話（再次印證配樂＝第一影響因子）。**同段重放兩輪暴露 ASR 變體增生**：`braised pork rice`（滷肉飯）同段音檔錯成 brain call rice／bread for rice／grain pork rice／on this graphics 四種，`Kaohsiung` 全片零次正確（Gaution／Gaoxiang／Giaoxiang，錯聽後 ML Kit 還忠實譯成「需要妥協」——**Parakeet 25 歐語訓練集不含台灣地名，是系統性缺口**，開台灣地名表逐片累積）。YouBike 案重演 hoovering 教訓：來源修成正確品牌名 YouBike，ML Kit 不認得拆成 you+bike 譯「你是…腳踏車」——**品牌名/生僻詞一律導向 ML Kit 會譯的簡單詞（public bike）**。Taiwanese tea→Halloween tea 兩輪皆現＝穩定錯聽，收錄價值最高。本日修正 6 條＋地名表，詞庫至 12 單字＋48 片語＋29 來源修正，測試 110。

**地名表模組化與全片首捕（2026-12-10，Sophie Nadeau 台灣環島片 122 段）**：基礎設施先行——手機預設 logcat main 緩衝僅 256KiB（log 洪流約 24 分鐘滾一圈），先前三次「前段被吃掉」的真根因；`adb logcat -G 16M`（64 倍）後 35 分鐘全片 122 段首次完整捕獲。單人旁白旅遊指南式影片（地名密集、後製配樂少）採樣效率是雙人 vlog 的 3 倍，單輪 +17 條地名變體（花蓮四變體/台東/太魯閣/天祥/三仙台/池上/鹿野/佛光山/石門洞/北回歸線等），地名條目達拆分門檻——台灣地名表獨立為 `taiwanPlaces.ts` 模組（`TAIWAN_COUNTIES` 22 縣市官方拼法＋`TAIWAN_CONTEXT` 語境偵測＋`PLACE_FIXES` 22 條實測變體，`translationService` 以 spread 掛入；新變體一律加模組檔）。**語境門檻教訓**：context 是對「原始來源」測試——真實段裡佛光山仍是錯聽拼法 Fur Guaran Shan，Food Museum 的門檻只寫 fo guang shan 不會發動，必須含錯聽拼法。**城市覆蓋路線圖開張**：同為高雄，兩部片測出 8 個變體零重疊（Gaution/Gaoxiang/Giaoxiang vs Kao Sun/Kalun/Halsio/Gaussian）——變體隨收音條件增生，一城一部只是下限；南台灣（台南/墾丁/屏東）為最大空白。詞庫至 12 單字＋48 片語＋51 來源修正，測試 112。

**城市覆蓋大躍進＋遠端詞庫＋死碼根治（2026-12-14，八支影片一天校準）**：

- **城市覆蓋**：一天補齊嘉義/阿里山（Xzar Lim）、小琉球（Brandi & Alan 117 段）、台南×3（Brandi & Alan、Sweet Ketchup、Meljean Solon 菲式口音）、Liam Brands Part 2（高雄→佛光山→台中）、高雄×2（Sweet Ketchup 48h、WeWanderlustCo 15 Things）——南台灣空白全部補完。**Kaohsiung 累計六部片 30+ 變體**（Gaution/Gaoxiang/Giaoxiang/Kao Sun/Kalun/Halsio/Gaussian/Gaussong/Caushu/Gaucho/Kaohjong/Kachu/Gao Seong/Galsiong/Gaosong/Gaoseong/Gaooseong/Gaussel/Godas/Gaos on/in Gauss/Kaohjiang/Kajiang/Kahjong/Kajon/Kajan/Kau Jan/Kao Zheng/Cao Jung/Coj/Phaiang/Piang）——「一城多部」的變體增生實證徹底確立。
- **真實詞撞名語境門檻首度成批**：Kaizen（改善）、Cajun（克里奧菜）、Cauchy（數學家）、Cushing、Gaussian（數學家）都是真實英文詞被 ASR 拿去當 Kaohsiung——各掛極窄語境（taiwan/water/felt/music/port/art/metro/station/pagodas/city）。MIT→MRT 同型（→「麻省理工學院」，掛 station/lrt/metro/card/payment）。
- **譯文層持續累積**：愛河→「愛情河」、龍虎塔→「龍和老虎塔」、Hayashi→「海莎百貨」→林百貨、Holafly→「橄欖」、chicken fan tuan（飯糰）→「雞肉脂肪植物」→雞肉飯糰、easy car→悠遊卡、Gua Bao→「古巴保安」、peanut brittle→「花生謎語」——雙人旁白＋美食主題的譯文錯誤密度遠高於單人旁白。
- **菲式口音首測（Meljean Solon 63 段）**：重度碎低（Parakeet 魯棒性再次驗證），但暴露 **Taiwan/Tainan→China 系統性混淆**（全片多處「中國」）——ASR 邊界暫不收錄，待下輪驗證穩定性。Tainan 再 +4 變體（Tai Nan→「大楠」/Tinan/Thaine/Haina）。
- **⭐ 遠端詞庫功能上線**：全量詞庫匯出 repo 根目錄 `fixes.json`（shortInput 16＋phrases 61＋sourceFixes 37＋places 105＝**219 條**），App「語言包」頁新增「📖 校正詞庫 → 從 GitHub 更新」按鈕（手動、無提示）。新模組 `fixesStore.ts`：fetch raw.githubusercontent.com → localStorage 快取 → 記憶體註冊；本地 .ts 陣列為基底、遠端為附加層（既有 115 測試不動）；遠端 regex 編譯失敗跳過該條不炸整庫；啟動時自動套用上次快取（離線可用）。**加詞條從此不必重裝 APK**——改 .ts → 重生成 fixes.json → push → 用戶按一下即生效。
- **⭐ 死碼 bug 根治**：12-14 前段三輪用「找第一個 `]` 插入」的自動化操作把 27 條新詞誤插進 `TAIWAN_COUNTIES` 字串陣列——TypeScript 不報錯（字串陣列無型別約束）但永不生效，當天 log 裡 Kanting/kachu/Thainan 原樣輸出的根因。修復時一併搬回 `PLACE_FIXES`。**教訓：對 taiwanPlaces.ts 的自動化插入必須錨定實際尾條內容（如 `right: 'TRA station' },`），絕不能錨定 `]`。**
- 選片補充準則：旁白短＋配樂長的片子（Nourish & Roam 型）說話量太少採樣效率低，不測。


## 3. 其他來源

| 來源 | 用途 |
|---|---|
| [Google ML Kit Translation 支援語言](https://developers.google.com/ml-kit/language/translation/translation-language-support) | 確認 59 語翻譯目標（含 te/ta/bn 等）——「翻譯支援但語音不支援」的落差來源 |
| [sherpa-onnx SenseVoice 模型頁](https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html) | 確認 SenseVoice 只訓練 zh/en/ja/ko/yue 五語言（模型硬上限的來源） |
| [FunASR Model License v1.1](https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE) | SenseVoice 模型授權（非 MIT，影響 fork 者的再散布） |

## 4. 如何重現/檢視

```bash
# 1. 對照分級：src/languages.ts 的 tier 標註 ↔ 本表第 1 節的 WER
grep -A 40 "tier 說明" src/languages.ts

# 2. 自己跑 Whisper 論文的數字：下載 FLEURS + whisper small 推論
#    https://github.com/openai/whisper + https://huggingface.co/datasets/google/fleurs

# 3. 檢視 Staylocal 實測的原始記錄：
#    - 瑞典文相似度實驗：repo 主人會話檔（2026-10）
#    - AGC CER 實驗：README 已知限制節引用的韓文三段
#    - 切段聯集實驗：姊妹專案 VoiceNotes repo 的 VOICENOTES_DEV_LOG.md（2026-11-01 節 6f）
#    - 英→中詞庫校準（九支影片）：translationService.ts 的 SHORT_INPUT_FIXES/PHRASE_FIXES
#      註解含每條的日期與來源影片；官方逐字稿存 repo 外 workspace（ted_*.txt）
```

**閱讀提醒**：第 1 節是「理想條件」（朗讀、乾淨錄音），實機會更差；第 2 節是「本產品條件下的實測」，樣本少但真實。兩者方向一致（品質排序），絕對值不能互換。
