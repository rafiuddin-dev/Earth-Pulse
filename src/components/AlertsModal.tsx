import React from 'react';
import {Bell, BellOff, Download, RefreshCw, Send, Smartphone, X} from 'lucide-react';
import type {AlertPrefs} from '../hooks/useArticleAlerts';

interface AlertsModalProps {
  open: boolean;
  onClose: () => void;
  permission: NotificationPermission | 'unsupported';
  prefs: AlertPrefs;
  pushRegistered: boolean;
  statusMessage: string;
  availableTopics: string[];
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
  onEnableAlerts: () => Promise<boolean>;
  onDisableAlerts: () => Promise<void>;
  onUpdateTopics: (topics: string[]) => Promise<void>;
  onSendTestAlert: () => Promise<void>;
  onCheckFeedNow: () => void;
}

export const AlertsModal: React.FC<AlertsModalProps> = ({
  open,
  onClose,
  permission,
  prefs,
  pushRegistered,
  statusMessage,
  availableTopics,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
  onEnableAlerts,
  onDisableAlerts,
  onUpdateTopics,
  onSendTestAlert,
  onCheckFeedNow,
}) => {
  if (!open) return null;

  const topicChoices = Array.from(
    new Set(['All', ...availableTopics.slice(0, 7)]),
  );

  const toggleTopic = (topic: string) => {
    if (topic === 'All') {
      void onUpdateTopics(['All']);
      return;
    }
    const withoutAll = prefs.topics.filter((t) => t !== 'All');
    const exists = withoutAll.includes(topic);
    const next = exists ? withoutAll.filter((t) => t !== topic) : [...withoutAll, topic];
    void onUpdateTopics(next.length === 0 ? ['All'] : next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#132219]/60 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alerts-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92dvh] bg-[#F7F6F2] rounded-t-3xl sm:rounded-3xl border border-[#D4D0C5] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-[#E4E1D8] flex items-center justify-between gap-4">
          <h2 id="alerts-modal-title" className="font-serif text-xl font-semibold text-[#132219]">
            Phone Install &amp; Article Alerts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications and install settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D4D0C5] text-[#132219] hover:bg-[#F0EFEA]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {/* New Article Notifications Card */}
          <div className="bg-white rounded-2xl border border-[#E4E1D8] p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#132219]">
                  New Article Notifications
                </h3>
                <p className="mt-1 text-sm text-[#4B6354]">
                  Receive alerts on your device whenever a new article is published on{' '}
                  <span className="font-medium text-[#132219]">pfearth.blogspot.com</span>.
                </p>
              </div>
              <span className="text-xs font-medium text-[#1B4D3E] whitespace-nowrap shrink-0">
                {prefs.enabled && permission === 'granted'
                  ? pushRegistered
                    ? 'Push Active'
                    : 'Alerts Active'
                  : 'Paused'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {prefs.enabled && permission === 'granted' ? (
                <button
                  type="button"
                  onClick={() => void onDisableAlerts()}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <BellOff className="w-4 h-4" />
                  Pause Alerts
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void onEnableAlerts()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Bell className="w-4 h-4" />
                  Enable Article Alerts
                </button>
              )}

              <button
                type="button"
                onClick={() => void onSendTestAlert()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4 text-[#1B4D3E]" />
                Send Test Alert
              </button>

              <button
                type="button"
                onClick={onCheckFeedNow}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-medium text-[#132219] hover:bg-[#F0EFEA] flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4 text-[#1B4D3E]" />
                Check Feed Now
              </button>
            </div>

            {statusMessage && (
              <p className="text-xs text-[#1B4D3E] bg-[#E3F1E8]/60 rounded-xl px-3.5 py-2.5">
                {statusMessage}
              </p>
            )}

            <div className="pt-3 border-t border-[#ECEAE2]">
              <p className="text-xs font-medium text-[#5D7366] mb-2.5">
                Topics to notify me about:
              </p>
              <div className="flex flex-wrap gap-2">
                {topicChoices.map((topic) => {
                  const selected = prefs.topics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-[#132219] text-white'
                          : 'bg-[#F7F6F2] border border-[#D4D0C5] text-[#3B5244] hover:text-[#132219]'
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Install on Phone (PWA) Card */}
          <div className="bg-white rounded-2xl border border-[#E4E1D8] p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-[#1B4D3E]" />
              <h3 className="font-serif text-lg font-semibold text-[#132219]">
                Install Earth Pulse on Your Phone
              </h3>
            </div>

            {isInstalled ? (
              <p className="text-sm text-[#1B4D3E] font-medium">
                Earth Pulse is running as an installed app on this device with offline article caching.
              </p>
            ) : isInstallable ? (
              <div className="space-y-3">
                <p className="text-sm text-[#4B6354]">
                  Install Earth Pulse directly onto your home screen for offline reading and native push notifications.
                </p>
                <button
                  type="button"
                  onClick={() => void onInstallApp()}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-medium hover:bg-[#143B2F] flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Install Earth Pulse App
                </button>
              </div>
            ) : isIOS ? (
              <ol className="text-sm text-[#4B6354] space-y-1.5 list-decimal list-inside">
                <li>Open Earth Pulse in Safari on your iPhone or iPad.</li>
                <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Launch from your home screen and enable Article Alerts above.</li>
              </ol>
            ) : (
              <ol className="text-sm text-[#4B6354] space-y-1.5 list-decimal list-inside">
                <li>Open this page in Chrome, Edge, or Android browser.</li>
                <li>Tap the browser menu or address-bar <strong>Install App</strong> icon.</li>
                <li>Confirm <strong>Install</strong> to add Earth Pulse to your home screen.</li>
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
