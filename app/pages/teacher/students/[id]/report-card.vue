<template>
  <ReportCardDocument :student-id="studentId" back-route="/teacher/grades" portal="teacher" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import ReportCardDocument from '../../../../components/ReportCardDocument.vue';

definePageMeta({
  layout: 'teacher',
  // Top bar: back arrow + this title (phones). Fallback when opened straight from a link.
  subPage: { titleKey: 'report_card.title', back: '/teacher/grades' },
});

const route = useRoute();
const { t } = useI18n();
const studentId = computed(() => Number(route.params.id));

useHead({ title: () => `${t('report_card.document_title')} — Teacher Portal` });
</script>
