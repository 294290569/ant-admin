<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
  ShoppingOutlined,
  WalletOutlined,
} from '@ant-design/icons-vue'
import PageHeader from '@/components/PageHeader/index.vue'
import OrderFormFields from './components/OrderFormFields.vue'
import { createOrderApi } from '@/api/order'
import { usePermission } from '@/composables/usePermission'
import { useAppStore } from '@/stores/app'
import { formatMoney } from '@/utils/format'
import { getChannelLabel, getPaymentMethodLabel } from './orderMeta'
import {
  buildOrderPayload,
  calcOrderAmount,
  createOrderFormModel,
  findProduct,
  type OrderFormModel,
} from './composables/orderForm'

/**
 * 创建订单完整表单页（/business/form）：
 * - 左表单（客户信息 / 商品信息 / 补充信息）+ 右吸顶金额摘要与提交/取消；
 * - 校验、SKU/单价联动与金额计算与新增弹窗共用同一套逻辑；
 * - 提交成功后跳转新建订单的详情页。
 */

interface OrderFormFieldsExpose {
  validate: () => Promise<void>
  clearValidate: () => void
}

const router = useRouter()
const appStore = useAppStore()
const { hasPermission } = usePermission()

const canAdd = computed(() => hasPermission('business:order:add'))
const form = reactive<OrderFormModel>(createOrderFormModel())
const fieldsRef = ref<OrderFormFieldsExpose | null>(null)
const submitting = ref(false)

const product = computed(() => findProduct(form.productName))
const productColor = computed(() => product.value?.color || '#1677ff')
const productInitial = computed(() => form.productName?.slice(0, 1) || '')
const subtotal = computed(() => calcOrderAmount(form.quantity, form.unitPrice))
const channelText = computed(() => getChannelLabel(form.channel || ''))
const paymentText = computed(() => getPaymentMethodLabel(form.paymentMethod || ''))

const stickyTop = computed(
  () =>
    `calc(var(--header-height, 64px) + ${
      appStore.settings.showTabs ? 'var(--tabsbar-height, 46px)' : '0px'
    } + 18px)`,
)

async function handleSubmit(): Promise<void> {
  if (submitting.value || !canAdd.value || !fieldsRef.value) return
  // 先上锁再校验，避免校验耗时期间重复点击造成重复提交
  submitting.value = true
  try {
    await fieldsRef.value.validate()
  } catch {
    // 校验未通过：错误文案由 a-form 展示，并自动滚动到第一个错误字段
    submitting.value = false
    return
  }
  try {
    const created = await createOrderApi(buildOrderPayload(form))
    message.success('订单创建成功')
    await router.push(`/business/order/${created.id}`)
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[order] 创建订单失败：', error)
  } finally {
    submitting.value = false
  }
}

function handleCancel(): void {
  if (submitting.value) return
  void router.push('/business/order')
}
</script>

<template>
  <div class="page order-create-page">
    <PageHeader
      eyebrow="订单管理"
      title="创建订单"
      description="填写客户、商品与补充信息，提交后系统将自动生成订单号并跳转至订单详情"
    >
      <template #extra>
        <a-button v-if="canAdd" :disabled="submitting" @click="handleCancel">
          <template #icon><ArrowLeftOutlined aria-hidden="true" /></template>
          返回订单列表
        </a-button>
      </template>
    </PageHeader>

    <!-- 无新增权限：友好空状态（路由本身也受菜单权限控制） -->
    <div v-if="!canAdd" class="panel order-create-denied">
      <a-result
        status="403"
        title="暂无创建订单权限"
        sub-title="当前账号没有「新增订单」按钮权限，请联系管理员开通后再试。"
      >
        <template #extra>
          <a-button type="primary" @click="handleCancel">
            <template #icon><ArrowLeftOutlined aria-hidden="true" /></template>
            返回订单列表
          </a-button>
        </template>
      </a-result>
    </div>

    <div v-else class="order-create-layout">
      <section class="panel order-create-form">
        <!-- OrderFormFields 内含 a-form、完整校验规则与「客户信息 / 商品信息 / 补充信息」三个区块（与弹窗共用） -->
        <OrderFormFields ref="fieldsRef" :model="form" :status-editable="false" />
      </section>

      <!-- 吸顶金额摘要 -->
      <aside class="order-summary" :style="{ top: stickyTop }">
        <section class="panel summary-card">
          <header class="summary-card__head">
            <div class="summary-card__title-wrap">
              <span class="summary-card__icon"><WalletOutlined aria-hidden="true" /></span>
              <h2 class="summary-card__title">金额摘要</h2>
            </div>
            <span class="summary-card__badge">
              <span class="summary-card__pulse" aria-hidden="true" />
              实时计算
            </span>
          </header>

          <div class="summary-product" :class="{ 'is-empty': !form.productName }">
            <span
              class="summary-product__avatar"
              :style="
                form.productName
                  ? { backgroundColor: `${productColor}1a`, color: productColor }
                  : undefined
              "
            >
              <template v-if="form.productName">{{ productInitial }}</template>
              <ShoppingOutlined v-else aria-hidden="true" />
            </span>
            <div class="summary-product__main">
              <div class="summary-product__name">{{ form.productName || '尚未选择商品' }}</div>
              <div class="summary-product__meta">
                {{ form.productName ? 'SKU ' + (form.sku || '—') : '选择商品后自动带出 SKU 与单价' }}
              </div>
            </div>
          </div>

          <div class="summary-rows">
            <div class="summary-row">
              <span>商品单价</span>
              <span class="mono">¥{{ formatMoney(form.unitPrice ?? 0) }}</span>
            </div>
            <div class="summary-row">
              <span>商品数量</span>
              <span>× {{ form.quantity ?? 0 }}</span>
            </div>
            <div class="summary-row">
              <span>销售渠道</span>
              <span>{{ channelText }}</span>
            </div>
            <div class="summary-row">
              <span>支付方式</span>
              <span>{{ paymentText }}</span>
            </div>
          </div>

          <div class="summary-total">
            <span class="summary-total__label">预计订单金额</span>
            <strong class="summary-total__value mono">¥{{ formatMoney(subtotal) }}</strong>
          </div>

          <p class="summary-note">
            <InfoCircleOutlined aria-hidden="true" />
            <span>金额 = 商品单价 × 商品数量；订单号由系统在提交后自动生成。</span>
          </p>

          <div class="summary-actions">
            <a-button
              type="primary"
              size="large"
              block
              :loading="submitting"
              @click="handleSubmit"
            >
              <template #icon><CheckCircleOutlined aria-hidden="true" /></template>
              提交订单
            </a-button>
            <a-button size="large" block :disabled="submitting" @click="handleCancel">
              <span>取消</span>
            </a-button>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped lang="less">
