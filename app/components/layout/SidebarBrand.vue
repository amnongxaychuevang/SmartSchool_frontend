<template>
  <!-- Sidebar header of every portal: the mark, the school's name (Settings → school info,
       up to two lines) and the portal. Without a school name, "EduSmart" leads. -->
  <div class="flex items-center gap-3 min-w-0">
    <AppMark />
    <transition name="fade-slide">
      <div v-if="expanded" class="min-w-0 overflow-hidden">
        <template v-if="schoolName">
          <p class="text-sm font-bold leading-[1.25] text-ink line-clamp-2" :title="schoolName">{{ schoolName }}</p>
          <p class="text-xs leading-snug text-ink-subtle truncate">{{ $t(`brand.portal.${portal}`) }}</p>
        </template>
        <template v-else>
          <p class="text-base font-bold leading-tight tracking-tight text-ink">EduSmart</p>
          <p class="text-xs leading-snug text-ink-subtle truncate">{{ $t(`brand.portal.${portal}`) }}</p>
        </template>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSettingsStore } from '../../application/stores/settings';
import AppMark from '../AppMark.vue';

defineProps<{ expanded: boolean; portal: 'admin' | 'teacher' | 'parent' }>();

const { locale } = useI18n();
const settingsStore = useSettingsStore();

const schoolName = computed(() => {
  const info = settingsStore.schoolInfo;
  return (locale.value === 'lo' ? info.schoolNameLo || info.schoolNameEn : info.schoolNameEn || info.schoolNameLo) || '';
});

onMounted(() => {
  if (!settingsStore.schoolInfo.schoolNameEn && !settingsStore.schoolInfo.schoolNameLo) {
    settingsStore.loadSchoolInfo().catch(() => { /* the name is optional here */ });
  }
});
</script>
