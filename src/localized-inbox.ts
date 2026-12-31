import { t, uiLanguage } from "./i18n";
import { allChats, archiveChats, chatTime as formatChatTime, messageTime as formatMessageTime,
  messageDay as formatMessageDay, fileSize as formatFileSize } from "./inbox";
import type { ChatKind, FileKind, Folder } from "./inbox";
import type { FileSizeUnit } from "./interface-preferences";
import type { TextKey } from "./locales/en";
import type { Workspace } from "./workspaces";

const workspaces: Record<Workspace, TextKey> = { Chat: "chat", Personal: "personal" };
const chatKinds: Record<ChatKind, TextKey> = { "Direct chat": "directChat", Group: "group", Channel: "channel" };
const fileKinds: Record<FileKind, TextKey> = { Documents: "documents", Photos: "photos", Videos: "videos", Audio: "audio" };

export const workspaceLabel = (workspace: Workspace) => t(workspaces[workspace]);
export const chatKindLabel = (kind: ChatKind) => t(chatKinds[kind]);
export const fileKindLabel = (kind: FileKind) => t(fileKinds[kind]);

export function folderLabel(folder: Folder) {
  if (folder.id === allChats) return t("allChats");
  if (folder.id === archiveChats) return t("archive");
  return folder.name;
}

export const messageTime = (timestamp: number) => formatMessageTime(timestamp, uiLanguage().formatLocale());
export const messageDay = (timestamp: number) => formatMessageDay(timestamp, uiLanguage().formatLocale(), t("today"));
export const chatTime = (timestamp: number) => formatChatTime(timestamp, uiLanguage().formatLocale());

export function fileSize(size: number, unit: FileSizeUnit, knownZero = false) {
  if (!Number.isFinite(size) || size < 0 || (!size && !knownZero)) return t("sizeUnavailable");
  return formatFileSize(size, unit, knownZero, uiLanguage().formatLocale());
}
