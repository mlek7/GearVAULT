import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { LayoutDashboard, Calendar, Camera, Sun, Palette } from 'lucide-react';
import { NavigationTab } from '../types';
import { APPLE_SPRING_DEFAULT } from '../utils/fluidPhysics';
import { NativeApp } from '../services/nativeApp';

interface NavigationProps {
  currentTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  alertCount?: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentTab,
  onTabChange,
  alertCount = 0,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const navItems: {
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Today',
      icon: LayoutDashboard,
      badge: alertCount > 0 ? alertCount : undefined,
    },
    {
      id: 'calendar',
      label: 'Shoots',
      icon: Calendar,
    },
    {
      id: 'weather',
      label: 'Light',
      icon: Sun,
    },
    {
      id: 'gear_vault',
      label: 'Vault',
      icon: Camera,
    },
    {
      id: 'moodboards',
      label: 'Moodboards',
      icon: Palette,
    },
  ];

  return (
    <nav
      id="bottom-navigation-bar"
      className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none"
      role="navigation"
      aria-label="Main Navigation"
    >
      <div className="apple-glass-chrome max-w-xs sm:max-w-sm mx-auto bg-white/75 dark:bg-[#161618]/75 backdrop-blur-2xl backdrop-saturate-180 border border-white/60 dark:border-white/[0.14] rounded-full px-2.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.55)] pointer-events-auto flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              id={`nav-tab-${item.id}`}
              onPointerDown={() => {
                NativeApp.triggerHaptic('selection');
              }}
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={
                item.badge && item.badge > 0
                  ? `${item.label}, ${item.badge} active ${item.badge === 1 ? 'alert' : 'alerts'}`
                  : item.label
              }
              className="relative flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-1.5 rounded-full cursor-pointer group"
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-[18px] h-[18px] transition-colors duration-150 ${
                    isActive
                      ? 'text-black dark:text-white'
                      : 'text-[#8E8E93] group-hover:text-black dark:group-hover:text-white'
                  }`}
                />
                {item.badge && item.badge > 0 && (
                  <span
                    id={`nav-badge-${item.id}`}
                    className="absolute -top-1 -right-2 flex h-3.5 min-w-3.5 px-1 items-center justify-center rounded-full bg-[#FF2D20] text-[9px] font-mono font-bold text-white shadow-xs"
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] mt-0.5 whitespace-nowrap shrink-0 font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-black dark:text-white font-medium'
                    : 'text-[#8E8E93]'
                }`}
              >
                {item.label}
              </span>
              {/* Interruptible shared-element spring active indicator */}
              <span className="h-1.5 mt-0.5 flex items-center justify-center">
                {isActive && (
                  <motion.span
                    layoutId="nav-active-dot"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.15, ease: 'easeOut' }
                        : APPLE_SPRING_DEFAULT
                    }
                    className="w-1 h-1 rounded-full bg-[#FF2D20] block"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
