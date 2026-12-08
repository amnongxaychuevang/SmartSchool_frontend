<template>
  <!-- The signed-in user's own profile. Phones: one column (opened from the greeting in the
       top bar). Computers: who + contact on the left, the school's record on the right. -->
  <section class="mx-auto w-full max-w-md flex flex-col gap-4 lg:max-w-5xl lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-6">
    <div class="flex flex-col gap-4 lg:sticky lg:top-0">
    <!-- Who -->
    <div class="flex flex-col items-center text-center lg:rounded-md lg:border lg:border-line lg:bg-surface lg:px-6 lg:py-8">
      <!-- Tap the photo (or the camera) to choose a new one; it uploads at once -->
      <div class="relative">
        <button
          type="button"
          class="block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60"
          :disabled="uploading"
          :aria-label="$t('profile.change_photo')"
          @click="fileInput?.click()"
        >
          <PersonAvatar :name="name" :photo-url="user?.avatarUrl" size="xl" />
          <span v-if="uploading" class="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
            <svg class="h-6 w-6 animate-spin text-white" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" stroke-opacity="0.25" /><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
          </span>
          <span class="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white ring-2 ring-surface" aria-hidden="true">
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6.83 6.18A2.31 2.31 0 015.02 7.2c-.38.05-.76.11-1.13.17C2.84 7.55 2.1 8.45 2.1 9.5V18a2.25 2.25 0 002.25 2.25h15.3A2.25 2.25 0 0021.9 18V9.5c0-1.05-.75-1.95-1.8-2.13a48 48 0 00-1.13-.17 2.31 2.31 0 01-1.8-1.02l-.82-1.31a2.19 2.19 0 00-1.74-1.03 48.8 48.8 0 00-5.02 0 2.19 2.19 0 00-1.74 1.03l-.82 1.31zM16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" /></svg>
          </span>
        </button>
        <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="onPicked">
      </div>
      <button
        v-if="user?.avatarUrl && !uploading"
        type="button"
        class="mt-2 text-xs font-medium text-danger hover:underline"
        @click="removePhoto"
      >
        {{ $t('profile.remove_photo') }}
      </button>
      <h2 class="mt-3 text-lg font-bold text-ink">{{ name }}</h2>
      <!-- Edit: a pencil on the right of the app bar on phones; this button on computers -->
      <div class="hidden lg:block mt-4">
        <AppBarAction :label="$t('profile.edit')" icon="edit" :to="`/${portal}/profile/edit`" />
      </div>
    </div>

    <!-- Contact -->
    <div class="panel divide-y divide-line">
      <h3 class="px-4 py-3 text-sm font-semibold text-ink">{{ $t('profile.contact') }}</h3>
      <div class="flex items-center gap-3 px-4 py-3">
        <svg aria-hidden="true" class="h-5 w-5 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.28 6.72 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.37c0-.52-.35-.97-.85-1.09l-4.42-1.1c-.44-.12-.9.05-1.17.41l-.97 1.29a1.13 1.13 0 01-1.21.38 12.04 12.04 0 01-7.14-7.14 1.13 1.13 0 01.38-1.21l1.29-.97c.36-.27.53-.73.41-1.17L6.96 3.1a1.13 1.13 0 00-1.09-.85H4.5A2.25 2.25 0 002.25 4.5v2.25z" /></svg>
        <div class="min-w-0">
          <p class="text-xs text-ink-muted">{{ $t('common.phone') }}</p>
          <p class="text-sm text-ink tnum truncate">{{ user?.phoneNumber || '—' }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 px-4 py-3">
        <svg aria-hidden="true" class="h-5 w-5 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.24a2.25 2.25 0 01-1.07 1.92l-7.5 4.61a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.92V6.75" /></svg>
        <div class="min-w-0">
          <p class="text-xs text-ink-muted">{{ $t('profile.email') }}</p>
          <p class="text-sm text-ink truncate">{{ user?.email || '—' }}</p>
        </div>
      </div>
    </div>

    </div>

    <div class="flex flex-col gap-4">
    <!-- The school's record: a teacher's work details, a parent's own details (read-only) -->
    <div v-for="card in detailCards" :key="card.title" class="panel">
      <h3 class="px-4 py-3 text-sm font-semibold text-ink border-b border-line">{{ card.title }}</h3>
      <dl class="divide-y divide-line">
        <div v-for="row in card.rows" :key="row.label" class="flex items-start justify-between gap-4 px-4 py-3">
          <dt class="shrink-0 text-sm text-ink-muted">{{ row.label }}</dt>
          <dd class="min-w-0 text-right text-sm font-medium text-ink break-words" :class="row.tnum ? 'tnum' : ''">{{ row.value }}</dd>
        </div>
      </dl>
    </div>
    <p v-if="portal === 'teacher' && detailCards.length" class="-mt-2 px-1 text-xs text-ink-subtle">{{ $t('profile.office_note_teacher') }}</p>

    <!-- Parent: their children / teacher: the classes they teach -->
    <div v-if="portal === 'parent'" class="panel">
      <h3 class="px-4 py-3 text-sm font-semibold text-ink border-b border-line">{{ $t('profile.my_children') }}</h3>
      <LoadingSpinner v-if="loading" class="py-6" />
      <p v-else-if="!parentStore.children.length" class="px-4 py-5 text-center text-sm text-ink-muted">{{ $t('common.no_data') }}</p>
      <ul v-else class="divide-y divide-line">
        <li v-for="c in parentStore.children" :key="c.studentId" class="flex items-center gap-3 px-4 py-3">
          <PersonAvatar :name="pick(c.fullNameLo, c.fullNameEn)" :photo-url="c.photoUrl" size="md" />
          <div class="min-w-0">
            <p class="text-sm font-semibold text-ink truncate">{{ pick(c.fullNameLo, c.fullNameEn) }}</p>
            <p class="text-xs text-ink-muted truncate">{{ [childClass(c), c.studentCode].filter(Boolean).join(' · ') }}</p>
          </div>
        </li>
      </ul>
    </div>
    <div v-else-if="portal === 'teacher'" class="panel">
      <h3 class="px-4 py-3 text-sm font-semibold text-ink border-b border-line">{{ $t('profile.my_classes') }}</h3>
      <LoadingSpinner v-if="loading" class="py-6" />
      <p v-else-if="!teacherStore.myClasses.length" class="px-4 py-5 text-center text-sm text-ink-muted">{{ $t('common.no_data') }}</p>
      <ul v-else class="divide-y divide-line">
        <li v-for="cls in teacherStore.myClasses" :key="cls.classId" class="flex items-center justify-between gap-3 px-4 py-3">
          <p class="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink">
            <span class="truncate">{{ pick(cls.classNameLo, cls.classNameEn) }}</span>
            <span v-if="homeroomIds.has(cls.classId)" class="badge badge-info">{{ $t('profile.homeroom') }}</span>
          </p>
          <p v-if="cls._count" class="text-xs text-ink-muted shrink-0">{{ $t('profile.students_count', { n: cls._count.classStudents }) }}</p>
        </li>
      </ul>
    </div>

    <!-- Security -->
    <NuxtLink :to="`/${portal}/change-password`" class="panel flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
      <svg aria-hidden="true" class="h-5 w-5 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.03 5.91c-.56-.1-1.16.03-1.56.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.82c0-.6.24-1.17.66-1.59l6.4-6.4c.4-.4.53-1 .43-1.56A6 6 0 1121.75 8.25z" /></svg>
      <span class="flex-1 text-sm font-medium text-ink">{{ $t('password.change_title') }}</span>
      <svg aria-hidden="true" class="h-4 w-4 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
    </NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../application/stores/auth';
import { useParentStore } from '../application/stores/parent';
import { useTeacherStore } from '../application/stores/teacher';
import type { Student } from '../domain/models/Student';
import { authRepository, type MyDetails, type TeacherDetails, type ParentDetails } from '../infrastructure/api/AuthRepository';
import PersonAvatar from './PersonAvatar.vue';
import LoadingSpinner from './LoadingSpinner.vue';
import AppBarAction from './AppBarAction.vue';

const { t, locale } = useI18n();
const authStore = useAuthStore();
const parentStore = useParentStore();
const teacherStore = useTeacherStore();

const user = computed(() => authStore.user);
const portal = computed(() => authStore.portal);
const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const name = computed(() => pick(user.value?.fullNameLo, user.value?.fullNameEn));
const childClass = (c: Student) => {
  const cls = c.classStudents?.[0]?.class;
  return cls ? pick(cls.classNameLo, cls.classNameEn) : '';
};

// ── The school's record (read-only) ──
const f = useFormat();
const myDetails = ref<MyDetails | null>(null);
type Row = { label: string; value: string; tnum?: boolean };
const rows = (list: (Row | null | false | undefined)[]) => list.filter((r): r is Row => !!r && !!r.value);
const place = (p: { nameLo: string; nameEn: string } | null) => (p ? pick(p.nameLo, p.nameEn) : '');
const addressOf = (d: { village: string | null; unit: string | null; address: string | null; province: { nameLo: string; nameEn: string } | null; district: { nameLo: string; nameEn: string } | null }) =>
  [d.address, d.village, d.unit ? t('profile.unit', { n: d.unit }) : '', place(d.district), place(d.province)].map((v) => v?.trim()).filter(Boolean).join(', ');
const yearsSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / (365.25 * 24 * 3600 * 1000));

