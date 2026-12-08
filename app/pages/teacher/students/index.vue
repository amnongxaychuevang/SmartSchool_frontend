<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('common.student_search')" :aria-label="$t('common.student_search')" @input="onSearch" @clear="list.reload()" />
    </div>

    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-12" />

    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'users'" :title="$t('common.empty')" />
    </div>

    <!-- Computers: a compact table, 20 a page -->
    <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('teacherPortal.student_name') }}</th>
              <th>{{ $t('common.class') }}</th>
              <th>{{ $t('common.parent') }}</th>
              <th>{{ $t('common.parent_phone') }}</th>
              <th class="text-right">{{ $t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(s, i) in list.rows.value" :key="s.studentId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
              <td>
                <div class="flex items-center gap-3">
                  <PersonAvatar :name="name(s)" :photo-url="s.photoUrl" size="sm" />
                  <div class="leading-tight">
                    <p class="text-sm font-medium text-ink">{{ name(s) }}</p>
                    <p class="text-[11px] text-ink-subtle font-mono mt-0.5">{{ s.studentCode }}</p>
                  </div>
                </div>
              </td>
              <td class="text-sm text-ink-muted">{{ className(s) }}</td>
              <td class="text-sm text-ink-muted">{{ parentName(s) }}</td>
              <td class="text-sm text-ink-muted tnum whitespace-nowrap">
                <a v-if="parentPhone(s)" :href="`tel:${parentPhone(s)}`" class="hover:text-primary">{{ parentPhone(s) }}</a>
                <span v-else>—</span>
              </td>
              <td class="text-right">
                <NuxtLink :to="`/teacher/students/${s.studentId}/report-card`" class="btn-secondary !min-h-8 !px-3 text-xs inline-flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  {{ $t('report_card.document_title') }}
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PagedListFooter :list="list" />
    </section>

    <!-- Phones/tablets: one row-card per student; more load on scroll -->
    <template v-else>
      <ul class="flex flex-col gap-2">
        <li v-for="s in list.rows.value" :key="s.studentId">
          <NuxtLink :to="`/teacher/students/${s.studentId}/report-card`" class="panel p-3 flex items-center gap-3">
            <PersonAvatar :name="name(s)" :photo-url="s.photoUrl" size="md" />
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-semibold text-ink truncate">{{ name(s) }}</span>
              <span class="block text-xs text-ink-subtle mt-0.5 truncate"><span class="font-mono">{{ s.studentCode }}</span> · {{ className(s) }}</span>
              <span v-if="parentName(s) !== '—'" class="block text-xs text-ink-muted mt-0.5 truncate">{{ parentName(s) }}<template v-if="parentPhone(s)"> · <span class="tnum">{{ parentPhone(s) }}</span></template></span>
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 text-ink-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
          </NuxtLink>
        </li>
      </ul>
      <PagedListFooter :list="list" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ApiResponse, Paged } from '../../../infrastructure/api/types';
import type { Student } from '../../../domain/models/Student';
import { useApiClient } from '../../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../../infrastructure/api/endpoints';
import { usePagedList } from '../../../composables/usePagedList';
import { useDebounced } from '../../../composables/useDebounced';

definePageMeta({ layout: 'teacher' });

const { t, locale } = useI18n();
useHead({ title: computed(() => `${t('teacherPortal.students_directory')} — Teacher Portal`) });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
const name = (s: Student) => pick(s.fullNameLo, s.fullNameEn);
const className = (s: Student) => {
  const c = s.classStudents?.[0]?.class;
  return c ? pick(c.classNameLo, c.classNameEn) : '—';
};
const parentName = (s: Student) => {
  const p = s.parentStudents?.[0]?.parent;
  return p ? pick(p.fullNameLo, p.fullNameEn) : '—';
};
const parentPhone = (s: Student) => s.parentStudents?.[0]?.parent.phoneNumber || '';

const search = ref('');
// 20 a page on the web; 30 at a time as the app scrolls.
const list = usePagedList<Student>(async (page, limit) => {
  const res = await useApiClient()<ApiResponse<Paged<'students', Student>>>(API_ENDPOINTS.students.list, {
    method: 'GET',
    query: { page, limit, search: search.value.trim() || undefined },
  });
  return { items: res.data?.students ?? [], total: res.data?.total ?? 0 };
});
const onSearch = useDebounced(() => list.reload());

onMounted(() => list.reload());
</script>
