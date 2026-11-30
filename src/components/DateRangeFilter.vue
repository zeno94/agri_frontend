<template>
  <div
    class="date-range-filter"
    :class="{ 'is-disabled': disabled }"
  >
    <el-icon class="date-range-filter__icon"><Calendar /></el-icon>
    <el-date-picker
      v-model="startDate"
      type="date"
      value-format="YYYY-MM-DD"
      format="YYYY-MM-DD"
      :placeholder="startPlaceholder"
      :clearable="false"
      :editable="false"
      :disabled="disabled"
      class="date-range-filter__picker"
      @change="emitRange"
    />
    <span class="date-range-filter__separator">至</span>
    <el-date-picker
      v-model="endDate"
      type="date"
      value-format="YYYY-MM-DD"
      format="YYYY-MM-DD"
      :placeholder="endPlaceholder"
      :clearable="false"
      :editable="false"
      :disabled="disabled"
      class="date-range-filter__picker"
      @change="emitRange"
    />
    <button
      v-if="clearable && hasValue"
      type="button"
      class="date-range-filter__clear"
      aria-label="清空日期范围"
      @click="clear"
    >
      <el-icon><CircleClose /></el-icon>
    </button>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { Calendar, CircleClose } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  startPlaceholder: {
    type: String,
    default: '开始日期',
  },
  endPlaceholder: {
    type: String,
    default: '结束日期',
  },
  clearable: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const startDate = ref('')
const endDate = ref('')

const hasValue = computed(() => Boolean(startDate.value || endDate.value))

watch(
  () => props.modelValue,
  (value) => {
    const [start = '', end = ''] = Array.isArray(value) ? value : []
    if ((start || '') !== startDate.value) startDate.value = start || ''
    if ((end || '') !== endDate.value) endDate.value = end || ''
  },
  { deep: true, immediate: true },
)

function emitRange() {
  const range = [startDate.value || '', endDate.value || '']
  emit('update:modelValue', range)
  emit('change', range)
}

function clear() {
  startDate.value = ''
  endDate.value = ''
  emitRange()
}
</script>

<style scoped>
.date-range-filter {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 34px;
  padding: 0 9px;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-blank);
  color: var(--erp-muted);
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.date-range-filter:hover {
  border-color: var(--el-border-color-hover);
}

.date-range-filter:focus-within {
  border-color: var(--erp-green);
  box-shadow: 0 0 0 2px rgba(47, 107, 75, 0.1);
}

.date-range-filter.is-disabled {
  pointer-events: none;
  opacity: 0.6;
}

.date-range-filter__icon {
  flex: none;
  margin-right: 2px;
  font-size: 14px;
}

.date-range-filter :deep(.date-range-filter__picker) {
  flex: 1 1 0;
  width: 0;
  min-width: 0;
}

.date-range-filter :deep(.date-range-filter__picker .el-input__wrapper) {
  height: 30px;
  padding: 0;
  background: transparent;
  box-shadow: none;
}

.date-range-filter :deep(.date-range-filter__picker .el-input__prefix) {
  display: none;
}

.date-range-filter :deep(.date-range-filter__picker .el-input__inner) {
  color: var(--erp-ink);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.date-range-filter :deep(.date-range-filter__picker .el-input__inner::placeholder) {
  color: var(--erp-muted);
}

.date-range-filter__separator {
  flex: none;
  padding: 0 3px;
  color: var(--erp-muted);
  font-size: 12px;
}

.date-range-filter__clear {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--erp-muted);
  cursor: pointer;
}

.date-range-filter__clear:hover {
  color: var(--erp-ink);
}
</style>
