<template>
  <!-- Phones/tablets: the list fills the screen between the top bar and the tab bar; an open
       room is its own full-screen page (own top bar with back + call, no tab bar).
       Computers: a two-pane panel inside the page.
       Parent: chips = children, groups = homeroom / subject teachers.
       Teacher: chips = classes, groups = students, rows = their parents. -->
  <div class="chat-shell flex bg-surface overflow-hidden" :class="{ 'chat-shell--room': roomOpen && mobileChatOpen }">
    <!-- ============ LIST ============ -->
    <aside
      class="w-full lg:w-[22rem] xl:w-96 shrink-0 flex flex-col lg:border-r lg:border-line"
      :class="{ 'hidden lg:flex': roomOpen && mobileChatOpen }"
    >
      <!-- Title (computers only: on phones the top bar already says "Chat") -->
      <div class="hidden lg:flex items-center gap-2 px-5 pt-5 pb-3">
        <h2 class="text-lg font-bold text-ink">{{ $t('chat.title') }}</h2>
        <span v-if="chatStore.totalUnreadCount > 0" class="min-w-5 h-5 px-1.5 rounded-full bg-danger text-white text-[11px] font-bold leading-5 text-center">{{ chatStore.totalUnreadCount }}</span>
      </div>

      <!-- Search -->
      <div class="px-4 lg:px-5 pt-3 lg:pt-0 pb-1">
        <SearchInput v-model="searchQuery" class="w-full" :placeholder="searchPlaceholder" :aria-label="searchPlaceholder" />
      </div>

      <!-- Chips: children (parent) or classes (teacher) -->
      <div v-if="chips.length > 1" class="px-4 lg:px-5 pt-1.5 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
        <button
          v-for="chip in chips"
          :key="chip.id"
          type="button"
          class="relative shrink-0 h-8 rounded-full px-3.5 text-xs font-semibold transition-colors"
          :class="selectedChipId === chip.id ? 'bg-primary text-white shadow-sm' : 'bg-surface-2 text-ink-muted hover:text-ink'"
          :aria-pressed="selectedChipId === chip.id"
          data-chip
          @click="selectedChipId = chip.id"
        >
          {{ chip.label }}
          <span v-if="chipUnread(chip.id)" class="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-danger text-white text-[10px] font-bold leading-4 text-center ring-2 ring-surface">{{ chipUnread(chip.id) }}</span>
        </button>
      </div>

      <div class="flex-1 overflow-y-auto pb-2">
        <LoadingSpinner v-if="(chatStore.loadingContacts || chatStore.loadingConversations) && !chatStore.contacts.length" class="py-12" />
        <EmptyState
          v-else-if="!contactGroups.length && !otherConversations.length"
          :icon="searchQuery ? 'search' : 'chat'"
          :title="searchQuery ? $t('common.empty') : (isTeacher ? $t('chat.no_parents') : $t('chat.no_teachers'))"
        />
        <template v-else>
          <section v-for="group in contactGroups" :key="group.key">
            <h3 class="px-4 lg:px-5 pt-3 pb-1 flex items-baseline gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              <span class="truncate">{{ group.label }}</span>
              <span v-if="group.hint" class="font-mono normal-case tracking-normal">{{ group.hint }}</span>
            </h3>
            <button
              v-for="contact in group.items"
              :key="contact.userId + ':' + contact.studentId"
              type="button"
              class="chat-row"
              :class="{ 'chat-row-active': isActiveContact(contact) }"
              @click="openContact(contact)"
            >
              <PersonAvatar :name="pick(contact.fullNameLo, contact.fullNameEn)" :photo-url="contact.avatarUrl" size="md" />
              <span class="flex-1 min-w-0">
                <span class="flex items-baseline justify-between gap-2">
                  <span class="text-[15px] font-semibold text-ink truncate">{{ pick(contact.fullNameLo, contact.fullNameEn) }}</span>
                  <span v-if="lastMessage(convFor(contact))" class="text-[11px] whitespace-nowrap" :class="convFor(contact)?.unreadCount ? 'text-primary font-semibold' : 'text-ink-subtle'">{{ formatChatTime(lastMessage(convFor(contact))!.createdAt) }}</span>
                </span>
                <span class="flex items-center justify-between gap-2">
                  <span class="block text-xs text-primary truncate">{{ contactLine(contact) }}</span>
                  <span v-if="convFor(contact)?.unreadCount" class="unread">{{ convFor(contact)!.unreadCount }}</span>
                </span>
              </span>
              <!-- No conversation yet: a message icon says "tap to write" -->
              <span v-if="!lastMessage(convFor(contact))" class="h-9 w-9 shrink-0 rounded-full bg-primary-soft text-primary flex items-center justify-center" :title="$t('chat.tap_to_chat')">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M8 10h8M8 14h5m-9 6l2.3-3.07A8 8 0 1 1 20 12a8 8 0 0 1-8 8H4z" /></svg>
                <span class="sr-only">{{ $t('chat.tap_to_chat') }}</span>
              </span>
            </button>
          </section>
          <section v-if="otherConversations.length">
            <h3 class="px-4 lg:px-5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">{{ $t('chat.other_conversations') }}</h3>
            <button
              v-for="conv in otherConversations"
              :key="conv.conversationId"
              type="button"
              class="chat-row"
              :class="{ 'chat-row-active': chatStore.activeConversation?.conversationId === conv.conversationId }"
              @click="openConversation(conv)"
            >
              <PersonAvatar :name="getPartnerName(conv)" :photo-url="getPartner(conv)?.avatarUrl" size="md" />
              <span class="flex-1 min-w-0">
                <span class="block text-[15px] font-semibold text-ink truncate">{{ getPartnerName(conv) }}</span>
                <span v-if="conv.student" class="block text-xs text-primary truncate">{{ pick(conv.student.fullNameLo, conv.student.fullNameEn) }}</span>
              </span>
              <span v-if="conv.unreadCount" class="unread">{{ conv.unreadCount }}</span>
            </button>
          </section>
        </template>
      </div>
    </aside>

    <!-- ============ ROOM ============ -->
    <section
      class="flex-1 min-w-0 flex flex-col"
      :class="{ 'hidden lg:flex': !(roomOpen && mobileChatOpen) }"
    >
      <template v-if="roomOpen">
        <!-- Room header: on phones this is the room's own top bar (the room covers the app's bars) -->
        <header class="h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] lg:h-auto lg:min-h-16 lg:pt-2 lg:pb-2 shrink-0 pl-2 pr-3 lg:px-5 flex items-center gap-2 lg:gap-3 border-b border-line bg-surface">
          <BackButton variant="plain" class="lg:hidden" @click="closeRoom" />
          <PersonAvatar :name="activePartnerName" :photo-url="activePartner?.avatarUrl" size="md" />
          <div class="min-w-0 flex-1">
            <h3 class="text-[15px] font-semibold text-ink leading-tight truncate">{{ activePartnerName }}</h3>
            <p v-if="activeContact" class="text-xs text-ink-muted truncate">{{ contactLine(activeContact) }}</p>
          </div>
          <a
            v-if="partnerTel"
            :href="partnerTel"
            class="h-10 w-10 shrink-0 grid place-items-center rounded-full text-primary bg-primary-soft hover:bg-primary hover:text-white transition-colors"
            :aria-label="$t('chat.call', { name: activePartnerName })"
            :title="$t('chat.call', { name: activePartnerName })"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
          </a>
        </header>

        <!-- Messages -->
        <div ref="messagesContainer" class="flex-1 overflow-y-auto px-3 lg:px-6 py-4 bg-canvas">
          <LoadingSpinner v-if="chatStore.loadingMessages" class="py-12" />

          <!-- No messages yet: quick openers sit just above the composer -->
          <div v-else-if="!chatStore.messages.length" class="h-full flex flex-col justify-end">
            <div class="flex flex-wrap gap-2 justify-end">
              <button
                v-for="(phrase, idx) in icebreakers"
                :key="idx"
                type="button"
                class="text-sm px-3.5 py-2 rounded-full bg-surface border border-line text-ink hover:border-primary hover:text-primary transition-colors"
                @click="sendIcebreaker(phrase)"
              >
                {{ phrase }}
              </button>
            </div>
          </div>

          <template v-else>
            <div
              v-for="(msg, index) in chatStore.messages"
              :key="msg.messageId || index"
              class="flex flex-col"
              :class="[isMyMessage(msg) ? 'items-end' : 'items-start', sameSenderAsPrev(index) ? 'mt-0.5' : 'mt-3']"
            >
              <div v-if="shouldShowDateHeader(index)" class="self-center my-3 px-3 py-1 rounded-full bg-surface text-[11px] font-medium text-ink-muted shadow-sm">
                {{ formatDateSeparator(msg.createdAt) }}
              </div>
              <div
                class="max-w-[80%] lg:max-w-[65%] text-[15px] leading-relaxed shadow-sm"
                :class="[
                  isMyMessage(msg) ? 'bg-primary text-white rounded-2xl rounded-br-md' : 'bg-surface text-ink rounded-2xl rounded-bl-md',
                  msg.attachmentUrl ? 'p-1' : 'px-3.5 py-2',
                ]"
              >
                <button
                  v-if="msg.attachmentUrl"
                  type="button"
                  class="block overflow-hidden rounded-xl"
                  :aria-label="$t('chat.view_photo')"
                  @click="viewerUrl = mediaUrl(msg.attachmentUrl)"
                >
                  <img
                    :src="mediaUrl(msg.attachmentUrl) || undefined"
                    :alt="$t('chat.photo')"
                    loading="lazy"
                    class="block h-auto w-auto max-h-72 max-w-[min(18rem,68vw)] bg-surface-2"
                    @load="onImageLoad"
                  >
                </button>
                <p v-if="msg.content" class="whitespace-pre-wrap break-words" :class="msg.attachmentUrl ? 'px-2.5 pt-1.5' : ''">{{ msg.content }}</p>
                <p class="flex items-center justify-end gap-1 text-[10px] mt-0.5 select-none" :class="[isMyMessage(msg) ? 'text-white/70' : 'text-ink-subtle', msg.attachmentUrl ? 'px-2.5 pb-1' : '']">
                  <span class="tnum">{{ formatMessageTime(msg.createdAt) }}</span>
                  <svg v-if="isMyMessage(msg)" xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" :class="msg.isRead ? 'text-white' : 'text-white/50'" viewBox="0 0 20 20" fill="currentColor" :aria-label="msg.isRead ? $t('chat.read') : undefined"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
                </p>
              </div>
            </div>
          </template>

          <div
            v-if="chatStore.activeConversation && chatStore.typingState[chatStore.activeConversation.conversationId]?.isTyping"
            class="mt-3 inline-flex gap-1 items-center px-3.5 py-2.5 bg-surface rounded-2xl rounded-bl-md shadow-sm"
            :aria-label="`${activePartnerName} ${$t('chat.is_typing')}`"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-ink-subtle animate-bounce" style="animation-delay: 0ms" />
            <span class="w-1.5 h-1.5 rounded-full bg-ink-subtle animate-bounce" style="animation-delay: 150ms" />
            <span class="w-1.5 h-1.5 rounded-full bg-ink-subtle animate-bounce" style="animation-delay: 300ms" />
          </div>
        </div>

        <!-- Composer -->
        <form class="shrink-0 px-3 lg:px-5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:pb-2.5 flex flex-wrap items-end gap-2 border-t border-line bg-surface" @submit.prevent="handleSend">
          <!-- The photo waiting to be sent -->
          <div v-if="pendingPreview" class="basis-full pb-1">
            <div class="relative inline-block">
              <img :src="pendingPreview" :alt="$t('chat.photo')" class="h-20 w-20 rounded-xl object-cover border border-line">
              <button
                type="button"
                class="absolute -top-2 -right-2 h-6 w-6 grid place-items-center rounded-full bg-ink text-surface shadow ring-2 ring-surface"
                :aria-label="$t('chat.remove_photo')"
                :title="$t('chat.remove_photo')"
                @click="clearPendingImage"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>
          <!-- On a phone, image/* offers both the camera and the gallery -->
          <input ref="fileInputRef" type="file" accept="image/*" class="hidden" @change="onImagePicked">
          <button
            type="button"
            class="h-10 w-10 shrink-0 rounded-full text-ink-muted hover:text-primary hover:bg-surface-2 flex items-center justify-center transition-colors disabled:opacity-40"
            :disabled="chatStore.sendingMessage"
            :aria-label="$t('chat.attach_photo')"
            :title="$t('chat.attach_photo')"
            @click="pickImage"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          </button>
          <textarea
            ref="textareaRef"
            v-model="inputContent"
            rows="1"
            class="flex-1 min-h-10 max-h-32 rounded-3xl bg-surface-2 border border-transparent focus:border-primary focus:bg-surface px-4 py-2.5 text-[15px] leading-5 text-ink placeholder:text-ink-placeholder outline-none resize-none transition-colors"
            :placeholder="$t('chat.input_placeholder')"
            :aria-label="$t('chat.input_placeholder')"
            @input="handleTyping"
            @keydown.enter.exact.prevent="handleSend"
          />
          <button
            type="submit"
            class="h-10 w-10 shrink-0 rounded-full bg-primary text-white flex items-center justify-center transition-opacity disabled:opacity-40"
            :disabled="(!inputContent.trim() && !pendingImage) || chatStore.sendingMessage"
            :aria-label="$t('chat.send')"
          >
            <svg v-if="!chatStore.sendingMessage" xmlns="http://www.w3.org/2000/svg" class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.4l17.45-7.48a1 1 0 000-1.84L3.4 3.6a.993.993 0 00-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" /></svg>
            <span v-else class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          </button>
        </form>

        <!-- A photo opened full screen -->
        <Teleport to="body">
          <div
            v-if="viewerUrl"
            class="fixed inset-0 z-[10000] bg-black/90 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            :aria-label="$t('chat.photo')"
            @click.self="viewerUrl = null"
          >
            <img :src="viewerUrl" :alt="$t('chat.photo')" class="max-h-full max-w-full object-contain rounded-lg">
            <button
              type="button"
              class="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 h-10 w-10 grid place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
              :aria-label="$t('chat.close_photo')"
              @click="viewerUrl = null"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </Teleport>
      </template>

      <!-- Nothing selected (computers) -->
      <div v-else class="h-full flex flex-col items-center justify-center text-center p-8 bg-canvas">
        <div class="w-16 h-16 rounded-full bg-primary-soft text-primary flex items-center justify-center mb-3">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
        </div>
        <h3 class="text-base font-semibold text-ink">{{ $t('chat.select_to_start') }}</h3>
        <p class="text-sm text-ink-muted max-w-sm mt-1">{{ isTeacher ? $t('chat.select_parent_to_start') : $t('chat.select_teacher_to_start') }}</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useI18n } from 'vue-i18n';
import LoadingSpinner from '../LoadingSpinner.vue';
import SearchInput from '../SearchInput.vue';
import PersonAvatar from '../PersonAvatar.vue';
import { useChatStore } from '../../application/stores/chat';
import { useAuthStore } from '../../application/stores/auth';
import type { ChatConversation, ChatMessage, ChatUser } from '../../infrastructure/api/ChatRepository';
import { shrinkImage } from '../../utils/shrinkImage';

const { t, locale } = useI18n();
const chatStore = useChatStore();
const authStore = useAuthStore();

const isTeacher = computed(() => {
  const r = authStore.user?.role;
  const roleCode = typeof r === 'string' ? r : (r?.code || r?.portal || '');
  return roleCode.toLowerCase().includes('teacher');
});

const searchQuery = ref('');
const inputContent = ref('');
const mobileChatOpen = ref(false);
const messagesContainer = ref<HTMLDivElement | null>(null);
const textareaRef = ref<HTMLTextAreaElement | null>(null);
const toast = useToast();
const mediaUrl = useMediaUrl();

// A photo picked for the next message: shrunk in the browser first (phone photos are large).
const fileInputRef = ref<HTMLInputElement | null>(null);
const pendingImage = ref<Blob | null>(null);
const pendingPreview = ref<string | null>(null);
const viewerUrl = ref<string | null>(null);

function pickImage() {
  fileInputRef.value?.click();
}

function clearPendingImage() {
  if (pendingPreview.value) URL.revokeObjectURL(pendingPreview.value);
  pendingPreview.value = null;
  pendingImage.value = null;
}

async function onImagePicked(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // picking the same photo again still fires change
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast.error(t('chat.photo_invalid'));
    return;
  }
  try {
    const image = await shrinkImage(file);
    clearPendingImage();
    pendingImage.value = image;
    pendingPreview.value = URL.createObjectURL(image);
    textareaRef.value?.focus();
  } catch {
    toast.error(t('chat.photo_invalid'));
  }
}

// A photo's height is only known once it loads: keep the newest message in view.
function onImageLoad() {
  const el = messagesContainer.value;
  if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 400) el.scrollTop = el.scrollHeight;
}

function onViewerKey(event: KeyboardEvent) {
  if (event.key === 'Escape') viewerUrl.value = null;
}
onMounted(() => window.addEventListener('keydown', onViewerKey));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onViewerKey);
  clearPendingImage();
});

const icebreakers = computed(() => {
  if (locale.value === 'lo') {
    return isTeacher.value
      ? ['ສະບາຍດີຜູ້ປົກຄອງ', 'ແຈ້ງເລື່ອງການຮຽນຂອງນັກຮຽນ', 'ສະດວກລົມນຳກັນຈັກໜ້ອຍບໍ່?']
      : ['ສະບາຍດີອາຈານ', 'ຂໍສອບຖາມເລື່ອງວຽກບ້ານແດ່', 'ຂໍປຶກສາເລື່ອງລູກແດ່ຄູ'];
  }
  return isTeacher.value
    ? ['Hello, how can I help?', 'Sharing student progress update', 'Are you free for a quick chat?']
    : ['Hello teacher', 'Question about homework', 'Regarding my child'];
});

const pick = (lo?: string | null, en?: string | null) => {
  if (locale.value === 'lo') return lo || en || '';
  return en || lo || '';
};

const getPartner = (conv: ChatConversation) => {
  const myId = authStore.user?.userId;
  return conv.teacherId === myId ? conv.parent : conv.teacher;
};

const getPartnerName = (conv: ChatConversation) => {
  const p = getPartner(conv);
  return pick(p?.fullNameLo, p?.fullNameEn);
};

const activePartner = computed(() => {
  if (chatStore.draftContact) return chatStore.draftContact;
  if (!chatStore.activeConversation) return null;
  return getPartner(chatStore.activeConversation);
});

// tel: link for the call button (teachers and parents may call each other).
const partnerTel = computed(() => {
  const phone = (activePartner.value as { phoneNumber?: string | null } | null)?.phoneNumber;
  const digits = phone?.replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : null;
});

const activePartnerName = computed(() => {
  if (chatStore.draftContact) return pick(chatStore.draftContact.fullNameLo, chatStore.draftContact.fullNameEn);
  if (!chatStore.activeConversation) return '';
  return getPartnerName(chatStore.activeConversation);
});

// The latest message, if the conversation has any (an opened but empty one has none).
const lastMessage = (conv?: ChatConversation | null) => conv?.messages?.[0] ?? null;

const sameSenderAsPrev = (index: number) => {
  if (index === 0 || shouldShowDateHeader(index)) return false;
  return chatStore.messages[index]!.senderId === chatStore.messages[index - 1]!.senderId;
};

const isMyMessage = (msg: ChatMessage) => {
  return msg.senderId === authStore.user?.userId;
};

// ---- Contacts list: chips → groups → people ----
// Parent: chips are children; groups are "homeroom" and "subject" teachers.
// Teacher: chips are classes (homeroom class first); groups are students; rows are their parents.
const partnerIdOf = (conv: ChatConversation) => (isTeacher.value ? conv.parentId : conv.teacherId);
const chipIdOf = (c: ChatUser) => (isTeacher.value ? c.classId : c.studentId) ?? 0;

const chips = computed(() => {
  const seen = new Map<number, { id: number; label: string }>();
  for (const c of chatStore.contacts) {
    const id = chipIdOf(c);
    if (seen.has(id)) continue;
    const label = isTeacher.value ? pick(c.classNameLo, c.classNameEn) : pick(c.studentNameLo, c.studentName);
    seen.set(id, { id, label });
  }
  return [...seen.values()];
});

const selectedChipId = ref<number | null>(null);
watch(chips, (list) => {
  if (!list.some((c) => c.id === selectedChipId.value)) selectedChipId.value = list[0]?.id ?? null;
}, { immediate: true });

const convFor = (contact?: ChatUser | null) => contact
  ? chatStore.conversations.find((c) => partnerIdOf(c) === contact.userId && c.studentId === (contact.studentId ?? null))
  : undefined;


const chipUnread = (chipId: number) => chatStore.contacts
  .filter((c) => chipIdOf(c) === chipId)
  .reduce((sum, c) => sum + (convFor(c)?.unreadCount || 0), 0);

const contactRole = (contact: ChatUser) => {
  const subjects = (contact.subjects ?? []).map((s) => pick(s.subjectNameLo, s.subjectNameEn)).join(', ');
  const cls = pick(contact.classNameLo, contact.classNameEn);
  if (contact.isHomeroom) return [t('chat.homeroom_teacher') + (cls ? ' · ' + cls : ''), subjects].filter(Boolean).join(' · ');
  return subjects || t('chat.role_teacher');
};

const relationshipLabel = (contact: ChatUser) =>
  contact.relationship ? t(`relationship.${contact.relationship}`) : t('chat.role_parent');

/** The blue line under a name: the teacher's role, or the parent's relationship to the pupil. */
const contactLine = (contact: ChatUser) => (isTeacher.value ? relationshipLabel(contact) : contactRole(contact));

