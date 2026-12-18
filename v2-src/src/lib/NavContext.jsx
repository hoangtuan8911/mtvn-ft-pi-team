// Điều hướng giữa các tab, kèm "focus" (mở sẵn một job / cuộc trò chuyện).
import { createContext, useContext } from 'react'
export const NavCtx = createContext({ tab: 'dashboard', go: () => {}, focus: null })
export const useNav = () => useContext(NavCtx)
