<template>
  <div class="page-shell inventory-page">
    <PageHeader
      eyebrow="INVENTORY LEDGER"
      title="库存管理"
      description="查看每一次库存变动的来源、成本与前后库存；盘盈、盘亏和损坏通过库存调整单留痕。"
    >
      <template #actions>
        <el-tag type="info" effect="plain" round>
          流水 {{ formatNumber(movementTotal) }} 条
        </el-tag>
        <el-button :icon="Refresh" :loading="loading" @click="refreshAll">刷新</el-button>
      </template>
    </PageHeader>

    <section class="surface-card inventory-tabs-card">
      <el-tabs v-model="activeTab" class="inventory-tabs">
        <el-tab-pane label="库存流水" name="movements">
          <div class="filter-bar inventory-filters">
            <div class="filter-left">
              <DateRangeFilter v-model="dateRange" class="inventory-date" />
              <el-select v-model="filters.sourceType" clearable placeholder="全部来源" class="source-select">
                <el-option v-for="item in sourceOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
              <el-select
                v-model="filters.partId"
                clearable
                filterable
                placeholder="全部配件"
                class="part-select"
              >
                <el-option
                  v-for="part in parts"
                  :key="part.id"
                  :label="`${part.name}${part.model ? ` · ${part.model}` : ''}`"
                  :value="part.id"
                />
              </el-select>
              <el-button type="primary" :loading="movementLoading" @click="handleMovementSearch">查询</el-button>
              <el-button :icon="RefreshLeft" @click="handleMovementReset">重置</el-button>
              <el-button :icon="Download" @click="handleMovementExport">导出 CSV</el-button>
              <el-button :icon="Printer" @click="printMovements">打印</el-button>
            </div>
          </div>

          <el-table v-loading="movementLoading" :data="movements" row-key="id" class="movement-table">
            <el-table-column label="时间" width="160">
              <template #default="{ row }">{{ dateTimeText(row.occurred_at) }}</template>
            </el-table-column>
            <el-table-column label="配件" min-width="190" show-overflow-tooltip>
              <template #default="{ row }">
                <strong>{{ row.part_name || `配件 #${row.part_id}` }}</strong>
              </template>
            </el-table-column>
            <el-table-column label="变动" width="90" align="right">
              <template #default="{ row }">
                <span :class="row.change_qty > 0 ? 'qty-in' : 'qty-out'">
                  {{ row.change_qty > 0 ? '+' : '' }}{{ formatNumber(row.change_qty) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="库存前/后" width="125" align="center">
              <template #default="{ row }">
                {{ formatNumber(row.before_stock) }} → {{ formatNumber(row.after_stock) }}
              </template>
            </el-table-column>
            <el-table-column label="单位成本" width="110" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.unit_cost) }}</template>
            </el-table-column>
            <el-table-column label="金额" width="120" align="right">
              <template #default="{ row }">
                <span :class="row.amount < 0 ? 'amount-out' : 'amount-in'">
                  ¥{{ formatMoney(row.amount) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="来源" width="100">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">{{ sourceLabel(row.source_type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="来源单号" min-width="170">
              <template #default="{ row }">{{ row.source_no || '—' }}</template>
            </el-table-column>
            <el-table-column label="操作人" width="100">
              <template #default="{ row }">{{ row.operator_name || '—' }}</template>
            </el-table-column>
            <template #empty>
              <div class="table-empty">
                <strong>当前条件下没有库存流水</strong>
                <p>调整日期范围，或先做一笔采购入库。</p>
              </div>
            </template>
          </el-table>

          <footer class="table-footer">
            <span class="page-hint">第 {{ movementPage }} 页</span>
            <el-pagination
              v-model:current-page="movementPage"
              v-model:page-size="movementPageSize"
              :page-sizes="[20, 50, 100]"
              :total="movementTotal"
              background
              layout="total, sizes, prev, pager, next"
              @size-change="handleMovementSizeChange"
              @current-change="loadMovements"
            />
          </footer>
        </el-tab-pane>

        <el-tab-pane label="库存调整" name="adjustments">
          <div class="filter-bar inventory-filters">
            <div class="filter-left">
              <el-tag type="info" effect="plain">共 {{ formatNumber(adjustmentTotal) }} 张</el-tag>
              <el-button v-if="canManage" type="primary" :icon="Plus" @click="openCreate">
                新建调整单
              </el-button>
            </div>
          </div>

          <el-table v-loading="adjustmentLoading" :data="adjustments" row-key="id" class="movement-table">
            <el-table-column label="调整单号" min-width="185">
              <template #default="{ row }">
                <strong class="order-no">{{ row.adjustment_no }}</strong>
              </template>
            </el-table-column>
            <el-table-column label="类型" width="105">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">{{ adjustmentTypeLabel(row.type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="业务日期" width="115" align="center">
              <template #default="{ row }">{{ row.biz_date }}</template>
            </el-table-column>
            <el-table-column label="原因" min-width="180" show-overflow-tooltip>
              <template #default="{ row }">{{ row.reason }}</template>
            </el-table-column>
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 'posted' ? 'success' : row.status === 'pending' ? 'warning' : 'info'" size="small" effect="light">
                  {{ adjustmentStatusLabel(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="金额" width="130" align="right">
              <template #default="{ row }">
                <span :class="row.total_amount < 0 ? 'amount-out' : 'amount-in'">
                  ¥{{ formatMoney(row.total_amount) }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="操作人" width="100">
              <template #default="{ row }">{{ row.operator_name || '—' }}</template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openAdjustment(row)">详情</el-button>
                <el-button
                  v-if="canManage && row.status === 'pending'"
                  link
                  type="success"
                  @click="handleApprove(row)"
                >通过</el-button>
                <el-button
                  v-if="canManage && row.status !== 'voided'"
                  link
                  type="danger"
                  @click="handleVoid(row)"
                >作废</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <div class="table-empty">
                <strong>还没有库存调整单</strong>
                <p>盘盈、盘亏、损坏或期初库存都从这里登记。</p>
              </div>
            </template>
          </el-table>

          <footer class="table-footer">
            <span class="page-hint">第 {{ adjustmentPage }} 页</span>
            <el-pagination
              v-model:current-page="adjustmentPage"
              v-model:page-size="adjustmentPageSize"
              :page-sizes="[20, 50, 100]"
              :total="adjustmentTotal"
              background
              layout="total, sizes, prev, pager, next"
              @size-change="handleAdjustmentSizeChange"
              @current-change="loadAdjustments"
            />
          </footer>
        </el-tab-pane>

        <el-tab-pane label="退货记录" name="returns">
          <div class="filter-bar inventory-filters">
            <div class="filter-left">
              <DateRangeFilter v-model="dateRange" class="inventory-date" />
              <el-select v-model="returnFilters.kind" clearable placeholder="全部退货" class="source-select">
                <el-option label="销售退货" value="sale" />
                <el-option label="采购退货" value="purchase" />
              </el-select>
              <el-button type="primary" :loading="returnLoading" @click="handleReturnSearch">查询</el-button>
              <el-button :icon="RefreshLeft" @click="handleReturnReset">重置</el-button>
              <el-button :icon="Download" @click="handleReturnExport">导出 CSV</el-button>
              <el-button :icon="Printer" @click="printReturns">打印</el-button>
            </div>
            <el-tag type="info" effect="plain">共 {{ formatNumber(returnTotal) }} 张</el-tag>
          </div>

          <el-table v-loading="returnLoading" :data="returnRows" row-key="kind + '-' + id" class="movement-table">
            <el-table-column label="退货单号" min-width="185">
              <template #default="{ row }"><strong class="order-no">{{ row.return_no }}</strong></template>
            </el-table-column>
            <el-table-column label="类型" width="100">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">{{ row.kind === 'sale' ? '销售退货' : '采购退货' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="原单号" min-width="175">
              <template #default="{ row }">{{ row.order_no || '—' }}</template>
            </el-table-column>
            <el-table-column label="往来单位" min-width="170" show-overflow-tooltip>
              <template #default="{ row }">{{ row.partner_name || '—' }}</template>
            </el-table-column>
            <el-table-column label="日期" width="112" align="center">
              <template #default="{ row }">{{ row.biz_date }}</template>
            </el-table-column>
            <el-table-column label="明细" width="74" align="right">
              <template #default="{ row }">{{ formatNumber(row.item_count) }}</template>
            </el-table-column>
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === 'posted' ? 'success' : row.status === 'pending' ? 'warning' : 'info'" size="small" effect="light">
                  {{ adjustmentStatusLabel(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="金额" width="130" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.total_amount) }}</template>
            </el-table-column>
            <el-table-column label="操作人" width="100">
              <template #default="{ row }">{{ row.operator_name || '—' }}</template>
            </el-table-column>
            <template #empty>
              <div class="table-empty">
                <strong>当前区间没有退货记录</strong>
                <p>销售记录/采购记录详情里可以发起部分退货。</p>
              </div>
            </template>
          </el-table>

          <footer class="table-footer">
            <span class="page-hint">第 {{ returnPage }} 页</span>
            <el-pagination
              v-model:current-page="returnPage"
              v-model:page-size="returnPageSize"
              :page-sizes="[20, 50, 100]"
              :total="returnTotal"
              background
              layout="total, sizes, prev, pager, next"
              @size-change="handleReturnSizeChange"
              @current-change="loadReturns"
            />
          </footer>
        </el-tab-pane>
      </el-tabs>
    </section>

    <el-drawer v-model="adjustmentDetailVisible" size="640px" title="库存调整单">
      <div v-if="selectedAdjustment" class="adjustment-detail">
        <div class="detail-head">
          <div>
            <span class="detail-kicker">{{ adjustmentTypeLabel(selectedAdjustment.type) }} · {{ adjustmentStatusLabel(selectedAdjustment.status) }}</span>
            <h3>{{ selectedAdjustment.adjustment_no }}</h3>
            <p>{{ selectedAdjustment.biz_date }} · {{ selectedAdjustment.reason }}</p>
          </div>
          <strong class="detail-total money">¥{{ formatMoney(selectedAdjustment.total_amount) }}</strong>
        </div>
        <el-table :data="selectedAdjustment.items" size="small">
          <el-table-column label="配件" min-width="180">
            <template #default="{ row }">{{ row.part_name || `配件 #${row.part_id}` }}</template>
          </el-table-column>
          <el-table-column label="数量" width="80" align="right">
            <template #default="{ row }">{{ row.change_qty > 0 ? '+' : '' }}{{ formatNumber(row.change_qty) }}</template>
          </el-table-column>
          <el-table-column label="成本" width="100" align="right">
            <template #default="{ row }">¥{{ formatMoney(row.unit_cost) }}</template>
          </el-table-column>
          <el-table-column label="金额" width="110" align="right">
            <template #default="{ row }">¥{{ formatMoney(row.amount) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>

    <el-dialog v-model="createVisible" width="760px" title="新建库存调整单" :close-on-click-modal="false">
      <el-form label-position="top" class="adjustment-form">
        <div class="form-grid">
          <el-form-item label="调整类型">
            <el-select v-model="createForm.type">
              <el-option v-for="item in adjustmentTypes" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="业务日期">
            <el-date-picker v-model="createForm.biz_date" type="date" value-format="YYYY-MM-DD" :clearable="false" />
          </el-form-item>
          <el-form-item label="原因" class="span-2">
            <el-input v-model="createForm.reason" maxlength="255" placeholder="例如：月度盘点差异 / 仓库受潮损坏" />
          </el-form-item>
        </div>

        <div class="items-head">
          <div>
            <strong>调整明细</strong>
            <p>盘盈填正数，盘亏/损坏填负数；成本不填时按当前移动平均成本。</p>
          </div>
          <el-button plain :icon="Plus" @click="addAdjustmentItem">添加一行</el-button>
        </div>

        <div v-for="(item, index) in createForm.items" :key="item._key" class="adjustment-line">
          <el-select v-model="item.part_id" filterable placeholder="选择配件" class="line-part">
            <el-option
              v-for="part in parts"
              :key="part.id"
              :label="`${part.name}${part.model ? ` · ${part.model}` : ''}（库存 ${part.stock}）`"
              :value="part.id"
            />
          </el-select>
          <el-input-number v-model="item.change_qty" :precision="0" :step="1" controls-position="right" class="line-qty" />
          <el-input-number
            v-model="item.unit_cost"
            :min="0"
            :precision="2"
            :step="1"
            controls-position="right"
            placeholder="成本"
            class="line-cost"
          />
          <el-button link type="danger" :disabled="createForm.items.length === 1" @click="removeAdjustmentItem(index)">
            删除
          </el-button>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="submitAdjustment">提交审批</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Plus, Printer, Refresh, RefreshLeft } from '@element-plus/icons-vue'
import PageHeader from '@/components/PageHeader.vue'
import DateRangeFilter from '@/components/DateRangeFilter.vue'
import {
  approveInventoryAdjustment,
  createInventoryAdjustment,
  listInventoryAdjustments,
  listInventoryMovements,
  listInventoryReturns,
  voidInventoryAdjustment,
} from '@/api/inventory'
import { getPartOptions } from '@/api/parts'
import { downloadCsv } from '@/api/exports'
import { printTable } from '@/utils/print'
import { isBoss } from '@/utils/permission'
import { formatMoney, formatNumber } from '@/utils/format'
import {
  businessDate,
  isCompleteDateRange,
  isReversedDateRange,
  todayInBusinessZone,
  trailingRange,
} from '@/utils/dateRange'

const canManage = isBoss()
const route = useRoute()
const activeTab = ref(route.query.tab === 'returns' ? 'returns' : 'movements')
const loading = ref(false)
const parts = ref([])

const sourceOptions = [
  { value: 'purchase', label: '采购入库' },
  { value: 'sale', label: '销售出库' },
  { value: 'opening', label: '期初库存' },
  { value: 'adjustment', label: '库存调整' },
  { value: 'sale_return', label: '销售退货' },
  { value: 'purchase_return', label: '采购退货' },
  { value: 'legacy', label: '历史流水' },
]

const adjustmentTypes = [
  { value: 'count_gain', label: '盘盈' },
  { value: 'count_loss', label: '盘亏' },
  { value: 'damage', label: '损坏/报废' },
  { value: 'other', label: '其他调整' },
  { value: 'opening', label: '期初库存' },
]

const dateRange = ref(trailingRange(todayInBusinessZone()))
const filters = reactive({ sourceType: '', partId: '' })
const movements = ref([])
const movementTotal = ref(0)
const movementPage = ref(1)
const movementPageSize = ref(20)
const movementLoading = ref(false)

const adjustments = ref([])
const adjustmentTotal = ref(0)
const adjustmentPage = ref(1)
const adjustmentPageSize = ref(20)
const adjustmentLoading = ref(false)
const adjustmentDetailVisible = ref(false)
const selectedAdjustment = ref(null)

const returnRows = ref([])
const returnTotal = ref(0)
const returnPage = ref(1)
const returnPageSize = ref(20)
const returnLoading = ref(false)
const returnFilters = reactive({ kind: '' })

const createVisible = ref(false)
const creating = ref(false)
const adjustmentActionId = ref(null)
let lineSeed = 1
const createForm = reactive({
  type: 'count_gain',
  biz_date: todayInBusinessZone(),
  reason: '',
  items: [{ _key: lineSeed++, part_id: null, change_qty: 1, unit_cost: null }],
})

function sourceLabel(value) {
  return sourceOptions.find((item) => item.value === value)?.label || value || '—'
}

function adjustmentTypeLabel(value) {
  return adjustmentTypes.find((item) => item.value === value)?.label || value || '—'
}

function adjustmentStatusLabel(value) {
  return value === 'pending' ? '待审批' : value === 'posted' ? '已过账' : value === 'voided' ? '已作废' : value || '—'
}

function dateTimeText(value) {
  if (!value) return '—'
  const date = value.slice(0, 10)
  const time = value.slice(11, 16)
  return `${date} ${time}`
}

async function loadParts() {
  try {
    parts.value = await getPartOptions()
  } catch {
    parts.value = []
  }
}

async function resolveDefaultRange() {
  try {
    const latest = await listInventoryMovements({ page: 1, size: 1 })
    const end = businessDate(latest?.items?.[0]?.occurred_at) || todayInBusinessZone()
    return trailingRange(end)
  } catch {
    return trailingRange(todayInBusinessZone())
  }
}

async function loadMovements() {
  if (isReversedDateRange(dateRange.value)) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  const params = { page: movementPage.value, size: movementPageSize.value }
  if (isCompleteDateRange(dateRange.value)) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  if (filters.sourceType) params.source_type = filters.sourceType
  if (filters.partId) params.part_id = filters.partId

  movementLoading.value = true
  try {
    const result = await listInventoryMovements(params)
    movements.value = result?.items || []
    movementTotal.value = Number(result?.total) || 0
  } catch {
    // 统一错误提示在 Axios 拦截器处理。
  } finally {
    movementLoading.value = false
  }
}

async function loadAdjustments() {
  adjustmentLoading.value = true
  try {
    const result = await listInventoryAdjustments({
      page: adjustmentPage.value,
      size: adjustmentPageSize.value,
    })
    adjustments.value = result?.items || []
    adjustmentTotal.value = Number(result?.total) || 0
  } catch {
    // 统一错误提示在 Axios 拦截器处理。
  } finally {
    adjustmentLoading.value = false
  }
}

function handleMovementSearch() {
  movementPage.value = 1
  loadMovements()
}

async function handleMovementReset() {
  filters.sourceType = ''
  filters.partId = ''
  dateRange.value = await resolveDefaultRange()
  movementPage.value = 1
  loadMovements()
}

function handleMovementSizeChange() {
  movementPage.value = 1
  loadMovements()
}

function handleAdjustmentSizeChange() {
  adjustmentPage.value = 1
  loadAdjustments()
}

function openAdjustment(row) {
  selectedAdjustment.value = row
  adjustmentDetailVisible.value = true
}

function resetCreateForm() {
  createForm.type = 'count_gain'
  createForm.biz_date = todayInBusinessZone()
  createForm.reason = ''
  createForm.items = [{ _key: lineSeed++, part_id: null, change_qty: 1, unit_cost: null }]
}

function openCreate() {
  resetCreateForm()
  createVisible.value = true
}

function addAdjustmentItem() {
  createForm.items.push({ _key: lineSeed++, part_id: null, change_qty: 1, unit_cost: null })
}

function removeAdjustmentItem(index) {
  if (createForm.items.length <= 1) return
  createForm.items.splice(index, 1)
}

async function submitAdjustment() {
  if (creating.value) return
  if (!createForm.reason.trim()) {
    ElMessage.warning('请填写调整原因')
    return
  }
  const items = createForm.items
    .filter((item) => item.part_id && Number(item.change_qty) !== 0)
    .map((item) => ({
      part_id: item.part_id,
      change_qty: Number(item.change_qty),
      ...(item.unit_cost === null || item.unit_cost === undefined
        ? {}
        : { unit_cost: Number(item.unit_cost) }),
    }))
  if (!items.length) {
    ElMessage.warning('至少填写一条有效的调整明细')
    return
  }

  creating.value = true
  try {
    await createInventoryAdjustment({
      type: createForm.type,
      biz_date: createForm.biz_date,
      reason: createForm.reason.trim(),
      items,
    })
    ElMessage.success('库存调整单已提交审批')
    createVisible.value = false
    adjustmentPage.value = 1
    await Promise.all([loadAdjustments(), loadMovements(), loadParts()])
  } catch {
    // 保持弹窗开启，便于修正。
  } finally {
    creating.value = false
  }
}

async function loadReturns() {
  if (isReversedDateRange(dateRange.value)) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  const params = { page: returnPage.value, size: returnPageSize.value }
  if (isCompleteDateRange(dateRange.value)) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  if (returnFilters.kind) params.kind = returnFilters.kind

  returnLoading.value = true
  try {
    const result = await listInventoryReturns(params)
    returnRows.value = result?.items || []
    returnTotal.value = Number(result?.total) || 0
  } catch {
    // 统一错误提示由 Axios 拦截器处理。
  } finally {
    returnLoading.value = false
  }
}

function handleReturnSearch() {
  returnPage.value = 1
  loadReturns()
}

async function handleReturnReset() {
  returnFilters.kind = ''
  dateRange.value = await resolveDefaultRange()
  returnPage.value = 1
  loadReturns()
}

function handleReturnSizeChange() {
  returnPage.value = 1
  loadReturns()
}

async function handleApprove(row) {
  if (!row || adjustmentActionId.value) return
  try {
    await ElMessageBox.confirm(
      `确认通过调整单 ${row.adjustment_no}？通过后会立即更新库存并写流水。`,
      '审批调整单',
      { type: 'warning', confirmButtonText: '通过并过账', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  adjustmentActionId.value = row.id
  try {
    await approveInventoryAdjustment(row.id)
    ElMessage.success('调整单已通过并过账')
    await Promise.all([loadAdjustments(), loadMovements(), loadParts()])
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  } finally {
    adjustmentActionId.value = null
  }
}

async function handleVoid(row) {
  if (!row || adjustmentActionId.value) return
  try {
    await ElMessageBox.confirm(
      row.status === 'posted'
        ? `确认作废调整单 ${row.adjustment_no}？库存会反向冲回，并保留作废记录。`
        : `确认作废待审批调整单 ${row.adjustment_no}？`,
      '作废调整单',
      { type: 'warning', confirmButtonText: '确认作废', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  adjustmentActionId.value = row.id
  try {
    await voidInventoryAdjustment(row.id)
    ElMessage.success('调整单已作废')
    await Promise.all([loadAdjustments(), loadMovements(), loadParts()])
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  } finally {
    adjustmentActionId.value = null
  }
}

function movementParams() {
  const params = {}
  if (isCompleteDateRange(dateRange.value)) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  if (filters.sourceType) params.source_type = filters.sourceType
  if (filters.partId) params.part_id = filters.partId
  return params
}

async function handleMovementExport() {
  if (isReversedDateRange(dateRange.value)) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  try {
    await downloadCsv('/exports/inventory-movements', movementParams(), '库存流水.csv')
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  }
}

function printMovements() {
  const opened = printTable({
    title: '库存流水',
    subtitle: '农机配件进销存 ERP · 库存变动明细',
    meta: [
      { label: '日期', value: dateRange.value.join(' 至 ') },
      { label: '来源', value: filters.sourceType ? sourceLabel(filters.sourceType) : '全部' },
      { label: '本页条数', value: String(movements.value.length) },
      { label: '筛选总数', value: String(movementTotal.value) },
    ],
    columns: ['时间', '配件', '变动', '库存前/后', '单位成本', '金额', '来源', '来源单号', '操作人'],
    rows: movements.value.map((row) => [
      dateTimeText(row.occurred_at),
      row.part_name || `配件 #${row.part_id}`,
      `${row.change_qty > 0 ? '+' : ''}${row.change_qty}`,
      `${row.before_stock} → ${row.after_stock}`,
      `¥${formatMoney(row.unit_cost)}`,
      `¥${formatMoney(row.amount)}`,
      sourceLabel(row.source_type),
      row.source_no || '—',
      row.operator_name || '—',
    ]),
    footer: `共 ${movementTotal.value} 条`,
  })
  if (!opened) ElMessage.warning('浏览器拦截了打印窗口，请允许弹窗后重试')
}

function returnParams() {
  const params = {}
  if (isCompleteDateRange(dateRange.value)) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  if (returnFilters.kind) params.kind = returnFilters.kind
  return params
}

async function handleReturnExport() {
  if (isReversedDateRange(dateRange.value)) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  try {
    await downloadCsv('/exports/returns', returnParams(), '退货记录.csv')
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  }
}

function printReturns() {
  const opened = printTable({
    title: '退货记录',
    subtitle: '农机配件进销存 ERP · 销售/采购退货',
    meta: [
      { label: '日期', value: dateRange.value.join(' 至 ') },
      { label: '类型', value: returnFilters.kind === 'sale' ? '销售退货' : returnFilters.kind === 'purchase' ? '采购退货' : '全部' },
      { label: '本页条数', value: String(returnRows.value.length) },
      { label: '筛选总数', value: String(returnTotal.value) },
    ],
    columns: ['退货单号', '类型', '原单号', '往来单位', '日期', '金额', '明细数', '操作人'],
    rows: returnRows.value.map((row) => [
      row.return_no,
      row.kind === 'sale' ? '销售退货' : '采购退货',
      row.order_no || '—',
      row.partner_name || '—',
      row.biz_date,
      `¥${formatMoney(row.total_amount)}`,
      row.item_count,
      row.operator_name || '—',
    ]),
    footer: `共 ${returnTotal.value} 张`,
  })
  if (!opened) ElMessage.warning('浏览器拦截了打印窗口，请允许弹窗后重试')
}

async function refreshAll() {
  loading.value = true
  try {
    await Promise.all([loadMovements(), loadAdjustments(), loadReturns(), loadParts()])
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  loadParts()
  dateRange.value = await resolveDefaultRange()
  await Promise.all([loadMovements(), loadAdjustments(), loadReturns()])
})
</script>

<style scoped>
.inventory-page {
  padding-bottom: 12px;
}

.inventory-tabs-card {
  padding: 4px 18px 18px;
}

.inventory-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 4px 0 14px;
}

.filter-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.inventory-date { width: 286px; }
.source-select { width: 130px; }
.part-select { width: 230px; }

.movement-table {
  width: 100%;
}

.qty-in, .amount-in { color: #2f6b4b; font-weight: 650; }
.qty-out, .amount-out { color: #b4543c; font-weight: 650; }

.order-no {
  color: var(--erp-green);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
}

.page-hint {
  color: var(--erp-muted);
  font-size: 10.5px;
}

.table-empty {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 6px;
  padding: 32px 12px;
  color: var(--erp-muted);
}

.table-empty strong {
  color: var(--erp-ink);
  font-size: 13px;
}

.table-empty p {
  margin: 0;
  font-size: 10.5px;
}

.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--erp-line);
}

.detail-kicker {
  color: var(--erp-muted);
  font-size: 9px;
  letter-spacing: 0.12em;
}

.detail-head h3 {
  margin: 4px 0;
  color: var(--erp-ink);
  font-size: 17px;
}

.detail-head p {
  margin: 0;
  color: var(--erp-muted);
  font-size: 11px;
}

.detail-total {
  color: var(--erp-green);
  font-size: 19px;
  white-space: nowrap;
}

.items-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 8px 0 10px;
}

.items-head strong { color: var(--erp-ink); font-size: 13px; }
.items-head p { margin: 3px 0 0; color: var(--erp-muted); font-size: 10.5px; }

.adjustment-line {
  display: grid;
  grid-template-columns: 1fr 110px 120px 60px;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 14px;
}

.span-2 { grid-column: span 2; }

@media (max-width: 760px) {
  .inventory-date, .source-select, .part-select { width: 100%; }
  .filter-left { width: 100%; }
  .form-grid { grid-template-columns: 1fr; }
  .span-2 { grid-column: auto; }
  .adjustment-line { grid-template-columns: 1fr; }
  .table-footer { align-items: flex-start; flex-direction: column; }
}
</style>
