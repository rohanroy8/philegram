import { t } from "./i18n";
import { InterfaceError } from "./interface-error";
import {
  allChats, archiveChats, stripEmoji,
  type Attachment, type AvatarPhoto, type Chat, type ChatKind, type FileKind, type Folder,
  type FolderBadgeMode, type FolderUnreadCounts, type LinkPreview, type Message, type MessageLink,
  type PreviewImage, type RecommendedTelegramFolder, type TelegramFolderDetails, type TelegramFolderFlags,
} from "./inbox";

type TdObject = { "@type": string };
type TdQuery = TdObject & Record<string, unknown>;
type TdError = TdObject & { code: number; message: string };
type TdFile = { id: number; size: number; expected_size: number; local?: { is_downloading_completed: boolean }; remote?: { uploaded_size: number } };
type TdMiniThumbnail = { data: string };
type TdPreview = { minithumbnail?: TdMiniThumbnail };
type TdChatPhoto = TdPreview & { small?: TdFile };
type TdPhoto = TdPreview & { sizes: Array<{ photo: TdFile; width: number; height: number }> };
type TdMedia = TdPreview & { file_name?: string; mime_type?: string;
  thumbnail?: { file: TdFile; width: number; height: number } };
type TdLinkPreview = {
  url: string; site_name?: string; title?: string; description?: TdText;
  type?: { photo?: TdPhoto; thumbnail?: TdPhoto; cover?: TdPhoto; video?: TdMedia; document?: TdMedia };
};
type TdEntity = { offset: number; length: number; type: TdObject & { url?: string } };
type TdText = { text: string; entities?: TdEntity[] };
type TdContent = TdObject & {
  text?: TdText;
  caption?: TdText;
  document?: TdMedia & { document: TdFile };
  photo?: TdPhoto;
  video?: TdMedia & { video: TdFile };
  animation?: TdMedia & { animation: TdFile };
  link_preview?: TdLinkPreview;
  is_secret?: boolean;
  has_spoiler?: boolean;
  audio?: TdMedia & { audio: TdFile };
};
type TdList = TdObject & { chat_folder_id?: number };
type TdFolder = {
  id: number;
  name: { text: TdText; animate_custom_emoji?: boolean };
  icon?: { name: string };
  color_id?: number;
  is_shareable?: boolean;
  has_my_invite_links?: boolean;
};
type TdChatFolder = {
  "@type": "chatFolder";
  name: { "@type": "chatFolderName"; text: TdText; animate_custom_emoji?: boolean };
  icon?: { "@type": "chatFolderIcon"; name: string };
  color_id?: number;
  is_shareable?: boolean;
  pinned_chat_ids: number[];
  included_chat_ids: number[];
  excluded_chat_ids: number[];
  exclude_muted: boolean;
  exclude_read: boolean;
  exclude_archived: boolean;
  include_contacts: boolean;
  include_non_contacts: boolean;
  include_bots: boolean;
  include_groups: boolean;
  include_channels: boolean;
};
type TdSupergroup = TdObject & {
  id: number;
  status: TdObject & { rights?: { can_post_messages?: boolean } };
  usernames?: { active_usernames?: string[] };
};
type TdSender = TdObject & { user_id?: number; chat_id?: number };
type TdMessage = TdObject & {
  id: number;
  chat_id: number;
  content: TdContent;
  date: number;
  is_outgoing: boolean;
  sender_id?: TdSender;
  can_be_saved?: boolean;
  sending_state?: (TdObject & { error?: TdError }) | null;
};
type TdPosition = { list: TdList; order: string; is_pinned?: boolean };
type TdChatNotifications = TdObject & { mute_for: number; use_default_mute_for: boolean };
type TdChat = TdObject & {
  id: number;
  title: string;
  photo?: TdChatPhoto | null;
  type: TdObject & { is_channel?: boolean; supergroup_id?: number };
  has_protected_content?: boolean;
  last_message?: TdMessage | null;
  permissions?: { can_send_basic_messages: boolean };
  positions: TdPosition[];
  unread_count: number;
  is_marked_as_unread?: boolean;
  notification_settings?: TdChatNotifications;
  can_be_deleted_only_for_self?: boolean;
  can_be_deleted_for_all_users?: boolean;
};
type TdUser = TdObject & { id: number; first_name: string; last_name: string;
  phone_number?: string; usernames?: { active_usernames?: string[]; editable_username?: string }; profile_photo?: TdChatPhoto };
export interface Account extends AvatarPhoto {
  id: string; name: string; username?: string; editableUsername?: string;
  firstName?: string; lastName?: string; phone?: string;
}
export type NotificationScope = "PrivateChats" | "GroupChats" | "ChannelChats";
export type PrivacySettingKey =
  | "ShowPhoneNumber"
  | "AllowFindingByPhoneNumber"
  | "ShowStatus"
  | "ShowProfilePhoto"
  | "ShowBio"
  | "ShowLinkInForwardedMessages"
  | "AllowCalls"
  | "AllowChatInvites";
export type PrivacyAudience = "Everybody" | "My contacts" | "Nobody" | "Custom";
export interface NotificationDetail {
  enabled: boolean;
  showPreview: boolean;
  pinnedMessages: boolean;
  mentions: boolean;
}
export interface PrivacyState {
  twoStep: boolean;
  rules: Record<PrivacySettingKey, PrivacyAudience>;
  autoDeleteSeconds: number;
  accountTtlDays: number;
}
export interface ArchiveSettings {
  archiveAndMuteUnknown: boolean;
  keepUnmutedArchived: boolean;
  keepFoldersArchived: boolean;
}
export interface StorageUsage {
  filesSize: number;
  fileCount: number;
  databaseSize: number;
}
export interface Device {
  id: string; is_current: boolean; device_model: string; application_name: string;
  application_version: string; location: string; last_active_date: number;
}
export interface ProfileChanges {
  firstName: string; lastName: string; username: string; bio?: string; photo?: File;
}
type TdUpdate = TdObject & {
  authorization_state?: TdObject & { password_hint?: string };
  connection_state?: TdObject;
  chat?: TdChat;
  user?: TdUser;
  chat_id?: number;
  title?: string;
  photo?: TdChatPhoto | null;
  message?: TdMessage;
  last_message?: TdMessage | null;
  positions?: TdPosition[];
  position?: TdPosition;
  unread_count?: number;
  is_marked_as_unread?: boolean;
  notification_settings?: TdChatNotifications;
  has_protected_content?: boolean;
  permissions?: TdChat["permissions"];
  message_id?: number;
  old_message_id?: number;
  message_ids?: number[];
  new_content?: TdContent;
  from_cache?: boolean;
  file?: TdFile;
  error?: TdError;
  chat_folders?: TdFolder[];
  main_chat_list_position?: number;
  chat_list?: TdList;
  total_count?: number;
  unread_unmuted_count?: number;
  marked_as_unread_count?: number;
  marked_as_unread_unmuted_count?: number;
  supergroup?: TdSupergroup;
};
type TdClient = { send(query: TdQuery): Promise<TdObject> };
type TdClientConstructor = new (options: {
  instanceName: string;
  onUpdate(update: TdUpdate): void;
  logVerbosityLevel: number;
  jsLogVerbosityLevel: string;
}) => TdClient;

export type AuthStep = "starting" | "phone" | "code" | "password" | "email" |
  "email-code" | "ready" | "registration" | "premium" | "unavailable" | "closed";
export type MessageChange =
  | { chatId: string; message: Message; replaceId?: string; edit?: boolean }
  | { chatId: string; removeIds: string[] };

export interface SponsoredMessage {
  id: string;
  title: string;
  text: string;
  url: string;
  button: string;
  details: string;
}
export interface SponsoredMessages {
  messages: SponsoredMessage[];
  space: number;
}

interface Callbacks {
  auth: (step: AuthStep, hint?: string) => void;
  account: (account: Account) => void;
  folders: (folders: Folder[]) => void;
  folderCounts?: (counts: Record<string, FolderUnreadCounts>) => void;
  chats: (chats: Chat[]) => void;
  connection: (state: string) => void;
  message: (change: MessageChange) => void;
  error: (text: string) => void;
}

