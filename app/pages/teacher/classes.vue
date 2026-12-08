<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-center gap-3">
      <SearchInput v-model="search" class="w-full sm:w-80" :placeholder="$t('classes.search_placeholder')" :aria-label="$t('classes.search_placeholder')" @input="onSearch" @clear="list.reload()" />
    </div>

    <LoadingSpinner v-if="list.loading.value && !list.rows.value.length" class="py-12" />

    <div v-else-if="!list.rows.value.length" class="panel">
      <EmptyState :icon="search ? 'search' : 'building'" :title="search ? $t('common.empty') : $t('teacherPortal.no_classes_assigned')" />
    </div>

    <!-- Computers: a compact table, 20 a page -->
    <section v-else-if="!list.isApp.value" class="panel overflow-hidden">
      <div class="overflow-x-auto">
        <table class="data-table w-full min-w-max">
          <thead>
            <tr>
              <th class="w-10 text-center">#</th>
              <th>{{ $t('common.class') }}</th>
              <th>{{ $t('classes.grade_level') }}</th>
              <th>{{ $t('classes.academic_year') }}</th>
              <th>{{ $t('classes.homeroom_teacher') }}</th>
              <th class="text-right">{{ $t('classes.students') }}</th>
              <th class="text-right">{{ $t('classes.subjects') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(c, i) in list.rows.value" :key="c.classId">
              <td class="text-center tnum text-ink-subtle text-xs">{{ list.rowOffset.value + i + 1 }}</td>
              <td>
                <p class="text-sm font-semibold text-ink">{{ pick(c.classNameLo, c.classNameEn) }}</p>
                <p v-if="other(c.classNameLo, c.classNameEn)" class="text-[11px] text-ink-subtle mt-0.5">{{ other(c.classNameLo, c.classNameEn) }}</p>
              </td>
              <td class="text-sm text-ink-muted">{{ pick(c.gradeLevelLo, c.gradeLevelEn) || '—' }}</td>
              <td class="text-sm text-ink-muted tnum">{{ c.academicYear }}</td>
              <td class="text-sm">
                <span v-if="c.homeroomTeacher" class="flex items-center gap-2 text-ink-muted">
                  <PersonAvatar :name="pick(c.homeroomTeacher.fullNameLo, c.homeroomTeacher.fullNameEn)" :photo-url="c.homeroomTeacher.avatarUrl" size="xs" />
                  {{ pick(c.homeroomTeacher.fullNameLo, c.homeroomTeacher.fullNameEn) }}
                </span>
                <span v-else class="text-ink-subtle">{{ $t('classes.no_homeroom_teacher') }}</span>
              </td>
              <td class="text-right text-sm tnum text-ink">{{ c._count?.classStudents ?? 0 }}</td>
              <td class="text-right text-sm tnum text-ink">{{ c._count?.classSubjects ?? 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PagedListFooter :list="list" />
    </section>

    <!-- Phones/tablets: one row-card per class -->
    <template v-else>
      <ul class="flex flex-col gap-2">
        <li v-for="c in list.rows.value" :key="c.classId">
          <div class="panel p-3 flex items-center gap-3">
            <ValueTile size="sm">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
            </ValueTile>
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-semibold text-ink truncate">{{ pick(c.classNameLo, c.classNameEn) }}</span>
              <span class="block text-xs text-ink-subtle mt-0.5 truncate tnum">{{ c.academicYear }} · {{ $t('classes.students_count', { count: c._count?.classStudents ?? 0 }) }}</span>
              <span class="block text-xs text-ink-muted mt-0.5 truncate">{{ c.homeroomTeacher ? pick(c.homeroomTeacher.fullNameLo, c.homeroomTeacher.fullNameEn) : $t('classes.no_homeroom_teacher') }}</span>
            </span>
          </div>
        </li>
      </ul>
      <PagedListFooter :list="list" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ApiResponse, Paged } from '../../infrastructure/api/types';
import type { SchoolClass } from '../../domain/models/SchoolClass';
import { useApiClient } from '../../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../../infrastructure/api/endpoints';
import { usePagedList } from '../../composables/usePagedList';
import { useDebounced } from '../../composables/useDebounced';

definePageMeta({ layout: 'teacher' });

const { t, locale } = useI18n();
useHead({ title: computed(() => `${t('teacherPortal.my_classes')} — Teacher Portal`) });

const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
// The name in the other language, when it differs.
const other = (lo?: string | null, en?: string | null) => {
  const o = (locale.value === 'lo' ? en : lo) || '';
  return o && o !== pick(lo, en) ? o : '';
};

const search = ref('');
// The teacher's own classes (the API narrows to them); 20 a page on the web, 30 at a time in the app.
const list = usePagedList<SchoolClass>(async (page, limit) => {
  const res = await useApiClient()<ApiResponse<Paged<'classes', SchoolClass>>>(API_ENDPOINTS.classes.list, {
    method: 'GET',
    query: { page, limit, search: search.value.trim() || undefined },
  });
  return { items: res.data?.classes ?? [], total: res.data?.total ?? 0 };
});
const onSearch = useDebounced(() => list.reload());

onMounted(() => list.reload());
</script>
