<template>
  <div class="page-shell purchase-records-page">
    <PageHeader
      eyebrow="PURCHASE LEDGER"
      title="采购记录"
      description="按业务日期、供应商和采购单号查询历史入库单，核对每笔到货的配件、数量与金额。"
    >
      <template #actions>
        <el-button :icon="Download" @click="handleExport">导出 CSV</el-button>
        <el-tag type="info" effect="plain" round>共 {{ formatNumber(total) }} 单</el-tag>
        <el-button type="primary" :icon="Plus" @click="router.push('/purchase')">
          去入库
        </el-button>
      </template>
    </PageHeader>

    <section class="surface-card filter-bar records-filters">
      <div class="filter-left">
        <DateRangeFilter v-model="dateRange" class="records-date" />
        <el-select
          v-model="filters.supplierId"
          clearable
          filterable
          placeholder="全部供应商"
          class="records-supplier"
        >
          <el-option
            v-for="supplier in suppliers"
            :key="supplier.id"
            :label="supplier.name || `供应商 #${supplier.id}`"
            :value="supplier.id"
          />
        </el-select>
        <el-input
          v-model="filters.keyword"
          clearable
          placeholder="采购单号关键词"
          :prefix-icon="Search"
          class="records-keyword"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        />
        <el-button type="primary" :loading="loading" @click="handleSearch">查询</el-button>
        <el-button :icon="RefreshLeft" @click="handleReset">重置</el-button>
      </div>
      <span class="result-hint">
        筛选总额
        <strong class="money">¥{{ formatMoney(totalAmount) }}</strong>
      </span>
    </section>

    <section class="surface-card table-card">
      <header class="table-card-head">
        <div>
          <h2>采购入库单</h2>
          <p>业务日期用于报表口径；创建时间是系统实际落库时间。</p>
        </div>
      </header>

      <el-table v-loading="loading" :data="rows" row-key="id" class="records-table">
        <el-table-column label="采购单号" min-width="190">
          <template #default="{ row }">
            <strong class="order-no">{{ row.order_no }}</strong>
          </template>
        </el-table-column>
        <el-table-column label="供应商" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.supplier_name || '—' }}</template>
        </el-table-column>
        <el-table-column label="业务日期" width="120" align="center">
          <template #default="{ row }">{{ row.biz_date || dateText(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="到货件数" width="110" align="right">
          <template #default="{ row }">{{ formatNumber(itemCount(row)) }}</template>
        </el-table-column>
        <el-table-column label="入库金额" width="140" align="right">
          <template #default="{ row }">
            <span class="money">¥{{ formatMoney(row.total_amount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'voided' ? 'info' : 'success'" size="small" effect="light">
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作人" width="110">
          <template #default="{ row }">{{ row.operator_name || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="82" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
          </template>
        </el-table-column>

        <template #empty>
          <div class="table-empty">
            <span class="empty-icon"><el-icon><Tickets /></el-icon></span>
            <strong>{{ filters.keyword || filters.supplierId ? '没有找到匹配的采购单' : '当前区间没有采购单' }}</strong>
            <p>可以调整日期范围，或去采购入库新建一张入库单。</p>
            <el-button type="primary" :icon="Plus" @click="router.push('/purchase')">去入库</el-button>
          </div>
        </template>
      </el-table>

      <footer class="table-footer">
        <span class="page-hint">第 {{ page }} 页，每页 {{ pageSize }} 条</span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          background
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="load"
        />
      </footer>
    </section>

    <el-drawer v-model="detailVisible" size="620px" title="采购单详情">
      <template #default>
        <div v-if="selected" class="detail-body">
          <div class="detail-head">
            <div>
              <span class="detail-kicker">PURCHASE ORDER</span>
              <h3>{{ selected.order_no }}</h3>
              <p>{{ selected.supplier_name || '—' }} · {{ selected.biz_date || dateText(selected.created_at) }}</p>
            </div>
            <strong class="detail-total money">¥{{ formatMoney(selected.total_amount) }}</strong>
          </div>

          <div class="detail-meta">
            <span>状态：{{ statusText(selected.status) }}</span>
            <span>操作人：{{ selected.operator_name || '—' }}</span>
            <span>创建时间：{{ dateText(selected.created_at) }}</span>
            <span v-if="selected.remark">备注：{{ selected.remark }}</span>
          </div>

          <el-table :data="selected.items || []" size="small" class="detail-table">
            <el-table-column label="配件" min-width="180">
              <template #default="{ row }">
                <strong>{{ row.part_name || `配件 #${row.part_id}` }}</strong>
              </template>
            </el-table-column>
            <el-table-column label="数量" width="82" align="right">
              <template #default="{ row }">{{ formatNumber(row.quantity) }}</template>
            </el-table-column>
            <el-table-column label="采购单价" width="112" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.price) }}</template>
            </el-table-column>
            <el-table-column label="小计" width="120" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.amount) }}</template>
            </el-table-column>
          </el-table>
        </div>
      </template>
      <template #footer>
        <el-button :icon="Printer" @click="printOrder">打印</el-button>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button
          v-if="canVoid && selected?.status === 'completed'"
          type="primary"
          plain
          @click="openReturn"
        >
          采购退货
        </el-button>
        <el-button
          v-if="canVoid && selected?.status === 'completed'"
          type="danger"
          :loading="voiding"
          @click="handleVoid"
        >
          整单作废
        </el-button>
      </template>
    </el-drawer>

    <el-dialog v-model="returnVisible" width="700px" title="采购退货" :close-on-click-modal="false">
      <el-form label-position="top">
        <div class="return-form-grid">
          <el-form-item label="退货日期">
            <el-date-picker v-model="returnForm.biz_date" type="date" value-format="YYYY-MM-DD" :clearable="false" />
          </el-form-item>
          <el-form-item label="退货原因">
            <el-input v-model="returnForm.reason" maxlength="255" placeholder="例如：来料不合格 / 型号发错" />
          </el-form-item>
        </div>
        <el-table :data="returnForm.items" size="small">
          <el-table-column label="配件" min-width="200">
            <template #default="{ row }">{{ row.part_name }}</template>
          </el-table-column>
          <el-table-column label="原采购数量" width="110" align="right">
            <template #default="{ row }">{{ formatNumber(row.max) }}</template>
          </el-table-column>
          <el-table-column label="本次退货" width="140" align="right">
            <template #default="{ row }">
              <el-input-number v-model="row.quantity" :min="0" :max="row.max" :precision="0" controls-position="right" size="small" />
            </template>
          </el-table-column>
          <el-table-column label="采购单价" width="110" align="right">
            <template #default="{ row }">¥{{ formatMoney(row.price) }}</template>
          </el-table-column>
        </el-table>
      </el-form>
      <template #footer>
        <el-button @click="returnVisible = false">取消</el-button>
        <el-button type="primary" :loading="returning" @click="submitReturn">确认退货</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Plus, Printer, RefreshLeft, Search, Tickets } from '@element-plus/icons-vue'