const searchPlaceholder = computed(() => (isTeacher.value ? t('chat.search_placeholder') : t('chat.search_teacher')));

const chipContacts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return chatStore.contacts.filter((c) => chipIdOf(c) === selectedChipId.value).filter((c) => {
    if (!q) return true;
    const hay = [c.fullNameLo, c.fullNameEn, contactLine(c), c.studentNameLo, c.studentName, c.studentCode].join(' ');
    return hay.toLowerCase().includes(q);
  });
});

const contactGroups = computed(() => {
  if (!isTeacher.value) {
    return [
      { key: 'homeroom', label: t('chat.homeroom_teacher'), hint: '', items: chipContacts.value.filter((c) => c.isHomeroom) },
      { key: 'subject', label: t('chat.subject_teachers'), hint: '', items: chipContacts.value.filter((c) => !c.isHomeroom) },
    ].filter((g) => g.items.length);
  }
  const byStudent = new Map<number, { key: string; label: string; hint: string; items: ChatUser[] }>();
  for (const c of chipContacts.value) {
    const id = c.studentId ?? 0;
    if (!byStudent.has(id)) byStudent.set(id, { key: `s${id}`, label: pick(c.studentNameLo, c.studentName), hint: c.studentCode ?? '', items: [] });
    byStudent.get(id)!.items.push(c);
  }
  return [...byStudent.values()];
});

