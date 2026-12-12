<script setup>
defineProps({ item: { type: Object, required: true } });
</script>

<template>
  <div
    class="preview"
    :data-category="item.category"
    aria-hidden="true"
  >
    <div
      v-if="item.link === 'alert'"
      class="plate"
    >
      <b class="check">✓</b>
      Changes saved
      <span>×</span>
    </div>
    <div
      v-else-if="item.link === 'breadcrumbs'"
      class="plate"
    >
      Home
      <span>›</span>
      Docs
      <span>›</span>
      <b>API</b>
    </div>
    <div
      v-else-if="item.link === 'button'"
      class="action"
    >
      Continue →
    </div>
    <div
      v-else-if="item.link === 'pagination'"
      class="plate"
    >
      ‹ 1
      <b class="action">2</b>
      3 ›
    </div>
    <div
      v-else-if="item.link === 'label'"
      class="plate"
    >
      <b>Vue 3</b>
      Nuxt
      <b>TypeScript</b>
    </div>
    <div
      v-else-if="item.link === 'relativetime'"
      class="plate"
    >
      ◷ 5 minutes ago
    </div>
    <div
      v-else-if="item.link === 'progressbar'"
      class="plate"
    >
      <i class="track" />
      65%
    </div>
    <div
      v-else-if="item.link === 'search'"
      class="plate"
    >
      ⌕ Search…
      <span>⌘ K</span>
    </div>
    <div
      v-else-if="item.link === 'demo'"
      class="plate"
    >
      <code>&lt;TvDemo /&gt;</code>
      <b>▶</b>
    </div>
    <div
      v-else-if="item.link === 'themebutton'"
      class="plate"
    >
      ☼
      <b class="action">☾</b>
    </div>
    <div
      v-else-if="item.link === 'scrolltop'"
      class="action"
    >
      ↑
    </div>
    <div
      v-else
      class="plate mock"
      :class="item.link"
    >
      <strong>{{ item.title.slice(2) }}</strong>
      <i />
      <i />
      <i />
    </div>
  </div>
</template>

<style scoped>
.preview {
  --tint: #66dbb5;
  position: absolute;
  inset: 0 0 auto;
  height: var(--preview);
  border-radius: 15px 15px 0 0;
  display: grid;
  place-items: center;
  background:
    radial-gradient(#ffffff13 1px, transparent 1px) center / 16px 16px,
    radial-gradient(ellipse at center, color-mix(in srgb, var(--tint) 22%, #101c2b), #101c2b);
}
[data-category='Content'] {
  --tint: #b69cfb;
}
[data-category='Feedback'] {
  --tint: #68e4c0;
}
[data-category='Navigation'] {
  --tint: #76bdff;
}
[data-category='Layout'] {
  --tint: #ffc682;
}
.plate,
.action {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 14px 20px;
  color: #f0f6ff;
  font:
    550 14px system-ui,
    sans-serif;
  background: #112033;
  border: 1px solid #ffffff26;
  border-radius: 11px;
  box-shadow: 0 10px 26px #060f203d;
}
.action,
.check {
  background: var(--tint);
  color: #101d30;
  font-weight: 700;
}
.plate .action {
  padding: 7px 12px;
}
.check {
  border-radius: 50%;
  width: 22px;
  line-height: 22px;
  text-align: center;
}
b,
code,
strong {
  color: var(--tint);
}
span {
  color: #a9bbc8;
}
.mock {
  width: 180px;
  display: grid;
  gap: 8px;
}
i {
  height: 5px;
  border-radius: 8px;
  background: #43536c;
}
i:last-child {
  width: 66%;
}
.track {
  width: 120px;
  height: 8px;
  background: linear-gradient(to right, var(--tint) 65%, #43536c 65%);
}
.mock.card {
  border-top: 20px solid var(--tint);
}
.mock.sidebar,
.mock.toc {
  border-left: 30px solid var(--tint);
}
.mock.menu,
.mock.footer {
  display: flex;
  width: 72%;
}
.mock.menu i,
.mock.footer i {
  flex: 1;
}
</style>
