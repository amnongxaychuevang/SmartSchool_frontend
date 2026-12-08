<template>
  <SchoolCalendar />
</template>

<script setup lang="ts">
import SchoolCalendar from '../../components/SchoolCalendar.vue';

definePageMeta({ layout: 'parent' });

const { t } = useI18n();
useHead({ title: () => `${t('calendar.title')} — ${t('parentPortal.title')}` });
</script>
