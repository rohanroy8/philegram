import { InterfaceError } from "./interface-error";
import { For, Show, createMemo, createSignal, onCleanup, onSettled } from "solid-js";
import {
  allChats, archiveChats, stripEmoji,
  type Attachment, type Chat, type FileKind, type Folder, type FolderAppearance, type FolderUnreadCounts, type Message,
} from "./inbox";
import {
  Telegram, badgeCountForMode, errorText, loadTdWeb, type Account, type AuthStep, type MessageChange, type SponsoredMessage, type SponsoredMessages,
} from "./telegram";

import { emptyIndex, FolderIndex, isIndexPost, originalTarget, originalUrl } from "./folder-index";
import { AccountMenu, type AccountPage } from "./AccountMenu";
import { defaultFolderAppearance, readFolderAppearance, type PersonalFolderActions } from "./FolderSettings";
import {
  appearanceCssVars, defaultAppearance, nextNightBoundaryMs, readAppearance, resolveActiveTheme,
  type AppearanceSettings,
} from "./appearance";
import { deleteWallpaper, readWallpaper, saveWallpaper } from "./theme-wallpaper";
import { isolateText, t, uiLanguage } from "./i18n";
import { chatKindLabel, chatTime, fileKindLabel, fileSize, folderLabel, messageDay, messageTime, workspaceLabel } from "./localized-inbox";
import { readPreferences, shouldSendOnEnter } from "./interface-preferences";
import { AnimationMessage, Avatar, InlineImage, PhotoMessage } from "./InlineImage";
import { ChatDetails, PersonalFolderNameForm } from "./ChatDetails";
import { ChatActionDialog, ChatActionMenu, ChatPreview, CreateConversation, type ChatAction, type ChatMenuAnchor } from "./ChatActions";
import { ChatFind, fileKinds } from "./ChatFind";
import { PhoneLoginField } from "./PhoneLoginField";
import { PersonalSync } from "./PersonalSync";
import { IndexedWorkspaceJournal, WorkspaceSync, WorkspaceSyncTransport } from "./workspace-sync";
import type { SyncView } from "./workspace-sync";
import { normalizePhoneNumber, suggestedPhoneCountry } from "./phone-number";
import type { CountryCode } from "./phone-number";
import { chatDestination, hydratePersonalChats, personalChatIds, personalWorkspaceKey, PersonalWorkspaceRepository,
  workspaces, workspaceStorageKey, type FolderDestination, type PersonalFolder, type PersonalWorkspace,
  type TelegramFolder, type Workspace } from "./workspaces";

const avatarColors = ["sage", "clay", "gold", "lilac", "blue"];
const detailsBreakpoint = "(min-width: 1000px)";
const config = {
  apiId: Number(import.meta.env.VITE_TELEGRAM_API_ID),
  apiHash: import.meta.env.VITE_TELEGRAM_API_HASH?.trim() ?? "",
};
const configured = Number.isSafeInteger(config.apiId) && config.apiId > 0 && /^[a-f\d]{32}$/i.test(config.apiHash);
const brandImage = `${import.meta.env.BASE_URL}philegram-mark.webp`;

const loginFields = {
  phone: { label: "phoneNumber", subtitle: "signInWithYourTelegramPhoneNumber", type: "tel", autocomplete: "tel", button: "continueWithPhoneNumber" },
  code: { label: "telegramCode", subtitle: "enterTheVerificationCodeSentToYourTelegram", type: "text", autocomplete: "one-time-code", button: "verifyCode" },
  password: { label: "password", subtitle: "enterYourTwoStepVerificationPassword", type: "password", autocomplete: "current-password", button: "signIn" },
  email: { label: "emailAddress", subtitle: "enterYourEmailAddressToVerifyYourAccount", type: "email", autocomplete: "email", button: "sendEmailCode" },
  "email-code": { label: "emailCode", subtitle: "enterTheVerificationCodeSentToYourEmail", type: "text", autocomplete: "one-time-code", button: "verifyEmailCode" },
} as const;
type LoginField = keyof typeof loginFields;

function initials(name: string) {
  return stripEmoji(name).split(/\s+/).slice(0, 2).map((word) => [...word][0] ?? "").join("").toUpperCase();
}

function ChatAvatar(props: { chat: Chat; client: Telegram }) {
  const color = () => {
    const value = [...props.chat.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
    return avatarColors[value % avatarColors.length];
  };
  return <span class={`avatar avatar--${color()}`} aria-hidden="true">
    <Avatar photo={props.chat} name={props.chat.title} client={props.client} />
  </span>;
}

function ChatRow(props: {
  chat: Chat;
  client: Telegram;
  active: boolean;
  showPreview: boolean;
  selected?: boolean;
  open: () => void;
  actions: (anchor: ChatMenuAnchor) => void;
}) {
  let press: { x: number; y: number; id: number; timer: ReturnType<typeof setTimeout> } | undefined;
  let longPressed = false;
  function cancelPress() {
    clearTimeout(press?.timer);
    press = undefined;
  }
  onCleanup(cancelPress);

  return (
    <li class={{ "chat-row": true, "chat-row--active": props.active, "chat-row--selected": props.selected }}>
      <button id={`chat-row-${props.chat.id}`} class="chat-row-main" type="button" aria-pressed={props.selected === undefined ? undefined : props.selected ? "true" : "false"}
        onClick={(event) => {
          if (longPressed && event.detail > 0) { longPressed = false; return; }
          props.open();
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          cancelPress();
          if (!longPressed) props.actions({ x: event.clientX, y: event.clientY, trigger: event.currentTarget });
        }}
        onKeyDown={(event) => {
          if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
          event.preventDefault();
          const rect = event.currentTarget.getBoundingClientRect();
          props.actions({ x: rect.left + 12, y: rect.bottom, trigger: event.currentTarget });
        }}
        onPointerDown={(event) => {
          longPressed = false;
          if (!event.isPrimary || event.button !== 0 || event.pointerType === "mouse") return;
          const { clientX: x, clientY: y, pointerId: id, currentTarget: trigger } = event;
          cancelPress();
          press = { x, y, id, timer: setTimeout(() => {
            press = undefined;
            longPressed = true;
            props.actions({ x, y, trigger });
          }, 525) };
        }}
        onPointerMove={(event) => {
          if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) cancelPress();
        }}
        onPointerUp={cancelPress} onPointerCancel={cancelPress} onPointerLeave={cancelPress}
        aria-current={props.active ? "true" : undefined}>
        <ChatAvatar chat={props.chat} client={props.client} />
        <span class="chat-row-info">
          <bdi class="chat-title">{props.chat.title}</bdi>
          <Show when={props.showPreview}><span class="chat-preview">{props.chat.preview || chatKindLabel(props.chat.kind)}</span></Show>
        </span>
        <span class="chat-row-meta">
          <time datetime={props.chat.timestamp ? new Date(props.chat.timestamp).toISOString() : undefined}>
            {chatTime(props.chat.timestamp)}
          </time>
          <Show when={props.chat.unread > 0}>
            <span class="unread" aria-label={t("countUnread", { count: uiLanguage().formatNumber(props.chat.unread) })}>{uiLanguage().formatNumber(props.chat.unread)}</span>
          </Show>
          <Show when={!props.chat.unread && props.chat.markedUnread}>
            <span class="chat-marked-unread"><span class="sr-only">{t("chatMarkedUnread")}</span></span>
          </Show>
        </span>
      </button>
    </li>
  );
}

function mergeMessages(current: readonly Message[], additions: readonly Message[]) {
  const messages = new Map(current.map((message) => [message.id, message]));
  for (const message of additions) messages.set(message.id, message);
  return [...messages.values()].sort((a, b) => a.timestamp - b.timestamp || Number(a.id) - Number(b.id));
}

const noAds: SponsoredMessages = { messages: [], space: 0 };
type DraftFile = { file: File; kind: FileKind };
type Upload = { item: DraftFile; caption: string; percent?: number; error?: string };
type ConversationStart = "pinned" | { message: string };
type IndexView = { kind: "checking" | "missing" } | { kind: "ready"; channel: string; folder: string } |
  { kind: "unavailable"; channel?: string; error: string; setup?: boolean };
type IndexReturn = { channel: string; folder: string; section: string; link: string };
type IndexNavigation = { folder?: string; returnTo?: IndexReturn; focusLink?: string };

