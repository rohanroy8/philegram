export type ChatKind = "Direct chat" | "Group" | "Channel";

export const allChats = "all";
export interface Folder { id: string; name: string }
export type FileKind = "Documents" | "Photos" | "Videos" | "Audio";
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

const shortTime = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});
const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const dayLabel = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});

export const messageTime = (timestamp: number) => shortTime.format(timestamp);

export function messageDay(timestamp: number) {
  return new Date(timestamp).toDateString() === new Date().toDateString()
    ? "Today"
    : dayLabel.format(timestamp);
}

export function chatTime(timestamp: number) {
  if (!timestamp) return "";
  return messageDay(timestamp) === "Today" ? messageTime(timestamp) : shortDate.format(timestamp);
}
const emojiPattern = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0E\uFE0F\u200D]+/gu;

export function stripEmoji(text: string): string {
  const cleaned = text.replace(emojiPattern, "").replace(/\s{2,}/g, " ").trim();
  return cleaned || text.trim();
}