const homeroomIds = computed(() => new Set(myDetails.value?.portal === 'teacher' ? (myDetails.value.details?.homeroomClasses ?? []).map((c) => c.classId) : []));

const detailCards = computed(() => {
  const md = myDetails.value;
  if (!md?.details) return [];
  if (md.portal === 'teacher') {
    const d = md.details as TeacherDetails;
    const cards = [{
      title: t('profile.work'),
      rows: rows([
        { label: t('teachers.employee_code'), value: d.employeeCode, tnum: true },
        { label: t('teachers.specialization'), value: d.specialization ?? '' },
        { label: t('teachers.qualification'), value: d.qualification ?? '' },
        d.hireDate ? { label: t('teachers.hire_date'), value: `${f.date(d.hireDate)} · ${t('profile.years_service', { n: yearsSince(d.hireDate) })}` } : null,
        { label: t('profile.homeroom'), value: d.homeroomClasses.map((c) => pick(c.classNameLo, c.classNameEn)).join(', ') },
      ]),
    }, {
      // The teacher can change these on "Edit profile"
      title: t('profile.personal'),
      rows: rows([
        d.gender ? { label: t('profile.gender'), value: t(`gender.${d.gender}`) } : null,
        { label: t('profile.address'), value: addressOf(d) },
      ]),
    }];
    const bank = rows([
      { label: t('profile.bank'), value: d.bankName ?? '' },
      { label: t('profile.account_name'), value: d.bankAccountName ?? '' },
      { label: t('profile.account_number'), value: d.bankAccountNumber ?? '', tnum: true },
    ]);
    if (bank.length) cards.push({ title: t('profile.salary_account'), rows: bank });
    return cards.filter((c) => c.rows.length);
  }
  if (md.portal === 'parent') {
    const d = md.details as ParentDetails;
    const personal = rows([
      { label: t('parents.occupation'), value: d.occupation ?? '' },
      { label: t('parents.emergency_contact'), value: d.emergencyContact ?? '', tnum: true },
      { label: t('profile.address'), value: addressOf(d) },
    ]);
    return personal.length ? [{ title: t('profile.personal'), rows: personal }] : [];
  }
  return [];
});