type SearchFilter = FileKind | "Media" | "Links";
const searchFilters: Record<SearchFilter, string> = {
  Documents: "searchMessagesFilterDocument",
  Photos: "searchMessagesFilterPhoto",
  Videos: "searchMessagesFilterVideo",
  Audio: "searchMessagesFilterAudio",
  Media: "searchMessagesFilterPhotoAndVideo",
  Links: "searchMessagesFilterUrl",
};

export function isTelegramFolderId(id: string): boolean {
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
}

function requireTelegramFolderId(id: string): number {
  if (!isTelegramFolderId(id)) {
    throw new InterfaceError("thisFolderIsManagedLocallyInPhilegramNotIn");
  }
  return Number(id);
}

export function folderListKey(list: TdList): string | undefined {
  if (list["@type"] === "chatListMain") return allChats;
  if (list["@type"] === "chatListArchive") return archiveChats;
  if (list["@type"] === "chatListFolder" && typeof list.chat_folder_id === "number" && list.chat_folder_id > 0) {
    return String(list.chat_folder_id);
  }
  return undefined;
}

export function badgeCountForMode(counts: FolderUnreadCounts | undefined, mode: FolderBadgeMode): number | undefined {
  if (!counts || mode === "off") return undefined;
  if (mode === "total") return counts.total;
  const value = mode === "unread" ? counts.unread + counts.markedUnread : counts.unreadUnmuted + counts.markedUnreadUnmuted;
  return value > 0 ? value : undefined;
}

export const defaultTelegramFolderFlags: TelegramFolderFlags = {
  excludeMuted: false,
  excludeRead: false,
  excludeArchived: true,
  includeContacts: true,
  includeNonContacts: true,
  includeBots: true,
  includeGroups: true,
  includeChannels: true,
};

function readFolderFlags(folder: TdChatFolder): TelegramFolderFlags {
  return {
    excludeMuted: Boolean(folder.exclude_muted),
    excludeRead: Boolean(folder.exclude_read),
    excludeArchived: Boolean(folder.exclude_archived),
    includeContacts: Boolean(folder.include_contacts),
    includeNonContacts: Boolean(folder.include_non_contacts),
    includeBots: Boolean(folder.include_bots),
    includeGroups: Boolean(folder.include_groups),
    includeChannels: Boolean(folder.include_channels),
  };
}

export function buildTelegramFolderPayload(
  existing: TdChatFolder | undefined,
  patch: { name?: string; flags?: Partial<TelegramFolderFlags> },
): TdChatFolder {
  const base: TdChatFolder = existing
    ? {
        ...existing,
        "@type": "chatFolder",
        name: { ...existing.name, "@type": "chatFolderName", text: { ...existing.name.text } },
        icon: existing.icon ? { ...existing.icon, "@type": "chatFolderIcon" } : undefined,
        pinned_chat_ids: [...(existing.pinned_chat_ids ?? [])],
        included_chat_ids: [...(existing.included_chat_ids ?? [])],
        excluded_chat_ids: [...(existing.excluded_chat_ids ?? [])],
      }
    : {
        "@type": "chatFolder",
        name: { "@type": "chatFolderName", text: formattedText(""), animate_custom_emoji: false },
        pinned_chat_ids: [],
        included_chat_ids: [],
        excluded_chat_ids: [],
        exclude_muted: defaultTelegramFolderFlags.excludeMuted,
        exclude_read: defaultTelegramFolderFlags.excludeRead,
        exclude_archived: defaultTelegramFolderFlags.excludeArchived,
        include_contacts: defaultTelegramFolderFlags.includeContacts,
        include_non_contacts: defaultTelegramFolderFlags.includeNonContacts,
        include_bots: defaultTelegramFolderFlags.includeBots,
        include_groups: defaultTelegramFolderFlags.includeGroups,
        include_channels: defaultTelegramFolderFlags.includeChannels,
      };
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim();
    if (!trimmed) throw new InterfaceError("enterAFolderName");
    const currentText = base.name.text.text;
    if (trimmed !== currentText) {
      base.name = {
        ...base.name,
        "@type": "chatFolderName",
        text: formattedText(trimmed),
      };
    }
  }
  if (patch.flags) {
    const f = patch.flags;
    if (f.excludeMuted !== undefined) base.exclude_muted = f.excludeMuted;
    if (f.excludeRead !== undefined) base.exclude_read = f.excludeRead;
    if (f.excludeArchived !== undefined) base.exclude_archived = f.excludeArchived;
    if (f.includeContacts !== undefined) base.include_contacts = f.includeContacts;
    if (f.includeNonContacts !== undefined) base.include_non_contacts = f.includeNonContacts;
    if (f.includeBots !== undefined) base.include_bots = f.includeBots;
    if (f.includeGroups !== undefined) base.include_groups = f.includeGroups;
    if (f.includeChannels !== undefined) base.include_channels = f.includeChannels;
  }
  return base;
}

export function buildDeleteTelegramFolderQuery(id: string) {
  return {
    "@type": "deleteChatFolder",
    chat_folder_id: requireTelegramFolderId(id),
    leave_chat_ids: [] as number[],
  };
}

export function buildReorderTelegramFoldersQuery(ids: readonly string[], mainChatListPosition: number) {
  const numeric = ids.map(requireTelegramFolderId);
  return {
    "@type": "reorderChatFolders",
    chat_folder_ids: numeric,
    main_chat_list_position: Math.max(0, Math.min(numeric.length, Math.trunc(mainChatListPosition))),
  };
}

export function normalizeRecommendedFolders(
  items: ReadonlyArray<{ folder: TdChatFolder; description?: string }>,
): Array<{ meta: RecommendedTelegramFolder; raw: TdChatFolder }> {
  return items.map((item, index) => {
    const name = stripEmoji(item.folder.name?.text?.text ?? "").trim() || "Folder";
    return {
      meta: {
        key: `rec-${index}-${name.toLowerCase()}`,
        name,
        description: item.description ?? "",
        isPersonalName: name.toLocaleLowerCase() === "personal",
        flags: readFolderFlags(item.folder),
      },
      raw: item.folder,
    };
  });
}

function chatList(folder: string): TdList {
  if (folder === allChats) return { "@type": "chatListMain" };
  if (folder === archiveChats) return { "@type": "chatListArchive" };
  return { "@type": "chatListFolder", chat_folder_id: Number(folder) };
}

function formattedText(text: string, links: MessageLink[] = []) {
  return { "@type": "formattedText", text, entities: links.map(({ offset, length, url }) => ({
    "@type": "textEntity", offset, length, type: { "@type": "textEntityTypeTextUrl", url },
  })) };
}

function inputText(text: string, links: MessageLink[] = [], previews = false) {
  return { "@type": "inputMessageText", text: formattedText(text, links),
    link_preview_options: { "@type": "linkPreviewOptions", is_disabled: !previews } };
}

function imagePreview(thumbnail?: TdMiniThumbnail) {
  const data = thumbnail?.data;
  if (data && /^[A-Za-z0-9+/]+={0,2}$/.test(data)) return `data:image/jpeg;base64,${data}`;
}

function avatarPhoto(photo?: TdChatPhoto | null): AvatarPhoto {
  return { avatarId: photo?.small?.id, avatar: imagePreview(photo?.minithumbnail) };
}

function previewImage(photo?: TdPhoto, media?: TdMedia): PreviewImage | undefined {
  const sizes = photo?.sizes?.filter((size) => size.photo.id && size.width && size.height)
    .sort((a, b) => a.width - b.width);
  const size = sizes?.find((item) => item.width >= 600) ?? sizes?.at(-1);
  const thumbnail = media?.thumbnail;
  const placeholder = imagePreview(photo?.minithumbnail ?? media?.minithumbnail);
  if (size) return { id: size.photo.id, width: size.width, height: size.height, placeholder };
  if (thumbnail) return { id: thumbnail.file.id, width: thumbnail.width, height: thumbnail.height, placeholder };
}

function webUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch { return; }
}