import PageHeader from '@/components/PageHeader.vue'
import DateRangeFilter from '@/components/DateRangeFilter.vue'
import { createPurchaseReturn, listPurchases, voidPurchaseOrder } from '@/api/purchases'
import { getSuppliers } from '@/api/suppliers'
import { formatMoney, formatNumber } from '@/utils/format'
import { isBoss } from '@/utils/permission'
import { downloadCsv } from '@/api/exports'
import { printTable } from '@/utils/print'
import {
  businessDate,
  isCompleteDateRange,
  isReversedDateRange,
  todayInBusinessZone,
  trailingRange,
} from '@/utils/dateRange'

const router = useRouter()
const loading = ref(false)
const rows = ref([])
const total = ref(0)
const totalAmount = ref(0)
const page = ref(1)
const pageSize = ref(20)
const dateRange = ref(trailingRange(todayInBusinessZone()))
const suppliers = ref([])
const detailVisible = ref(false)
const selected = ref(null)
const voiding = ref(false)
const canVoid = isBoss()
const returnVisible = ref(false)
const returning = ref(false)
const returnForm = reactive({ biz_date: todayInBusinessZone(), reason: '', items: [] })
const filters = reactive({ supplierId: '', keyword: '' })

function dateText(value) {
  return businessDate(value) || '—'
}

function statusText(status) {
  return status === 'completed' ? '已完成' : status === 'voided' ? '已作废' : status || '—'
}

function itemCount(order) {
  return (order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)
}

async function resolveDefaultRange() {
  try {
    const latest = await listPurchases({ page: 1, size: 1 })
    const end = latest?.items?.[0]?.biz_date
      || businessDate(latest?.items?.[0]?.created_at)
      || todayInBusinessZone()
    return trailingRange(end)
  } catch {
    return trailingRange(todayInBusinessZone())
  }
}

