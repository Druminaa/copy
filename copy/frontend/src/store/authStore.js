import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      refreshToken: null,
      user: null,
      role: null,

      setAuth: (data) => set({
        token: data.access_token,
        refreshToken: data.refresh_token,
        role: data.role,
        user: {
          id: data.user_id,
          name: data.full_name,
          role: data.role,
        },
      }),

      setToken: (token) => set({ token }),

      logout: () => {
        set({ token: null, refreshToken: null, user: null, role: null })
        localStorage.removeItem('auth-store')
      },

      isAdmin: () => get().role === 'admin',
      isCandidate: () => get().role === 'candidate',
      isAuthenticated: () => !!get().token,
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        user: state.user,
        role: state.role,
      }),
    }
  )
)
