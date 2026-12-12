<script setup>
import { ref, shallowRef, watch } from 'vue';
import { componentRegistry } from '../registry';

const props = defineProps({ slug: { type: String, required: true } });
const currentDemo = shallowRef(null);
const status = ref('loading');

watch(
  () => props.slug,
  async (slug, _, onCleanup) => {
    currentDemo.value = null;
    if (!Object.hasOwn(componentRegistry, slug)) {
      status.value = 'missing';
      return;
    }

    let active = true;
    onCleanup(() => {
      active = false;
    });
    status.value = 'loading';
    try {
      const demo = await componentRegistry[slug]();
      if (!active) return;
      currentDemo.value = demo.default;
      status.value = demo.default ? 'ready' : 'failed';
    } catch {
      if (active) status.value = 'failed';
    }
  },
  { immediate: true }
);

// A fresh document also refreshes the chunk URLs after a deployment.
function retry() {
  window.location.reload();
}
</script>

<template>
  <div class="demo-container">
    <div v-if="status === 'loading'" role="status">Loading {{ slug }} demo...</div>
    <div v-else-if="status === 'missing'" role="alert">
      The demo for component "{{ slug }}" does not exist.
      <RouterLink to="/">Back to components</RouterLink>
    </div>
    <div v-else-if="status === 'failed'" role="alert">
      Could not load the {{ slug }} demo.
      <button type="button" @click="retry">Try again</button>
      <RouterLink to="/">Back to components</RouterLink>
    </div>
    <component :is="currentDemo" v-else />
  </div>
</template>