// ── Profile photo ──
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const toast = useToast();
const dialog = useDialog();
const fileInput = ref<HTMLInputElement | null>(null);
const uploading = ref(false);

async function onPicked(e: Event) {
  const el = e.target as HTMLInputElement;
  const file = el.files?.[0];
  el.value = ''; // the same file can be picked again
  if (!file) return;
  if (!PHOTO_TYPES.includes(file.type)) { toast.error(t('profile.photo_type')); return; }
  if (file.size > MAX_PHOTO_BYTES) { toast.error(t('profile.photo_size')); return; }
  uploading.value = true;
  try {
    const updated = await authRepository.uploadMyPhoto(file);
    if (authStore.user) authStore.user = { ...authStore.user, avatarUrl: updated.avatarUrl };
    toast.success(t('profile.photo_saved'));
  } catch (err) {
    toast.error(getErrorMessage(err, t('profile.photo_failed')));
  } finally {
    uploading.value = false;
  }
}

function removePhoto() {
  dialog.confirm({
    title: t('profile.remove_photo'),
    message: t('profile.remove_photo_confirm'),
    confirmLabel: t('common.delete'),
    tone: 'danger',
    onConfirm: async () => {
      await authRepository.deleteMyPhoto();
      if (authStore.user) authStore.user = { ...authStore.user, avatarUrl: undefined };
    },
    successMessage: t('profile.photo_removed'),
  });
}

const loading = ref(true);
onMounted(async () => {
  // The latest saved details (phone, email...), not only what the sign-in returned.
  authRepository.getMe().then((fresh) => {
    if (authStore.user && fresh) {
      authStore.user = { ...authStore.user, fullNameLo: fresh.fullNameLo, fullNameEn: fresh.fullNameEn, phoneNumber: fresh.phoneNumber, email: fresh.email, avatarUrl: fresh.avatarUrl };
    }
  }).catch(() => { /* keep what is shown */ });
  authRepository.getMyDetails().then((d) => { myDetails.value = d; }).catch(() => { /* the cards just stay hidden */ });
  try {
    if (portal.value === 'parent') await parentStore.fetchChildren();
    else if (portal.value === 'teacher') await teacherStore.fetchMyClasses();
  } finally {
    loading.value = false;
  }
});
</script>
