import { create } from 'zustand';

type UiState = {
  isSidebarCollapsed: boolean;
  isMobileDrawerOpen: boolean;
  
  // Actions
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  
  toggleMobileDrawer: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  
  // Navigation event resets
  closeAllDrawers: () => void;
  resetSessionState: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  isSidebarCollapsed: false,
  isMobileDrawerOpen: false,

  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),

  toggleMobileDrawer: () => set((state) => ({ isMobileDrawerOpen: !state.isMobileDrawerOpen })),
  setMobileDrawerOpen: (open) => set({ isMobileDrawerOpen: open }),

  closeAllDrawers: () => set({ 
    isMobileDrawerOpen: false, 
  }),
  
  resetSessionState: () => set({ 
    isSidebarCollapsed: false,
    isMobileDrawerOpen: false, 
  }),
}));
