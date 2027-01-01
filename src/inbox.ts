import type { FileSizeUnit } from "./interface-preferences";

export type ChatKind = "Direct chat" | "Group" | "Channel";

export const allChats = "all";
export const archiveChats = "archive";
export interface Folder { id: string; name: string }
export type FolderPosition = "left" | "top";
export type FolderLabelMode = "always" | "active" | "icons";
export type FolderBadgeMode = "off" | "unread" | "unmuted" | "total";
export interface FolderAppearance {
  position: FolderPosition;
  labels: FolderLabelMode;
  badgeMode: FolderBadgeMode;
  archiveAsFolder: boolean;
}
export interface FolderUnreadCounts {
  total: number;
  unread: number;
  unreadUnmuted: number;
  markedUnread: number;
  markedUnreadUnmuted: number;
}
export interface TelegramFolderFlags {
  excludeMuted: boolean;
  excludeRead: boolean;
  excludeArchived: boolean;
  includeContacts: boolean;
  includeNonContacts: boolean;
  includeBots: boolean;
  includeGroups: boolean;
  includeChannels: boolean;
}
export interface TelegramFolderDetails {
  id: string;
  name: string;
  colorId?: number;
  iconName?: string;
  isShareable?: boolean;
  flags: TelegramFolderFlags;
  includedCount: number;
  excludedCount: number;
  pinnedCount: number;
}
export interface RecommendedTelegramFolder {
  key: string;
  name: string;
  description: string;
  isPersonalName: boolean;
  flags: TelegramFolderFlags;
}
export type FileKind = "Documents" | "Photos" | "Videos" | "Audio";

export function fileSize(size: number, unit: FileSizeUnit, knownZero = false, locale?: string): string {
  if (!Number.isFinite(size) || size < 0 || (!size && !knownZero)) return "Size unavailable";
  const [base, units] = unit === "binary"
    ? [1024, ["B", "KiB", "MiB", "GiB", "TiB"]] as const
    : [1000, ["B", "kB", "MB", "GB", "TB"]] as const;
  let power = 0;
  let value = size;
  while (value >= base && power < units.length - 1) {
    value /= base;
    power += 1;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)} ${units[power]}`;
}

export interface PreviewImage {
  id: number;
  width: number;
  height: number;
  placeholder?: string;
}
export interface LinkPreview {
  url: string;
  site: string;
  title?: string;
  description?: string;
  image?: PreviewImage;
}
export interface Attachment {
  id: number;
  kind: FileKind;
  name: string;
  size: number;
  mime: string;
  isImage: boolean;
  image?: PreviewImage;
  animation?: "gif" | "video";
}
export interface MessageLink { offset: number; length: number; url: string }

export interface AvatarPhoto {
  avatar?: string;
  avatarId?: number;
}

export interface Chat extends AvatarPhoto {
  id: string;
  title: string;
  kind: ChatKind;
  preview: string;
  timestamp: number;
  unread: number;
  markedUnread?: boolean;
  writable: boolean;
}

export interface Message {
  id: string;
  text: string;
  timestamp: number;
  outgoing: boolean;
  sender?: string;
  attachment?: Attachment;
  links?: MessageLink[];
  linkPreview?: LinkPreview;
  protected?: boolean;
  delivery?: "Sending" | "Failed";
}

function sameDay(timestamp: number) {
  return new Date(timestamp).toDateString() === new Date().toDateString();
}

export function messageTime(timestamp: number, locale?: string) {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(timestamp);
}

export function messageDay(timestamp: number, locale?: string, today = "Today") {
  if (sameDay(timestamp)) return today;
  return new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }).format(timestamp);
}

export function chatTime(timestamp: number, locale?: string) {
  if (!timestamp) return "";
  if (sameDay(timestamp)) return messageTime(timestamp, locale);
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(timestamp);
}

const emojiPattern = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0E\uFE0F\u200D]+/gu;

export function stripEmoji(text: string): string {
  const cleaned = text.replace(emojiPattern, "").replace(/\s{2,}/g, " ").trim();
  return cleaned || text.trim();
}