// Conversations no longer matching a current contact (old class, older chats without a student).
const otherConversations = computed(() => chatStore.conversations.filter((conv) =>
  !chatStore.contacts.some((c) => c.userId === partnerIdOf(conv) && (c.studentId ?? null) === conv.studentId)));

const activeContact = computed<ChatUser | null>(() => {
  if (chatStore.draftContact) return chatStore.draftContact;
  const conv = chatStore.activeConversation;
  if (!conv) return null;
  return chatStore.contacts.find((c) => c.userId === partnerIdOf(conv) && (c.studentId ?? null) === conv.studentId) ?? null;
});

const isActiveContact = (contact: ChatUser) => {
  const a = activeContact.value;
  return !!a && a.userId === contact.userId && a.studentId === contact.studentId;
};

const roomOpen = computed(() => !!chatStore.activeConversation || !!chatStore.draftContact);

async function openContact(contact: ChatUser) {
  await chatStore.openContact(contact);
  showRoom();
  scrollToBottom();
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
}

watch(
  () => chatStore.messages.length,
  () => {
    scrollToBottom();
  }
);

function openConversation(conv: ChatConversation) {
  chatStore.selectConversation(conv);
  showRoom();
  scrollToBottom();
}

// On a phone an open room is a page of its own: give it a history entry so the phone's
// back button / gesture closes the room instead of leaving the chat.
const isPhone = () => import.meta.client && window.matchMedia('(max-width: 1023px)').matches;
function showRoom() {
  if (!mobileChatOpen.value && isPhone()) history.pushState({ ...history.state, chatRoom: true }, '');
  mobileChatOpen.value = true;
}
function closeRoom() {
  if (history.state?.chatRoom) history.back(); // popstate closes it
  else mobileChatOpen.value = false;
}
function onPopState() {
  if (mobileChatOpen.value && !history.state?.chatRoom) mobileChatOpen.value = false;
}
onMounted(() => window.addEventListener('popstate', onPopState));
onBeforeUnmount(() => window.removeEventListener('popstate', onPopState));

