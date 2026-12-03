import React from 'react';
import {
  X,
  Bell,
  Clock,
  AlertTriangle,
  CheckCircle,
  Package,
  Calendar,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { AlertNotification, Shoot, PackingItem, AppSettings } from '../../types';
import { formatShootTime, formatShootDate } from '../../utils/dateUtils';
import { FluidBottomSheet } from '../ui/FluidBottomSheet';

interface AlertsBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AlertNotification[];
  shoots: Shoot[];
  packing: PackingItem[];
  settings?: AppSettings;
  onDismissAlert: (alertId: string) => void;
  onOpenShoot: (shootId: string) => void;
  onClearAll?: () => void;
}

export const AlertsBottomSheet: React.FC<AlertsBottomSheetProps> = ({
  isOpen,
  onClose,
  alerts,
  shoots,
  packing,
  settings,
  onDismissAlert,
  onOpenShoot,
  onClearAll,
}) => {
  // Derive reminders for upcoming shoots
  const now = new Date();
  const upcomingShoots = shoots
    .filter((s) => new Date(s.dateTime).getTime() >= now.getTime())
    .sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
    .slice(0, 3);

  const header = (
    <div className="flex items-center justify-between px-6 pt-2 pb-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] text-[#FF2D20] flex items-center justify-center">
          <Bell className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-base font-normal text-black dark:text-white font-sans tracking-tight">
            Alerts & Reminders
          </h2>
          <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93]">
            Day-of-shoot triggers & packing warnings
          </p>
        </div>
      </div>

      <button
        type="button"
        aria-label="Close alerts"
        onClick={onClose}
        className="min-w-[44px] min-h-[44px] rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center text-[#5E5E63] dark:text-[#8E8E93] hover:text-black dark:hover:text-white cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <FluidBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      backdropId="alerts-bottom-sheet-backdrop"
      sheetId="alerts-bottom-sheet"
      ariaLabel="Alerts & Reminders"
      className="max-h-[85vh]"
      header={header}
    >
      <div className="flex-1 overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] scrollbar-none">
        {/* Active Notifications */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center justify-between">
            <span className="pulsar-section-label">
              Active Alerts ({alerts.length})
            </span>
            {alerts.length > 0 && onClearAll && (
              <button
                type="button"
                onClick={onClearAll}
                className="pulsar-bracket-btn min-h-[44px] inline-flex items-center"
              >
                CLEAR ALL
              </button>
            )}
          </div>

          {alerts.length === 0 ? (
            <div className="p-4 rounded-[20px] bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08] text-center">
              <CheckCircle className="w-6 h-6 text-[#30D158] mx-auto mb-1.5" />
              <p className="text-xs font-medium text-black dark:text-white">
                All clear — no active alarms
              </p>
              <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93] mt-0.5">
                Automations will trigger before scheduled shoots
              </p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                onClick={() => {
                  if (alert.shootId) {
                    onOpenShoot(alert.shootId);
                    onClose();
                  }
                }}
                className="p-3.5 rounded-[18px] bg-white dark:bg-[#1E1E1E] border border-[#FF2D20]/40 shadow-xs flex items-start justify-between gap-2 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#FF2D20] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="pulsar-badge-status text-[10px] py-0.5 px-2">
                        {alert.priority === 'critical' ? 'CRITICAL' : 'ALERT'}
                      </span>
                      <h4 className="text-xs font-medium text-black dark:text-white truncate">
                        {alert.title}
                      </h4>
                    </div>
                    <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93] mt-1 leading-snug">
                      {alert.message}
                    </p>
                    <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] font-mono mt-1 block">
                      Shoot: {alert.shootTitle}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissAlert(alert.id);
                  }}
                  aria-label="Dismiss alert"
                  className="min-w-[44px] min-h-[44px] -mr-2 -mt-1.5 rounded-full flex items-center justify-center text-[#5E5E63] dark:text-[#8E8E93] hover:text-[#FF2D20] shrink-0 cursor-pointer"
                  title="Dismiss alert"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Scheduled Reminders & Checklists */}
        <div>
          <span className="pulsar-section-label block mb-2.5">
            Upcoming Shoot Automations
          </span>

          <div className="rounded-[20px] bg-white dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08] shadow-xs divide-y divide-black/[0.08] dark:divide-white/[0.08] overflow-hidden">
            {upcomingShoots.map((shoot) => {
              const shootItems = packing.filter((p) => p.shootId === shoot.id);
              const packed = shootItems.filter((p) => p.status === 'Packed').length;
              const missing = shootItems.filter((p) => p.status === 'Missing').length;

              return (
                <div
                  key={shoot.id}
                  onClick={() => {
                    onOpenShoot(shoot.id);
                    onClose();
                  }}
                  className="p-3.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#5E5E63] dark:text-[#8E8E93]" />
                      <span className="text-xs font-medium text-black dark:text-white truncate">
                        {shoot.title}
                      </span>
                    </div>
                    <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93] font-mono mt-0.5">
                      {formatShootDate(shoot.dateTime, settings?.dateFormat)} at{' '}
                      {formatShootTime(shoot.dateTime, settings?.timeFormat)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] font-mono flex items-center gap-1">
                        <Package className="w-3 h-3 text-[#5E5E63] dark:text-[#8E8E93]" />
                        {shootItems.length === 0 ? 'No gear listed' : `${packed}/${shootItems.length} packed`}
                      </span>
                      {missing > 0 && (
                        <span className="pulsar-badge-status text-[10px] py-0.5 px-1.5">
                          {missing} MISSING
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-[#5E5E63] dark:text-[#8E8E93]">
                    <span className="pulsar-bracket-btn">REVIEW</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 p-3 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] text-xs text-[#5E5E63] dark:text-[#8E8E93] flex items-center gap-2 px-4">
            <Clock className="w-3.5 h-3.5 text-[#5E5E63] dark:text-[#8E8E93] shrink-0" />
            <span className="font-mono">
              Morning alert: <strong className="text-black dark:text-white">{settings?.morningAlertTime || '06:00'}</strong> ({settings?.enableMorningAlerts ? 'ACTIVE' : 'DISABLED'})
            </span>
          </div>
        </div>
      </div>
    </FluidBottomSheet>
  );
};
