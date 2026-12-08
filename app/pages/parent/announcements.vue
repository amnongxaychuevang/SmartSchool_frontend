<template>
  <AnnouncementFeed :load="(p) => parentRepository.getAnnouncementPage(p)" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { parentRepository } from '../../infrastructure/api/ParentRepository';
import AnnouncementFeed from '../../components/AnnouncementFeed.vue';

const { t } = useI18n();

definePageMeta({ layout: 'parent' });
useHead({ title: computed(() => `${t('parentPortal.announcements')} — ${t('parentPortal.title')}`) });
</script>