.order-create-page {
  position: relative;
}

.order-create-denied {
  padding: 8px 12px 18px;
}

.order-create-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  align-items: start;
  gap: 20px;
}

.order-create-form {
  min-width: 0;
  padding: 22px 24px 6px;
}

.order-summary {
  position: sticky;
  align-self: start;
  min-width: 0;
}

.summary-card {
  padding: 20px;
}

.summary-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}

.summary-card__title-wrap {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.summary-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  color: var(--color-primary, #1677ff);
  font-size: 14px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.09);
  border-radius: 9px;
}

.summary-card__title {
  margin: 0;
  color: var(--app-text-strong, #101828);
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.45;
}

.summary-card__badge {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 5px;
  padding: 2px 8px;
  color: var(--app-text-secondary, #667085);
  font-size: 11px;
  line-height: 1.6;
  white-space: nowrap;
  background: #f4f6f9;
  border-radius: 999px;
}

.summary-card__pulse {
  width: 5px;
  height: 5px;
  background: #12b76a;
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(18, 183, 106, 0.18);
}

.summary-product {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  margin-bottom: 14px;
  padding: 10px;
  background: #f9fafb;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
}

.summary-product.is-empty {
  background: #fbfcfd;
  border-style: dashed;
}

.summary-product__avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 40px;
  height: 40px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 15px;
  font-weight: 700;
  background: #eef2f6;
  border-radius: 10px;
}

.summary-product__main {
  min-width: 0;
}

.summary-product__name {
  overflow: hidden;
  color: var(--app-text-strong, #101828);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.summary-product.is-empty .summary-product__name {
  color: var(--app-text-secondary, #667085);
  font-weight: 500;
}

.summary-product__meta {
  margin-top: 2px;
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.summary-rows {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 2px 2px 14px;
  border-bottom: 1px dashed var(--app-border-light, #eef1f5);
}

.summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  line-height: 1.5;
}

.summary-row > span:last-child {
  overflow: hidden;
  color: var(--app-text, #1f2937);
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.summary-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 2px 0;
}

.summary-total__label {
  color: var(--app-text-strong, #101828);
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
}

.summary-total__value {
  color: var(--color-primary, #1677ff);
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  white-space: nowrap;
}

.summary-note {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: 12px 0 0;
  padding: 8px 10px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.6;
  background: #f9fafb;
  border-radius: 8px;
}

.summary-note :deep(.anticon) {
  flex: 0 0 auto;
  margin-top: 2px;
}

.summary-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 16px;
}

.summary-actions :deep(.ant-btn) {
  height: 42px;
  font-size: 14px;
}

@media (max-width: 1279px) {
  .order-create-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .order-summary {
    position: static;
  }
}

@media (max-width: 767px) {
  .order-create-form {
    padding: 16px 16px 4px;
  }

  .summary-card {
    padding: 16px;
  }

  .summary-total__value {
    font-size: 23px;
  }
}
</style>