function handleTyping() {
  chatStore.sendTyping(true);
}

async function handleSend() {
  const content = inputContent.value.trim();
  const image = pendingImage.value;
  const preview = pendingPreview.value;
  if ((!content && !image) || chatStore.sendingMessage) return;
  // Clear the composer straight away; put everything back if sending fails.
  inputContent.value = '';
  pendingImage.value = null;
  pendingPreview.value = null;
  try {
    await chatStore.sendMessage(content, image ?? undefined);
    if (preview) URL.revokeObjectURL(preview);
    scrollToBottom();
  } catch {
    inputContent.value = content;
    pendingImage.value = image;
    pendingPreview.value = preview;
    toast.error(t('chat.send_failed'));
  }
}

async function sendIcebreaker(text: string) {
  await chatStore.sendMessage(text);
  scrollToBottom();
}


function formatChatTime(dateStr?: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatMessageTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function shouldShowDateHeader(index: number) {
  if (index === 0) return true;
  const current = new Date(chatStore.messages[index]!.createdAt).toDateString();
  const prev = new Date(chatStore.messages[index - 1]!.createdAt).toDateString();
  return current !== prev;
}

function formatDateSeparator(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return t('chat.today');
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return t('chat.yesterday');
  return d.toLocaleDateString(locale.value === 'lo' ? 'lo-LA' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

onMounted(async () => {
  await Promise.all([chatStore.fetchConversations(), chatStore.fetchContacts()]);
});
</script>

<style scoped>
/* Phones/tablets: pinned between the top bar (4rem) and the tab bar (--tabbar-h from the layout: 0 when chat opens as a pushed screen). */
.chat-shell {
  position: fixed;
  inset-inline: 0;
  top: calc(4rem + env(safe-area-inset-top));
  bottom: var(--tabbar-h, calc(4rem + 1px + env(safe-area-inset-bottom)));
  z-index: 30;
}
/* An open room on a phone: a page of its own over the app's top bar and tab bar. */
.chat-shell--room {
  top: 0;
  bottom: 0;
  z-index: 50;
}
@media (min-width: 1024px) {
  .chat-shell {
    position: relative;
    inset: auto;
    z-index: auto;
    height: calc(100vh - 8.5rem);
    min-height: 32rem;
    border: 1px solid rgb(var(--line));
    border-radius: 1rem;
    box-shadow: 0 1px 2px rgb(0 0 0 / 0.04);
  }
}
.chat-row { @apply w-full text-left px-4 lg:px-5 py-2.5 flex items-center gap-3 transition-colors hover:bg-surface-2; }
.chat-row-active { @apply bg-primary-soft hover:bg-primary-soft; }
.unread { @apply min-w-5 h-5 px-1.5 rounded-full bg-primary text-white text-[11px] font-bold leading-5 text-center shrink-0; }
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>
