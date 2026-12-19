import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANGUAGES, translate } from '../i18n/translations.js'

const AppContext = createContext(null)

function load(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

export function AppProvider({ children }) {
  const [lang, setLang] = useState(() => load('agri.lang', 'hi'))
  const [user, setUser] = useState(() => load('agri.user', null))
  const [selectedFarmId, setSelectedFarmId] = useState(() => load('agri.farm', null))

  useEffect(() => { localStorage.setItem('agri.lang', JSON.stringify(lang)) ; document.documentElement.lang = lang === 'raj' ? 'hi' : lang }, [lang])
  useEffect(() => { localStorage.setItem('agri.user', JSON.stringify(user)) }, [user])
  useEffect(() => { localStorage.setItem('agri.farm', JSON.stringify(selectedFarmId)) }, [selectedFarmId])

  const t = useCallback((key) => translate(lang, key), [lang])
  const speechLang = LANGUAGES.find((l) => l.code === lang)?.speech ?? 'hi-IN'

  // Demo auth. Replace with Amazon Cognito (amazon-cognito-identity-js / Amplify Auth) — see blueprint §13.
  const login = (profile) => setUser({ name: 'Ramesh Kumar', district: 'Chittorgarh', state: 'Rajasthan', ...profile })
  const logout = () => setUser(null)

  const value = useMemo(
    () => ({ lang, setLang, t, speechLang, user, setUser, login, logout, selectedFarmId, setSelectedFarmId }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, t, speechLang, user, selectedFarmId],
  )
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => useContext(AppContext)