function linkCard(preview?: TdLinkPreview): LinkPreview | undefined {
  if (!preview) return;
  const url = webUrl(preview.url);
  if (!url) return;
  const media = preview.type;
  return { url: url.href, site: preview.site_name || url.hostname, title: preview.title,
    description: preview.description?.text,
    image: previewImage(media?.photo ?? media?.cover ?? media?.thumbnail, media?.video ?? media?.document) };
}

function fileInfo(content: TdContent, id: string): Attachment | undefined {
  const photo = content.photo?.sizes.reduce<{ photo: TdFile; width: number; height: number } | undefined>(
    (largest, size) => !largest || size.width * size.height > largest.width * largest.height ? size : largest, undefined);
  const item = photo ? undefined : content.document ?? content.video ?? content.animation ?? content.audio;
  const file = photo?.photo ?? content.document?.document ?? content.video?.video ?? content.animation?.animation ?? content.audio?.audio;
  if (!file) return;
  const kind = photo ? "Photos" : content.document || content.animation ? "Documents" : content.video ? "Videos" : "Audio";
  const hidden = content.is_secret || content.has_spoiler;
  const gif = item?.mime_type === "image/gif" || /\.gif$/i.test(item?.file_name ?? "");
  const animation = hidden ? undefined : gif ? "gif" : content.animation ? "video" : undefined;
  let image = hidden ? undefined : previewImage(content.photo, item);
  const imageDocument = content.document && (/^image\/(jpeg|png|webp|gif|avif)$/i.test(item?.mime_type ?? "") ||
    /\.(jpe?g|png|webp|gif|avif)$/i.test(item?.file_name ?? ""));
  if (!hidden && !image && imageDocument && !animation && file.size > 0 && file.size <= 3 * 1024 * 1024) {
    image = { id: file.id, width: 4, height: 3 };
  }
  return { id: file.id, kind, name: item?.file_name || (photo ? `Photo-${id}.jpg` : `${kind.slice(0, -1)}-${id}`),
    size: file.size || file.expected_size, mime: item?.mime_type || (photo ? "image/jpeg" : ""),
    image, animation, isImage: !hidden && Boolean(photo || imageDocument) };
}

const mediaLabels: Record<string, string> = {
  messagePhoto: "Photo", messageVideo: "Video", messageAnimation: "GIF", messageAudio: "Audio",
  messageVoiceNote: "Voice message", messageVideoNote: "Video message", messageSticker: "Sticker",
  messageDocument: "File", messageLocation: "Location", messageContact: "Contact",
  messagePoll: "Poll", messageCall: "Call", messagePinMessage: "Pinned message",
};

export function errorText(error: unknown): string {
  if (error instanceof InterfaceError) return t(error.key);
  if (typeof error === "object" && error && "message" in error && typeof error.message === "string") {
    if (error.message === "PHONE_NUMBER_INVALID") return t("enterYourPhoneNumberWithItsCountryCode");
    if (error.message === "PHONE_CODE_INVALID") return t("theCodeIsIncorrect");
    if (error.message === "PASSWORD_HASH_INVALID") return t("thePasswordIsIncorrect");
    if (error.message === "PHONE_CODE_EXPIRED") return t("theCodeExpiredChooseChangePhoneNumberAndEnter");
    if (error.message === "API_ID_INVALID") return t("telegramRejectedTheConfiguredApiIdOrHash");
    if (/^FLOOD_WAIT|^Too Many Requests/i.test(error.message)) return t("telegramIsLimitingRequestsWaitBeforeTryingAgain");
  }
  return t("telegramDidNotCompleteTheRequest");
}

function describeContent(content: TdContent): string {
  if (content["@type"] === "messageText") return content.text?.text ?? "";
  const label = mediaLabels[content["@type"]] ?? "Unsupported message";
  return content.caption?.text ? `${label} · ${content.caption.text}` : label;
}

function displayName(user?: TdUser): string {
  return user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "";
}

async function preparePhoto(file: File, optimize: boolean) {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new InterfaceError("thisImageCouldNotBeOpenedTrySendingIt"); }
  try {
    const original = { data: file, width: bitmap.width, height: bitmap.height };
    if (!optimize || file.type !== "image/jpeg" || file.size < 1024 * 1024) return original;
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return original;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!data || data.size >= file.size) return original;
    return { data, width: canvas.width, height: canvas.height };
  } finally {
    bitmap.close();
  }
}

function kindOf(chat: TdChat): ChatKind {
  if (chat.type.is_channel) return "Channel";
  if (chat.type["@type"] === "chatTypeSupergroup" || chat.type["@type"] === "chatTypeBasicGroup") return "Group";
  return "Direct chat";
}

function sameList(left: TdList, right: TdList) {
  return left["@type"] === right["@type"] && left.chat_folder_id === right.chat_folder_id;
}

function orderIn(chat: TdChat, list: TdList) {
  return BigInt(chat.positions.find((position) => sameList(position.list, list))?.order ?? "0");
}

const authNames: Record<string, AuthStep> = {
  authorizationStateWaitPhoneNumber: "phone",
  authorizationStateWaitCode: "code",
  authorizationStateWaitPassword: "password",
  authorizationStateWaitEmailAddress: "email",
  authorizationStateWaitEmailCode: "email-code",
  authorizationStateWaitRegistration: "registration",
  authorizationStateWaitPremiumPurchase: "premium",
};

const connectionNames: Record<string, string> = {
  connectionStateWaitingForNetwork: "Offline",
  connectionStateConnectingToProxy: "Connecting",
  connectionStateConnecting: "Connecting",
  connectionStateUpdating: "Syncing",
  connectionStateReady: "Connected",
};

