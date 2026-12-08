<template>
  <ReportCardDocument :student-id="studentId" back-route="/parent/grades" portal="parent" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import ReportCardDocument from '../../../components/ReportCardDocument.vue';

definePageMeta({
  layout: 'parent',
  // Top bar: back arrow + this title (phones). Fallback when opened straight from a link.
  subPage: { titleKey: 'report_card.title', back: '/parent/grades' },
});

const route = useRoute();
const { t } = useI18n();
const studentId = computed(() => Number(route.params.id));

useHead({ title: () => `${t('report_card.document_title')} — Parent Portal` });
</script>
