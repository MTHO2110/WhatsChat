/**
 * WhatsApp icons (aligned with Android WhatsAppIcons.kt).
 * Central export for design system icons; maps to react-icons (Feather).
 *
 * Android: Icons.Rounded.ArrowBack, Icons.Default.CameraAlt, Message, Search, MoreVert, Call, VideoCall, Mic.
 * Web: Feather equivalents (FiArrowLeft, FiCamera, FiMessageCircle, FiSearch, FiMoreVertical, FiPhone, FiVideo, FiMic).
 */

import React from 'react';
import {
  FiArrowLeft,
  FiCamera,
  FiMessageCircle,
  FiSearch,
  FiMoreVertical,
  FiPhone,
  FiVideo,
  FiMic,
} from 'react-icons/fi';

export type IconComponent = React.ComponentType<{ size?: number; className?: string; title?: string }>;

/** Arrow back (Icons.Rounded.ArrowBack) */
export const ArrowBack = FiArrowLeft;

/** Camera (Icons.Default.CameraAlt) */
export const Camera = FiCamera;

/** Message (Icons.Filled.Message) */
export const Message = FiMessageCircle;

/** Search (Icons.Default.Search) */
export const Search = FiSearch;

/** More vertical / menu (Icons.Default.MoreVert) */
export const MoreVert = FiMoreVertical;

/** Call / voice (Icons.Filled.Call) */
export const Call = FiPhone;

/** Video call (Icons.Filled.VideoCall) */
export const Video = FiVideo;

/** Mic (Icons.Filled.Mic) */
export const Mic = FiMic;

/**
 * Named icon set for use in components (aligned with Android object WhatsAppIcons).
 */
export const WhatsAppIcons = {
  ArrowBack,
  Camera,
  Message,
  Search,
  MoreVert,
  Call,
  Video,
  Mic,
} as const;

export default WhatsAppIcons;