export function loadTdWeb(): Promise<TdClientConstructor> {
  const host = window as Window & { PhilegramTDWeb?: TdClientConstructor | { default?: TdClientConstructor } };
  const constructor = () => {
    const exported = host.PhilegramTDWeb;
    return typeof exported === "function" ? exported : exported?.default;
  };
  const existing = constructor();
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${import.meta.env.BASE_URL}tdweb/tdweb.js`;
    script.onload = () => {
      const client = constructor();
      if (client) resolve(client);
      else reject(new InterfaceError("theTelegramRuntimeTdwebBundleIsInvalidPleaseRedeploy"));
      script.remove();
    };
    script.onerror = () => {
      script.remove();
      reject(new InterfaceError("unableToLoadTheTelegramRuntimeTdwebPleaseRefresh"));
    };
    document.head.append(script);
  });
}

export class Telegram {
  private readonly client: TdClient;
  private readonly chatCache = new Map<number, TdChat>();
  private readonly users = new Map<number, TdUser>();
  private readonly complete = new Set<string>();
  private indexDiscovery?: Promise<void>;
  private readonly supergroups = new Map<number, TdSupergroup>();
  private readonly sending = new Map<string, { resolve: (message: Message) => void; reject: (error: unknown) => void }>();
  private readonly sendUpdates = new Map<string, { message: TdMessage; error?: TdError }>();
  private readonly downloads = new Map<number, Promise<Blob>>();
  private readonly uploadObservers = new Map<number, (file: TdFile) => void>();
  private readonly folderCountsMap = new Map<string, FolderUnreadCounts>();
  private readonly recommendedCache = new Map<string, TdChatFolder>();
  private mainChatListPosition = 0;
  private folder = allChats;
  private chatEmitTimer: ReturnType<typeof setTimeout> | undefined;
  private renderedChats: Chat[] = [];
  private disposed = false;
  private signedIn = false;
  private connectionState = "Connecting";

  constructor(
    Client: TdClientConstructor,
    private readonly config: { apiId: number; apiHash: string },
    private readonly callbacks: Callbacks,
  ) {
    this.client = new Client({
      // TDWeb uses this name for the existing session database.
      instanceName: "stillline-telegram",
      logVerbosityLevel: 0,
      jsLogVerbosityLevel: "error",
      onUpdate: (update) => queueMicrotask(() => this.onUpdate(update)),
    });
  }

  private async send<T extends TdObject = TdObject>(query: TdQuery): Promise<T> {
    const response = await this.client.send(query);
    if (response["@type"] === "error") throw response as TdError;
    if (this.signedIn && this.connectionState !== "Connected") {
      this.connectionState = "Connected";
      this.callbacks.connection("Connected");
    }
    return response as T;
  }

  async authenticate(step: AuthStep, value: string) {
    switch (step) {
      case "phone":
        return this.send({ "@type": "setAuthenticationPhoneNumber", phone_number: value });
      case "code":
        return this.send({ "@type": "checkAuthenticationCode", code: value });
      case "password":
        return this.send({ "@type": "checkAuthenticationPassword", password: value });
      case "email":
        return this.send({ "@type": "setAuthenticationEmailAddress", email_address: value });
      case "email-code":
        return this.send({
          "@type": "checkAuthenticationEmailCode",
          code: { "@type": "emailAddressAuthenticationCode", code: value },
        });
    }
  }

  private ownId?: number;

  private publishAccount(user: TdUser) {
    this.callbacks.account({
      id: String(user.id), name: displayName(user) || "Telegram account",
      firstName: user.first_name, lastName: user.last_name, phone: user.phone_number,
      username: user.usernames?.active_usernames?.[0], editableUsername: user.usernames?.editable_username,
      ...avatarPhoto(user.profile_photo),
    });
  }

  async getBio() {
    const info = await this.send<TdObject & { bio?: { text: string } }>({
      "@type": "getUserFullInfo", user_id: this.ownId,
    });
    return info.bio?.text ?? "";
  }

  async saveProfile(account: Account, changes: ProfileChanges) {
    if (changes.firstName !== account.firstName || changes.lastName !== (account.lastName ?? "")) {
      await this.send({ "@type": "setName", first_name: changes.firstName, last_name: changes.lastName });
    }
    if (changes.bio !== undefined) await this.send({ "@type": "setBio", bio: changes.bio });
    if (changes.username !== (account.editableUsername ?? "")) {
      await this.send({ "@type": "setUsername", username: changes.username });
    }
    if (changes.photo) {
      await this.send({ "@type": "setProfilePhoto", is_public: false, photo: {
        "@type": "inputChatPhotoStatic",
        photo: { "@type": "inputFileBlob", data: changes.photo, name: changes.photo.name },
      } });
    }
    const user = await this.send<TdUser>({ "@type": "getMe" });
    if (!this.disposed) this.publishAccount(user);
  }

async notificationDetail(kind: NotificationScope): Promise<NotificationDetail> {
    const scope = { "@type": "notificationSettingsScope" + kind };
    const settings = await this.send<TdObject & {
      mute_for: number;
      show_preview?: boolean;
      disable_pinned_message_notifications?: boolean;
      disable_mention_notifications?: boolean;
    }>({ "@type": "getScopeNotificationSettings", scope });
    return {
      enabled: settings.mute_for === 0,
      showPreview: settings.show_preview !== false,
      pinnedMessages: !settings.disable_pinned_message_notifications,
      mentions: !settings.disable_mention_notifications,
    };
  }

  async setNotificationDetail(kind: NotificationScope, patch: Partial<NotificationDetail>): Promise<NotificationDetail> {
    const scope = { "@type": "notificationSettingsScope" + kind };
    const settings = await this.send<TdObject & {
      mute_for: number;
      show_preview?: boolean;
      disable_pinned_message_notifications?: boolean;
      disable_mention_notifications?: boolean;
    }>({ "@type": "getScopeNotificationSettings", scope });
    const next = {
      ...settings,
      ...(patch.enabled !== undefined ? { mute_for: patch.enabled ? 0 : 2147483647 } : {}),
      ...(patch.showPreview !== undefined ? { show_preview: patch.showPreview } : {}),
      ...(patch.pinnedMessages !== undefined ? { disable_pinned_message_notifications: !patch.pinnedMessages } : {}),
      ...(patch.mentions !== undefined ? { disable_mention_notifications: !patch.mentions } : {}),
    };
    await this.send({ "@type": "setScopeNotificationSettings", scope, notification_settings: next });
    return {
      enabled: next.mute_for === 0,
      showPreview: next.show_preview !== false,
      pinnedMessages: !next.disable_pinned_message_notifications,
      mentions: !next.disable_mention_notifications,
    };
  }

  async privacyState(): Promise<PrivacyState> {
    const keys: PrivacySettingKey[] = [
      "ShowPhoneNumber",
      "AllowFindingByPhoneNumber",
      "ShowStatus",
      "ShowProfilePhoto",
      "ShowBio",
      "ShowLinkInForwardedMessages",
      "AllowCalls",
      "AllowChatInvites",
    ];
    const readAudience = async (key: PrivacySettingKey): Promise<[PrivacySettingKey, PrivacyAudience]> => {
      const { rules } = await this.send<TdObject & { rules: TdObject[] }>({
        "@type": "getUserPrivacySettingRules",
        setting: { "@type": "userPrivacySetting" + key },
      });
      if (!rules.length) return [key, "Nobody"];
      if (rules.length !== 1) return [key, "Custom"];
      switch (rules[0]["@type"]) {
        case "userPrivacySettingRuleAllowAll": return [key, "Everybody"];
        case "userPrivacySettingRuleAllowContacts": return [key, "My contacts"];
        case "userPrivacySettingRuleRestrictAll": return [key, "Nobody"];
        default: return [key, "Custom"];
      }
    };
    const [password, autoDelete, ttl, ...entries] = await Promise.all([
      this.send<TdObject & { has_password: boolean }>({ "@type": "getPasswordState" }),
      this.send<TdObject & { time: number }>({ "@type": "getDefaultMessageAutoDeleteTime" }).catch(() => ({ time: 0 })),
      this.send<TdObject & { days: number }>({ "@type": "getAccountTtl" }).catch(() => ({ days: 180 })),
      ...keys.map(readAudience),
    ]);
    return {
      twoStep: Boolean(password.has_password),
      rules: Object.fromEntries(entries) as Record<PrivacySettingKey, PrivacyAudience>,
      autoDeleteSeconds: Number(autoDelete.time ?? 0),
      accountTtlDays: Number(ttl.days ?? 180),
    };
  }

  async setPrivacyRule(key: PrivacySettingKey, value: Exclude<PrivacyAudience, "Custom">) {
    const ruleType =
      value === "Everybody"
        ? "userPrivacySettingRuleAllowAll"
        : value === "My contacts"
          ? "userPrivacySettingRuleAllowContacts"
          : "userPrivacySettingRuleRestrictAll";
    await this.send({
      "@type": "setUserPrivacySettingRules",
      setting: { "@type": "userPrivacySetting" + key },
      rules: { "@type": "userPrivacySettingRules", rules: [{ "@type": ruleType }] },
    });
  }

  async setDefaultAutoDelete(seconds: number) {
    await this.send({
      "@type": "setDefaultMessageAutoDeleteTime",
      message_auto_delete_time: { "@type": "messageAutoDeleteTime", time: seconds },
    });
  }

  async setAccountTtl(days: number) {
    await this.send({
      "@type": "setAccountTtl",
      ttl: { "@type": "accountTtl", days },
    });
  }

  async archiveSettings(): Promise<ArchiveSettings> {
    const result = await this.send<TdObject & {
      archive_and_mute_new_chats_from_unknown_users?: boolean;
      keep_unmuted_chats_archived?: boolean;
      keep_chats_from_folders_archived?: boolean;
    }>({ "@type": "getArchiveChatListSettings" });
    return {
      archiveAndMuteUnknown: Boolean(result.archive_and_mute_new_chats_from_unknown_users),
      keepUnmutedArchived: Boolean(result.keep_unmuted_chats_archived),
      keepFoldersArchived: Boolean(result.keep_chats_from_folders_archived),
    };
  }

  async setArchiveSettings(next: ArchiveSettings) {
    await this.send({
      "@type": "setArchiveChatListSettings",
      settings: {
        "@type": "archiveChatListSettings",
        archive_and_mute_new_chats_from_unknown_users: next.archiveAndMuteUnknown,
        keep_unmuted_chats_archived: next.keepUnmutedArchived,
        keep_chats_from_folders_archived: next.keepFoldersArchived,
      },
    });
  }

  async storageUsage(): Promise<StorageUsage> {
    const stats = await this.send<TdObject & {
      files_size?: number;
      file_count?: number;
      database_size?: number;
    }>({ "@type": "getStorageStatisticsFast" });
    return {
      filesSize: Number(stats.files_size ?? 0),
      fileCount: Number(stats.file_count ?? 0),
      databaseSize: Number(stats.database_size ?? 0),
    };
  }

  async clearStorageCache(): Promise<StorageUsage> {
    await this.send({
      "@type": "optimizeStorage",
      size: 0,
      ttl: 0,
      count: 0,
      immunity_delay: 0,
      file_types: [],
      chat_ids: [],
      exclude_chat_ids: [],
      return_deleted_file_statistics: false,
      chat_limit: 0,
    });
    return this.storageUsage();
  }

  async devices() {
    const result = await this.send<TdObject & { sessions: Device[] }>({ "@type": "getActiveSessions" });
    return result.sessions;
  }

  async terminateDevice(sessionId: string) {
    await this.send({ "@type": "terminateSession", session_id: sessionId });
  }

  async terminateOtherDevices() {
    await this.send({ "@type": "terminateAllOtherSessions" });
  }

  folderCount(id: string): FolderUnreadCounts | undefined {
    return this.folderCountsMap.get(id);
  }

  async folderDetails(id: string): Promise<TelegramFolderDetails> {
    const folderId = requireTelegramFolderId(id);
    const raw = await this.send<TdChatFolder>({ "@type": "getChatFolder", chat_folder_id: folderId });
    return {
      id,
      name: stripEmoji(raw.name?.text?.text ?? "").trim() || raw.name?.text?.text || "",
      colorId: raw.color_id,
      iconName: raw.icon?.name,
      isShareable: raw.is_shareable,
      flags: readFolderFlags(raw),
      includedCount: raw.included_chat_ids?.length ?? 0,
      excludedCount: raw.excluded_chat_ids?.length ?? 0,
      pinnedCount: raw.pinned_chat_ids?.length ?? 0,
    };
  }

  async createTelegramFolder(input: { name: string; flags?: Partial<TelegramFolderFlags> }): Promise<Folder> {
    const folder = buildTelegramFolderPayload(undefined, input);
    const info = await this.send<TdObject & TdFolder>({ "@type": "createChatFolder", folder });
    return { id: String(info.id), name: stripEmoji(info.name?.text?.text ?? "") || input.name.trim() };
  }

  async editTelegramFolder(id: string, patch: { name?: string; flags?: Partial<TelegramFolderFlags> }): Promise<Folder> {
    const folderId = requireTelegramFolderId(id);
    const existing = await this.send<TdChatFolder>({ "@type": "getChatFolder", chat_folder_id: folderId });
    const folder = buildTelegramFolderPayload(existing, patch);
    const info = await this.send<TdObject & TdFolder>({ "@type": "editChatFolder", chat_folder_id: folderId, folder });
    return { id: String(info.id), name: stripEmoji(info.name?.text?.text ?? "") || folder.name.text.text };
  }

  async deleteTelegramFolder(id: string) {
    await this.send(buildDeleteTelegramFolderQuery(id));
  }

  async reorderTelegramFolders(ids: readonly string[]) {
    await this.send(buildReorderTelegramFoldersQuery(ids, this.mainChatListPosition));
  }

  async recommendedTelegramFolders(): Promise<RecommendedTelegramFolder[]> {
    const result = await this.send<TdObject & {
      chat_folders?: Array<{ folder: TdChatFolder; description?: string }>;
    }>({ "@type": "getRecommendedChatFolders" });
    this.recommendedCache.clear();
    const normalized = normalizeRecommendedFolders(result.chat_folders ?? []);
    for (const entry of normalized) this.recommendedCache.set(entry.meta.key, entry.raw);
    return normalized.map((entry) => entry.meta);
  }

  async addRecommendedTelegramFolder(key: string): Promise<Folder> {
    const raw = this.recommendedCache.get(key);
    if (!raw) throw new InterfaceError("thisRecommendationIsNoLongerAvailableRefreshAndTry");
    const folder = buildTelegramFolderPayload(raw, {});
    const info = await this.send<TdObject & TdFolder>({ "@type": "createChatFolder", folder });
    return { id: String(info.id), name: stripEmoji(info.name?.text?.text ?? "") || raw.name.text.text };
  }

  async signOut() {
    await this.send({ "@type": "logOut" });
  }

  close() {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.chatEmitTimer);
    for (const pending of this.sending.values()) pending.reject(new InterfaceError("telegramSessionClosed"));
    this.sending.clear();
    void this.send({ "@type": "close" }).catch(() => {});
  }

  selectFolder(folder: string) {
    const changed = this.folder !== folder;
    this.folder = folder;
    clearTimeout(this.chatEmitTimer);
    this.chatEmitTimer = undefined;
    this.publishChats(changed);
  }

  hasMoreChats(folder: string) {
    return !this.complete.has(folder);
  }

  async loadChats(folder: string) {
    await this.loadChatList(folder, chatList(folder), 35);
    this.emitChats();
  }

  private async loadChatList(key: string, list: TdList, limit: number) {
    if (this.complete.has(key)) return;
    try {
      await this.send({ "@type": "loadChats", chat_list: list, limit });
    } catch (error) {
      if ((error as Partial<TdError> | null)?.code === 404) this.complete.add(key);
      else throw error;
    }
  }

  async chat(id: string): Promise<Chat> {
    const chat = await this.send<TdChat>({ "@type": "getChat", chat_id: Number(id) });
    this.chatCache.set(chat.id, chat);
    return this.formatChat(chat);
  }

  chatActions(id: string, folder?: string) {
    const chat = this.chatCache.get(Number(id));
    const archived = chat?.positions.some(({ list }) => sameList(list, chatList(archiveChats))) ?? false;
    const list = chatList(folder ?? (archived ? archiveChats : allChats));
    const position = chat?.positions.find((position) => sameList(position.list, list));
    return {
      archived, pinned: position?.is_pinned ?? false, canPin: Boolean(position),
      unread: Boolean(chat?.unread_count || chat?.is_marked_as_unread),
      muted: Boolean(chat?.notification_settings?.mute_for), canMute: Boolean(chat?.notification_settings),
      canClear: Boolean(chat?.can_be_deleted_only_for_self),
      canDelete: Boolean(chat?.can_be_deleted_for_all_users),
    };
  }

  async markChat(id: string, unread: boolean) {
    const chat = this.chatCache.get(Number(id));
    if (!unread && chat?.last_message && chat.unread_count > 0) {
      await this.send({ "@type": "viewMessages", chat_id: Number(id),
        message_ids: [chat.last_message.id], force_read: true });
    }
    await this.send({ "@type": "toggleChatIsMarkedAsUnread", chat_id: Number(id), is_marked_as_unread: unread });
  }

  async pinChat(id: string, folder: string | undefined, pinned: boolean) {
    const list = chatList(folder ?? (this.chatActions(id).archived ? archiveChats : allChats));
    await this.send({ "@type": "toggleChatIsPinned", chat_id: Number(id), chat_list: list, is_pinned: pinned });
  }

  async muteChat(id: string, muted: boolean) {
    const settings = this.chatCache.get(Number(id))?.notification_settings;
    if (!settings) throw new InterfaceError("telegramDidNotCompleteTheRequest");
    await this.send({ "@type": "setChatNotificationSettings", chat_id: Number(id),
      notification_settings: { ...settings, use_default_mute_for: false, mute_for: muted ? 2147483647 : 0 } });
  }

  async addChatToList(id: string, folder: string) {
    await this.send({ "@type": "addChatToList", chat_id: Number(id), chat_list: chatList(folder) });
  }

  async foldersForChat(id: string) {
    const { chat_lists } = await this.send<TdObject & { chat_lists: TdList[] }>({
      "@type": "getChatListsToAddChat", chat_id: Number(id),
    });
    return new Set(chat_lists.filter((list) => list["@type"] === "chatListFolder").map((list) => String(list.chat_folder_id)));
  }

  async clearHistory(id: string) {
    await this.send({ "@type": "deleteChatHistory", chat_id: Number(id), remove_from_chat_list: false, revoke: false });
  }

  async deleteChat(id: string) {
    await this.send({ "@type": "deleteChat", chat_id: Number(id) });
  }

  async searchContacts(query: string) {
    const { user_ids } = await this.send<TdObject & { user_ids: number[] }>({
      "@type": "searchContacts", query, limit: 30,
    });
    const users = await Promise.all(user_ids.filter((id) => id !== this.ownId).map(async (id) =>
      this.users.get(id) ?? this.send<TdUser>({ "@type": "getUser", user_id: id })));
    return users.map((user) => ({ id: user.id, name: displayName(user) || String(user.id) }));
  }

  async createGroup(title: string, members: readonly number[]) {
    const result = await this.send<TdObject & {
      chat_id?: number;
      id?: number;
      failed_to_add_members?: { missed_members?: unknown[] };
    }>({
      "@type": "createNewBasicGroupChat", title, user_ids: members, message_auto_delete_time: 0,
    });
    const id = result.chat_id ?? result.id;
    if (!id) throw new InterfaceError("telegramDidNotCompleteTheRequest");
    return { id: String(id), missedMembers: result.failed_to_add_members?.missed_members?.length ?? 0 };
  }

  async createChannel(title: string, description: string) {
    const chat = await this.send<TdChat>({ "@type": "createNewSupergroupChat", title, description, is_channel: true });
    this.chatCache.set(chat.id, chat);
    this.emitChats();
    return String(chat.id);
  }

  async openChat(id: string) {
    await this.send({ "@type": "openChat", chat_id: Number(id) });
  }

  async closeChat(id: string) {
    await this.send({ "@type": "closeChat", chat_id: Number(id) });
  }

  async history(id: string, before?: string, onlyLocal = false): Promise<Message[]> {
    const { messages } = await this.send<TdObject & { messages: TdMessage[] }>({
      "@type": "getChatHistory", chat_id: Number(id), from_message_id: Number(before ?? 0),
      offset: 0, limit: 40, only_local: onlyLocal,
    });
    return messages.filter((message) => String(message.id) !== before)
      .reverse().map((message) => this.formatMessage(message));
  }

  async viewMessages(chatId: string, messageIds: string[]) {
    if (messageIds.length) {
      await this.send({
        "@type": "viewMessages", chat_id: Number(chatId),
        message_ids: messageIds.map(Number), force_read: false,
      });
    }
  }

  private async sendConfirmed(id: string, content: TdQuery, quiet = false,
    uploadProgress?: (percent: number) => void, accepted?: (pending: Message) => void): Promise<Message> {
    const response = await this.send<TdMessage>({
      "@type": "sendMessage", chat_id: Number(id), input_message_content: content,
      options: { "@type": "messageSendOptions", disable_notification: quiet },
    });
    if (response.sending_state?.["@type"] === "messageSendingStateFailed") {
      throw response.sending_state.error ?? new InterfaceError("telegramCouldNotSendTheMessage");
    }
    if (response.sending_state?.["@type"] !== "messageSendingStatePending") return this.formatMessage(response);
    if (this.disposed) throw new InterfaceError("telegramSessionClosed");
    const key = `${id}:${response.id}`;
    const arrived = this.sendUpdates.get(key);
    if (arrived) {
      this.sendUpdates.delete(key);
      if (arrived.error) throw arrived.error;
      return this.formatMessage(arrived.message);
    }
    const attachment = uploadProgress ? fileInfo(response.content, String(response.id)) : undefined;
    if (attachment && uploadProgress) {
      let lastPercent = -1;
      this.uploadObservers.set(attachment.id, (file) => {
        const total = file.size || file.expected_size || attachment.size;
        if (!file.remote || !total) return;
        const percent = Math.min(100, Math.floor(file.remote.uploaded_size * 100 / total));
        if (percent === lastPercent) return;
        lastPercent = percent;
        uploadProgress(percent);
      });
    }
    try {
      const confirmation = new Promise<Message>((resolve, reject) => this.sending.set(key, { resolve, reject }));
      accepted?.(this.formatMessage(response));
      return await confirmation;
    } finally {
      if (attachment) this.uploadObservers.delete(attachment.id);
    }
  }

  async sendPost(id: string, text: string, file?: File, kind: FileKind = "Documents",
    progress?: (percent: number) => void, accepted?: (pending: Message) => void,
    options = { linkPreviews: true, optimizePhotos: false }) {
    if (!file) return this.sendConfirmed(id, inputText(text, [], options.linkPreviews), false, undefined, accepted);
    const photo = kind === "Photos" ? await preparePhoto(file, options.optimizePhotos) : undefined;
    const blob = { "@type": "inputFileBlob", data: photo?.data ?? file, name: file.name };
    const caption = formattedText(text);
    const content: Record<FileKind, TdQuery> = {
      Documents: { "@type": "inputMessageDocument", document: {
        "@type": "inputDocument", document: blob, disable_content_type_detection: true,
      }, caption },
      Photos: { "@type": "inputMessagePhoto", photo: { "@type": "inputPhoto", photo: blob,
        width: photo?.width, height: photo?.height }, caption },
      Videos: { "@type": "inputMessageVideo", video: { "@type": "inputVideo", video: blob, supports_streaming: file.type === "video/mp4" }, caption },
      Audio: { "@type": "inputMessageAudio", audio: { "@type": "inputAudio", audio: blob }, caption },
    };
    return this.sendConfirmed(id, content[kind], false, progress, accepted);
  }

  sendIndexText(id: string, text: string, links: MessageLink[]) {
    return this.sendConfirmed(id, inputText(text, links), true);
  }

  async editIndexText(chatId: string, id: string, text: string, links: MessageLink[]) {
    await this.send({ "@type": "editMessageText", chat_id: Number(chatId), message_id: Number(id),
      input_message_content: inputText(text, links) });
  }

  async pinIndex(chatId: string, id: string) {
    await this.send({ "@type": "pinChatMessage", chat_id: Number(chatId), message_id: Number(id), disable_notification: true });
  }

  async pinnedMessage(chatId: string) {
    try {
      const result = await this.send<TdMessage>({ "@type": "getChatPinnedMessage", chat_id: Number(chatId) });
      return this.formatMessage(result);
    } catch (error) {
      if (![400, 404].includes(Number((error as Partial<TdError> | null)?.code))) throw error;
    }
  }

  async indexChannel(title: string, description: string) {
    return this.createChannel(title, description);
  }

  async indexChannelNamed(title: string, matchesDescription: (description: string) => boolean) {
    if (!this.indexDiscovery) {
      this.indexDiscovery = this.loadIndexChatLists().finally(() => { this.indexDiscovery = undefined; });
    }
    await this.indexDiscovery;
    const results = await Promise.all([title, "Index"].map((query) => this.send<TdObject & { chat_ids: number[] }>({
      "@type": "searchChatsOnServer", query, type_filter: { "@type": "searchChatTypeFilterChannel" }, limit: 100,
    })));
    const ids = [...new Set([
      ...Array.from(this.chatCache.values()).filter((chat) => chat.type.is_channel === true).map(({ id }) => id),
      ...results.flatMap(({ chat_ids }) => chat_ids),
    ])];
    let match: string | undefined;
    for (let offset = 0; offset < ids.length; offset += 8) {
      const matches = await Promise.all(ids.slice(offset, offset + 8).map(async (id) => {
        const chat = this.chatCache.get(id) ?? await this.send<TdChat>({ "@type": "getChat", chat_id: id });
        if (!chat.type.is_channel || !chat.type.supergroup_id) return;
        const group = await this.send<TdSupergroup>({
          "@type": "getSupergroup", supergroup_id: chat.type.supergroup_id,
        });
        if (group.status["@type"] !== "chatMemberStatusCreator") return;
        const info = await this.send<TdObject & { description: string }>({
          "@type": "getSupergroupFullInfo", supergroup_id: chat.type.supergroup_id,
        });
        return matchesDescription(info.description) ? { id, group } : undefined;
      }));
      for (const candidate of matches) {
        if (!candidate) continue;
        if (match) throw new InterfaceError("moreThanOneIndexMatchesThisFolderCheckThe");
        this.checkPrivateIndexChannel(candidate.group);
        match = String(candidate.id);
      }
    }
    return match;
  }

  private async loadIndexChatLists() {
    for (let page = 0; page < 12; page += 1) {
      if (this.disposed || !this.signedIn) throw new InterfaceError("theTelegramSessionChanged");
      if (this.complete.has(allChats) && this.complete.has(archiveChats)) return;
      await Promise.all([
        this.loadChatList(allChats, chatList(allChats), 100),
        this.loadChatList(archiveChats, { "@type": "chatListArchive" }, 100),
      ]);
    }
    if (!this.complete.has(allChats) || !this.complete.has(archiveChats)) {
      throw new InterfaceError("telegramIsStillLoadingChatsRetryToContinueChecking");
    }
  }

  async ensurePrivateIndexChannel(id: string, matchesDescription?: (description: string) => boolean) {
    const chat = await this.send<TdChat>({ "@type": "getChat", chat_id: Number(id) });
    if (!chat.type.is_channel || !chat.type.supergroup_id) throw new InterfaceError("theIndexDestinationIsUnavailable");
    const group = await this.send<TdSupergroup>({ "@type": "getSupergroup", supergroup_id: chat.type.supergroup_id });
    if (matchesDescription) {
      const { description } = await this.send<TdObject & { description: string }>({
        "@type": "getSupergroupFullInfo", supergroup_id: chat.type.supergroup_id,
      });
      if (!matchesDescription(description)) throw new InterfaceError("thisIndexBelongsToADifferentFolder");
    }
    this.checkPrivateIndexChannel(group);
  }

  private checkPrivateIndexChannel(group: TdSupergroup) {
    if (group.usernames?.active_usernames?.length) throw new InterfaceError("makeTheIndexChannelPrivateToResumeIndexing");
    if (group.status["@type"] !== "chatMemberStatusCreator" && !group.status.rights?.can_post_messages) {
      throw new InterfaceError("postingAccessToTheIndexChannelIsUnavailable");
    }
  }

  async message(chatId: string, id: string) {
    return this.formatMessage(await this.send<TdMessage>({
      "@type": "getMessage", chat_id: Number(chatId), message_id: Number(id),
    }));
  }

  async messageLink(chatId: string, id: string) {
    try {
      const result = await this.send<TdObject & { link?: string }>({
        "@type": "getMessageLink", chat_id: Number(chatId), message_id: Number(id),
      });
      return result.link;
    } catch { return undefined; }
  }

  async resolveMessageLink(url: string) {
    const result = await this.send<TdObject & { chat_id: number; message?: TdMessage }>({
      "@type": "getMessageLinkInfo", url,
    });
    const message = result.message?.id;
    if (!Number.isSafeInteger(result.chat_id) || !result.chat_id || !message || !Number.isSafeInteger(message) ||
        message < 1 || result.message?.chat_id !== result.chat_id) return;
    return { chat: String(result.chat_id), message: String(message) };
  }

  async textLimit() {
    const result = await this.send<TdObject & { value?: number | string }>({
      "@type": "getOption", name: "message_text_length_max",
    });
    return Number(result.value) || 4096;
  }

  async searchMessages(chatId: string, query: string, filter?: SearchFilter, cursor = 0, limit = 30) {
    const result = await this.send<TdObject & { messages: TdMessage[]; next_from_message_id: number }>({
      "@type": "searchChatMessages", chat_id: Number(chatId), query, from_message_id: cursor, limit, offset: 0,
      filter: { "@type": filter ? searchFilters[filter] : "searchMessagesFilterEmpty" },
    });
    return { items: result.messages.map((message) => this.formatMessage(message)), cursor: result.next_from_message_id };
  }

  async aroundMessage(chatId: string, message: string | Message) {
    const target = typeof message === "string" ? await this.message(chatId, message) : message;
    const result = await this.send<TdObject & { messages: TdMessage[] }>({
      "@type": "getChatHistory", chat_id: Number(chatId), from_message_id: Number(target.id),
      offset: -12, limit: 30, only_local: false,
    });
    return [...result.messages.map((message) => this.formatMessage(message)), target];
  }

  download(file: { id: number }, priority = 16) {
    const existing = this.downloads.get(file.id);
    if (existing) return existing;
    const request = this.readDownload(file.id, priority).finally(() => this.downloads.delete(file.id));
    this.downloads.set(file.id, request);
    return request;
  }

  private async readDownload(id: number, priority: number) {
    const response = await this.send<TdObject & TdFile>({
      "@type": "downloadFile", file_id: id, priority, offset: 0, limit: 0, synchronous: true,
    });
    if (!response.local?.is_downloading_completed) throw new InterfaceError("telegramDidNotFinishTheDownload");
    const { data } = await this.send<TdObject & { data: Blob }>({ "@type": "readFile", file_id: id });
    return data;
  }

  async typing(id: string) {
    await this.send({ "@type": "sendChatAction", chat_id: Number(id), action: { "@type": "chatActionTyping" } });
  }

  async sponsored(chatId: string): Promise<SponsoredMessages> {
    const result = await this.send<TdObject & {
      messages: Array<{
        message_id: number; title: string; content: TdContent; button_text: string;
        additional_info?: string; sponsor?: { url: string; info?: string };
      }>;
      messages_between: number;
    }>({ "@type": "getChatSponsoredMessages", chat_id: Number(chatId) });
    return {
      space: result.messages_between,
      messages: result.messages.map((message) => ({
        id: String(message.message_id), title: message.title, text: describeContent(message.content),
        url: message.sponsor?.url ?? "", button: message.button_text,
        details: [message.sponsor?.info, message.additional_info].filter(Boolean).join("\n"),
      })),
    };
  }

  async clickSponsored(chatId: string, messageId: string) {
    await this.send({
      "@type": "clickChatSponsoredMessage", chat_id: Number(chatId),
      message_id: Number(messageId), is_media_click: false, from_fullscreen: false,
    });
  }

  private formatMessage(message: TdMessage): Message {
    const sender = message.sender_id;
    const formatted = message.content.text ?? message.content.caption;
    const links = formatted?.entities?.flatMap(({ offset, length, type }) => {
      const raw = type["@type"] === "textEntityTypeUrl" ? formatted.text.slice(offset, offset + length) : "";
      const url = webUrl(type.url ?? (raw && !raw.includes(":") ? "https://" + raw : raw));
      return url ? [{ offset, length, url: url.href }] : [];
    });
    const attachment = fileInfo(message.content, String(message.id));
    return {
      id: String(message.id), text: attachment ? formatted?.text ?? "" : formatted?.text || describeContent(message.content),
      timestamp: message.date * 1000, links, attachment,
      linkPreview: linkCard(message.content.link_preview),
      protected: message.can_be_saved === false || this.chatCache.get(message.chat_id)?.has_protected_content === true,
      outgoing: message.is_outgoing,
      sender: sender?.user_id ? displayName(this.users.get(sender.user_id)) :
        sender?.chat_id ? this.chatCache.get(sender.chat_id)?.title : undefined,
      delivery: message.sending_state?.["@type"] === "messageSendingStatePending" ? "Sending" :
        message.sending_state?.["@type"] === "messageSendingStateFailed" ? "Failed" : undefined,
    };
  }

  private emitChats() {
    if (this.chatEmitTimer !== undefined || !this.signedIn || this.disposed) return;
    this.chatEmitTimer = setTimeout(() => {
      this.chatEmitTimer = undefined;
      this.publishChats();
    }, 32);
  }

  private publishChats(force = false) {
    if (this.disposed || !this.signedIn) return;
    const list = chatList(this.folder);
    const ordered: { chat: TdChat; order: bigint }[] = [];
    for (const chat of this.chatCache.values()) {
      if (chat.type["@type"] === "chatTypeSecret") continue;
      const order = orderIn(chat, list);
      if (order > 0n) ordered.push({ chat, order });
    }
    ordered.sort((a, b) => a.order === b.order ? b.chat.id - a.chat.id : a.order > b.order ? -1 : 1);
    const previous = new Map(this.renderedChats.map((chat) => [chat.id, chat]));
    const chats = ordered.map(({ chat }) => {
      const row = this.formatChat(chat);
      const old = previous.get(row.id);
      return old && old.title === row.title && old.avatarId === row.avatarId && old.avatar === row.avatar &&
        old.kind === row.kind && old.preview === row.preview &&
        old.timestamp === row.timestamp && old.unread === row.unread && old.markedUnread === row.markedUnread &&
        old.writable === row.writable ? old : row;
    });
    if (force || chats.length !== this.renderedChats.length || chats.some((chat, index) => chat !== this.renderedChats[index])) {
      this.renderedChats = chats;
      this.callbacks.chats(chats);
    }
  }

  private formatChat(chat: TdChat): Chat {
    const status = this.supergroups.get(chat.type.supergroup_id ?? 0)?.status;
    return {
      id: String(chat.id), title: stripEmoji( chat.title || "") || "Untitled chat", ...avatarPhoto(chat.photo), kind: kindOf(chat),
      preview: chat.last_message ? describeContent(chat.last_message.content) : "",
      timestamp: (chat.last_message?.date ?? 0) * 1000, unread: chat.unread_count, markedUnread: chat.is_marked_as_unread,
      writable: chat.type.is_channel ? status?.["@type"] === "chatMemberStatusCreator" ||
        status?.rights?.can_post_messages === true : chat.permissions?.can_send_basic_messages !== false,
    };
  }

  private async updateAuth(state: TdObject & { password_hint?: string }) {
    if (state["@type"] === "authorizationStateWaitTdlibParameters") {
      await this.send({
        "@type": "setTdlibParameters", api_id: this.config.apiId, api_hash: this.config.apiHash,
        use_test_dc: false, use_message_database: true, use_secret_chats: false,
        system_language_code: navigator.language.split("-")[0] || "en",
        device_model: "Web browser", application_version: "0.2.0",
      });
      return;
    }

    if (state["@type"] === "authorizationStateReady") {
      const user = await this.send<TdUser>({ "@type": "getMe" });
      if (this.disposed) return;
      this.ownId = user.id;
      this.publishAccount(user);
      this.signedIn = true;
      if (this.connectionState === "Connecting") {
        this.connectionState = "Connected";
        this.callbacks.connection("Connected");
      }
      this.callbacks.auth("ready");
      this.emitChats();
      return;
    }

    if (state["@type"] === "authorizationStateClosing" || state["@type"] === "authorizationStateLoggingOut") {
      this.signedIn = false;
      this.callbacks.auth("starting");
      return;
    }
    if (state["@type"] === "authorizationStateClosed") {
      this.signedIn = false;
      this.callbacks.auth("closed");
      return;
    }
    this.callbacks.auth(authNames[state["@type"]] ?? "unavailable", state.password_hint);
  }

  private onUpdate(update: TdUpdate) {
    if (this.disposed) return;
    switch (update["@type"]) {
      case "updateAuthorizationState":
        if (update.authorization_state) {
          void this.updateAuth(update.authorization_state).catch((error) => this.callbacks.error(errorText(error)));
        }
        return;
      case "updateConnectionState":
       this.connectionState = connectionNames[update.connection_state?.["@type"] ?? ""] ?? "Connecting";
        this.callbacks.connection(this.connectionState); 
        return;
      case "updateFile":
        if (update.file) this.uploadObservers.get(update.file.id)?.(update.file);
        return;
      case "updateChatFolders":
        if (typeof update.main_chat_list_position === "number" && Number.isInteger(update.main_chat_list_position)) {
          this.mainChatListPosition = update.main_chat_list_position;
        }
        this.callbacks.folders((update.chat_folders ?? []).map((folder) => ({
          id: String(folder.id), name: stripEmoji(folder.name.text.text),
        })));
        return;
      case "updateUnreadChatCount":
        if (update.chat_list) {
          const key = folderListKey(update.chat_list);
          if (key) {
            this.folderCountsMap.set(key, {
              total: Number(update.total_count ?? 0),
              unread: Number(update.unread_count ?? 0),
              unreadUnmuted: Number(update.unread_unmuted_count ?? 0),
              markedUnread: Number(update.marked_as_unread_count ?? 0),
              markedUnreadUnmuted: Number(update.marked_as_unread_unmuted_count ?? 0),
            });
            this.callbacks.folderCounts?.(Object.fromEntries(this.folderCountsMap));
          }
        }
        return;
      case "updateSupergroup":
        if (update.supergroup) this.supergroups.set(update.supergroup.id, update.supergroup);
        this.emitChats();
        return;
      case "updateUser":
        if (update.user) {
          this.users.set(update.user.id, update.user);
          if (this.signedIn && update.user.id === this.ownId) this.publishAccount(update.user);
        }
        return;
      case "updateNewChat":
        if (update.chat) this.chatCache.set(update.chat.id, update.chat);
        this.emitChats();
        return;
      case "updateNewMessage":
      case "updateMessageSendSucceeded":
      case "updateMessageSendFailed":
        if (update.message) {
          if (update.old_message_id !== undefined) {
            const key = `${update.message.chat_id}:${update.old_message_id}`;
            const pending = this.sending.get(key);
            const error = update["@type"] === "updateMessageSendFailed" ? update.error ??
              { "@type": "error", code: 400, message: "Telegram could not send the message." } : undefined;
            if (pending) {
              this.sending.delete(key);
              if (error) pending.reject(error);
              else pending.resolve(this.formatMessage(update.message));
            } else {
              this.sendUpdates.set(key, { message: update.message, error });
              if (this.sendUpdates.size > 100) {
                const oldest = this.sendUpdates.keys().next().value;
                if (oldest) this.sendUpdates.delete(oldest);
              }
            }
          }
          this.callbacks.message({
            chatId: String(update.message.chat_id), message: this.formatMessage(update.message),
            replaceId: update.old_message_id === undefined ? undefined : String(update.old_message_id),
          });
        }
        return;
      case "updateDeleteMessages":
        if (!update.from_cache && update.chat_id !== undefined && update.message_ids) {
          this.callbacks.message({ chatId: String(update.chat_id), removeIds: update.message_ids.map(String) });
        }
        return;
    }

    if (update.chat_id === undefined) return;
    const chat = this.chatCache.get(update.chat_id);
    if (!chat) return;
    switch (update["@type"]) {
      case "updateChatTitle":
        if (update.title !== undefined) chat.title = update.title;
        break;
      case "updateChatPhoto":
        chat.photo = update.photo;
        break;
      case "updateChatHasProtectedContent":
        chat.has_protected_content = update.has_protected_content;
        break;
      case "updateChatPermissions":
        chat.permissions = update.permissions;
        break;
      case "updateChatReadInbox":
        if (update.unread_count !== undefined) chat.unread_count = update.unread_count;
        break;
      case "updateChatIsMarkedAsUnread":
        chat.is_marked_as_unread = update.is_marked_as_unread;
        break;
      case "updateChatNotificationSettings":
        chat.notification_settings = update.notification_settings;
        break;
      case "updateChatLastMessage":
        chat.last_message = update.last_message;
        if (update.positions) chat.positions = update.positions;
        break;
      case "updateChatPosition":
        if (update.position) {
          const position = update.position;
          chat.positions = chat.positions.filter((old) => !sameList(old.list, position.list));
          if (position.order !== "0") chat.positions.push(position);
        }
        break;
      case "updateMessageContent":
        if (update.new_content && update.message_id !== undefined) {
          if (chat.last_message?.id === update.message_id) chat.last_message.content = update.new_content;
          this.callbacks.message({
            chatId: String(update.chat_id), edit: true,
            message: this.formatMessage({ "@type": "message", id: update.message_id, chat_id: update.chat_id, content: update.new_content, date: 0, is_outgoing: false }),
          });
        }
        break;
      default:
        return;
    }
    this.emitChats();
  }
}
