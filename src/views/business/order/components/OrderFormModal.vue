<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { InfoCircleOutlined } from '@ant-design/icons-vue'
import { createOrderApi, updateOrderApi } from '@/api/order'
import type { OrderRecord } from '@/types'
import OrderFormFields from './OrderFormFields.vue'
import {
  buildOrderPayload,
  createOrderFormModel,
  type OrderFormModel,
} from '../composables/orderForm'

/**
 * 新增 / 编辑订单弹窗：
 * - 列表页新增、编辑复用；详情页编辑复用；
 * - 成功后 emit success(record) 由父级刷新或回填，同时关闭弹窗。
 */
const props = withDefaults(
  defineProps<{
    open?: boolean
    order?: OrderRecord | null
  }>(),
  { open: false, order: null },
)

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'success', record: OrderRecord): void
}>()

interface OrderFormFieldsExpose {
  validate: () => Promise<void>
  clearValidate: () => void
}

const form = reactive<OrderFormModel>(createOrderFormModel())
const fieldsRef = ref<OrderFormFieldsExpose | null>(null)
const submitting = ref(false)

const visible = computed({
  get: () => props.open,
  set: (value: boolean) => emit('update:open', value),
})

const isEdit = computed(() => Boolean(props.order?.id))
const modalTitle = computed(() => (isEdit.value ? '编辑订单' : '新增订单'))
const okText = computed(() => (isEdit.value ? '保存修改' : '确认创建'))

watch(
  () => props.open,
  (open) => {
    if (!open) return
    Object.assign(form, createOrderFormModel(props.order))
    submitting.value = false
    void nextTick(() => fieldsRef.value?.clearValidate())
  },
  { immediate: true },
)

async function handleSubmit(): Promise<void> {
  if (submitting.value || !fieldsRef.value) return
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
    const payload = buildOrderPayload(form)
    const current = props.order
    const saved = current?.id
      ? await updateOrderApi(current.id, payload)
      : await createOrderApi(payload)
    message.success(current?.id ? '订单信息已更新' : '订单创建成功')
    emit('success', saved)
    emit('update:open', false)
  } catch (error) {
    // 错误提示由 http 拦截器统一处理
    console.warn('[order] 提交订单失败：', error)
  } finally {
    submitting.value = false
  }
}

function handleCancel(): void {
  if (submitting.value) return
  emit('update:open', false)
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    :title="modalTitle"
    :width="760"
    :mask-closable="false"
    :keyboard="!submitting"
    :closable="!submitting"
    centered
    wrap-class-name="order-form-modal-wrap"
    @cancel="handleCancel"
  >
    <div class="order-form-modal">
      <div class="form-banner">
        <span class="form-banner__icon"><InfoCircleOutlined aria-hidden="true" /></span>
        <p class="form-banner__text">
          <template v-if="isEdit">
            正在编辑订单
            <span class="mono form-banner__no">{{ props.order?.orderNo }}</span>
            ，保存后订单金额将按「单价 × 数量」自动重新计算。
          </template>
          <template v-else>
            订单号由系统在提交后自动生成，无需手动填写；新增订单默认状态为「待付款」。
          </template>
        </p>
      </div>

      <OrderFormFields ref="fieldsRef" :model="form" :status-editable="isEdit" />
    </div>

    <template #footer>
      <a-button :disabled="submitting" @click="handleCancel">
        <span>取消</span>
      </a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit">
        {{ okText }}
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped lang="less">
.order-form-modal {
  max-height: min(68vh, 680px);
  margin-right: -6px;
  padding: 2px 8px 2px 2px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.form-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
  padding: 9px 12px;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.6;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.06);
  border: 1px solid rgba(var(--primary-rgb, 22, 119, 255), 0.14);
  border-radius: 10px;
}

.form-banner__icon {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--color-primary, #1677ff);
  font-size: 14px;
}

.form-banner__text {
  margin: 0;
}

.form-banner__no {
  color: var(--app-text-strong, #101828);
  font-weight: 600;
}

@media (max-width: 575px) {
  .order-form-modal {
    max-height: 66vh;
    padding-right: 2px;
  }

  .form-banner {
    font-size: 12px;
  }
}
</style>
