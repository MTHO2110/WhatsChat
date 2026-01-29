/**
 * Top-level tab config (aligned with Android TopLevelDestination.kt + WhatsAppPage).
 * Single source of truth for main screen tabs: key, label, icon.
 */

import type { IconComponent } from '../designsystem';
import { WhatsAppIcons } from '../designsystem';

export type TabKey = 'chats' | 'friends' | 'groups' | 'calls' | 'status';

export interface TopLevelTab {
  key: TabKey;
  label: string;
  icon?: IconComponent;
}

/** Tab indices and keys (aligned with Android WhatsAppPage: Chats 1, Status 2, Calls 3). Web adds friends, groups. */
export const TAB_KEYS: TabKey[] = ['chats', 'friends', 'groups', 'calls', 'status'];

export const TOP_LEVEL_TABS: TopLevelTab[] = [
  { key: 'chats', label: 'Chats', icon: WhatsAppIcons.Message },
  { key: 'friends', label: 'Friends', icon: WhatsAppIcons.Message },
  { key: 'groups', label: 'Groups', icon: WhatsAppIcons.Message },
  { key: 'calls', label: 'Calls', icon: WhatsAppIcons.Call },
  { key: 'status', label: 'Status', icon: WhatsAppIcons.Camera },
];
