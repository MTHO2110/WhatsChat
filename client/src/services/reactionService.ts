/**
 * Reaction types and utilities for message reactions.
 * Mirrors server-side reaction handling (message.reactions Map by type).
 */

export type ReactionType =
  | 'like'
  | 'love'
  | 'laugh'
  | 'wow'
  | 'sad'
  | 'angry';

export interface Reaction {
  userId: string;
  displayName?: string;
  timestamp: string;
}

export const REACTION_EMOJI: Record<ReactionType, string> = {
  like: '👍',
  love: '❤️',
  laugh: '😂',
  wow: '😮',
  sad: '😢',
  angry: '😠',
};

export const REACTION_TYPES: ReactionType[] = [
  'like',
  'love',
  'laugh',
  'wow',
  'sad',
  'angry',
];
