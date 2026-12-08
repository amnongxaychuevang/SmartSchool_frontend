<template>
  <div class="lg:h-[calc(100dvh-6rem)]">
    <!-- Fills the screen under the topbar (h-16 + main padding) so the map is as large as it can be. -->
    <AdminFleetMap>
      <template #actions>
        <TransportActions />
      </template>
    </AdminFleetMap>
  </div>
</template>

<script setup lang="ts">
import AdminFleetMap from '../../../components/transport/AdminFleetMap.vue';
import TransportActions from '../../../components/transport/TransportActions.vue';

definePageMeta({ layout: 'admin' });

const { t } = useI18n();
useHead({ title: () => t('nav.transportMap') });
</script>