export function App() {
  const [auth, setAuth] = createSignal<AuthStep>("starting");
  const [hint, setHint] = createSignal("");
  const [account, setAccount] = createSignal<Account>({ id: "", name: "" });
  const [accountPage, setAccountPage] = createSignal<AccountPage>();
  const [preferences, setPreferences] = createSignal(readPreferences());
  const [systemReducedMotion, setSystemReducedMotion] = createSignal(false);
  const reducedMotion = () => preferences().reduceMotion || systemReducedMotion();
  const [connection, setConnection] = createSignal("Connected");
  const [offline, setOffline] = createSignal(typeof navigator !== "undefined" && !navigator.onLine);
  const [connectionNotice, setConnectionNotice] = createSignal("");
  let connectionTimer: ReturnType<typeof setTimeout> | undefined;

  function syncConnectionNotice(state: string, isOffline: boolean) {
    if (connectionTimer !== undefined) {
      window.clearTimeout(connectionTimer);
      connectionTimer = undefined;
    }
    if (isOffline || state === "Offline") {
      setConnectionNotice("Waiting for network");
      return;
    }
    if (state === "Connected" || state === "Syncing") {
      setConnectionNotice("");
      return;
    }
    connectionTimer = window.setTimeout(() => {
      connectionTimer = undefined;
      if (!offline() && connection() === "Connecting") setConnectionNotice("Connecting");
    }, 4000);
  }
  const [authError, setAuthError] = createSignal("");
  const [loginBusy, setLoginBusy] = createSignal(false);
  const [phoneChange, setPhoneChange] = createSignal<"idle" | "editing" | "submitted">("idle");
  const [phoneCountry, setPhoneCountry] = createSignal<CountryCode | undefined>(suggestedPhoneCountry(navigator.language));
  const [telegramChats, setTelegramChats] = createSignal<Chat[]>([]);
  const [personalRows, setPersonalRows] = createSignal<Chat[]>([]);
  const [unavailablePersonal, setUnavailablePersonal] = createSignal<string[]>([]);
  const [loadingChats, setLoadingChats] = createSignal(false);
  const [moreChats, setMoreChats] = createSignal(true);
  const [listError, setListError] = createSignal("");
  const [chatLoadError, setChatLoadError] = createSignal("");
  const [chatMenu, setChatMenu] = createSignal<{ chat: Chat; anchor: ChatMenuAnchor }>();
  const [chatPopup, setChatPopup] = createSignal<{ chat: Chat; kind: "preview" | "folders" }>();
  const [creationOpen, setCreationOpen] = createSignal(false);
  const [selection, setSelection] = createSignal<ReadonlyMap<string, Chat>>(new Map());
  const [chatActionBusy, setChatActionBusy] = createSignal(false);
  const [addableFolders, setAddableFolders] = createSignal<ReadonlySet<string>>();
  const [chatActionError, setChatActionError] = createSignal("");
  const [folders, setFolders] = createSignal<Folder[]>([]);
  const [folderCounts, setFolderCounts] = createSignal<Record<string, FolderUnreadCounts>>({});
  const [folderAppearance, setFolderAppearance] = createSignal<FolderAppearance>({ ...defaultFolderAppearance });
  const [appearance, setAppearance] = createSignal<AppearanceSettings>({ ...defaultAppearance });
  const [wallpaperUrl, setWallpaperUrl] = createSignal<string>();
  const [systemDark, setSystemDark] = createSignal(
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : true,
  );
  const [nightClock, setNightClock] = createSignal(Date.now());
  const activeTheme = createMemo(() => resolveActiveTheme(appearance(), {
    systemPrefersDark: systemDark(),
    now: new Date(nightClock()),
  }));
  const shellThemeStyle = createMemo(() => appearanceCssVars(activeTheme(), appearance()));
  let activeWallpaperObjectUrl: string | undefined;
  let wallpaperRevision = 0;
  let nightTimer: number | undefined;

  function applyWallpaperObjectUrl(url?: string) {
    if (activeWallpaperObjectUrl && activeWallpaperObjectUrl !== url) {
      URL.revokeObjectURL(activeWallpaperObjectUrl);
    }
    activeWallpaperObjectUrl = url;
    setWallpaperUrl(url);
  }

  function scheduleNightCheck() {
    if (nightTimer !== undefined) {
      window.clearTimeout(nightTimer);
      nightTimer = undefined;
    }
    const delta = nextNightBoundaryMs(appearance(), new Date());
    if (delta === undefined) return;
    // Browsers have no timezone-change event. Recheck the wall clock while visible.
    nightTimer = window.setTimeout(() => {
      setNightClock(Date.now());
      scheduleNightCheck();
    }, Math.min(delta + 250, 60_000));
  }

  function updateAppearance(next: AppearanceSettings) {
    setAppearance(next);
    setNightClock(Date.now());
    scheduleNightCheck();
  }

  async function loadAccountWallpaper(id: string) {
    const revision = ++wallpaperRevision;
    applyWallpaperObjectUrl(undefined);
    try {
      const blob = await readWallpaper(id);
      if (revision !== wallpaperRevision) return;
      applyWallpaperObjectUrl(blob ? URL.createObjectURL(blob) : undefined);
    } catch {
      if (revision === wallpaperRevision) applyWallpaperObjectUrl(undefined);
    }
  }

  async function persistWallpaper(file: File) {
    const id = accountId;
    if (!id) return;
    const revision = ++wallpaperRevision;
    await saveWallpaper(id, file);
    if (revision === wallpaperRevision) applyWallpaperObjectUrl(URL.createObjectURL(file));
  }

  async function clearAccountWallpaper() {
    const id = accountId;
    if (!id) return;
    const revision = ++wallpaperRevision;
    await deleteWallpaper(id);
    if (revision === wallpaperRevision) applyWallpaperObjectUrl(undefined);
  }
  const [workspace, setWorkspace] = createSignal<Workspace>("Chat");
  const [personalState, setPersonalState] = createSignal<PersonalWorkspace>();
  const [syncView, setSyncView] = createSignal<SyncView>({ status: "local", conflicts: [] });
  const personalFolders = () => personalState()?.folders ?? [];
  const personalChats = createMemo(() => {
    const state = personalState();
    return state ? new Set(personalChatIds(state)) : undefined;
  });
  const chats = () => workspace() === "Chat" ? telegramChats() : personalRows();
  const [workspaceLoadError, setWorkspaceLoadError] = createSignal(false);
  const [movePending, setMovePending] = createSignal(false);
  const [moveError, setMoveError] = createSignal<string>();
  const [workspaceStatus, setWorkspaceStatus] = createSignal("");
  const [folderEditor, setFolderEditor] = createSignal<{ kind: "create" } | { kind: "rename"; folder: PersonalFolder }>();
  const [folderOperationError, setFolderOperationError] = createSignal("");
  const [removingFolder, setRemovingFolder] = createSignal<string>();
  const [folderId, setFolderId] = createSignal(allChats);
  const [folderPicker, setFolderPicker] = createSignal(false);
  const [indexView, setIndexView] = createSignal<IndexView>({ kind: "checking" });
  const [indexChats, setIndexChats] = createSignal<ReadonlySet<string>>(new Set());
  const [indexConversation, setIndexConversation] = createSignal<string>();
  const [indexReturn, setIndexReturn] = createSignal<IndexReturn>();
  const [indexBusy, setIndexBusy] = createSignal<string>();
  const [indexPending, setIndexPending] = createSignal(0);
  const [indexError, setIndexError] = createSignal("");
  const [outsideChat, setOutsideChat] = createSignal<Chat>();
  const [wideWorkspace, setWideWorkspace] = createSignal(false);
  const [detailsOpen, setDetailsOpen] = createSignal(true);
  const [compactDetails, setCompactDetails] = createSignal(false);
  const [findMode, setFindMode] = createSignal<"Search" | "Files">();
  const [jumped, setJumped] = createSignal<string>();
  const [attachments, setAttachments] = createSignal<Record<string, DraftFile>>({});
  const [pendingSends, setPendingSends] = createSignal<Record<string, boolean>>({});
  const [uploads, setUploads] = createSignal<Record<string, Upload>>({});
  const [downloading, setDownloading] = createSignal<ReadonlySet<number>>(new Set());
  const [activeId, setActiveId] = createSignal<string>();
  const [messages, setMessages] = createSignal<Message[]>([]);
  const [ads, setAds] = createSignal(noAds);
  const [historyBusy, setHistoryBusy] = createSignal(false);
  const [moreHistory, setMoreHistory] = createSignal(false);
  const [historyError, setHistoryError] = createSignal<{ text: string; start?: ConversationStart }>();
  const [earlierError, setEarlierError] = createSignal("");
  const [conversationError, setConversationError] = createSignal("");
  const [mobileOpen, setMobileOpen] = createSignal(false);
  const [search, setSearch] = createSignal("");
  const [drafts, setDrafts] = createSignal<Record<string, string>>({});
  let indexing: FolderIndex | undefined;
  let telegram: Telegram | undefined;
  let accountId = "";
  let repository: PersonalWorkspaceRepository | undefined;
  let workspaceSync: WorkspaceSync | undefined;
  let workspaceJournal: IndexedWorkspaceJournal | undefined;
  let workspaceRead = 0;
  let personalPage = 0;
  let chatFolderSelection = allChats;
  let personalFolderSelection = allChats;
  let searchField: HTMLInputElement | undefined;
  let folderSwitcher: HTMLDivElement | undefined;
  let folderTrigger: HTMLButtonElement | undefined;
  let conversationTitle: HTMLHeadingElement | undefined;
  let scrollPane: HTMLDivElement | undefined;
  let currentId: string | undefined;
  let revision = 0;
  let startupTimer: number | undefined;
  let lastTyping = 0;
  let chatLoad = 0;
  let linkNavigation = 0;
  let indexRequest = 0;
  let indexConversationFolder: string | undefined;
  let signInAttempt = 0;
  const removed = new Set<string>();
  const edited = new Map<string, Message>();
  const viewed = new Set<string>();
  const messageNodes = new Map<Element, { chatId: string; messageId: string; full: boolean }>();
  let visibility: IntersectionObserver | undefined;

  function recordVisible(entries: IntersectionObserverEntry[]) {
    if (document.visibilityState !== "visible" || findMode()) return;
    const ids: string[] = [];
    for (const entry of entries) {
      const message = messageNodes.get(entry.target);
      if (!message || message.chatId !== currentId || viewed.has(message.messageId)) continue;
      if (entry.intersectionRatio < (message.full ? 1 : 0.5)) continue;
      viewed.add(message.messageId);
      ids.push(message.messageId);
    }
    const id = currentId;
    if (id && ids.length) void telegram?.viewMessages(id, ids).catch(() => {
      if (id === currentId) ids.forEach((messageId) => viewed.delete(messageId));
    });
  }

  function messageRef(chatId: () => string, messageId: () => string, full = false) {
    let node: HTMLElement | undefined;
    onCleanup(() => {
      if (!node) return;
      visibility?.unobserve(node);
      messageNodes.delete(node);
    });
    return (element: HTMLElement) => {
      node = element;
      messageNodes.set(element, { chatId: chatId(), messageId: messageId(), full });
      visibility?.observe(element);
    };
  }

  function refreshVisibility() {
    if (document.visibilityState !== "visible" || findMode()) return;
    for (const node of messageNodes.keys()) {
      visibility?.unobserve(node);
      visibility?.observe(node);
    }
  }

  onSettled(() => {
    const wide = window.matchMedia(detailsBreakpoint);
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setSystemReducedMotion(motionQuery.matches);
    updateMotion();
    motionQuery.addEventListener("change", updateMotion);
    const schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemScheme = () => setSystemDark(schemeQuery.matches);
    const updateNightOnWake = () => {
      if (document.visibilityState === "visible") {
        setNightClock(Date.now());
        scheduleNightCheck();
      }
    };
    updateSystemScheme();
    schemeQuery.addEventListener("change", updateSystemScheme);
    document.addEventListener("visibilitychange", updateNightOnWake);
    scheduleNightCheck();
    const updateWorkspaceWidth = () => {
      setWideWorkspace(wide.matches);
      if (wide.matches) setCompactDetails(false);
    };
    updateWorkspaceWidth();
    wide.addEventListener("change", updateWorkspaceWidth);
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && auth() === "ready") {
        event.preventDefault();
        if (mobileOpen() && window.matchMedia("(max-width: 720px)").matches) closeConversation();
        requestAnimationFrame(() => searchField?.focus());
      }
    }
    function dismissPicker(event: PointerEvent) {
      if (folderPicker() && !folderSwitcher?.contains(event.target as Node)) setFolderPicker(false);
    }
    visibility = new IntersectionObserver(recordVisible, { threshold: [0.5, 1] });
    function handleHash() { void followHash(); }
    function handleStorage(event: StorageEvent) {
      if (auth() !== "ready" || !accountId || (event.key !== null && event.key !== personalWorkspaceKey(accountId) &&
        event.key !== workspaceStorageKey(accountId))) return;
      void loadWorkspaces();
    }
    function handleOnline() {
      setOffline(false);
      syncConnectionNotice(connection(), false);
      void indexing?.drain();
      if (auth() === "ready" && document.visibilityState === "visible") void workspaceSync?.sync();
    }
    function handleOffline() {
      setOffline(true);
      syncConnectionNotice(connection(), true);
      if (auth() === "ready") void workspaceSync?.sync();
    }
    function refreshSyncOnFocus() {
      if (!offline() && auth() === "ready" && document.visibilityState === "visible") void workspaceSync?.sync();
    }
    const indexTimer = window.setInterval(() => {
      if (!navigator.onLine) return;
      if (connection() === "Connected") void indexing?.drain();
      refreshSyncOnFocus();
    }, 20000);
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("focus", refreshSyncOnFocus);
    window.addEventListener("storage", handleStorage);
    document.addEventListener("keydown", focusSearch);
    document.addEventListener("pointerdown", dismissPicker);
    document.addEventListener("visibilitychange", refreshVisibility);
    if (configured) void startTelegram();
    return () => {
      signInAttempt += 1;
      clearTimeout(startupTimer);
      telegram?.close();
      indexing?.stop();
      workspaceSync?.stop();
      workspaceJournal?.close();
      wide.removeEventListener("change", updateWorkspaceWidth);
      motionQuery.removeEventListener("change", updateMotion);
      schemeQuery.removeEventListener("change", updateSystemScheme);
      document.removeEventListener("visibilitychange", updateNightOnWake);
      if (nightTimer !== undefined) window.clearTimeout(nightTimer);
      wallpaperRevision += 1;
      applyWallpaperObjectUrl(undefined);
      clearInterval(indexTimer);
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("focus", refreshSyncOnFocus);
      window.removeEventListener("storage", handleStorage);
      if (connectionTimer !== undefined) window.clearTimeout(connectionTimer);
      visibility?.disconnect();
      document.removeEventListener("keydown", focusSearch);
      document.removeEventListener("pointerdown", dismissPicker);
      document.removeEventListener("visibilitychange", refreshVisibility);
    };
  });

  const workspaceFolders = createMemo<(PersonalFolder | TelegramFolder)[]>(() => {
    if (workspace() === "Personal") return personalFolders();
    const list: TelegramFolder[] = folders().map((item) => ({ ...item, kind: "telegram" as const }));
    if (folderAppearance().archiveAsFolder) {
      list.push({ id: archiveChats, name: "Archive", kind: "telegram" as const });
    }
    return list;
  });
  function folderBadge(id: string): number | undefined {
    const mode = folderAppearance().badgeMode;
    if (mode === "off") return undefined;
    if (workspace() === "Chat") return badgeCountForMode(folderCounts()[id], mode);
    const state = personalState();
    if (!state) return undefined;
    const ids = personalChatIds(state, id === allChats ? undefined : id);
    if (mode === "total") return ids.length;
    if (mode === "unmuted") return undefined;
    const known = new Map([...personalRows(), ...telegramChats()].map((chat) => [chat.id, chat]));
    if (ids.some((chatId) => !known.has(chatId))) return undefined;
    const unread = ids.filter((chatId) => (known.get(chatId)?.unread ?? 0) > 0).length;
    return unread > 0 ? unread : undefined;
  }
  function updateFolderAppearance(next: FolderAppearance) {
    setFolderAppearance(next);
    if (!next.archiveAsFolder && workspace() === "Chat" && folderId() === archiveChats) {
      switchFolder(allChats);
    }
  }
  const folder = createMemo(() => workspaceFolders().find((item) => item.id === folderId()));
  const personalFolder = () => {
    const selected = folder();
    return selected?.kind === "personal" ? selected : undefined;
  };
  const personalSelection = () => {
    const state = personalState();
    return state ? personalChatIds(state, folderId() === allChats ? undefined : folderId()) : [];
  };
  const personalFolderForIndex = (id: string | undefined) => personalFolders()
    .find((item) => id !== undefined && (item.id === id || item.legacyTelegramFolderId === id));
  const belongsToWorkspace = (id: string) => {
    const state = personalState();
    if (!state || indexChats().has(id)) return false;
    const target = chatDestination(state, id);
    if (workspace() === "Chat") return target.kind === "chat";
    return folderId() === allChats ? target.kind !== "chat" :
      target.kind === "personal-folder" && target.folderId === folderId();
  };
  const matchingChats = createMemo(() => {
    const query = search().trim().toLocaleLowerCase();
    return chats().filter((chat) => belongsToWorkspace(chat.id) && (!query || chat.title.toLocaleLowerCase().includes(query)));
  });
  const workspaceHasMoreChats = () => moreChats();
  const active = createMemo(() => {
    const id = activeId();
    if (!id) return;
    return chats().find((chat) => chat.id === id) ?? outsideChat();
  });
  const detailsChat = () => (wideWorkspace() ? detailsOpen() : compactDetails()) ? activeId() : undefined;
  const detailsOverlay = () => !wideWorkspace() && Boolean(detailsChat());
  const moveDestination = (id: string) => {
    const state = personalState();
    if (!state || indexChats().has(id)) return;
    return chatDestination(state, id);
  };
  const unavailableIndex = () => {
    const view = indexView();
    return view.kind === "unavailable" ? view : undefined;
  };
  const draft = () => drafts()[activeId() ?? ""] ?? "";
  const attachment = () => attachments()[activeId() ?? ""];
  const sending = () => Boolean(pendingSends()[activeId() ?? ""]);
  const upload = () => uploads()[activeId() ?? ""];
  const uploadLabel = () => sending() ? (attachment() ? t("preparing") : t("sending")) : t("send");
  const loginStep = () => phoneChange() === "idle" ? auth() : "phone";
  const authField = () => Object.hasOwn(loginFields, loginStep()) ? loginFields[loginStep() as LoginField] : undefined;
  const canChangePhone = () => auth() === "registration" || auth() === "premium" ||
    (auth() !== "phone" && Object.hasOwn(loginFields, auth()));

  function editPhoneNumber(editing: boolean) {
    setAuthError("");
    setPhoneChange(editing ? "editing" : "idle");
    requestAnimationFrame(() => document.getElementById("credential")?.focus());
  }

  function failStartup(text: string) {
    clearTimeout(startupTimer);
    setAuthError(text);
  }

  function resetWorkspaces() {
    setChatMenu(undefined);
    setChatPopup(undefined);
    setCreationOpen(false);
    setSelection(new Map());
    setChatActionBusy(false);
    setChatActionError("");
    workspaceSync?.stop();
    workspaceJournal?.close();
    workspaceSync = undefined;
    workspaceJournal = undefined;
    setSyncView({ status: "local", conflicts: [] });
    repository = undefined;
    workspaceRead += 1;
    chatLoad += 1;
    personalPage = 0;
    chatFolderSelection = allChats;
    personalFolderSelection = allChats;
    setFolderId(allChats);
    setPersonalState(undefined);
    setPersonalRows([]);
    setUnavailablePersonal([]);
    setLoadingChats(false);
    setWorkspace("Chat");
    setWorkspaceLoadError(false);
    setMovePending(false);
    setMoveError(undefined);
    setWorkspaceStatus("");
    setFolderEditor(undefined);
    setRemovingFolder(undefined);
    setFolderOperationError("");
  }

  async function loadWorkspaces() {
    if (!accountId) return;
    let storage: Storage;
    try {
      storage = localStorage;
    } catch {
      setWorkspaceLoadError(true);
      return;
    }
    if (!repository) {
      const client = telegram;
      const syncAccount = accountId;
      const journal = new IndexedWorkspaceJournal(syncAccount, storage);
      const sync = new WorkspaceSync(new WorkspaceSyncTransport(syncAccount), journal, (view, state) => {
        if (workspaceSync !== sync || telegram !== client || accountId !== syncAccount || auth() !== "ready") return;
        const wasSynced = syncView().status === "synced";
        setSyncView(view);
        if (state) publishPersonalState(state);
        if (!wasSynced && view.status === "synced" && workspace() === "Personal") void refreshIndex();
      }, () => !offline());
      workspaceSync = sync;
      workspaceJournal = journal;
      journal.onChange(() => { void sync.refreshLocal().catch(() => {}); });
      const next = new PersonalWorkspaceRepository(storage, accountId, async (key, action) => {
        const write = () => {
          if (repository !== next || telegram !== client) throw new InterfaceError("theTelegramSessionChanged");
          return action();
        };
        return navigator.locks ? navigator.locks.request(key, write) : write();
      }, sync);
      repository = next;
    }
    const current = repository;
    const request = ++workspaceRead;
    const isCurrent = () => current === repository && request === workspaceRead;
    try {
      const known = new Map(folders().map((item) => [item.id, item.name]));
      const prefix = `philegram.index.${current.accountId}.folder.`;
      const legacy = Object.keys(storage).flatMap((key) => {
        if (!key.startsWith(prefix)) return [];
        const match = /^([1-9]\d*)(?:\.setup)?$/.exec(key.slice(prefix.length));
        return match ? [{ id: match[1], name: known.get(match[1]) ?? `Saved folder ${match[1]}` }] : [];
      });
      const state = await current.load(legacy);
      if (!isCurrent()) return;
      publishPersonalState(state);
      setWorkspaceLoadError(false);
    } catch {
      if (isCurrent()) setWorkspaceLoadError(true);
    }
  }

  function openFolderSync() {
    const sync = workspaceSync;
    if (!sync || auth() !== "ready") return;
    const url = new URL(window.location.href);
    const result = url.searchParams.get("sync");
    if (result) {
      url.searchParams.delete("sync");
      window.history.replaceState(window.history.state, "", url);
    }
    void sync.discover(result ?? undefined).catch(() => {});
  }

  async function confirmFolderSync() {
    const sync = workspaceSync;
    if (!sync || auth() !== "ready") return;
    const url = await sync.confirm();
    if (url && sync === workspaceSync && auth() === "ready") window.location.assign(url);
  }

  function folderDestinationName(destination: FolderDestination) {
    if (destination.kind === "chat") return workspaceLabel("Chat");
    if (destination.kind === "personal-folder") {
      return personalFolders().find(({ id }) => id === destination.folderId)?.name ?? t("personalAllChats");
    }
    return t("personalAllChats");
  }

  function publishPersonalState(state: PersonalWorkspace) {
    setPersonalState(state);
    if (personalFolderSelection !== allChats && !state.folders.some((item) => item.id === personalFolderSelection)) {
      personalFolderSelection = allChats;
      if (workspace() === "Personal") {
        switchFolder(allChats);
        return;
      }
    }
    if (workspace() === "Personal") reloadPersonalChats();
  }

  function switchWorkspace(next: Workspace, destination?: string, keepConversation = false) {
    if (!personalChats() || workspace() === next) return;
    setWorkspaceStatus("");
    setWorkspace(next);
    const id = destination ?? (next === "Chat" ? chatFolderSelection : personalFolderSelection);
    switchFolder(id, Boolean(destination), next, keepConversation, true);
  }

  async function savePersonal<T>(
    change: (current: PersonalWorkspaceRepository) => Promise<{ state: PersonalWorkspace; value: T }>,
    onSuccess: (value: T, unchanged: boolean) => void, onError: (message: string) => void,
  ) {
    const current = repository;
    if (!current || movePending() || auth() !== "ready") return;
    const sourceWorkspace = workspace();
    const sourceFolder = folderId();
    const sourceChat = activeId();
    const isCurrent = () => current === repository && auth() === "ready";
    const sameView = () => sourceWorkspace === workspace() && sourceFolder === folderId() && sourceChat === activeId();
    workspaceRead += 1;
    setMovePending(true);
    setMoveError(undefined);
    setFolderOperationError("");
    try {
      const { state, value } = await change(current);
      if (!isCurrent()) return;
      const unchanged = sameView();
      workspaceRead += 1;
      publishPersonalState(state);
      onSuccess(value, unchanged);
    } catch (error) {
      if (isCurrent() && sameView()) onError(errorText(error));
    } finally {
      if (isCurrent()) setMovePending(false);
    }
  }

  function showMove(destination: FolderDestination) {
    const next = destination.kind === "chat" ? "Chat" : "Personal";
    const target = destination.kind === "personal-folder" ? destination.folderId : allChats;
    if (workspace() !== next) switchWorkspace(next, target, true);
    else switchFolder(target, true, next, true);
    setCompactDetails(false);
    const current = repository;
    requestAnimationFrame(() => {
      if (current !== repository || next !== workspace() || target !== folderId()) return;
      const name = next === "Chat" ? workspaceLabel("Chat") :
        personalFolders().find(({ id }) => id === target)?.name ?? t("personalAllChats");
      setWorkspaceStatus(t("movedTo", { destination: isolateText(name) }));
      conversationTitle?.focus({ preventScroll: true });
    });
  }

  function moveChat(id: string, destination: FolderDestination) {
    if (!moveDestination(id) || activeId() !== id) return Promise.resolve(false);
    let saved = false;
    return savePersonal((current) => current.move(id, destination), (_, unchanged) => {
      saved = true;
      if (unchanged) showMove(destination);
    }, () => setMoveError(id)).then(() => saved);
  }

  function selectChat(chat: Chat) {
    setSelection((current) => {
      const next = new Map(current);
      if (!next.delete(chat.id)) next.set(chat.id, chat);
      return next;
    });
  }

  async function runChatAction(chat: Chat, operation: (client: Telegram) => Promise<unknown>, done?: () => void) {
    const client = telegram;
    if (!client || chatActionBusy()) return;
    const owner = accountId;
    const isCurrent = () => client === telegram && accountId === owner && auth() === "ready";
    setChatActionBusy(true);
    setChatActionError("");
    try {
      await operation(client);
      if (isCurrent()) done?.();
    } catch (error) {
      if (isCurrent()) setChatActionError(t("chatActionFailed", { name: isolateText(chat.title), error: errorText(error) }));
    } finally {
      if (isCurrent()) setChatActionBusy(false);
    }
  }

  async function openChatFolders(chat: Chat) {
    const client = telegram;
    if (!client) return;
    const popup = { chat, kind: "folders" } as const;
    setChatActionError("");
    setAddableFolders(undefined);
    setChatPopup(popup);
    try {
      const choices = await client.foldersForChat(chat.id);
      if (chatPopup() === popup) setAddableFolders(choices);
    } catch (error) {
      if (chatPopup() === popup) {
        setAddableFolders(new Set<string>());
        setChatActionError(errorText(error));
      }
    }
  }

  function addChatToPersonalFolder(chat: Chat, folder: PersonalFolder) {
    if (!moveDestination(chat.id)) return;
    const popup = chatPopup();
    setChatActionError("");
    void savePersonal((current) => current.move(chat.id, { kind: "personal-folder", folderId: folder.id }), () => {
      if (chatPopup() === popup) setChatPopup(undefined);
    }, (error) => {
      if (chatPopup() === popup) setChatActionError(error);
    });
  }

  function chatActions(chat: Chat): ChatAction[] {
    const list = workspace() === "Chat" ? folderId() : undefined;
    const state = telegram!.chatActions(chat.id, list);
    return [
      { label: "openInNewTab", run: () => {
        const url = new URL(location.href);
        url.hash = "chat=" + chat.id;
        window.open(url.href, "_blank", "noopener");
      } },
      { label: "previewChat", run: () => setChatPopup({ chat, kind: "preview" }) },
      { label: "selectChat", run: () => selectChat(chat) },
      { label: state.unread ? "markChatRead" : "markChatUnread",
        run: () => { void runChatAction(chat, (client) => client.markChat(chat.id, !state.unread)); } },
      { label: "addChatToFolder", run: () => { void openChatFolders(chat); } },
      ...(state.canPin ? [{
        label: state.pinned ? "unpinChat" as const : "pinChat" as const,
        run: () => { void runChatAction(chat, (client) => client.pinChat(chat.id, list, !state.pinned)); },
      }] : []),
      ...(state.canMute ? [{
        label: state.muted ? "unmuteChat" as const : "muteChat" as const,
        run: () => { void runChatAction(chat, (client) => client.muteChat(chat.id, !state.muted)); },
      }] : []),
      { label: state.archived ? "unarchiveChat" : "archive",
        run: () => { void runChatAction(chat, (client) => client.addChatToList(chat.id, state.archived ? allChats : archiveChats)); } },
      ...(state.canClear ? [{
        label: "clearChatHistory" as const, danger: true,
        run: () => {
          if (!window.confirm(t("clearChatHistoryPrompt", { name: isolateText(chat.title) }))) return;
          void runChatAction(chat, (client) => client.clearHistory(chat.id), () => {
            if (activeId() === chat.id) void openChat(chat, undefined, true);
          });
        },
      }] : []),
      ...(state.canDelete ? [{
        label: "deleteChatForEveryone" as const, danger: true,
        run: () => {
          if (!window.confirm(t("deleteChatPrompt", { name: isolateText(chat.title) }))) return;
          void runChatAction(chat, (client) => client.deleteChat(chat.id), () => {
            if (activeId() === chat.id) closeConversation();
            const destination = moveDestination(chat.id);
            if (destination && destination.kind !== "chat") {
              void savePersonal((current) => current.move(chat.id, { kind: "chat" }), () => {}, setChatActionError);
            }
          });
        },
      }] : []),
    ];
  }

  async function archiveSelection() {
    const client = telegram;
    const owner = accountId;
    const selected = [...selection().values()];
    if (!client || !selected.length) return;
    const isCurrent = () => client === telegram && owner === accountId && auth() === "ready";
    const folder = folderId() === archiveChats ? allChats : archiveChats;
    const operation = async () => {
      const failed: string[] = [];
      for (const chat of selected) {
        if (!isCurrent()) return;
        try {
          const archived = client.chatActions(chat.id).archived;
          if (archived !== (folder === archiveChats)) await client.addChatToList(chat.id, folder);
          if (!isCurrent()) return;
          setSelection((current) => {
            const next = new Map(current);
            next.delete(chat.id);
            return next;
          });
        } catch { failed.push(chat.title); }
      }
      if (failed.length) throw new Error(failed.join(", "));
    };
    await runChatAction(selected[0]!, operation);
  }

  function savePersonalFolder(name: string, chatId?: string) {
    if (chatId && (!moveDestination(chatId) || activeId() !== chatId)) return Promise.resolve(false);
    const editor = chatId ? undefined : folderEditor();
    let saved = false;
    const onError = setFolderOperationError;
    const operation = editor?.kind === "rename"
      ? (current: PersonalWorkspaceRepository) => current.rename(editor.folder.id, name)
      : (current: PersonalWorkspaceRepository) => current.create(name, chatId);
    return savePersonal<PersonalFolder | void>(operation, (created, unchanged) => {
      saved = true;
      if (!unchanged) return;
      setFolderEditor(undefined);
      setRemovingFolder(undefined);
      if (created && chatId) showMove({ kind: "personal-folder", folderId: created.id });
      else if (created) switchFolder(created.id);
      if (!chatId) requestAnimationFrame(() => folderTrigger?.focus());
    }, onError).then(() => saved);
  }

  const personalFolderActions: PersonalFolderActions = {
    create: async (name) => {
      let ok = false;
      await savePersonal((current) => current.create(name), () => { ok = true; }, () => {});
      return ok;
    },
    rename: async (id, name) => {
      let ok = false;
      await savePersonal((current) => current.rename(id, name), () => { ok = true; }, () => {});
      return ok;
    },
    reorder: async (id, direction) => {
      let ok = false;
      await savePersonal((current) => current.reorder(id, direction), () => { ok = true; }, () => {});
      return ok;
    },
    remove: async (id) => {
      let ok = false;
      await savePersonal((current) => current.remove(id), () => { ok = true; }, () => {});
      return ok;
    },
  };

  function editPersonalFolder(direction: -1 | 1 | "remove") {
    const current = personalFolder();
    if (!current) return;
    void savePersonal((storage) => direction === "remove" ? storage.remove(current.id) : storage.reorder(current.id, direction),
      () => {
        if (direction === "remove") {
          setFolderPicker(false);
          requestAnimationFrame(() => folderTrigger?.focus());
        }
      }, setFolderOperationError);
  }

  async function startTelegram() {
    const attempt = ++signInAttempt;
    telegram?.close();
    telegram = undefined;
    clearTimeout(startupTimer);
    closeConversation();
    accountId = "";
    void uiLanguage().scope();
    resetWorkspaces();
    setAccount({ id: "", name: "" });
    setAccountPage(undefined);
    setTelegramChats([]);
    indexing?.stop();
    indexing = undefined;
    setFolders([]);
    setFolderCounts({});
    setFolderAppearance({ ...defaultFolderAppearance });
    updateAppearance({ ...defaultAppearance });
    wallpaperRevision += 1;
    applyWallpaperObjectUrl(undefined);
    setFolderId(allChats);
    setFolderPicker(false);
    setIndexView({ kind: "checking" });
    setIndexChats(new Set<string>());
    setIndexError("");
    setIndexPending(0);
    setIndexBusy(undefined);
    setDetailsOpen(true);
    setAttachments({});
    setPendingSends({});
    setUploads({});
    setDownloading(new Set<number>());
    setSearch("");
    setDrafts({});
    setConnection("Connecting");
    setLoadingChats(false);
    setMoreChats(true);
    setListError("");
    setChatLoadError("");
    setAuthError("");
    setPhoneChange("idle");
    setAuth("starting");
    startupTimer = window.setTimeout(() => {
      if (attempt === signInAttempt) failStartup(t("tdwebIsTakingTooLongToStartCheck"));
    }, 30000);
    try {
      const Client = await loadTdWeb();
      if (attempt !== signInAttempt) return;
      telegram = new Telegram(Client, config, {
        auth: (step, passwordHint) => {
          if (attempt !== signInAttempt) return;
          clearTimeout(startupTimer);
          setAuthError("");
          setHint(passwordHint ?? "");
          if (step === "starting" || step === "closed" || step === "ready") setPhoneChange("idle");
          setAuth(step);
          if (step === "ready") {
            restoreFolder();
            void loadWorkspaces().then(() => {
              if (attempt !== signInAttempt) return;
              void followHash();
              void indexing?.drain();
              openFolderSync();
            });
          }
          if (step === "starting" || step === "closed") {
            closeConversation();
            resetWorkspaces();
          }
          if (step === "closed") indexing?.stop();
        },
        account: (profile) => {
          const id = profile.id;
          setAccount(profile);
          if (accountId === id) {
            if (!personalChats() && !workspaceLoadError()) loadWorkspaces();
            return;
          }
          closeConversation();
          resetWorkspaces();
          setDrafts({});
          setAttachments({});
          setPendingSends({});
          setUploads({});
          accountId = id;
          void uiLanguage().scope(id);
          loadWorkspaces();
          setPreferences(readPreferences(id));
          setFolderAppearance(readFolderAppearance(id));
          setFolderCounts({});
          updateAppearance(readAppearance(id));
          void loadAccountWallpaper(id);
          indexing?.stop();
          const client = telegram;
          if (client) indexing = new FolderIndex(client, id, (pending, error) => {
            if (telegram !== client || accountId !== id || auth() !== "ready") return;
            setIndexPending(pending);
            setIndexError(error);
          }, () => {
            const sync = workspaceSync;
            if (!sync?.verified || sync.transport.account !== id || offline()) return;
            return {
              index: (folder) => sync.transport.index(folder, sync.signal),
              reserve: (folder, token, previous) => sync.transport.reserve(folder, token, previous, sync.signal),
              complete: (folder, token, channel) => sync.transport.complete(folder, token, channel, sync.signal),
            };
          });
          setIndexBusy(undefined);
          setIndexPending(0);
          setIndexError("");
          void refreshIndex();
        },
        chats: (list) => {
          setTelegramChats(list);
          if (workspace() !== "Personal") return;
          const rows = new Map(list.map((row) => [row.id, row]));
          setPersonalRows((current) => current.map((row) => rows.get(row.id) ?? row)
            .sort((a, b) => b.timestamp - a.timestamp || a.id.localeCompare(b.id)));
        },
        folders: (list) => {
          const first = folders().length === 0 && list.length > 0;
          setFolders(list);
          if (auth() !== "ready") return;
          if (first) restoreFolder(list);
          else if (chatFolderSelection !== allChats && chatFolderSelection !== archiveChats && !list.some(({ id }) => id === chatFolderSelection)) {
            chatFolderSelection = list[0]?.id ?? allChats;
            if (workspace() === "Chat") switchFolder(chatFolderSelection);
          }
          if (first) void loadWorkspaces();
        },
        folderCounts: (counts) => setFolderCounts(counts),
        connection: (state) => {
          setConnection(state);
          syncConnectionNotice(state, offline());
          if (state === "Connected" && auth() === "ready") void indexing?.drain();
        },
        message: applyMessageChange,
        error: failStartup,
      });
    } catch (error) {
      if (attempt === signInAttempt) failStartup(errorText(error));
    }
  }

  async function submitLogin(event: SubmitEvent) {
    event.preventDefault();
    const client = telegram;
    if (!client || loginBusy()) return;
    const field = (event.currentTarget as HTMLFormElement).elements.namedItem("credential") as HTMLInputElement;
    const step = loginStep();
    let value = step === "password" ? field.value : field.value.trim();
    if (!value) return;
    if (step === "phone") {
      const parsed = normalizePhoneNumber(value, phoneCountry());
      if (parsed.kind !== "ready") {
        setAuthError(parsed.kind === "choose-country"
          ? t("chooseCountryOrInternationalNumber")
          : t("checkPhoneAndCountryCode"));
        field.focus();
        return;
      }
      value = parsed.number;
      if (parsed.country) setPhoneCountry(parsed.country);
    }
    const replacingPhone = phoneChange() !== "idle";
    setAuthError("");
    setLoginBusy(true);
    if (replacingPhone) setPhoneChange("submitted");
    try {
      await client.authenticate(step, value);
      if (client !== telegram) return;
      field.value = "";
      if (replacingPhone) setPhoneChange("idle");
    } catch (error) {
      if (client === telegram) {
        if (replacingPhone && phoneChange() === "submitted") setPhoneChange("editing");
        setAuthError(errorText(error));
      }
    } finally {
      if (client === telegram) setLoginBusy(false);
    }
  }

  async function signOut() {
    const client = telegram;
    const sync = workspaceSync;
    if (!client || loginBusy()) return;
    setLoginBusy(true);
    try {
      await sync?.signOut().catch(() => {});
      if (telegram !== client) return;
      await client.signOut();
      if (telegram === client) indexing?.stop();
    } catch (error) {
      setListError(errorText(error));
    } finally {
      setLoginBusy(false);
    }
  }

  function restoreFolder(available = folders()) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(`philegram.folder.${accountId}`); } catch { /* Use the first folder. */ }
    const first = available[0]?.id;
    const id = saved && (saved === allChats || (saved === archiveChats && folderAppearance().archiveAsFolder) ||
      available.some(({ id }) => id === saved)) ? saved : first ?? allChats;
    if (workspace() === "Chat") switchFolder(id, false);
    else chatFolderSelection = id;
  }

  function switchFolder(id: string, remember = true, view = workspace(), keepConversation = false, workspaceChanged = false) {
    const changed = folderId() !== id || workspaceChanged;
    if (changed) {
      setChatMenu(undefined);
      setSelection(new Map());
    }
    setFolderId(id);
    setFolderPicker(false);
    if (changed) {
      indexRequest += 1;
      setIndexView({ kind: "checking" });
      if (!keepConversation) closeConversation();
      setFolderEditor(undefined);
      setRemovingFolder(undefined);
      setFolderOperationError("");
      setSearch("");
      setListError("");
    }
    if (view === "Chat") {
      if (id !== chatFolderSelection) setTelegramChats([]);
      chatFolderSelection = id;
      try {
        if (remember) localStorage.setItem(`philegram.folder.${accountId}`, id);
      } catch { /* The selected folder remains usable for this session. */ }
      telegram?.selectFolder(id);
      void loadMoreChats(id);
    } else {
      personalFolderSelection = id;
      reloadPersonalChats();
    }
    const current = repository;
    queueMicrotask(() => {
      if (current === repository && workspace() === view && folderId() === id) void refreshIndex(view, id);
    });
  }

  function reloadPersonalChats() {
    const request = ++chatLoad;
    queueMicrotask(() => {
      if (request !== chatLoad || workspace() !== "Personal") return;
      personalPage = 0;
      setUnavailablePersonal([]);
      const first = new Set(personalSelection().slice(0, 35));
      setPersonalRows((current) => current.filter((chat) => first.has(chat.id)));
      void loadMoreChats(folderId());
    });
  }

  async function refreshIndex(view = workspace(), id = folderId()) {
    const request = ++indexRequest;
    const current = personalFolder();
    const service = indexing;
    setIndexChats(service?.channels() ?? new Set<string>());
    setIndexView({ kind: "checking" });
    if (!current || !service || view !== "Personal" || auth() !== "ready") return;
    const currentRequest = () => request === indexRequest && service === indexing && auth() === "ready" &&
      workspace() === view && folderId() === id;
    try {
      const channel = await service.lookup(current);
      if (currentRequest()) setIndexView(channel ? { kind: "ready", channel, folder: current.id } : { kind: "missing" });
    } catch (error) {
      if (currentRequest()) setIndexView({ kind: "unavailable", channel: service.channelForFolder(current),
        error: errorText(error), setup: service.setupPending(current) });
    } finally {
      if (service === indexing) setIndexChats(service.channels());
    }
  }

  async function loadMoreChats(nextFolder?: string) {
    const client = telegram;
    const id = nextFolder ?? folderId();
    if (!client || (loadingChats() && nextFolder === undefined)) return;
    const request = ++chatLoad;
    setLoadingChats(true);
    setChatLoadError("");
    if (workspace() === "Personal") {
      const current = repository;
      const isCurrent = () => telegram === client && repository === current && chatLoad === request &&
        workspace() === "Personal" && folderId() === id;
      try {
        const selection = personalSelection();
        const fresh = selection.slice(personalPage, personalPage + 35);
        const failed = nextFolder === undefined ? unavailablePersonal() : [];
        setMoreChats(personalPage + 35 < selection.length);
        const result = await hydratePersonalChats([...new Set([...failed, ...fresh])], client, isCurrent);
        if (!isCurrent()) return;
        personalPage += fresh.length;
        setUnavailablePersonal(result.unavailable);
        setPersonalRows((current) => {
          const rows = new Map(current.map((row) => [row.id, row]));
          for (const chat of result.chats) rows.set(chat.id, chat);
          return [...rows.values()].sort((a, b) => b.timestamp - a.timestamp || a.id.localeCompare(b.id));
        });
      } finally {
        if (isCurrent()) setLoadingChats(false);
      }
      return;
    }
    setMoreChats(client.hasMoreChats(id));
    try {
      await client.loadChats(id);
      if (telegram === client && request === chatLoad) setMoreChats(client.hasMoreChats(id));
    } catch (error) {
      if (telegram === client && request === chatLoad) setChatLoadError(errorText(error));
    } finally {
      if (telegram === client && request === chatLoad) setLoadingChats(false);
    }
  }

  async function prepareIndex(action: "create" | "retry" | { replace: string }, openAfter = false) {
    const current = personalFolder();
    const service = indexing;
    if (!current || !service || indexBusy() || workspace() !== "Personal" || auth() !== "ready") return;
    indexRequest += 1;
    setIndexBusy(current.id);
    const visible = () => service === indexing && current.id === folderId() && workspace() === "Personal" && auth() === "ready";
    try {
      const channel = await service.setup(current, action);
      if (visible()) {
        await refreshIndex();
        if (openAfter && channel && visible()) await openFolderIndex(channel);
      }
      if (service === indexing) void service.drain();
    } catch (error) {
      if (visible()) setIndexView({ kind: "unavailable", channel: service.channelForFolder(current),
        error: errorText(error), setup: service.setupPending(current) });
    } finally {
      if (service === indexing) {
        setIndexChats(service.channels());
        setIndexBusy(undefined);
      }
    }
  }

  async function openFolderIndex(channel: string) {
    const current = personalFolder();
    const service = indexing;
    const client = telegram;
    if (!current || !service || !client || workspace() !== "Personal") return;
    const navigation = ++linkNavigation;
    const isCurrent = () => navigation === linkNavigation && service === indexing && client === telegram &&
      current.id === folderId() && workspace() === "Personal" && auth() === "ready";
    try {
      if (await service.lookup(current) !== channel) {
        if (isCurrent()) await refreshIndex();
        return;
      }
      const chat = await client.chat(channel);
      if (isCurrent()) await openChat(chat, "pinned", false, { folder: current.id });
    } catch (error) {
      if (isCurrent()) setIndexView({ kind: "unavailable", channel, error: errorText(error) });
    }
  }

  async function openById(id: string, message?: string, returnTo?: IndexReturn) {
    const client = telegram;
    const request = ++linkNavigation;
    if (!client) return;
    try {
      const chat = await client.chat(id);
      if (returnTo && message) await client.message(id, message);
      if (request !== linkNavigation || client !== telegram || auth() !== "ready") return;
      const state = personalState();
      const indexFolder = indexing?.channels().has(id)
        ? personalFolderForIndex(indexing.folderForChannel(id))?.id ?? allChats : undefined;
      const destination = state ? chatDestination(state, id) : undefined;
      if (indexFolder || (destination && destination.kind !== "chat")) {
        const target = indexFolder ?? (destination?.kind === "personal-folder" ? destination.folderId : allChats);
        if (workspace() !== "Personal") switchWorkspace("Personal", target);
        else if (folderId() !== target) switchFolder(target);
      } else if (state) {
        switchWorkspace("Chat");
      }
      if (returnTo && message) history.pushState(null, "", originalUrl(id, message));
      await openChat(chat, message ? { message } : undefined, false, { folder: indexFolder, returnTo });
    } catch (error) {
      if (request !== linkNavigation || client !== telegram) return;
      if (returnTo) setConversationError(t("couldnTOpenTheOriginalPostOpenOriginal"));
      else {
        setListError(errorText(error));
        if (mobileOpen()) setConversationError(errorText(error));
      }
    }
  }

  async function followHash() {
    if (auth() !== "ready") return;
    const chat = /^#chat=(-?[1-9]\d*)$/.exec(location.hash)?.[1];
    if (chat && Number.isSafeInteger(Number(chat))) {
      await openById(chat);
      return;
    }
    const target = originalTarget(location.hash);
    if (!target) return;
    await openById(target.chat, target.message);
  }

  function scrollToLatest() {
    const request = revision;
    requestAnimationFrame(() => {
      if (scrollPane && request === revision) scrollPane.scrollTop = scrollPane.scrollHeight;
    });
  }

  function applyMessageChange(change: MessageChange) {
    if (change.chatId !== currentId) return;
    if ("removeIds" in change) {
      change.removeIds.forEach((id) => removed.add(id));
      setMessages((rows) => rows.filter((row) => !removed.has(row.id)));
      return;
    }
    if (jumped() && !change.edit && !messages().some((row) => row.id === change.message.id || row.id === change.replaceId)) return;
    if (change.edit) {
      edited.set(change.message.id, change.message);
      setMessages((rows) => currentMessages(rows));
      return;
    }
    const oldId = change.replaceId;
    if (oldId && oldId !== change.message.id) removed.add(oldId);
    const nearBottom = !scrollPane || scrollPane.scrollHeight - scrollPane.scrollTop - scrollPane.clientHeight < 110;
    setMessages((rows) => mergeMessages(
      rows.filter((row) => !removed.has(row.id)),
      currentMessages([change.message]),
    ));
    if (nearBottom && !jumped() && !findMode()) scrollToLatest();
  }

  function currentMessages(items: readonly Message[]) {
    return items.filter((item) => !removed.has(item.id)).map((item) => {
      const update = edited.get(item.id);
      return update ? { ...item, text: update.text, links: update.links, linkPreview: update.linkPreview, attachment: update.attachment,
        protected: update.protected || item.protected } : item;
    });
  }

  async function openChat(chat: Chat, start?: ConversationStart, reload = false, navigation?: IndexNavigation) {
    linkNavigation += 1;
    setFolderPicker(false);
    setMobileOpen(true);
    setOutsideChat(chat);
    setFindMode(undefined);
    const client = telegram;
    if (!client) return;
    requestAnimationFrame(() => {
      if (currentId === chat.id && !findMode()) conversationTitle?.focus({ preventScroll: true });
      refreshVisibility();
    });
    if (currentId === chat.id && !start && !reload) return;
    const previous = currentId;
    const request = ++revision;
    currentId = chat.id;
    const showIndex = Boolean(navigation?.folder) || indexChats().has(chat.id);
    setIndexConversation(showIndex ? chat.id : undefined);
    indexConversationFolder = showIndex ? navigation?.folder ?? (chat.id === previous ? indexConversationFolder : undefined) ??
      personalFolderForIndex(indexing?.folderForChannel(chat.id))?.id : undefined;
    if (navigation || chat.id !== previous) setIndexReturn(navigation?.returnTo);
    setJumped(start === "pinned" ? undefined : start?.message);
    lastTyping = 0;
    removed.clear();
    edited.clear();
    viewed.clear();
    setActiveId(chat.id);
    setMessages([]);
    setAds(noAds);
    setConversationError("");
    setHistoryError(undefined);
    setEarlierError("");
    setMoreHistory(false);
    setHistoryBusy(true);
    if (previous !== chat.id) {
      if (previous) void client.closeChat(previous).catch(() => {});
      void client.openChat(chat.id).catch(() => {});
    }
    if (chat.kind === "Channel" && !start) {
      void client.sponsored(chat.id).then((sponsored) => {
        if (revision === request) setAds(sponsored);
      }).catch(() => {});
    }
    let receivedHistory = false;
    if (!start) {
      void client.history(chat.id, undefined, true).then((items) => {
        if (revision !== request || receivedHistory || !items.length) return;
        const wasEmpty = messages().length === 0;
        setMessages((rows) => mergeMessages(currentMessages(items), rows));
        setMoreHistory(true);
        if (wasEmpty) scrollToLatest();
      }).catch(() => {});
    }
    try {
      const target = start === "pinned" ? await client.pinnedMessage(chat.id) : start?.message;
      if (revision !== request) return;
      if (start === "pinned" && (!target || typeof target === "string" || !isIndexPost(target))) {
        throw new InterfaceError("couldnTLoadThisFolderSIndex");
      }
      const targetId = typeof target === "string" ? target : target?.id;
      if (targetId && start === "pinned") {
        setJumped(targetId);
        setMessages([]);
      }
      const items = await (target ? client.aroundMessage(chat.id, target) : client.history(chat.id));
      if (revision !== request) return;
      receivedHistory = items.length > 0;
      const nearBottom = !scrollPane || scrollPane.scrollHeight - scrollPane.scrollTop - scrollPane.clientHeight < 110;
      setMessages((rows) => mergeMessages(currentMessages(items), rows));
      setMoreHistory(items.length > 0 || messages().length > 0);
      if (targetId) requestAnimationFrame(() => {
        if (request !== revision) return;
        const post = document.getElementById(`message-${targetId}`);
        if (!post) return;
        const atStart = start === "pinned" || post.offsetHeight > (scrollPane?.clientHeight ?? 0);
        post.scrollIntoView({ block: atStart ? "start" : "center" });
        if (!findMode()) {
          const link = navigation?.focusLink && Array.from(post.querySelectorAll("a")).find((item) => item.href === navigation.focusLink);
          (link || post).focus({ preventScroll: true });
        }
      });
      else {
        if (nearBottom) scrollToLatest();
        // TDLib can return just the last cached post while it fetches the rest.
        if (items.length === 1 && messages().length <= 1) {
          const earlier = await client.history(chat.id, items[0].id);
          if (revision !== request) return;
          setMoreHistory(earlier.length > 0);
          setMessages((rows) => mergeMessages(currentMessages(earlier), rows));
          if (nearBottom) scrollToLatest();
        }
      }
    } catch (error) {
      if (request !== revision) return;
      if (receivedHistory) setEarlierError(errorText(error));
      else setHistoryError({ text: errorText(error), start });
    } finally {
      if (request === revision) setHistoryBusy(false);
    }
  }

  function closeConversation() {
    revision += 1;
    const previous = currentId;
    currentId = undefined;
    linkNavigation += 1;
    setActiveId(undefined);
    setIndexConversation(undefined);
    setIndexReturn(undefined);
    indexConversationFolder = undefined;
    setOutsideChat(undefined);
    setFindMode(undefined);
    setJumped(undefined);
    setMobileOpen(false);
    setCompactDetails(false);
    setMoveError(undefined);
    if (previous) void telegram?.closeChat(previous).catch(() => {});
  }

  function closeFind() {
    const mode = findMode();
    if (!mode) return;
    setFindMode(undefined);
    requestAnimationFrame(() => {
      document.getElementById(`tool-${mode.toLowerCase()}`)?.focus({ preventScroll: true });
      refreshVisibility();
    });
  }

  function closeDetails() {
    if (wideWorkspace()) setDetailsOpen(false);
    else setCompactDetails(false);
    requestAnimationFrame(() => document.getElementById("tool-details")?.focus({ preventScroll: true }));
  }

  function findFromDetails(mode: "Search" | "Files") {
    setCompactDetails(false);
    setFindMode(mode);
  }

  function toggleDetails() {
    if (detailsChat()) {
      closeDetails();
    } else if (wideWorkspace()) {
      setDetailsOpen(true);
    } else {
      setCompactDetails(true);
      requestAnimationFrame(() => document.getElementById("close-chat-details")?.focus({ preventScroll: true }));
    }
  }

  function backFromConversation() {
    if (findMode()) {
      closeFind();
      return;
    }
    const returnTo = indexReturn();
    if (returnTo) {
      void returnToIndex(returnTo);
      return;
    }
    const id = currentId;
    const fromIndex = Boolean(indexConversation());
    closeConversation();
    if (fromIndex && originalTarget(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    requestAnimationFrame(() => {
      (document.getElementById(`chat-row-${id}`) ?? (id && indexChats().has(id) ? document.getElementById("folder-index-open") : null)
        ?? folderTrigger)?.focus({ preventScroll: true });
    });
  }

  async function returnToIndex(origin: IndexReturn) {
    const client = telegram;
    const request = ++linkNavigation;
    if (!client) return;
    try {
      const [chat, section] = await Promise.all([client.chat(origin.channel), client.message(origin.channel, origin.section)]);
      if (request !== linkNavigation || client !== telegram || auth() !== "ready") return;
      if (!isIndexPost(section)) throw new InterfaceError("indexSectionUnavailable");
      const target = personalFolderForIndex(origin.folder)?.id ?? allChats;
      if (workspace() !== "Personal") switchWorkspace("Personal", target);
      else if (folderId() !== target) switchFolder(target);
      history.replaceState(null, "", originalUrl(origin.channel, origin.section));
      await openChat(chat, { message: origin.section }, false, { folder: target, focusLink: origin.link });
    } catch {
      if (request === linkNavigation && client === telegram) {
        setConversationError(t("couldnTReturnToThisIndexSectionUse"));
      }
    }
  }

  async function loadEarlier() {
    const id = currentId;
    const first = messages()[0]?.id;
    if (!id || !first || historyBusy() || !telegram) return;
    const request = revision;
    const height = scrollPane?.scrollHeight ?? 0;
    const scroll = scrollPane?.scrollTop ?? 0;
    setHistoryBusy(true);
    setEarlierError("");
    try {
      const items = await telegram.history(id, first);
      if (request !== revision) return;
      setMoreHistory(items.length > 0);
      setMessages((rows) => mergeMessages(currentMessages(items), rows));
      requestAnimationFrame(() => {
        if (scrollPane && revision === request) scrollPane.scrollTop = scroll + scrollPane.scrollHeight - height;
      });
    } catch (error) {
      if (request === revision) setEarlierError(errorText(error));
    } finally {
      if (request === revision) setHistoryBusy(false);
    }
  }

  function setAttachment(file: File | undefined, kind?: FileKind) {
    const id = currentId;
    if (!id) return;
    const detected = file?.type.startsWith("video/") ? "Videos" :
      file?.type.startsWith("audio/") ? "Audio" :
      /^image\/(jpeg|png|webp)$/i.test(file?.type ?? "") ? "Photos" : "Documents";
    setAttachments((current) => {
      const next = { ...current };
      if (file) next[id] = { file, kind: kind ?? detected };
      else delete next[id];
      return next;
    });
  }

  async function download(file: Attachment) {
    const client = telegram;
    if (!client || downloading().has(file.id)) return;
    setDownloading((ids) => new Set(ids).add(file.id));
    try {
      const blob = await client.download(file);
      if (client !== telegram) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (error) {
      if (client === telegram) setConversationError(errorText(error));
    } finally {
      if (client === telegram) setDownloading((ids) => new Set([...ids].filter((id) => id !== file.id)));
    }
  }

  function messageSegments(message: Message) {
    const pieces: Array<{ text: string; url?: string }> = [];
    let from = 0;
    for (const link of message.links ?? []) {
      if (link.offset < from || link.offset + link.length > message.text.length) continue;
      if (link.offset > from) pieces.push({ text: message.text.slice(from, link.offset) });
      pieces.push({ text: message.text.slice(link.offset, link.offset + link.length), url: link.url });
      from = link.offset + link.length;
    }
    if (from < message.text.length) pieces.push({ text: message.text.slice(from) });
    return pieces;
  }

  async function openIndexSection(url: URL, channel: string, folder: string) {
    const client = telegram;
    const chat = active();
    const request = ++linkNavigation;
    if (!client || chat?.id !== channel) return;
    try {
      const ownLink = url.origin === location.origin && url.pathname === location.pathname;
      const target = ownLink ? originalTarget(url.hash) : await client.resolveMessageLink(url.href);
      if (request !== linkNavigation || client !== telegram || auth() !== "ready") return;
      if (target?.chat !== channel) throw new InterfaceError("indexSectionUnavailable");
      const section = await client.message(channel, target.message);
      if (request !== linkNavigation || client !== telegram || auth() !== "ready") return;
      if (!isIndexPost(section)) throw new InterfaceError("indexSectionUnavailable");
      history.pushState(null, "", originalUrl(channel, target.message));
      await openChat(chat, { message: target.message }, false, { folder });
    } catch {
      if (request === linkNavigation && client === telegram) {
        setConversationError(t("couldnTOpenThisIndexSectionSelectPrevious"));
      }
    }
  }

  function navigateMessageLink(event: MouseEvent, value: string, source?: Message, label?: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const url = new URL(value);
    const ownLink = url.origin === location.origin && url.pathname === location.pathname;
    const target = ownLink ? originalTarget(url.hash) : undefined;
    const channel = indexConversation();
    const originFolder = indexConversationFolder;
    if (channel && originFolder && source && isIndexPost(source)) {
      if (label === "Previous sections" && (ownLink || (url.origin === "https://t.me" &&
          /^\/(?:c\/\d+|[a-z0-9_]+)\/\d+\/?$/i.test(url.pathname)))) {
        event.preventDefault();
        void openIndexSection(url, channel, originFolder);
        return;
      }
      if (label === "Open original" && target && target.chat !== channel) {
        event.preventDefault();
        void openById(target.chat, target.message, { channel, folder: originFolder, section: source.id, link: url.href });
        return;
      }
    }
    if (!target) return;
    event.preventDefault();
    if (url.hash !== location.hash) history.pushState(null, "", url.hash);
    void openById(target.chat, target.message);
  }

  function updateDraft(text: string, typing = false) {
    const id = currentId;
    if (!id) return;
    setDrafts((byChat) => ({ ...byChat, [id]: text }));
    if (typing && text.trim() && Date.now() - lastTyping >= 4000) {
      lastTyping = Date.now();
      void telegram?.typing(id).catch(() => {});
    }
  }

  function clearUpload(id: string) {
    setUploads((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function sendMessage(event: Event) {
    event.preventDefault();
    const chat = active();
    const text = draft().trim();
    const item = attachment();
    const client = telegram;
    const index = indexView();
    if (!client || !chat?.writable || indexChats().has(chat.id) || (!text && !item) || sending() || (item && upload())) return;
    const id = chat.id;
    const sendAccount = accountId;
    const sendView = revision;
    const service = indexing;
    const origin = personalFolder();
    const publishIndex = workspace() === "Personal" && origin && index.kind === "ready" &&
      index.folder === origin.id && belongsToWorkspace(id) ? service?.captureSend(origin, index.channel, chat) : undefined;
    const sameSession = () => telegram === client && accountId === sendAccount && indexing === service && auth() === "ready";
    const sameView = () => sameSession() && revision === sendView && currentId === id;
    setPendingSends((current) => ({ ...current, [id]: true }));
    setConversationError("");
    let released = false;
    let pendingId: string | undefined;

    function releaseComposer() {
      if (released || !sameSession()) return;
      released = true;
      setPendingSends((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }

    function clearSentDraft() {
      setDrafts((byChat) => (byChat[id] ?? "").trim() === text ? { ...byChat, [id]: "" } : byChat);
      if (item) setAttachments((byChat) => {
        if (byChat[id] !== item) return byChat;
        const next = { ...byChat };
        delete next[id];
        return next;
      });
    }

    try {
      const message = await client.sendPost(id, text, item?.file, item?.kind, (percent) => {
        if (!sameSession()) return;
        setUploads((current) => {
          const transfer = current[id];
          if (!transfer) return current;
          return { ...current, [id]: { ...transfer, percent } };
        });
      }, (pending) => {
        if (!sameSession()) return;
        pendingId = pending.id;
        if (item) setUploads((current) => ({ ...current, [id]: { item, caption: text } }));
        if (sameView() && !jumped()) {
          setMessages((rows) => mergeMessages(rows, [pending]));
          if (!findMode()) scrollToLatest();
        }
        clearSentDraft();
        releaseComposer();
      }, preferences());
      if (!sameSession()) return;
      if (item) clearUpload(id);
      if (!released) clearSentDraft();
      publishIndex?.(message);
      if (sameView() && !removed.has(message.id)) {
        if (!jumped()) setMessages((rows) => mergeMessages(rows.filter((row) => row.id !== pendingId), [message]));
        else if (!findMode()) void openChat(chat, undefined, true);
      }
    } catch (error) {
      if (!sameSession()) return;
      if (item && released) {
        setUploads((current) => ({ ...current, [id]: { item, caption: text, error: errorText(error) } }));
      } else if (sameView()) setConversationError(errorText(error));
    } finally {
      releaseComposer();
    }
  }

  function visitSponsor(chatId: string, sponsor: SponsoredMessage) {
    let url: URL;
    try {
      url = new URL(sponsor.url);
    } catch {
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return;
    if (url.hostname !== "t.me" && url.hostname !== "telegram.org" && !window.confirm(t("openHost", { host: url.hostname }))) return;
    window.open(url.href, "_blank", "noopener,noreferrer");
    void telegram?.clickSponsored(chatId, sponsor.id).catch(() => {});
  }

  function Sponsor(props: { ad: SponsoredMessage; chatId: string }) {
    const sponsorRef = messageRef(() => props.chatId, () => props.ad.id, true);
    return (
      <article class="sponsored">
        <div ref={sponsorRef}>
          <p class="sponsored-label">{t("sponsored")}</p>
          <strong>{props.ad.title}</strong>
          <p>{props.ad.text}</p>
        </div>
        <Show when={props.ad.details}>
          <details><summary>{t("sponsorInformation")}</summary><p>{props.ad.details}</p></details>
        </Show>
        <Show when={props.ad.url}>
          <button type="button" class="text-action" onClick={() => visitSponsor(props.chatId, props.ad)}>
            {props.ad.button || "View sponsor"}
          </button>
        </Show>
      </article>
    );
  }

  return (
    <div
      class={{ shell: true, "shell--workspace": auth() === "ready",
        "use-system-fonts": preferences().systemFonts, "reduce-motion": reducedMotion() }}
      style={auth() === "ready" ? shellThemeStyle() : undefined}
      data-chat-list-style={appearance().chatListStyle}
    >
      <Show when={auth() === "ready"}><header class="topbar" inert={!!accountPage()}>
        <div class="brand">
          <button class="brand-mark" type="button" aria-label={t("openMenu")} onClick={() => setAccountPage("Menu")}>
            <img src={brandImage} width="26" height="26" alt="" />
          </button>
          <span>Philegram</span>
        </div>
        <div class="workspace-switch" role="group" aria-label={t("workspace")}>
          <For each={workspaces}>{(option) => <button id={`workspace-${option}`} type="button"
            aria-pressed={workspace() === option ? "true" : "false"} disabled={!personalChats()}
            onClick={(event) => {
              switchWorkspace(option);
              event.currentTarget.focus({ preventScroll: true });
            }}>{workspaceLabel(option)}</button>}</For>
        </div>
      </header></Show>
      <Show when={auth() === "ready"} fallback={
        <div class="signin-wrap"><main class="signin">
          <div class="signin-head">
            <img class="signin-mark" src={brandImage} width="48" height="48" alt="" />
            <h1>{configured ? t("welcomeBack") : t("setUpTelegram")}</h1>
            <Show when={authField()}>{(field) => <p class="signin-subtitle">{t(field().subtitle)}</p>}</Show>
          </div>
          <Show when={!configured}>
            <Show
              when={import.meta.env.DEV}
              fallback={<p>{t("thisPhilegramDeploymentIsMissingItsTelegramApiConfiguration")}</p>}
            >
              <p>{t("addYourTelegramApplicationIdAndHashTo2", { file: ".env.local" })}</p>
              <a class="text-action" href="https://my.telegram.org/apps" target="_blank" rel="noopener noreferrer">{t("registerATelegramApp")}</a>
            </Show>
          </Show>
          <Show when={configured && auth() === "starting" && !authError()}>
            <p role="status">{t("startingTelegram")}</p>
          </Show>
          <Show when={auth() === "registration" && phoneChange() === "idle"}>
            <p>{t("createYourAccountInAnOfficialTelegramAppThen")}</p>
          </Show>
          <Show when={auth() === "premium" && phoneChange() === "idle"}>
            <p>{t("telegramRequiresAPurchaseToContinueWithThisNumber")}</p>
          </Show>
          <Show when={auth() === "unavailable"}><p>{t("telegramRequestedASignInStepThisClientDoes")}</p></Show>
          <Show when={auth() === "closed"}><p>{t("theTelegramSessionIsClosed")}</p></Show>
          <Show when={authField()} keyed>
            {(field) => <form class="sign-in-form" onSubmit={(event) => { void submitLogin(event); }}>
              <Show when={loginStep() === "phone"} fallback={
                <>
                  <label for="credential">{t(field.label)}</label>
                  <input id="credential" name="credential" type={field.type} autocomplete={field.autocomplete}
                    inputmode={loginStep() === "code" || loginStep() === "email-code" ? "numeric" : undefined}
                    required />
                </>
              }>
                <PhoneLoginField country={phoneCountry()} chooseCountry={(country) => {
                  setPhoneCountry(country);
                  setAuthError("");
                }} editNumber={() => setAuthError("")} busy={loginBusy()} error={Boolean(authError())} />
              </Show>
              <Show when={loginStep() === "password" && hint()}><p>{t("passwordHint")} {hint()}</p></Show>
              <button class="send-button" type="submit" disabled={loginBusy()}>
                {phoneChange() === "idle" ? t(field.button) : t("sendCode")}
              </button>
            </form>}
          </Show>
          <Show when={authError()}><p id="signin-error" class="error-text" role="alert">{authError()}</p></Show>
          <div class="sign-in-actions">
            <Show when={canChangePhone() && phoneChange() === "idle"}>
              <button class="text-action" type="button" disabled={loginBusy()} onClick={() => editPhoneNumber(true)}>
                {t("changePhoneNumber")}
              </button>
            </Show>
            <Show when={phoneChange() === "editing"}>
              <button class="text-action" type="button" onClick={() => editPhoneNumber(false)}>{t("cancel")}</button>
            </Show>
            <Show when={configured && auth() !== "phone" && phoneChange() !== "editing" &&
              (auth() !== "starting" || authError())}>
              <button class="text-action" type="button" disabled={loginBusy()} onClick={() => { void startTelegram(); }}>
                {auth() === "closed" ? t("signIn") : t("restartSignIn")}
              </button>
            </Show>
          </div>
        </main><p class="signin-note">{t("yourTelegramSessionStaysStoredLocallyInThisBrowser")}</p></div>
      }>
        <main class={{
          workspace: true,
          "workspace--conversation": mobileOpen(),
          "workspace--details": wideWorkspace() && Boolean(detailsChat()),
          "workspace--folders-top": folderAppearance().position === "top",
        }}>
          <p class="sr-only" role="status">{workspaceStatus()}</p>
          <Show when={connectionNotice()}>
            {(label) => (
              <div class="workspace-connection" role="status" aria-live="polite">
                <span class="connection-spinner" aria-hidden="true" />
                <span>{label() === "Connecting" ? t("connecting") : t("waitingForNetwork")}</span>
              </div>
            )}
          </Show>
          <Show when={accountPage()}>
            {(page) => <AccountMenu client={telegram!} account={account()} page={page()} preferences={preferences()}
              connection={connection()} update={setPreferences} busy={loginBusy()}
              folderAppearance={folderAppearance()} updateFolderAppearance={updateFolderAppearance}
              appearance={appearance()} updateAppearance={updateAppearance}
              wallpaperUrl={wallpaperUrl()} saveWallpaper={persistWallpaper} removeWallpaper={clearAccountWallpaper}
              telegramFolders={folders()} personalFolders={personalFolders()}
              personalFolderActions={personalFolderActions}
              personalFolderSync={<PersonalSync view={syncView()} chatName={(id) =>
                [...personalRows(), ...telegramChats()].find((item) => item.id === id)?.title ?? t("chatId", { id })}
                destinationName={folderDestinationName} confirm={() => { void confirmFolderSync(); }}
                retry={() => { void workspaceSync?.sync(); }}
                resolve={async (id, choice) => { await workspaceSync?.resolve(id, choice); }} />}
              close={() => setAccountPage(undefined)}
              signOut={() => { setAccountPage(undefined); void signOut(); }} />}
          </Show>
          <aside inert={!!accountPage() || detailsOverlay()} class="workspace-rail" aria-label={t("workspaceNavigation")}>
            <div class="rail-brand">
              <button type="button" class="brand-mark" aria-label={t("openMenu")} title={t("menu")}
                onClick={() => setAccountPage("Menu")}><img src={brandImage} width="26" height="26" alt="" /></button>
            </div>
            <nav class={{
              "rail-folders": true,
              "rail-folders--active-labels": folderAppearance().labels === "active",
              "rail-folders--icons-only": folderAppearance().labels === "icons",
            }} aria-label={workspace() === "Chat" ? t("telegramFolders") : t("personalFolders")}>
              <For each={[{ id: allChats, name: "All Chats" }, ...workspaceFolders()]} keyed={(item) => item.id}>
                {(item) => <button class="rail-folder" type="button" aria-current={item().id === folderId() ? "true" : undefined}
                  aria-label={folderLabel(item())} title={folderLabel(item())} onClick={() => switchFolder(item().id)}>
                  <span class={item().id === allChats ? "icon icon--layers" : item().id === archiveChats ? "icon icon--archive" : "icon icon--folder"} aria-hidden="true" />
                  <span class="rail-folder-label">{folderLabel(item())}</span>
                  <Show when={folderBadge(item().id) !== undefined}>
                    <span class="rail-folder-badge">{folderBadge(item().id)}</span>
                  </Show>
                </button>}
              </For>
            </nav>
            <button type="button" class="rail-account" title={account().name} aria-label={t("openProfileAndSettings")}
              onClick={() => setAccountPage("Profile")}>
              <Avatar client={telegram!} photo={account()} name={account().name} />
              <i data-state={connection()} aria-hidden="true" />
            </button>
          </aside>
          <aside inert={!!accountPage() || detailsOverlay()} class="sidebar" aria-label={workspace() === "Chat" ? t("chatWorkspaceConversations") : t("personalWorkspaceConversations")}>
            <header class="sidebar-heading">
              <div class="sidebar-chat-tools">
                <div class="folder-switcher" ref={(element) => { folderSwitcher = element; }}
                  onFocusOut={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFolderPicker(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Escape" || !folderPicker()) return;
                    event.preventDefault();
                    setFolderPicker(false);
                    folderTrigger?.focus();
                  }}>
                  <h1>
                    <button class="folder-trigger" type="button" aria-expanded={folderPicker() ? "true" : "false"}
                      aria-controls="folder-options" ref={(element) => { folderTrigger = element; }}
                      onClick={() => setFolderPicker(!folderPicker())}>
                      <bdi>{folder() ? folderLabel(folder()!) : t("allChats")}</bdi>
                      <span class={{ icon: true, "icon--chevron": true, "icon--open": folderPicker() }} aria-hidden="true" />
                    </button>
                  </h1>
                  <Show when={folderPicker()}>
                    <ul id="folder-options" class="folder-options" aria-label={workspace() === "Chat" ? t("telegramFolders") : t("personalFolders")}>
                      <For each={[{ id: allChats, name: "All Chats" }, ...workspaceFolders()]} keyed={(item) => item.id}>
                        {(item) => <li><button type="button" aria-current={item().id === folderId() ? "true" : undefined}
                          onClick={() => {
                            switchFolder(item().id);
                            folderTrigger?.focus();
                          }}>
                          <span>{folderLabel(item())}</span>
                          <Show when={folderBadge(item().id) !== undefined}>
                            <span class="folder-option-badge">{folderBadge(item().id)}</span>
                          </Show>
                        </button></li>}
                      </For>
                    </ul>
                  </Show>
                </div>
                <button class="chat-create-button" type="button" aria-label={t("createConversation")}
                  title={t("createConversation")} aria-haspopup="dialog" onClick={() => setCreationOpen(true)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4m-2-6 1-1a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3l-1 1" /></svg>
                </button>
              </div>
              <Show when={workspace() === "Personal"}>
                <div class="personal-folder-actions">
                  <div class="personal-folder-controls">
                    <button id="personal-create-folder" class="text-action" type="button" disabled={movePending()}
                      onClick={() => {
                        setFolderOperationError("");
                        setRemovingFolder(undefined);
                        setFolderEditor({ kind: "create" });
                      }}>{t("createFolder")}</button>
                    <span>{personalSelection().length === 1 ? t("label1Chat") : t("countChats", { count: uiLanguage().formatNumber(personalSelection().length) })}</span>
                  </div>
                  <Show when={personalFolder()?.id} keyed>
                    {(selectedId) => <details class="personal-manage-folder">
                      <summary>{t("manageFolder")}</summary>
                      <div class="personal-folder-controls">
                        <button id="personal-rename-folder" class="text-action" type="button" disabled={movePending()}
                          onClick={() => {
                            setRemovingFolder(undefined);
                            setFolderOperationError("");
                            const selected = personalFolder();
                            if (selected) setFolderEditor({ kind: "rename", folder: selected });
                          }}>{t("renameFolder")}</button>
                        <button class="text-action" type="button" disabled={movePending() || personalFolders()[0]?.id === selectedId}
                          onClick={() => editPersonalFolder(-1)}>{t("moveUp")}</button>
                        <button class="text-action" type="button" disabled={movePending() || personalFolders().at(-1)?.id === selectedId}
                          onClick={() => editPersonalFolder(1)}>{t("moveDown")}</button>
                        <button class="text-action" type="button" disabled={movePending()}
                          onClick={() => {
                            setFolderEditor(undefined);
                            setFolderOperationError("");
                            setRemovingFolder(selectedId);
                          }}>{t("removeFolder")}</button>
                      </div>
                      <Show when={removingFolder() === selectedId}>
                        <p>{t("removeNameConversationsWillRemainInYourAccount", { name: isolateText(personalFolder()?.name ?? "") })}</p>
                        <div class="personal-folder-controls">
                          <button class="text-action" type="button" disabled={movePending()}
                            onClick={() => editPersonalFolder("remove")}>{t("removeFolder")}</button>
                          <button class="text-action" type="button" disabled={movePending()}
                            onClick={() => setRemovingFolder(undefined)}>{t("keepFolder")}</button>
                        </div>
                      </Show>
                    </details>}
                  </Show>
                  <Show when={folderEditor()} keyed>
                    {(editor) => <PersonalFolderNameForm value={editor.kind === "rename" ? editor.folder.name : ""}
                      action={editor.kind === "rename" ? t("saveFolderName") : t("createFolder")} busy={movePending()}
                      error={folderOperationError()} submit={(name) => { void savePersonalFolder(name); }}
                      cancel={() => {
                        setFolderEditor(undefined);
                        setFolderOperationError("");
                        document.getElementById(editor.kind === "rename" ? "personal-rename-folder" : "personal-create-folder")?.focus();
                      }} />}
                  </Show>
                  <Show when={!folderEditor() && folderOperationError()}>
                    <p class="error-text" role="alert">{folderOperationError()}</p>
                  </Show>
                </div>
                <div class="folder-index-control">
                  <Show when={folder()} fallback={<p>{t("chooseAFolderToOpenOrCreateItsIndex")}</p>}>
                    <button id="folder-index-open" class="folder-index-action" type="button"
                      aria-disabled={indexBusy() || indexView().kind === "checking" ? "true" : "false"}
                      onClick={() => {
                        const view = indexView();
                        if (indexBusy()) return;
                        if (view.kind === "ready") void openFolderIndex(view.channel);
                        if (view.kind === "missing") void prepareIndex("create");
                        if (view.kind === "unavailable") void prepareIndex("retry", Boolean(view.channel && !view.setup));
                      }}>
                      <span class="icon icon--index" aria-hidden="true" />
                      <span>{indexBusy() === folderId() ? t("preparingIndexChannel") :
                        indexView().kind === "ready" ? t("openFolderIndex") :
                        indexView().kind === "missing" ? t("createIndexChannel") :
                        unavailableIndex() ? (unavailableIndex()?.setup || !unavailableIndex()?.channel ?
                          "Retry index setup" : "Retry opening index") : t("checkingForAFolderIndex")}</span>
                    </button>
                    <Show when={indexBusy() === folderId()}><span class="sr-only" role="status">{t("preparingIndexChannel")}</span></Show>
                    <Show when={unavailableIndex()}>
                      {(problem) => <>
                        <p class="error-text" role="alert">{problem().setup ? t("couldnTPrepareThisFolderSIndex") :
                          t("thisFolderSIndexIsUnavailable")} {problem().error}</p>
                        <Show when={!problem().setup && problem().channel} keyed>
                          {(channel) => <button class="folder-index-action" type="button" disabled={Boolean(indexBusy())} onClick={() => {
                            if (window.confirm("Create a new private index for this folder? Pending updates will stay with the previous index.")) {
                              void prepareIndex({ replace: channel });
                            }
                          }}>{t("createReplacementIndex")}</button>}
                        </Show>
                      </>}
                    </Show>
                  </Show>
                </div>
              </Show>
              <label class="search">
                <span class="icon icon--search" aria-hidden="true" />
                <input ref={(element) => { searchField = element; }} type="search" value={search()}
                  onInput={(event) => { setSearch(event.currentTarget.value); }}
                  placeholder={t("findAChat")} aria-label={t("findAChatInThisFolder")} />
              </label>
            </header>

            <div class="sidebar-scroll">
              <Show when={selection().size > 0}>
                <div class="chat-selection">
                  <span role="status">{t("countSelectedChats", { count: uiLanguage().formatNumber(selection().size) })}</span>
                  <button class="text-action" type="button" disabled={chatActionBusy()} onClick={() => { void archiveSelection(); }}>
                    {t(folderId() === archiveChats ? "unarchiveChat" : "archiveSelectedChats")}
                  </button>
                  <button class="text-action" type="button" disabled={chatActionBusy()}
                    onClick={() => setSelection(new Map())}>{t("deselectChats")}</button>
                </div>
              </Show>
              <Show when={chatActionError() && chatPopup()?.kind !== "folders"}>
                <p class="list-empty error-text" role="alert">{chatActionError()}</p>
              </Show>
              <ul class="chat-list">
                <For each={matchingChats()} keyed={(chat) => chat.id}>
                  {(chat) => <ChatRow client={telegram!} chat={chat()} active={activeId() === chat().id} showPreview={preferences().chatPreviews}
                    selected={selection().size ? selection().has(chat().id) : undefined}
                    actions={(anchor) => { if (!chatActionBusy()) setChatMenu({ chat: chat(), anchor }); }}
                    open={() => {
                      if (selection().size) { if (!chatActionBusy()) selectChat(chat()); }
                      else void openChat(chat());
                    }} />}
                </For>
              </ul>
              <Show when={workspaceLoadError()}>
                <p class="list-empty error-text" role="alert">{t("couldnTLoadYourWorkspaces")}</p>
                <button class="text-action list-action" type="button" onClick={() => {
                  void loadWorkspaces().then(() => {
                    if (personalChats()) requestAnimationFrame(() => document.getElementById(`workspace-${workspace()}`)?.focus());
                  });
                }}>{t("reloadWorkspaces")}</button>
              </Show>
              <Show when={!workspaceLoadError() && (!personalChats() || loadingChats())}>
                <p class="list-empty" role="status">{t("loadingChats")}</p>
              </Show>
              <Show when={personalChats() && !matchingChats().length && !loadingChats() && !workspaceHasMoreChats() &&
                !chatLoadError() && !unavailablePersonal().length}>
                <div class="workspace-empty" role="status">
                  <Show when={!search().trim()} fallback={<h2>{t("noMatchingChats")}</h2>}>
                    <Show when={workspace() === "Personal"} fallback={<>
                      <h2>{t("noChatsInThisView")}</h2>
                      <p>{t("switchToPersonalOrChooseAnotherFolder")}</p>
                    </>}>
                      <Show when={personalChats()?.size && folderId() !== allChats} fallback={<>
                        <h2>{t("noPersonalChatsYet")}</h2>
                        <p>{t("openAChatInChatThenChooseMoveTo")}</p>
                      </>}>
                        <h2>{t("noPersonalChatsInThisFolder")}</h2>
                        <p>{t("chooseAllChatsToSeeYourOtherPersonalChats")}</p>
                      </Show>
                    </Show>
                  </Show>
                </div>
              </Show>
              <Show when={workspace() === "Personal" && Boolean(unavailablePersonal().length)}>
                <p class="list-empty error-text" role="status">{t("someAssignedChatsAreUnavailableTheirFolderAssignmentsAre")}</p>
                <button class="text-action list-action" type="button" disabled={loadingChats()}
                  onClick={() => { void loadMoreChats(); }}>{t("retryUnavailableChats")}</button>
              </Show>
              <Show when={personalChats() && chatLoadError()}>
                <p class="list-empty error-text" role="alert">{t("couldnTLoadChats")}</p>
              </Show>
              <Show when={personalChats() && !loadingChats() && (workspaceHasMoreChats() || chatLoadError())}>
                <button class="text-action list-action" type="button" onClick={() => { void loadMoreChats(); }}>
                  {chatLoadError() ? t("retryLoadingChats") : t("loadMoreChats")}
                </button>
              </Show>
              <Show when={listError()}><p class="list-empty error-text" role="alert">{listError()}</p></Show>
            </div>
            <Show when={workspace() === "Personal" && (indexPending() || indexError())}>
              <div class="sidebar-foot" aria-label={t("indexStatus")}>
                <Show when={indexPending()}>
                  <p role="status">{t(indexPending() === 1 ? "countPendingIndexUpdate" : "countPendingIndexUpdates", { count: uiLanguage().formatNumber(indexPending()) })}</p>
                </Show>
                <Show when={indexError()}>
                  <p class="error-text" role="alert">{t("yourPostWasSentTheIndexStillNeedsTo")} {indexError()}</p>
                  <button class="text-action" type="button" onClick={() => { void indexing?.drain(); }}>{t("retryIndexUpdate")}</button>
                </Show>
              </div>
            </Show>
          </aside>

          <Show when={chatMenu()} keyed>
            {(menu) => <ChatActionMenu chat={menu.chat} anchor={menu.anchor} actions={chatActions(menu.chat)}
              close={() => { if (chatMenu() === menu) setChatMenu(undefined); }} />}
          </Show>
          <Show when={chatPopup()} keyed>
            {(popup) => <Show when={popup.kind === "folders"} fallback={
              <ChatPreview chat={popup.chat} client={telegram!} close={() => setChatPopup(undefined)}
                open={() => { setChatPopup(undefined); void openChat(popup.chat); }} />
            }>
              <ChatActionDialog title={t("addChatToFolder")} busy={chatActionBusy() || movePending()} close={() => {
                setChatPopup(undefined);
                setChatActionError("");
              }}>
                <div class="chat-action-choices">
                  <strong>{t("telegramChatFolders")}</strong>
                  <Show when={!addableFolders()}><p role="status">{t("loading")}</p></Show>
                  <For each={folders().filter(({ id }) => addableFolders()?.has(id))} keyed={(item) => item.id}>
                    {(item) => <button type="button" disabled={chatActionBusy()} onClick={() => {
                      void runChatAction(popup.chat, (client) => client.addChatToList(popup.chat.id, item().id),
                        () => setChatPopup(undefined));
                    }}><bdi>{folderLabel(item())}</bdi></button>}
                  </For>
                  <Show when={addableFolders() && !folders().some(({ id }) => addableFolders()?.has(id)) && !chatActionError()}>
                    <p>{t("noAvailableChatFolders")}</p>
                  </Show>
                  <Show when={moveDestination(popup.chat.id) && personalFolders().length}>
                    <strong>{t("personalFolders")}</strong>
                    <For each={personalFolders()} keyed={(item) => item.id}>
                      {(item) => <button type="button" disabled={movePending()}
                        onClick={() => addChatToPersonalFolder(popup.chat, item())}><bdi>{item().name}</bdi></button>}
                    </For>
                  </Show>
                  <Show when={chatActionError()}><p class="error-text" role="alert">{chatActionError()}</p></Show>
                </div>
              </ChatActionDialog>
            </Show>}
          </Show>
          <Show when={creationOpen()}>
            <CreateConversation client={telegram!} close={() => setCreationOpen(false)} created={(id, missedMembers) => {
              setCreationOpen(false);
              if (workspace() !== "Chat") switchWorkspace("Chat", allChats);
              else switchFolder(allChats);
              if (missedMembers) {
                setWorkspaceStatus(t("groupMembersNotAdded"));
                setChatActionError(t("groupMembersNotAdded"));
              }
              void openById(id);
            }} />
          </Show>

          <section class="conversation" aria-label={t("conversation")} inert={detailsOverlay()} onKeyDown={(event) => {
            if (event.key === "Escape" && findMode()) {
              event.preventDefault();
              closeFind();
            }
          }}>
            <Show when={active()} fallback={
              <div class="conversation-empty">
                <span class="empty-symbol" aria-hidden="true"><span class="icon icon--layers" /></span>
                <h2>{t("openAConversation")}</h2>
                <p>{t("selectAChatFromThisFolder")}</p>
              </div>
            }>
              {(chat) => <>
                <header class="conversation-heading">
                  <button class={{ "mobile-back": true, "index-back": Boolean(indexReturn() || indexConversation()) }}
                    type="button" aria-label={findMode() ? t("backToConversation") : indexReturn() ? t("backToIndex") : t("backToChats")}
                    title={indexReturn() && !findMode() ? t("backToIndex") : undefined}
                    onClick={backFromConversation}>
                    <span class="icon icon--back" aria-hidden="true" />
                  </button>
                  <ChatAvatar client={telegram!} chat={chat()} />
                  <div class="conversation-name">
                    <h2 tabindex={-1} ref={(element) => { conversationTitle = element; }}><bdi>{chat().title}</bdi></h2>
                    <p>{indexConversation() === chat().id ? t("folderIndex") : chatKindLabel(chat().kind)}</p>
                  </div>
                  <div class="conversation-actions" role="group" aria-label={t("chatTools")}>
                    <button id="tool-search" class="pane-button" type="button" aria-pressed={findMode() === "Search" ? "true" : "false"}
                      onClick={() => findMode() === "Search" ? closeFind() : setFindMode("Search")}>
                      <span class="icon icon--search" aria-hidden="true" />{t("search")}
                    </button>
                    <button id="tool-files" class="pane-button" type="button" aria-pressed={findMode() === "Files" ? "true" : "false"}
                      onClick={() => findMode() === "Files" ? closeFind() : setFindMode("Files")}>
                      <span class="icon icon--file" aria-hidden="true" />{t("files")}
                    </button>
                    <button id="tool-details" class="icon-button" type="button" aria-label={t("chatDetails")}
                      title={t("chatDetails")} aria-expanded={detailsChat() ? "true" : "false"} onClick={toggleDetails}>
                      <span class="icon icon--panel" aria-hidden="true" />
                    </button>
                  </div>
                </header>

                <div class="conversation-body">
                  <div class="conversation-content" inert={Boolean(findMode())}>
                    <div
                      class={{ "message-scroll": true, "message-scroll--wallpaper": Boolean(wallpaperUrl()) }}
                      style={wallpaperUrl() ? { "--chat-wallpaper": `url("${wallpaperUrl()}")` } : undefined}
                      ref={(element) => { scrollPane = element; }}
                      role="region" aria-label={t("messageHistory")} tabindex={0}>
                      <div class="message-list">
                        <Show when={jumped()}>
                          <button class="text-action history-action" type="button"
                            onClick={() => { void openChat(chat(), undefined, true); }}>{t("backToLatestMessages")}</button>
                        </Show>
                        <Show when={moreHistory()}>
                          <Show when={earlierError()}><p class="list-empty error-text" role="alert">{earlierError()}</p></Show>
                          <button class="text-action history-action" type="button" disabled={historyBusy()}
                            onClick={() => { void loadEarlier(); }}>
                            {historyBusy() ? t("loading") : earlierError() ? t("retryEarlierMessages") : t("loadEarlierMessages")}
                          </button>
                        </Show>
                        <Show when={messages().length === 0 && !historyError()}>
                          <p class="list-empty" role="status">{historyBusy() ? t("loadingMessages") : t("noMessagesYet")}</p>
                        </Show>
                        <Show when={indexConversation() === chat().id && !historyBusy() && messages().some(emptyIndex)}>
                          <p class="list-empty" role="status">{t("noIndexedPostsYetPostsYouSendFromThis")}</p>
                        </Show>
                        <For each={messages()} keyed={(message) => message.id}>
                          {(message, index) => {
                            const postRef = messageRef(() => chat().id, () => message().id);
                            const photo = () => {
                              const file = message().attachment;
                              return file?.isImage && !message().delivery ? file : undefined;
                            };
                            const day = () => messageDay(message().timestamp);
                            const following = () => messages().length - 1 - index();
                            const ad = () => ads().space > 0 && following() > 0 && following() % ads().space === 0
                              ? ads().messages[following() / ads().space - 1] : undefined;
                            return <>
                              <Show when={index() === 0 || day() !== messageDay(messages()[index() - 1]?.timestamp ?? 0)}>
                                <div class="day-label"><span>{day()}</span></div>
                              </Show>
                                <article id={`message-${message().id}`} tabindex={-1}
                                class={{
                                  message: true,
                                  "message--outgoing": message().outgoing,
                                  "message--jumped": jumped() === message().id,
                                  "message--flat": chat().kind === "Channel" ? !appearance().bubblesInChannels : !appearance().bubblesInChats,
                                }}
                                ref={postRef}>
                                <Show when={chat().kind === "Group" && !message().outgoing && message().sender}>
                                  {(sender) => <span class="avatar avatar--sender" aria-hidden="true">{initials(sender())}</span>}
                                </Show>
                                <div class={{ bubble: true, "photo-bubble": Boolean(photo()) }}>
                                  <Show when={chat().kind === "Group" && !message().outgoing && message().sender}>
                                    <strong class="message-sender">{message().sender}</strong>
                                  </Show>
                                  <Show when={photo()} keyed>
                                    {(file) => <PhotoMessage file={file} client={telegram!} autoLoad={preferences().inlineImages}
                                      protected={Boolean(message().protected)} alt={message().text || file.name} />}
                                  </Show>
                                  <Show when={!photo() && message().attachment}>
                                    {(file) => <div class="message-attachment">
                                      <Show when={!message().delivery && file().animation} fallback={
                                        <Show when={preferences().inlineImages && !message().delivery && file().image} keyed>
                                          {(image) => <InlineImage client={telegram!} image={image} alt={file().name} />}
                                        </Show>
                                      }>
                                        <AnimationMessage client={telegram!} file={file()}
                                          active={!findMode() && !accountPage() && !detailsOverlay()}
                                          autoPlay={preferences().inlineImages && preferences().autoplayGifs && !reducedMotion()}
                                          showPoster={preferences().inlineImages} />
                                      </Show>
                                      <strong>{file().name}</strong>
                                      <span>{fileKindLabel(file().kind)} · {fileSize(file().size, preferences().fileSizeUnit)}</span>
                                      <Show when={!message().protected}>
                                        <button class="text-action" type="button" disabled={downloading().has(file().id)}
                                          onClick={() => { void download(file()); }}>
                                          {downloading().has(file().id) ? t("downloading") : t("download")}
                                        </button>
                                      </Show>
                                    </div>}
                                  </Show>
                                  <Show when={!photo() && message().text}>
                                    <p><For each={messageSegments(message())}>
                                      {(piece) => piece.url ? <a href={piece.url} target="_blank" rel="noopener noreferrer"
                                        onClick={(event) => navigateMessageLink(event, piece.url!, message(), piece.text)}>{piece.text}</a> : piece.text}
                                    </For></p>
                                  </Show>
                                  <Show when={message().linkPreview}>
                                    {(card) => <a class="link-card" href={card().url} target="_blank" rel="noopener noreferrer"
                                      onClick={(event) => navigateMessageLink(event, card().url)}>
                                      <small>{card().site}</small>
                                      <Show when={card().title}><strong>{card().title}</strong></Show>
                                      <Show when={card().description}><span class="link-description">{card().description}</span></Show>
                                      <Show when={preferences().inlineImages && card().image} keyed>
                                        {(image) => <InlineImage client={telegram!} image={image} alt="" />}
                                      </Show>
                                    </a>}
                                  </Show>
                                  <time datetime={new Date(message().timestamp).toISOString()}>
                                    {messageTime(message().timestamp)}{message().delivery ? ` · ${t(message().delivery === "Sending" ? "sending2" : "failed")}` : ""}
                                  </time>
                                </div>
                              </article>
                              <Show when={ad()} keyed>{(item) => <Sponsor ad={item} chatId={chat().id} />}</Show>
                            </>;
                          }}
                        </For>
                        <Show when={ads().space === 0 && ads().messages[0]} keyed>
                          {(ad) => <Sponsor ad={ad} chatId={chat().id} />}
                        </Show>
                        <Show when={historyError()}>
                          {(failure) => <div class="history-error">
                            <p class="list-empty error-text" role="alert">{failure().text}</p>
                            <button class="text-action" type="button" onClick={() => {
                              void openChat(chat(), failure().start, true);
                            }}>{t("retryLoadingConversation")}</button>
                          </div>}
                        </Show>
                        <Show when={conversationError()}>
                          <p class="list-empty error-text" role="alert">{conversationError()}</p>
                        </Show>
                      </div>
                    </div>

                    <Show when={chat().writable && !indexChats().has(chat().id)}
                      fallback={<Show when={!indexChats().has(chat().id)}><p class="channel-note">{t("postingIsUnavailableInThisChat")}</p></Show>}>
                      <form class="composer" onSubmit={(event) => { void sendMessage(event); }}>
                        <Show when={upload()}>
                          {(transfer) => <div class="upload-status" role="status">
                            <span>{transfer().item.file.name}</span>
                            <Show when={transfer().error} fallback={<>
                              <progress max="100" value={transfer().percent} aria-label={t("uploadProgress")} />
                              <span>{transfer().percent === undefined ? t("uploading") :
                                transfer().percent === 100 ? t("confirming") : uiLanguage().formatNumber(transfer().percent! / 100, { style: "percent" })}</span>
                            </>}>
                              {(error) => <>
                                <span class="error-text">{error()}</span>
                                <button type="button" class="text-action" disabled={!!draft() || sending()}
                                  onClick={() => {
                                    setAttachment(transfer().item.file, transfer().item.kind);
                                    updateDraft(transfer().caption);
                                    clearUpload(chat().id);
                                  }}>{t("restoreDraft")}</button>
                                <button type="button" class="text-action" onClick={() => clearUpload(chat().id)}>{t("dismiss")}</button>
                              </>}
                            </Show>
                          </div>}
                        </Show>
                        <Show when={attachment()}>
                          {(item) => <div class="attachment-draft">
                            <span>{item().file.name} · {fileSize(item().file.size, preferences().fileSizeUnit)}</span>
                            <Show when={preferences().optimizePhotos && item().kind === "Photos" &&
                              item().file.type === "image/jpeg" && item().file.size >= 1024 * 1024}>
                              <span>{t("jpegOptimizationOn")}</span>
                            </Show>
                            <select aria-label={t("sendAttachmentAs")} value={item().kind} disabled={sending()}
                              onChange={(event) => setAttachment(item().file, event.currentTarget.value as FileKind)}>
                              <For each={fileKinds}>{(kind) => <option value={kind}>{fileKindLabel(kind)}</option>}</For>
                            </select>
                            <button class="text-action" type="button" disabled={sending()}
                              onClick={() => setAttachment(undefined)}>{t("remove")}</button>
                          </div>}
                        </Show>
                        <div class="composer-line">
                          <label class="pane-button attach-button">
                            {t("attach")}
                            <input class="sr-only" type="file" disabled={sending() || Boolean(upload())} aria-label={t("attachAFile")}
                              onChange={(event) => {
                                setAttachment(event.currentTarget.files?.[0]);
                                event.currentTarget.value = "";
                              }} />
                          </label>
                          <textarea rows="1" aria-label={t("message")} placeholder={attachment() ? t("addACaption") : t("writeAMessage")} value={draft()}
                            onInput={(event) => { updateDraft(event.currentTarget.value, true); }}
                            onKeyDown={(event) => {
                              if (shouldSendOnEnter(preferences().enterSends, event)) {
                                event.preventDefault();
                                event.currentTarget.form?.requestSubmit();
                              }
                            }} />
                          <button class="send-button" type="submit" disabled={(!draft().trim() && !attachment()) || sending()}>
                            <span>{uploadLabel()}</span>
                            <span class="icon icon--send" aria-hidden="true" />
                          </button>
                        </div>
                      </form>
                    </Show>
                  </div>
                  <Show when={findMode()} keyed>
                    {(mode) => <div class="conversation-tools">
                      <ChatFind chatId={chat().id} mode={mode} client={telegram!} downloading={downloading()}
                        unit={preferences().fileSizeUnit}
                        open={(message) => { void openChat(chat(), { message }); }} download={(file) => { void download(file); }}
                        close={closeFind} />
                      <Show when={conversationError()}>
                        <p class="list-empty error-text" role="alert">{conversationError()}</p>
                      </Show>
                    </div>}
                  </Show>
                </div>
              </>}
            </Show>
          </section>
          <Show when={detailsChat()} keyed>
            {(id) => <ChatDetails inlineImages={preferences().inlineImages} unit={preferences().fileSizeUnit}
              separateMedia={preferences().separateMedia} chatId={id} client={telegram!} close={closeDetails}
              inactive={Boolean(accountPage())} moveDestination={moveDestination(id)} personalFolders={personalFolders()}
              movePending={movePending()} moveFailed={moveError() === id} createFolderError={folderOperationError()}
              clearFolderError={() => setFolderOperationError("")} move={(destination) => moveChat(id, destination)}
              createFolder={(name) => savePersonalFolder(name, id)}
              search={() => findFromDetails("Search")} files={() => findFromDetails("Files")}
              open={(message) => {
                setCompactDetails(false);
                const chat = active();
                if (chat) void openChat(chat, { message });
              }} />}
          </Show>
        </main>
      </Show>
    </div>
  );
}
