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
    } catch (error) {
      if (!active) return;
      if (import.meta.env.DEV) console.error(`Unable to import demo "${slug}"`, error);
      status.value = 'failed';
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
    <div
      v-if="status === 'loading'"
      class="state"
      role="status"
    >
      <p>Loading {{ slug }} demo…</p>
    </div>
    <div
      v-else-if="status !== 'ready'"
      class="state"
      role="alert"
    >
      <h1>{{ status === 'missing' ? 'Demo not found' : 'Demo unavailable' }}</h1>
      <p v-if="status === 'missing'">The demo for component "{{ slug }}" does not exist.</p>
      <p v-else>Could not load the {{ slug }} demo.</p>
      <div class="actions">
        <button
          v-if="status === 'failed'"
          type="button"
          @click="retry"
        >
          Try again
        </button>
        <RouterLink to="/">Back to components</RouterLink>
      </div>
    </div>
    <component
      :is="currentDemo"
      v-else
    />
  </div>
</template>

<style scoped>
.state {
  min-height: 100svh;
  display: grid;
  place-content: center;
  gap: 16px;
  padding: 24px;
  text-align: center;
  background: #0c1421;
  font:
    16px/1.5 system-ui,
    sans-serif;
  overflow-wrap: anywhere;
}
.state h1 {
  color: #f1f6ff;
  font:
    700 32px/1.2 system-ui,
    sans-serif;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 10px;
}
.actions a,
.actions button {
  cursor: pointer;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid #465b75;
  font:
    600 15px/1.5 system-ui,
    sans-serif;
  color: #e1edfc;
  text-decoration: none;
}
.actions button {
  color: #09251d;
  background: #60e0b0;
  border-color: transparent;
}
.actions a:hover {
  border-color: #60e0b0;
}
</style>
