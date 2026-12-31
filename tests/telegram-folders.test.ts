import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allChats, archiveChats } from "../src/inbox";
import {
  badgeCountForMode,
  buildDeleteTelegramFolderQuery,
  buildReorderTelegramFoldersQuery,
  buildTelegramFolderPayload,
  defaultTelegramFolderFlags,
  folderListKey,
  isTelegramFolderId,
  normalizeRecommendedFolders,
} from "../src/telegram";

describe("Telegram folder adapter boundaries", () => {
  it("preserves protected metadata when editing only requested fields", () => {
    const existing = {
      "@type": "chatFolder" as const,
      name: {
        "@type": "chatFolderName" as const,
        text: { "@type": "formattedText", text: "Work", entities: [{ offset: 0, length: 4, type: { "@type": "textEntityTypeCustomEmoji" } }] },
        animate_custom_emoji: true,
      },
      icon: { "@type": "chatFolderIcon" as const, name: "Briefcase" },
      color_id: 3,
      is_shareable: true,
      pinned_chat_ids: [-1001],
      included_chat_ids: [-1002],
      excluded_chat_ids: [-1003],
      exclude_muted: false,
      exclude_read: false,
      exclude_archived: true,
      include_contacts: true,
      include_non_contacts: false,
      include_bots: false,
      include_groups: true,
      include_channels: true,
    };

    const edited = buildTelegramFolderPayload(existing, { flags: { excludeMuted: true } });
    assert.equal(edited.exclude_muted, true);
    assert.deepEqual(edited.name, existing.name);
    assert.deepEqual(edited.icon, existing.icon);
    assert.equal(edited.color_id, 3);
    assert.equal(edited.is_shareable, true);
    assert.deepEqual(edited.pinned_chat_ids, [-1001]);
    assert.deepEqual(edited.included_chat_ids, [-1002]);
    assert.deepEqual(edited.excluded_chat_ids, [-1003]);
    assert.equal(existing.exclude_muted, false);

    const renamed = buildTelegramFolderPayload(existing, { name: "  Studio  " });
    assert.equal(renamed.name.text.text, "Studio");
    assert.equal(renamed.name.animate_custom_emoji, true);
    assert.deepEqual(renamed.pinned_chat_ids, [-1001]);
  });

  it("blocks opaque Personal IDs and built-in IDs from reaching Telegram commands", () => {
    const personalId = `personal-${crypto.randomUUID()}`;
    assert.equal(isTelegramFolderId("12"), true);
    assert.equal(isTelegramFolderId(allChats), false);
    assert.equal(isTelegramFolderId(archiveChats), false);
    assert.equal(isTelegramFolderId(personalId), false);
    assert.equal(isTelegramFolderId("0"), false);

    assert.throws(() => buildDeleteTelegramFolderQuery(personalId));
    assert.throws(() => buildDeleteTelegramFolderQuery(allChats));
    assert.throws(() => buildReorderTelegramFoldersQuery(["1", personalId], 0));
  });

  it("always sends an empty leave_chat_ids list on delete and preserves main chat position on reorder", () => {
    assert.deepEqual(buildDeleteTelegramFolderQuery("7"), {
      "@type": "deleteChatFolder",
      chat_folder_id: 7,
      leave_chat_ids: [],
    });
    assert.deepEqual(buildReorderTelegramFoldersQuery(["9", "2", "5"], 1), {
      "@type": "reorderChatFolders",
      chat_folder_ids: [9, 2, 5],
      main_chat_list_position: 1,
    });
    assert.deepEqual(buildReorderTelegramFoldersQuery(["9", "2"], 99), {
      "@type": "reorderChatFolders",
      chat_folder_ids: [9, 2],
      main_chat_list_position: 2,
    });
  });

  it("labels recommended Telegram folders named Personal distinctly", () => {
    const result = normalizeRecommendedFolders([
      {
        folder: buildTelegramFolderPayload(undefined, { name: "Personal", flags: defaultTelegramFolderFlags }),
        description: "Only messages from personal chats.",
      },
      {
        folder: buildTelegramFolderPayload(undefined, { name: "Unread" }),
        description: "New messages from all chats.",
      },
    ]);
    assert.equal(result[0]!.meta.isPersonalName, true);
    assert.equal(result[0]!.meta.name, "Personal");
    assert.equal(result[1]!.meta.isPersonalName, false);
  });

  it("maps unread counts by list key and hides missing counts instead of rendering zero", () => {
    assert.equal(folderListKey({ "@type": "chatListMain" }), allChats);
    assert.equal(folderListKey({ "@type": "chatListArchive" }), archiveChats);
    assert.equal(folderListKey({ "@type": "chatListFolder", chat_folder_id: 4 }), "4");
    assert.equal(badgeCountForMode(undefined, "unread"), undefined);
    assert.equal(badgeCountForMode(undefined, "total"), undefined);

    const counts = { total: 12, unread: 3, unreadUnmuted: 1, markedUnread: 1, markedUnreadUnmuted: 0 };
    assert.equal(badgeCountForMode(counts, "off"), undefined);
    assert.equal(badgeCountForMode(counts, "unread"), 4);
    assert.equal(badgeCountForMode(counts, "unmuted"), 1);
    assert.equal(badgeCountForMode(counts, "total"), 12);
    assert.equal(badgeCountForMode({ ...counts, unread: 0, markedUnread: 0 }, "unread"), undefined);
  });
});
