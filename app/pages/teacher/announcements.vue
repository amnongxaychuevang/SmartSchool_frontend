<template>
  <AnnouncementFeed :load="(p) => teacherRepository.getAnnouncementPage(p)" show-author />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { teacherRepository } from '../../infrastructure/api/TeacherRepository';
import AnnouncementFeed from '../../components/AnnouncementFeed.vue';

definePageMeta({ layout: 'teacher' });

const { t } = useI18n();
useHead({ title: computed(() => `${t('teacherPortal.announcements')} — Teacher Portal`) });
</script>
