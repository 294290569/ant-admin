<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FormInstance } from 'ant-design-vue'
import {
  FileTextOutlined,
  PhoneOutlined,
  ShoppingOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import {
  ORDER_CHANNEL_OPTIONS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PRODUCT_OPTIONS,
} from '@/config/order'
import { formatMoney } from '@/utils/format'
import {
  ORDER_ADDRESS_MAX,
  ORDER_NAME_MAX,
  ORDER_QUANTITY_MAX,
  ORDER_QUANTITY_MIN,
  ORDER_REMARK_MAX,
  ORDER_UNIT_PRICE_MAX,
  applyProductToForm,
  calcOrderAmount,
  findProduct,
  orderFormRules,
  type OrderFormModel,
} from '../composables/orderForm'

/**
 * 订单表单字段（客户信息 / 商品信息 / 补充信息）。
 * 新增、编辑弹窗与独立创建页共用同一套校验与联动逻辑。
 */
const props = withDefaults(
  defineProps<{
    model: OrderFormModel
    /** 是否允许修改订单状态：仅编辑订单时为 true，新增时固定为待付款 */
    statusEditable?: boolean
  }>(),
  { statusEditable: false },
)

const formRef = ref<FormInstance>()
const subtotal = computed(() => calcOrderAmount(props.model.quantity, props.model.unitPrice))

function productColor(value: unknown): string {
  return findProduct(typeof value === 'string' ? value : undefined)?.color || '#98a2b3'
}

function productCategory(value: unknown): string {
  return findProduct(typeof value === 'string' ? value : undefined)?.category || ''
}

function productPrice(value: unknown): number {
  return findProduct(typeof value === 'string' ? value : undefined)?.unitPrice ?? 0
}

function handleProductChange(value: unknown): void {
  applyProductToForm(props.model, typeof value === 'string' ? value : undefined)
}

async function validate(): Promise<void> {
  if (!formRef.value) throw new Error('订单表单尚未准备好，请稍后重试')
  await formRef.value.validate()
}

function clearValidate(): void {
  formRef.value?.clearValidate()
}

function resetFields(): void {
  formRef.value?.resetFields()
}

defineExpose({ validate, clearValidate, resetFields })
</script>

<template>
  <div class="order-form-fields">
    <a-form
      ref="formRef"
      :model="model"
      :rules="orderFormRules"
      layout="vertical"
      :scroll-to-first-error="true"
      class="order-form"
    >
      <!-- 客户信息 -->
      <section class="form-section">
        <header class="form-section__head">
          <span class="form-section__icon"><UserOutlined aria-hidden="true" /></span>
          <div class="form-section__heading">
            <h3 class="form-section__title">客户信息</h3>
            <p class="form-section__desc">填写收货人姓名、手机号与详细收货地址，便于订单联系与配送</p>
          </div>
        </header>
        <div class="form-section__body">
          <a-row :gutter="[16, 0]">
            <a-col :xs="24" :sm="12">
              <a-form-item label="客户姓名" name="customerName">
                <a-input
                  v-model:value="model.customerName"
                  :maxlength="ORDER_NAME_MAX"
                  placeholder="请输入 2-20 位客户姓名"
                  allow-clear
                >
                  <template #prefix><UserOutlined class="field-icon" aria-hidden="true" /></template>
                </a-input>
              </a-form-item>
            </a-col>
            <a-col :xs="24" :sm="12">
              <a-form-item label="手机号" name="customerPhone">
                <a-input
                  v-model:value="model.customerPhone"
                  :maxlength="11"
                  placeholder="请输入 11 位手机号"
                  inputmode="tel"
                  allow-clear
                >
                  <template #prefix><PhoneOutlined class="field-icon" aria-hidden="true" /></template>
                </a-input>
              </a-form-item>
            </a-col>
            <a-col :span="24">
              <a-form-item label="收货地址" name="address">
                <a-textarea
                  v-model:value="model.address"
                  :rows="2"
                  :maxlength="ORDER_ADDRESS_MAX"
                  show-count
                  placeholder="请输入省 / 市 / 区及详细门牌号（至少 5 个字符）"
                />
              </a-form-item>
            </a-col>
          </a-row>
        </div>
      </section>

      <!-- 商品信息 -->
      <section class="form-section">
        <header class="form-section__head">
          <span class="form-section__icon"><ShoppingOutlined aria-hidden="true" /></span>
          <div class="form-section__heading">
            <h3 class="form-section__title">商品信息</h3>
            <p class="form-section__desc">选择商品后自动带出 SKU 与单价，可按实际情况调整数量与成交单价</p>
          </div>
        </header>
        <div class="form-section__body">
          <a-row :gutter="[16, 0]">
            <a-col :xs="24" :sm="14">
              <a-form-item label="商品" name="productName">
                <a-select
                  v-model:value="model.productName"
                  :options="PRODUCT_OPTIONS"
                  placeholder="请选择商品"
                  show-search
                  option-filter-prop="label"
                  allow-clear
                  @change="handleProductChange"
                >
                  <template #option="{ value, label }">
                    <div class="product-option">
                      <span
                        class="product-option__dot"
                        :style="{ backgroundColor: productColor(value) }"
                      />
                      <span class="product-option__label">{{ label }}</span>
                      <span class="product-option__meta">{{ productCategory(value) }}</span>
                      <span class="product-option__price mono">¥{{ formatMoney(productPrice(value)) }}</span>
                    </div>
                  </template>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :xs="24" :sm="10">
              <a-form-item label="商品 SKU">
                <a-input
                  :value="model.sku"
                  disabled
                  placeholder="选择商品后自动带出"
                  class="sku-input mono"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="12" :sm="8">
              <a-form-item label="数量" name="quantity">
                <a-input-number
                  v-model:value="model.quantity"
                  :min="ORDER_QUANTITY_MIN"
                  :max="ORDER_QUANTITY_MAX"
                  :precision="0"
                  :step="1"
                  placeholder="1-99"
                  addon-after="件"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="12" :sm="8">
              <a-form-item label="单价" name="unitPrice">
                <a-input-number
                  v-model:value="model.unitPrice"
                  :min="0.01"
                  :max="ORDER_UNIT_PRICE_MAX"
                  :precision="2"
                  :step="10"
                  placeholder="请输入单价"
                  addon-after="元"
                  style="width: 100%"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :sm="8">
              <a-form-item label="金额小计">
                <div class="subtotal-box" :class="{ 'is-empty': subtotal <= 0 }">
                  <span class="subtotal-box__hint">{{ model.quantity || 0 }} 件 × 单价</span>
                  <strong class="subtotal-box__value mono">¥{{ formatMoney(subtotal) }}</strong>
                </div>
              </a-form-item>
            </a-col>
          </a-row>
        </div>
      </section>

      <!-- 补充信息 -->
      <section class="form-section">
        <header class="form-section__head">
          <span class="form-section__icon"><FileTextOutlined aria-hidden="true" /></span>
          <div class="form-section__heading">
            <h3 class="form-section__title">补充信息</h3>
            <p class="form-section__desc">设置销售渠道、订单状态与支付方式，可补充配送要求等订单备注</p>
          </div>
        </header>
        <div class="form-section__body">
          <a-row :gutter="[16, 0]">
            <a-col :xs="24" :sm="8">
              <a-form-item label="销售渠道" name="channel">
                <a-select
                  v-model:value="model.channel"
                  :options="ORDER_CHANNEL_OPTIONS"
                  placeholder="请选择销售渠道"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :sm="8">
              <a-form-item
                label="订单状态"
                name="status"
                :extra="
                  statusEditable
                    ? undefined
                    : '新增订单默认状态为「待付款」，提交后可在订单详情中修改'
                "
              >
                <a-select
                  v-model:value="model.status"
                  :options="ORDER_STATUS_OPTIONS"
                  :disabled="!statusEditable"
                  placeholder="请选择订单状态"
                />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :sm="8">
              <a-form-item label="支付方式" name="paymentMethod">
                <a-select
                  v-model:value="model.paymentMethod"
                  :options="PAYMENT_METHOD_OPTIONS"
                  placeholder="请选择支付方式"
                />
              </a-form-item>
            </a-col>
            <a-col :span="24">
              <a-form-item label="备注" name="remark">
                <a-textarea
                  v-model:value="model.remark"
                  :rows="3"
                  :maxlength="ORDER_REMARK_MAX"
                  show-count
                  placeholder="选填，例如配送要求、发票信息等（最多 200 个字符）"
                />
              </a-form-item>
            </a-col>
          </a-row>
        </div>
      </section>
    </a-form>
  </div>
</template>

<style scoped lang="less">
.order-form-fields {
  min-width: 0;
}

.order-form :deep(.ant-form-item) {
  margin-bottom: 16px;
}

.order-form :deep(.ant-form-item-label) {
  padding-bottom: 6px;
}

.order-form :deep(.ant-form-item-label > label) {
  color: #344054;
  font-size: 13px;
  font-weight: 500;
}

.order-form :deep(.ant-form-item-extra) {
  margin-top: 4px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.5;
}

.form-section + .form-section {
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
}

.form-section__head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 14px;
}

