/**
 * fixesStore：遠端詞庫載入與套用（2026-12-14 新增）。
 *
 * 設計：本地詞庫（SHORT_INPUT_FIXES／PHRASE_FIXES／SOURCE_FIXES／PLACE_FIXES）
 * 維持編譯進 APK 的靜態陣列——115 個測試與既有行為完全不動。
 * 遠端 fixes.json 的條目載入後放進這裡的三個「附加陣列」，
 * 由 registerExtraFixes() 掛到 translationService 的比對迴圈。
 *
 * GitHub raw 為公開 + CORS *，WebView fetch 直連即可；更新後 raw CDN 快取
 * 最長 5 分鐘（cache-control: max-age=300），手動按鈕按下即拉最新。
 */

import { type RawPlaceFix } from './taiwanPlaces'

export type RemoteFixes = {
  version: number
  shortInput: Record<string, string>
  phrases: Array<{ en: string; bad: string[]; good: string }>
  sourceFixes: Array<{
    context: string | null
    wrong_pattern: string
    wrong_flags: string
    right: string
  }>
  places: Array<{
    context: string | null
    wrong_pattern: string
    wrong_flags: string
    right: string
  }>
}

const FIXES_URL =
  'https://raw.githubusercontent.com/thwsby2009-blip/Staylocal/main/fixes.json'
const STORAGE_KEY = 'ot_remote_fixes'

/** 已套用的遠端條目（記憶體），registerExtraFixes 每次覆寫 */
let extraShortInput: Record<string, string> = {}
let extraPhrases: Array<{ en: string; bad: string[]; good: string }> = []
let extraSourceFixes: Array<{
  context: RegExp | null
  wrong: RegExp
  right: string
}> = []

export function getExtraShortInput(): Record<string, string> {
  return extraShortInput
}

export function getExtraPhrases(): Array<{ en: string; bad: string[]; good: string }> {
  return extraPhrases
}

export function getExtraSourceFixes(): Array<{
  context: RegExp | null
  wrong: RegExp
  right: string
}> {
  return extraSourceFixes
}

/** 把遠端 JSON 註冊進記憶體（translationService 的比對迴圈會讀取） */
export function registerExtraFixes(data: RemoteFixes): void {
  extraShortInput = data.shortInput ?? {}
  extraPhrases = data.phrases ?? []
  extraSourceFixes = (data.sourceFixes ?? []).map((s) => {
    return {
      context: s.context === null || s.context === 'null' ? null : compileRegex(s.context),
      wrong: compileRegex(
        s.wrong_pattern,
        s.wrong_flags || 'gi',
      ),
      right: s.right,
    }
  })
  // places 也進 sourceFixes 迴圈（PLACE_FIXES 本身就是 spread 進 SOURCE_FIXES 的同型條目）
  for (const p of data.places ?? []) {
    extraSourceFixes.push({
      context: p.context === null || p.context === 'null' ? null : compileRegex(p.context),
      wrong: compileRegex(p.wrong_pattern, p.wrong_flags || 'gi'),
      right: p.right,
    })
  }
}

/** 清空遠端條目（測試用／回退用） */
export function clearExtraFixes(): void {
  extraShortInput = {}
  extraPhrases = []
  extraSourceFixes = []
}

/** "pattern" 或 "/pattern/flags" → RegExp（失敗回 null，呼叫端跳過該條） */
function compileRegex(src: string, flags?: string): RegExp | null {
  try {
    const m = src.match(/^\/(.+)\/([gimsuy]*)$/)
    if (m) return new RegExp(m[1], m[2])
    return new RegExp(src, flags)
  } catch {
    return null
  }
}

/**
 * 從 GitHub 下載最新 fixes.json：
 * 成功 → 存 localStorage 並註冊進記憶體，回傳條目數摘要。
 * 失敗 → 拋錯（呼叫端顯示訊息，離線時仍可用上次快取或本地詞庫）。
 */
export async function fetchAndApplyRemoteFixes(): Promise<{
  version: number
  total: number
  cached: boolean
}> {
  const res = await fetch(FIXES_URL, { cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = (await res.json()) as RemoteFixes
  if (!data || typeof data.version !== 'number') {
    throw new Error('格式錯誤：缺 version')
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  registerExtraFixes(data)
  const total =
    Object.keys(data.shortInput ?? {}).length +
    (data.phrases ?? []).length +
    (data.sourceFixes ?? []).length +
    (data.places ?? []).length
  return { version: data.version, total, cached: false }
}

/** App 啟動時呼叫：有快取就用快取（離線也能用上次抓到的詞庫） */
export function applyCachedRemoteFixes(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return false
    const data = JSON.parse(raw) as RemoteFixes
    registerExtraFixes(data)
    return true
  } catch {
    return false
  }
}

/** 目前已套用的遠端版本號（無遠端詞庫時 null） */
export function getAppliedRemoteVersion(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return (JSON.parse(raw) as RemoteFixes).version ?? null
  } catch {
    return null
  }
}

// re-export 供既有 import 相容
export type { RawPlaceFix }
