<template>
  <SchoolCalendar />
</template>

<script setup lang="ts">
import SchoolCalendar from '../../components/SchoolCalendar.vue';

definePageMeta({ layout: 'teacher' });

const { t } = useI18n();
useHead({ title: () => t('calendar.title') });
</script>
