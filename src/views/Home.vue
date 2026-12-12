<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { components } from '../registry';
import { version } from '../../package.json';
import github from '../assets/icons/github-white.svg';
import logo from '../assets/icons/TODOvue.svg';
import crisDev from '../assets/icons/CrisDev.png';
import CatalogPreview from './CatalogPreview.vue';

const router = useRouter();
const content = ref(null);
const category = ref('All');
const categories = ['All', ...new Set(components.map((item) => item.category).sort())];
const visible = computed(() =>
  components.filter((item) => category.value === 'All' || item.category === category.value)
);
const missingImages = ref(new Set());
const install = 'pnpm add @todovue/tv-ui';
const copied = ref('');
let copyTimer;
const repository = 'https://github.com/TODOvue/tv-ui';
const footer = {
  version: 'v' + version,
  brand: { logo, url: '/' },
  copyright: '© {year} TODOvue UI. Designed & Developed by cris-dev.com. All rights reserved.',
  legal: [
    { label: 'TODOvue Blog', url: 'https://todovue.blog' },
    { label: 'CrisDev', url: 'https://cris-dev.com' },
  ],
  social: [
    { label: 'GitHub', url: repository, iconUrl: github },
    { label: 'TODOvue Blog', url: 'https://todovue.blog', iconUrl: logo },
    { label: 'CrisDev', url: 'https://cris-dev.com', iconUrl: crisDev },
  ],
};

function openSource(url) {
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
}

function searchQuery(query) {
  const term = typeof query === 'string' ? query.trim().toLowerCase() : '';
  const match = term ? components.find(({ title }) => title.toLowerCase().includes(term)) : query;
  if (match?.link) router.push('/' + match.link);
}

async function copyInstall() {
  try {
    await window.navigator.clipboard.writeText(install);
    copied.value = 'Copied';
  } catch {
    copied.value = 'Select the command to copy';
  }
  window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copied.value = '';
  }, 2400);
}

onUnmounted(() => window.clearTimeout(copyTimer));

function handleSearchKeys(event) {
  const target = event.target;
  if (!target.closest('.tv-search-modal')) return;
  const input = content.value.querySelector('.tv-search-input');
  const results = [...content.value.querySelectorAll('.tv-search-results > div')];
  const index = results.indexOf(target);
  if (event.key === 'Escape') {
    content.value.querySelector('.tv-search-icon')?.focus();
  } else if (index >= 0 && [' ', 'Enter'].includes(event.key)) {
    event.preventDefault();
    target.click();
  } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    const next = results[index + (event.key === 'ArrowDown' ? 1 : -1)] ?? input;
    if (next !== input) next.tabIndex = -1;
    next.focus();
  }
}

// TvMenu exposes its search trigger as an icon.
onMounted(() => {
  const icon = content.value.querySelector('.tv-search-icon');
  if (!icon) return;
  icon.setAttribute('role', 'button');
  icon.setAttribute('aria-label', 'Search components');
  icon.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
  icon.tabIndex = 0;
  icon.addEventListener('keydown', (event) => {
    if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      icon.click();
    }
  });
});
</script>

<template>
  <tv-progress-bar
    :target="content"
    height="3px"
  />
  <div
    ref="content"
    class="catalog"
  >
    <a
      href="#components"
      class="skip"
    >
      Skip to components
    </a>
    <div
      class="top-bar"
      @keydown="handleSearchKeys"
    >
      <tv-menu
        class="shell"
        placeholder="Search components..."
        title-button="Search"
        :results="components"
        @search-menu="searchQuery"
      >
        <template #logo>
          <RouterLink
            class="brand"
            to="/"
          >
            <img
              :src="logo"
              alt=""
            />
            TODOvue
            <span>UI</span>
          </RouterLink>
        </template>
        <template #action-end>
          <a
            class="blog"
            href="https://todovue.blog"
          >
            Blog ↗
          </a>
          <a
            :href="repository"
            class="github"
            aria-label="GitHub repository"
          >
            <img
              :src="github"
              alt=""
            />
          </a>
        </template>
      </tv-menu>
    </div>

    <main class="shell">
      <div class="intro">
        <div>
          <h1>Component library</h1>
          <p>Explore {{ components.length }} components for Vue 3 and Nuxt.</p>
        </div>
        <div class="install">
          <code>{{ install }}</code>
          <button
            type="button"
            aria-label="Copy install command"
            @click="copyInstall"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <rect
                x="8"
                y="8"
                width="13"
                height="13"
                rx="3"
              />
              <path d="M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1" />
            </svg>
          </button>
          <span role="status">{{ copied }}</span>
        </div>
      </div>

      <nav
        id="components"
        class="filters"
        aria-label="Component categories"
      >
        <label>
          Category
          <select v-model="category">
            <option
              v-for="item in categories"
              :key="item"
            >
              {{ item }}
            </option>
          </select>
          <span>{{ visible.length }} components</span>
        </label>
        <button
          v-for="item in categories"
          :key="item"
          type="button"
          :aria-pressed="category === item"
          @click="category = item"
        >
          {{ item }}
          <span v-if="item === 'All'">{{ components.length }}</span>
        </button>
      </nav>

      <div class="container-cards">
        <article
          v-for="item in visible"
          :key="item.id"
          :aria-label="item.title"
          class="entry"
          @error.capture="missingImages.add(item.id)"
        >
          <tv-card
            :config-card="{
              title: item.title,
              description: item.description,
              image: item.image,
              alt: item.title + ' preview',
              primaryButtonText: 'View demo',
              secondaryButtonText: 'Source ↗',
            }"
            @click-button="router.push('/' + item.link)"
            @click-secondary-button="openSource(item.source)"
          />
          <span class="version">v{{ item.version }}</span>
          <CatalogPreview
            v-if="missingImages.has(item.id)"
            :item="item"
          />
        </article>
      </div>
    </main>

    <tv-footer
      :config="footer"
      @link-click="openSource($event?.url)"
    />
    <tv-scroll-top />
  </div>
</template>

<style scoped src="./catalog.css"></style>
