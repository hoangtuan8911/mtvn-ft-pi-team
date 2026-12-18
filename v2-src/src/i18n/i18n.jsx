// Song ngữ VI/EN. Gọi t('chuỗi tiếng Việt') — không có trong từ điển thì giữ nguyên.
import { createContext, useContext, useState, useCallback } from 'react'
import dict from './dict.json'

const LangCtx = createContext({ lang: 'vi', setLang: () => {}, t: (s) => s })

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem('v2_lang') || 'vi'
    } catch {
      return 'vi'
    }
  })
  const setLang = (l) => {
    setLangState(l)
    try {
      localStorage.setItem('v2_lang', l)
    } catch {}
  }
  const t = useCallback(
    (s, vars) => {
      let out = s
      const e = dict[s]
      if (e && e[lang]) out = e[lang]
      if (vars) Object.keys(vars).forEach((k) => (out = out.split('{' + k + '}').join(vars[k])))
      return out
    },
    [lang],
  )
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>
}

export const useLang = () => useContext(LangCtx)
export const useT = () => useContext(LangCtx).t
