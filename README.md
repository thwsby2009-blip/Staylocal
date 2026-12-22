# Staylocal

> App 名稱（中文）：**旅行翻譯小助手**

完全離線的手機翻譯 app：拍照或輸入文字，翻譯全部在你的裝置上完成。零 API key、零帳號，你的照片、文字與錄音都不離開裝置（**可自行查核**，見[隱私與網路行為](#隱私與網路行為--privacy--network)）。

**應用場景以旅遊為主**——菜單、路標、看板即拍即譯，譯文與照片一起收藏；任何無網路的場合（飛航、國外無漫遊、機密環境）同樣適用。UI 因此採旅遊相簿風格。

**Staylocal** (Chinese app name: 旅行翻譯小助手) is a fully offline mobile translation app. Photo or text — everything runs on your device. No API keys, no accounts, and your photos, text and recordings never leave the device (independently verifiable — see Privacy & Network). Travel is its primary use case (menus, signs, notices saved as a photo deck), but it works anywhere without a network.

## 功能 / Features

- **📷 拍照翻譯**：拍下菜單、路標、看板 → 端側 OCR 辨識文字 → 自動翻譯 → 存成旅遊卡片收藏
- **🗺️ 收藏夾**：照片與譯文一起保存，之後可翻看、刪除
- **⌨️ 文字翻譯**：多種語言互譯（依 ASR 品質分三級，見下方[語言支援分級](#語言支援分級--language-tiers)），中文輸出自動轉台灣用字繁體（含詞彙轉換，如 software → 軟體）
- **📦 語言包管理**：預先下載旅遊目的地語言包（實測**每個約 50 MB**），刪除釋放空間
- **🎤 語音轉逐字稿**：錄音後端側轉文字（全離線），逐字稿可直接續接翻譯；中文／日／韓／英／粵另可選配**高準度模型**（SenseVoice，**228 MiB**，首次使用時下載，自動加標點；不下載也能用系統語音引擎）
- **🎧 即時翻譯**：按一次開始連續收音，講完一句（停頓約 1.2 秒）就出原文與譯文，不必按停止。中／英／日／韓／粵由 SenseVoice 處理；其他語言（瑞典文、丹麥文等）可下載 **Whisper 多語模型**（tiny 104／base 161／small 375 MB，實測 small 明顯最準），或下載 **Parakeet TDT 0.6B v3**（NVIDIA，671 MB，25 歐洲語言含英文——已安裝時自動優先使用，實測比 Whisper small 快 4.5 倍且更準，重度錯誤率降為 0%）

> 💾 安裝空間總表見下方[安裝空間](#安裝空間--storage-footprint)：只裝 App 約 70-90 MB，全配（語音模型＋數個語言包）約 460 MB。

## 語言支援分級 / Language tiers

2026/11/24 起語言清單依 **OpenAI Whisper 論文的 FLEURS 實測 WER（詞錯誤率）＋母語人口** 重整——紙面支援但語音輸出不可用的語言已移除（如泰盧固文：Whisper 連 large 模型 WER 都 98%，列在清單上只會讓使用者白費時間）。

> 📎 **每個數字的來源與性質**（公開基準 vs 本專案實測）逐項列在 [docs/language-tier-sources.md](docs/language-tier-sources.md)——含全語言 WER 表、Staylocal 五項實測的條件與結果、以及重現步驟。

| 級別 | 語言 | 條件 | 說明 |
|---|---|---|---|
| **sv**（高品質） | 中文、英文、日文、韓文 | SenseVoice 專屬五語言 | 離線語音辨識品質最佳，自動標點；粵語辨識支援但 ML Kit 無 Cantonese 翻譯目標，故不在清單 |
| **good**（可用） | 西班牙、法、葡、俄、德、義、印尼、土耳其、越南、泰、馬來、波蘭、烏克蘭、荷蘭（14 語） | Whisper small WER < 25% **且** 母語人口 ≥ 2500 萬 | 語音翻譯實際可用；品質依語言（西 5.6% 最準，泰 21.9% 偏弱） |
| **edge**（語音實驗性） | 阿拉伯、印地、羅馬尼亞、希臘、丹麥、挪威、瑞典、芬蘭、捷克、斯洛伐克、克羅埃西亞、匈牙利、希伯來（13 語） | WER 25–40%，或族群小 | **文字翻譯不受影響**；語音辨識品質勉強，UI 已標註「語音實驗性」 |
| **已移除** | 泰盧固、坦米爾、烏爾都、孟加拉、古吉拉特、康納達、馬拉雅拉姆、馬拉地、波斯、希伯來以外低資源語（17 語） | Whisper **全尺寸** WER > 35%（多數 > 98%） | 語音辨識輸出不可用——離線小模型對低資源語言無解，列了誤導使用者 |

> 📌 **為什麼語言包下載了卻無法翻語音？** 語言包是 ML Kit 的「文字翻譯」模型（第②層）；語音要先過「語音辨識」（第①層，SenseVoice 或 Whisper）。①不支援的語言，②下載了也沒有輸入可用。低資源語言（南亞/印度語系為主）在離線小模型的 ASR 上是結構性死路，只有雲端大模型（如 NVIDIA Nemotron Transcribe）支援。

## 截圖 / Screenshots

> 以下為 Android 實機畫面。狀態列的 ✈️ 圖示表示**飛航模式**——辨識、翻譯全部照常運作。

| 收藏夾：拍照翻譯入口 | 文字翻譯（✈️ 飛航模式） |
|---|---|
| <img src="screenshots/01-collection.jpg" width="320"> | <img src="screenshots/02-text-translation-offline.jpg" width="320"> |

| 長文翻譯結果（✈️ 飛航模式） | 語言包管理 |
|---|---|
| <img src="screenshots/03-translation-result-offline.jpg" width="320"> | <img src="screenshots/04-language-packs.jpg" width="320"> |

## 架構 / How it works

```
輸入來源
  ├─ 📷 拍照／選圖 ──→ ML Kit Text Recognition v2（端側 OCR）
  ├─ ⌨️ 打字／貼上
  └─ 🎤 錄音（16kHz WAV，AudioRecord 原始未處理收音）
                        │
                        ▼
            端側語音辨識（二選一，自動）
              ├─ 系統 On-Device 引擎（Google，預設；零下載）
              └─ sherpa-onnx + SenseVoice（選配高準度模型，含標點）
                        │
                        ▼
        ML Kit Translation（端側翻譯，Google Translate 離線同款模型）
                        │
                        ▼
        OpenCC cn→twp（簡體 → 台灣用字繁體，含詞彙轉換）

磁碟佔用：⤓ = 首次使用時下載
  APK 內附（68 MB 內）：OCR 模型 10.6 MB ｜ ASR 推論引擎（sherpa-onnx + onnxruntime）29.7 MB ｜ 翻譯引擎 15.6 MB
  ⤓ 選配高準度語音模型　228 MiB（≈ 239 MB）　可刪除
  ⤓ 翻譯語言包　　　　　每語言約 50 MB　　　　可刪除
```

### 架構圖

**總覽**：三個輸入來源、端側 ASR 二選一與備援、端側翻譯與 OpenCC 繁化、本機儲存位置。

<img src="docs/architecture/architecture-overview.png" width="760" alt="系統架構總覽">

**流程細節**：含判斷分支（已裝模型→優先 SenseVoice；未裝／失敗→系統引擎備援）與本機儲存。

<img src="docs/architecture/architecture-flow.png" width="680" alt="流程細節">

> 💾 **圖中未標的安裝空間**：APK 內附 68 MB（OCR 10.6 MB／ASR 推論引擎 29.7 MB／翻譯引擎 15.6 MB）；選配下載高準度語音模型 228 MiB（≈ 239 MB）、翻譯語言包每語言約 50 MB。詳見下方[安裝空間](#安裝空間--storage-footprint)。

- 所有辨識與翻譯**完全在裝置上執行**，飛航模式可用
- **即時翻譯走連續串流**（與批次聽寫共用同一顆語音模型）：`AudioRecord(UNPROCESSED)` → **前級軟體 AGC**（遠場小聲補償；實測遠場輸入只有 -61～-67 dBFS，依目標 RMS 0.07 需要 79～159 倍增益，**增益上限 150 倍**——上限設 60 倍時每段都頂在上限＝增益不足，症狀是 VAD 起音偏晚、**字首音節被吃掉**）→ **Silero VAD 句切**（停頓 1.2 秒成句、單句上限 8 秒）→ 端側辨識 → ML Kit 逐句翻譯。辨識結果會過一層幻覺過濾（純符號／重複迴圈不顯示）
- **非英文語言對固定走英文中繼**：來源與目標都不是英文時（如日→中、韓→中），翻譯一律「原文 → 英文 → 目標」，並把**中間英文顯示在字幕卡上**（斜體 `EN · …`）——中繼英文是整條鏈最可信的一段，中文讀不通時可直接讀它
- 語音走**批次架構**：先錄成 WAV，停止後才把音檔餵給辨識器（連續串流在舊機不可靠）；長錄音自動切段（系統引擎 12 秒、SenseVoice 25 秒）逐段轉寫再接起來
  > 💡 **2026/11/01 補充**：姊妹專案 VoiceNotes（雲端 Riva）實測發現「**切片長度是漏字主因**」——單次辨識會確定性跳過中間段落，切片越長、單次漏掉的區間越大；且切點位置決定漏在哪。該專案將切片 50→20 秒並加「雙次不同切點＋文字合併」後，缺漏率 14.5%→7.8%。**本專案同款模型已實測（2026/11/01）**：以完全相同設定（SenseVoice int8、sherpa-onnx 2.0.1、25 秒段）重跑 VoiceNotes 的實驗——25 秒切段相對三方聯集缺 4.2%、**無整句級漏失**（兩切點差異主要為用詞差異）、模型同樣完全可重現；整段不切則掉 43.7%（證實切段必要）。**結論：不需雙次合併**；日後若出現固定句漏，優先懷疑段長與切點，可試「位移切點重跑＋合併」。完整記錄見 VoiceNotes repo `VOICENOTES_DEV_LOG.md`（2026/11/01 節 6f）。
- 收音刻意使用 **`UNPROCESSED` 原始音源**：`VOICE_RECOGNITION` 會被套上 Google 專屬降噪鏈，那條處理過的聲音只有 Google 自家引擎聽得懂，第三方離線模型（SenseVoice／Paraformer）會聽成雜訊
- 高準度模型推論失敗或未安裝時，**自動退回系統端側引擎**（不會讓使用者卡住）
- 唯一的網路行為：首次使用時下載翻譯語言包與（選配的）語音模型；OCR 模型隨 APK 內附，免下載（ML Kit 預設的**使用統計遙測已移除**，見[隱私與網路行為](#隱私與網路行為--privacy--network)）
- 照片存在 app 私有目錄，卡片 metadata 存 localStorage，音訊與文字都不出裝置

## 安裝空間 / Storage footprint

> 實測日期 2026-10-29；APK 為 release 建置（arm64-v8a），裝置為 Sony Xperia 5 IV（Android 14）。

| 項目 | 大小 | 何時佔用 | 可刪除 |
|---|---|---|---|
| **APK**（release） | **68 MB** | 安裝時 | — |
| ├ 原生庫 `.so` | 56 MB | 同上 | — |
| │　├ ML Kit 翻譯 `libtranslate_jni.so` | 15.6 MB | | — |
| │　├ onnxruntime `libonnxruntime.so` | 21.2 MB | 端側 ASR 推論用 | — |
| │　├ sherpa-onnx（jni + c-api + cxx-api） | 8.5 MB | 端側 ASR 推論用 | — |
| │　└ ML Kit OCR `libmlkit_google_ocr_pipeline.so` | 10.6 MB | | — |
| ├ dex 程式碼 | 15 MB | | — |
| └ 網頁資產＋資源（含 OpenCC 詞庫） | 8 MB | | — |
| 系統最佳化產物（dexopt / odex） | 約 10-20 MB | 安裝後由 Android 生成 | — |
| **高準度離線語音模型**（SenseVoice int8，選配） | **228 MiB（≈ 239 MB）** | 首次使用時下載 | ✅ App 內可刪除 |
| **多語語音模型**（Whisper int8，選配；即時翻譯的非中英日韓粵語言用） | tiny 104／base 161／**small 375 MB** | 首次使用該語言時下載 | ✅ App 內可刪除（逐尺寸） |
| **Parakeet 語音模型**（NVIDIA TDT 0.6B v3 int8，選配；25 歐洲語言含英文，已安裝自動優先） | **671 MB**（encoder 652＋decoder 11.8＋joiner 6.4＋tokens） | 首次使用時下載（實測約 4 分鐘） | ✅ App 內可刪除 |
| **翻譯語言包**（每個語言） | **約 40-60 MB**（實測 en_ja 61／en_ko 50／en_zh 43）| 首次使用該語言時下載 | ✅ App 內可刪除 |
| OCR 模型 | 已含在 APK（10.6 MB） | — | — |

實機總佔用範例：

| 情境 | 佔用 |
|---|---|
| 只裝 App、不下載任何模型 | 約 **70-90 MB** |
| ＋ 高準度語音模型（中文） | 約 **300 MB** |
| ＋ 語音模型 ＋ 3 個翻譯語言包（en_ja / en_ko / en_zh） | 約 **460 MB**（實測：APK 70 MB ＋ 模型 229 MB ＋ 語言包 154 MB） |

兩點補充：
- **不下載高準度語音模型也能用語音**（退回系統端側引擎，零額外下載）——把 228 MiB 留給需要的使用者
- APK 內約 30 MB 是 sherpa-onnx + onnxruntime；若日後以體積優先，可改成 Play Feature Delivery 動態模組或另出「輕量版」口味

## 隱私與網路行為 / Privacy & Network

**不上傳（全部在裝置上處理）**：照片、OCR 文字、翻譯文字、錄音、逐字稿、收藏卡片資料。

**會連線的只有下載模型／語言包**（不上傳任何內容）：

| 連線對象 | 時機 | 必要性 |
|---|---|---|
| Google（ML Kit 翻譯語言包）| 首次使用某語言時下載 | 該語言要用才需要（約 50 MB／語言）|
| HuggingFace（SenseVoice／Whisper 語音模型）| 選配語音模型首次使用時下載 | 可不下載（改用系統語音引擎／不使用該語言）|
| ~~Google（ML Kit 使用統計遙測）~~ | ~~App 啟動後背景~~ | **已移除**，見下 |

**我們額外移除了 ML Kit 的遙測**：ML Kit 的推論雖然完全在裝置端，但 SDK 預設會把「使用統計」（API 名稱、輸入輸出大小、延遲、裝置／App 資訊、per-install 識別碼）上報到 `firebaselogging.googleapis.com`。本專案在 `AndroidManifest.xml` 以 manifest merge 的 `tools:node="remove"` 移除 `com.google.android.datatransport` 的三個元件，讓遙測管線根本不會初始化（理由與細節寫在該檔註解）。

**你可以自己查核，不必相信我們**：

```bash
# 1) OCR 模型確實內附（不是執行期下載）
unzip -l android/app/build/outputs/apk/debug/app-debug.apk | grep mlkit-google-ocr-models | head

# 2) 原始碼沒有任何上傳呼叫（唯一對外網址是模型／語言包下載）
grep -rnoE "https?://[^\"']+|fetch\(|XMLHttpRequest" src/ android/app/src/main/java/

# 3) 遙測元件已從最終 manifest 移除（以下指令應輸出 0）
grep -c datatransport android/app/build/intermediates/merged_manifest/debug/*/AndroidManifest.xml

# 4) App 只要求兩個權限：RECORD_AUDIO、INTERNET
grep uses-permission android/app/src/main/AndroidManifest.xml
```

`INTERNET` 權限**只用於**上表的下載行為；飛航模式下所有辨識與翻譯照常運作（README 截圖即為飛航模式實測）。

**每次 push 前的自動關卡 / Automated release gate**：上面的查核已寫成機器檢查 `scripts/repo_verify.py`——**fail-closed** 設計（檢查不過或腳本本身出錯＝一律擋下，exit 1）：①危險檔名（.env／金鑰／憑證／DB 檔）②檔案白名單（基準之外的新增檔必須符合目錄型態規則）③內容 regex 掃描（金鑰格式：Google/OpenAI/GitHub/Slack/Discord/Supabase/JWT/私鑰；個資：email／手機／身分證字號）。另有深度審計掃描全部 git 歷史物件，抓「檔案已刪但仍留在歷史」的洩漏：

```bash
python3 scripts/repo_verify.py            # 一般檢查（本機 pre-push hook 會自動跑）
python3 scripts/repo_verify.py --history  # 深度審計：掃描所有歷史 commit 物件
python3 scripts/repo_verify.py --update-baseline  # 合法新增檔案後重收白名單基準
```

> fork 後建議保留這道關卡：改跑 `--update-baseline` 建立你自己的檔案基準即可，regex 誤判可在 `scripts/verify_baseline.json` 的 `allow` 陣列加豁免（需附 hash 與理由）。

## 技術棧 / Tech Stack

- [Capacitor](https://capacitorjs.com/) 8 + React + TypeScript + Vite
- [@capacitor-mlkit/translation](https://github.com/capawesome-team/capacitor-mlkit)（ML Kit on-device translation）
- [@capacitor-mlkit/text-recognition](https://github.com/capawesome-team/capacitor-mlkit)（ML Kit Text Recognition v2）
- [opencc-js](https://github.com/nk2028/opencc-js)（s2twp：簡體→台灣繁體＋詞彙轉換）
- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx)（離線語音辨識推論，Apache-2.0；AAR 不進版控，需先跑 `bash scripts/fetch-deps.sh`）
- Vitest（115 個單元測試）

## 資源限制 / Resource Constraints（fork 前必讀）

本專案的「完全離線」是**用資源換來的**——每項能力都有明確的硬上限，fork 或接手前請先確認你能接受，不要等到上線才發現：

### 模型能力的硬上限（不可透過設定突破）

| 限制 | 實況 | 影響 |
|---|---|---|
| **SenseVoice 固定五語言** | `sherpa-onnx-sense-voice-zh-en-ja-ko-yue` 只訓練過中英日韓粵，引擎寫死（`SpeechInputPlugin.java` 的 `SV_MODEL_URL`） | 高品質語音辨識**只有這五種**，其他語言只能走 Whisper |
| **Whisper small 是品質天花板** | App 內建最大只有 small（244M 參數）；medium（769M）以上手機跑不動 | 語音品質被鎖死在 small 的水準——對 listed 14 語言夠用（WER<25%），但離「雲端等級」（large-v3 WER 3-8%）有明顯差距 |
| **低資源語言結構性死路** | 泰盧固/坦米爾/孟加拉等：Whisper 連 large 都 WER>35%，tiny/small 全部 >98% | **任何離線小模型都無解**（訓練語料太少是根因），這 19 語已從清單移除。只有雲端大模型（NVIDIA Nemotron Transcribe 等）支援 |
| **ML Kit 翻譯品質 = Google 離線同款** | 非英文對一律經英文中繼，且中間英文常走鐘 | 日→中/韓→中的譯文生硬甚至走鐘（鏈上最可信的是原文與中繼英文，App 因此把兩者都顯示出來） |
| **粵語翻譯斷鏈** | SenseVoice 能辨識粵語，但 ML Kit 沒有 Cantonese 翻譯目標 | 粵語語音→文字可以，文字→翻譯不行，故清單不含 yue |
| **系統語音引擎不可控** | 退回備援用的是 Google 系統引擎（短句導向、無標點、品質因裝置而異） | 不下載 SenseVoice 也能用，但長段口語易漏字——這是 Android 平台行為，無法修 |

### 硬體與裝置需求

| 項目 | 下限 | 原因 |
|---|---|---|
| **Android 版本** | 實測 Android 14（Xperia 5 IV） | `UNPROCESSED` 音源、ML Kit v2、sherpa-onnx AAR 都需要較新平台；更舊的裝置未驗證 |
| **RAM** | 全配（SenseVoice+Whisper small+多語言包）建議 ≥ 6GB | SenseVoice 推論 + ML Kit 同時駐留；低階機會被系統殺背景 |
| **儲存空間** | 只裝 App 70-90 MB；全配約 460 MB（詳見[安裝空間](#安裝空間--storage-footprint)） | 模型與語言包都是用戶自選下載，可逐項刪除 |
| **CPU** | ONNX int8 推論走 CPU，無 GPU 加速 | 小模型在 snapdragon 8 級機種流暢；入門機種語音延遲會明顯變長 |

### 工程上的取捨（fork 後想改要先懂這些）

- **APK 內含 ~30MB 原生庫**（sherpa-onnx + onnxruntime）：不用 GPU 的代價；想瘦身要走 Play Feature Delivery 或拆輕量版
- **模型不進版控**：SenseVoice 239MB / Whisper 375MB 由使用者首用時從 HuggingFace 下載——fork 後若要「開箱即用」，得自己處理模型分發（授權 SenseVoice 是 FunASR v1.1，非 MIT）
- **AGC 增益上限 150 倍是實測調出來的**：遠場小聲輸入 -61~-67 dBFS 需要這麼大增益才不吃字首；調低重現「字首被吃」，調高可能爆音——動它之前先重跑韓文三段基準
- **批次架構（錄完再轉）刻意捨棄串流**：連續串流在舊機不可靠（見架構節）；fork 想改回即時串流，先在最低目標裝置驗證

## 已知限制 / Known Limitations

- **非英文對經英文樞紐**：ML Kit 的非英文翻譯對會經英文中繼（如泰→日 = 泰→英→日），品質打折；主流對（中英、中日）無此問題
- **離線翻譯品質**：等同 Google Translate 離線模式，長句通順度低於雲端 LLM 翻譯
- **OCR script 需選對來源語言**：ML Kit 按文字系統（Latin/中文/日文/韓文）分模型，拍照前請先選對來源語言
- **中文輸出為簡體**：ML Kit 限制，本 app 已用 OpenCC 自動轉台灣繁體
- **系統端側語音辨識品質有限**：內建模型偏向短句／指令、無標點、長段口語易漏字；要好的中文逐字稿請下載選配的 SenseVoice 模型
- **即時翻譯的語言支援分兩級**：中／英／日／韓／粵由 SenseVoice 處理（每句約 0.2–0.6 秒、品質好）；其他語言需下載 Whisper 多語模型，較慢（small 每句約 1.6 秒）且準度較低（瑞典文實測逐句相似度 0.80、完全相符約半數）。**來源語言必須選對**——用丹麥文模型硬轉瑞典文會得到「腔調像、字不對」的結果（實測踩過）。語言清單已依 Whisper FLEURS 實測 WER 重整分級，見[語言支援分級](#語言支援分級--language-tiers)
- **非英文語言對的翻譯品質受 ML Kit 限制**：中英對最好。日→中／韓→中實測「原文大致正確、中文生硬甚至走鐘」，原因有三層：①**ML Kit 的非英文→中文本來就經英文**（實驗證明：自己做兩段與直翻的結果一字不差）②中間那段英文本身就常走鐘（`이러니야 게도…` → "This is this, but in that I'm going to keep us now."）③中文再照著走鐘的英文翻一次。**所以這條鏈上最可信的是原文與中繼英文**——app 把它顯示出來就是為了這個。要中文很準只能上雲端翻譯（本 app 維持零上傳，刻意不做）
- **英→中語音即時翻譯的品質（2026-11/12 逐日校準、二十餘支影片實證）**：譯文不通的錯誤分四層——慣用語直譯（可修，app 內建五層修正：來源預處理→翻譯→繁化→單字→片語，持續逐日校準中）、ASR 來源錯誤、切句斷頭、內容本身不可翻（發音示範/音樂）。修正效果可重播驗證：同一支影片在新版重播（2026-12-07，29 段），四組修正全部發動——「我現在對燒烤了→我現在絕對熱得嚇人了」「它真的腐爛→它到處是石頭」「漂亮的大草→漂亮的大草鯉魚」「捕捉了幾碳水化合物→捕捉了幾顆鯉魚」。旅遊場景首測（2026-12-08，高雄 vlog）：**台灣地名是 ASR 系統性缺口**——Kaohsiung 全片零次正確（錯聽 Gaution 後 ML Kit 忠實譯「需要妥協」），已開台灣地名表逐片累積；同段重放兩輪暴露 ASR 變體增生（滷肉飯 braised pork rice 同段錯成四種），修正需多輪測試收齊變體。**英文辨識引擎已升級 NVIDIA Parakeet TDT 0.6B v3**（25 歐語可選下載）：重度碎從 SenseVoice 時代的 25-75%（依講者/主題）降到 **0%**——愛爾蘭口音互動、醫學術語滿載、台灣腔英語＋餐廳噪音、戶外強風（台北釣魚 vlog）的實戰場景全部通過。殘餘死角：數字（100%→10%）與否定詞（isn't→is）的錯聽是所有 ASR（含雲端）的邊界；另兩個實證邊界：**背景配樂**——全程配樂＋音效的音軌會把重度碎推回 30-40%（Blue Planet III 深海 40%、高雄廟會/餐廳段 50%），錯誤在 ASR 層、詞庫只能救地名/術語；**台灣在地詞彙**——訓練集沒有的地名/品牌/小吃名隨機錯聽（Kaohsiung/YouBike/braised pork rice），靠來源預處理逐條導向；台灣地名表已模組化為 `taiwanPlaces.ts`（22 縣市官方拼法＋105 條實測變體：高雄/花蓮/太魯閣/佛光山/旗津/台南/小琉球/嘉義等，逐片累積——實證同為高雄的六部片測出 30+ 個錯聽變體近乎零重疊，變體隨收音條件增生，同一城市需多部影片覆蓋）。校正詞庫全量同步為 repo 根目錄 `fixes.json`（219 條），app 內「語言包」頁可從 GitHub 手動更新——加詞條不必重裝 app。完整數據見 [docs/language-tier-sources.md](docs/language-tier-sources.md)
- **收音音量直接決定原文品質**：調整 AGC 增益上限（60→150 倍）後，同一段韓文的辨識 CER 由 0.18～0.39 降到 **0.092～0.096**（三段重測幾乎不動）。播放端音量、距離、手機麥克風孔朝向都會影響原始輸入強度，安靜的輸入仍有機會頂到增益上限

## 開發 / Development

```bash
npm install
npx cap init   # 首次
npx cap add android
bash scripts/fetch-deps.sh   # 原生相依（sherpa-onnx AAR，49MB，不進版控）
npm run build
npx cap sync android

# 單元測試
npx vitest run

# Android APK（在 android/ 目錄）
gradlew.bat assembleDebug
```

- 需 Node 18+、Android SDK
- 翻譯與 OCR 在瀏覽器（`npm run dev`）預覽時不可用，需實機或模擬器

## 維護狀態 / Maintenance

本專案為**個人專案**：不保證回應 issue 或 PR，也不保證功能請求的實作時程。你可以自由 fork、自行維護（MIT 授權允許）。fork 前請先讀[資源限制](#資源限制--resource-constraintsfork-前必讀)——模型能力、硬體下限、工程取捨都在那裡；已知限制見上一節；各項技術取捨的理由都寫在程式碼註解與本文件，方便你自行接手。

## 授權 / License

程式碼：[MIT](LICENSE)

**App 名稱與圖示不在 MIT 授權範圍內**：「旅行翻譯小助手 / Offline Translator」名稱與應用程式圖示（含 launcher icon）為作者保留（All rights reserved）。Fork 或再散布時請更名並更換圖示，以免與原版混淆。

執行時期使用的第三方元件：
- ML Kit（Google，[ML Kit Terms](https://developers.google.com/ml-kit/terms)）
- OpenCC 詞庫（Apache-2.0 / CC BY-SA 3.0，見 [opencc-js](https://github.com/nk2028/opencc-js)）
- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 執行期（Apache-2.0，以 AAR 形式連結）
- SenseVoice 模型權重（[FunASR Model License v1.1](https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE)）：由使用者在裝置上自行下載，本專案不散布模型檔