async function load() {
  if (isReversedDateRange(dateRange.value)) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  const params = { page: page.value, size: pageSize.value }
  if (isCompleteDateRange(dateRange.value)) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  if (filters.supplierId) params.supplier_id = filters.supplierId
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim()

  loading.value = true
  try {
    const result = await listPurchases(params)
    rows.value = result?.items || []
    total.value = Number(result?.total) || 0
    totalAmount.value = Number(result?.total_amount) || 0
  } catch {
    // 统一错误提示在 Axios 拦截器处理。
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  load()
}

async function handleReset() {
  filters.supplierId = ''
  filters.keyword = ''
  dateRange.value = await resolveDefaultRange()
  page.value = 1
  load()
}

function handleSizeChange() {
  page.value = 1
  load()
}

function openDetail(row) {
  selected.value = row
  detailVisible.value = true
}

function openReturn() {
  if (!selected.value) return
  returnForm.biz_date = selected.value.biz_date || todayInBusinessZone()
  returnForm.reason = ''
  returnForm.items = (selected.value.items || []).map((item) => ({
    purchase_item_id: item.id,
    part_name: item.part_name || `配件 #${item.part_id}`,
    max: Number(item.quantity) || 0,
    quantity: 0,
    price: Number(item.price) || 0,
  }))
  returnVisible.value = true
}

async function submitReturn() {
  if (!selected.value || returning.value) return
  const items = returnForm.items
    .filter((item) => item.purchase_item_id && Number(item.quantity) > 0)
    .map((item) => ({ purchase_item_id: item.purchase_item_id, quantity: Number(item.quantity) }))
  if (!items.length) {
    ElMessage.warning('请填写至少一条退货数量')
    return
  }
  if (!returnForm.reason.trim()) {
    ElMessage.warning('请填写退货原因')
    return
  }

  returning.value = true
  try {
    await createPurchaseReturn(selected.value.id, {
      biz_date: returnForm.biz_date,
      reason: returnForm.reason.trim(),
      items,
    })
    ElMessage.success('采购退货已过账，库存已扣回')
    returnVisible.value = false
    detailVisible.value = false
    await load()
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  } finally {
    returning.value = false
  }
}

async function handleExport() {
  if (isReversedDateRange(dateRange.value)) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  const params = {}
  if (isCompleteDateRange(dateRange.value)) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  if (filters.supplierId) params.supplier_id = filters.supplierId
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim()
  try {
    await downloadCsv('/exports/purchases', params, '采购记录.csv')
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  }
}

function printOrder() {
  if (!selected.value) return
  const order = selected.value
  const opened = printTable({
    title: `采购单 ${order.order_no}`,
    subtitle: '农机配件进销存 ERP · 采购入库单',
    meta: [
      { label: '供应商', value: order.supplier_name || '—' },
      { label: '业务日期', value: order.biz_date || dateText(order.created_at) },
      { label: '操作人', value: order.operator_name || '—' },
      { label: '状态', value: statusText(order.status) },
    ],
    columns: ['配件', '数量', '采购单价', '小计'],
    rows: (order.items || []).map((item) => [
      item.part_name || `配件 #${item.part_id}`,
      formatNumber(item.quantity),
      `¥${formatMoney(item.price)}`,
      `¥${formatMoney(item.amount)}`,
    ]),
    footer: `合计：¥${formatMoney(order.total_amount)}`,
  })
  if (!opened) ElMessage.warning('浏览器拦截了打印窗口，请允许弹窗后重试')
}

async function handleVoid() {
  if (!selected.value || voiding.value) return
  try {
    await ElMessageBox.confirm(
      `确认作废采购单 ${selected.value.order_no}？库存会扣回，单据保留为已作废。`,
      '整单作废',
      { type: 'warning', confirmButtonText: '确认作废', cancelButtonText: '取消' },
    )
  } catch {
    return
  }

  voiding.value = true
  try {
    const result = await voidPurchaseOrder(selected.value.id)
    selected.value = { ...selected.value, ...result }
    ElMessage.success('采购单已作废，库存已扣回')
    await load()
  } catch {
    // 错误提示由 Axios 拦截器统一处理。
  } finally {
    voiding.value = false
  }
}

async function loadSuppliers() {
  try {
    suppliers.value = await getSuppliers()
  } catch {
    suppliers.value = []
  }
}

onMounted(async () => {
  loadSuppliers()
  dateRange.value = await resolveDefaultRange()
  await load()
})
</script>

<style scoped>
.purchase-records-page {
  padding-bottom: 12px;
}

.records-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  padding: 14px 16px;
}

.filter-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.records-date { width: 286px; }
.records-supplier { width: 220px; }
.records-keyword { width: 190px; }

.result-hint {
  color: var(--erp-muted);
  font-size: 11px;
  white-space: nowrap;
}

.table-card {
  padding: 18px;
}

.table-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.table-card-head h2 {
  margin: 0;
  color: var(--erp-ink);
  font-size: 15px;
}

.table-card-head p {
  margin: 4px 0 0;
  color: var(--erp-muted);
  font-size: 10.5px;
}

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
  gap: 8px;
  padding: 36px 12px;
  color: var(--erp-muted);
}

.empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  color: var(--erp-green);
  background: var(--erp-sage);
  font-size: 20px;
}

.table-empty strong {
  color: var(--erp-ink);
  font-size: 13px;
}

.table-empty p {
  margin: 0;
  font-size: 10.5px;
}

.return-form-grid {
  display: grid;
  grid-template-columns: 180px 1fr;
  gap: 12px;
}

.detail-body {
  padding: 0 4px;
}

.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--erp-line);
}

.detail-kicker {
  color: var(--erp-muted);
  font-size: 9px;
  letter-spacing: 0.14em;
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
  font-size: 20px;
  white-space: nowrap;
}

.detail-meta {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px 0;
  color: var(--erp-muted);
  font-size: 10.5px;
}

.detail-table {
  margin-top: 4px;
}

@media (max-width: 760px) {
  .records-date,
  .records-supplier,
  .records-keyword {
    width: 100%;
  }

  .filter-left {
    width: 100%;
  }

  .table-footer {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