.form-section__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  color: var(--color-primary, #1677ff);
  font-size: 15px;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.09);
}

.form-section__heading {
  min-width: 0;
}

.form-section__title {
  margin: 0;
  color: var(--app-text-strong, #101828);
  font-size: 14.5px;
  font-weight: 600;
  line-height: 1.45;
}

.form-section__desc {
  margin: 3px 0 0;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 12px;
  line-height: 1.55;
}

.field-icon {
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 13px;
}

.product-option {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.product-option__dot {
  flex: 0 0 auto;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.product-option__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-option__meta {
  flex: 0 0 auto;
  padding: 0 6px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 18px;
  background: #f5f7fa;
  border-radius: 4px;
}

.product-option__price {
  flex: 0 0 auto;
  color: var(--app-text-secondary, #667085);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.sku-input :deep(input) {
  color: var(--app-text-secondary, #667085);
}

.subtotal-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid rgba(var(--primary-rgb, 22, 119, 255), 0.22);
  border-radius: var(--app-radius, 8px);
  background: linear-gradient(
    135deg,
    rgba(var(--primary-rgb, 22, 119, 255), 0.08),
    rgba(var(--primary-rgb, 22, 119, 255), 0.02)
  );
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.subtotal-box__hint {
  overflow: hidden;
  color: var(--app-text-secondary, #667085);
  font-size: 11.5px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.subtotal-box__value {
  color: var(--color-primary, #1677ff);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.subtotal-box.is-empty {
  border-color: var(--app-border-light, #eef1f5);
  background: #fafbfc;
}

.subtotal-box.is-empty .subtotal-box__value {
  color: var(--app-text-tertiary, #98a2b3);
}

@media (max-width: 575px) {
  .form-section + .form-section {
    margin-top: 18px;
    padding-top: 16px;
  }

  .form-section__desc {
    font-size: 11.5px;
  }
}
</style>
