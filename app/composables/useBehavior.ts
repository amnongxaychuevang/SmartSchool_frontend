import { ref } from 'vue';
import { useApiClient } from '../infrastructure/api/apiClient';
import { API_ENDPOINTS } from '../infrastructure/api/endpoints';

export type BehaviorType = 'merit' | 'demerit';

/** Shared helpers for the behavior pages: names in the current language, points and categories. */
export function useBehavior() {
  const { locale } = useI18n();
  const apiClient = useApiClient();

  const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '—';
  const studentName = (s: any) => (s ? pick(s.fullNameLo, s.fullNameEn) : '—');
  const signedPoints = (type: BehaviorType, points: number) => (type === 'merit' ? `+${points}` : `-${points}`);
  const pointsClass = (type: BehaviorType) => (type === 'merit' ? 'text-success' : 'text-danger');
  const typeTone = (type: BehaviorType) => (type === 'merit' ? 'success' : 'danger') as 'success' | 'danger';

  const categories = ref<any[]>([]);
  const loadingCategories = ref(false);
  async function fetchCategories() {
    loadingCategories.value = true;
    try {
      const res = await apiClient<any>(API_ENDPOINTS.behavior.categories, { method: 'GET' });
      categories.value = res?.data?.categories ?? [];
    } catch (err) {
      console.error('Error fetching behavior categories:', err);
    } finally {
      loadingCategories.value = false;
    }
  }

  return { pick, studentName, signedPoints, pointsClass, typeTone, categories, loadingCategories, fetchCategories };
}
