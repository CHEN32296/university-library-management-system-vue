<template>
  <div class="modal" v-if="show" @click.self="handleOverlayClick">
    <div class="modal-content" :class="size">
      <div class="modal-header">
        <h3>{{ title }}</h3>
        <button class="close-btn" @click="handleClose">&times;</button>
      </div>
      <div class="modal-body">
        <slot></slot>
        <div v-if="isAdminMessage" class="admin-message-tag">该信息由管理员发送</div>
      </div>
      <div class="modal-footer" v-if="showFooter">
        <button 
          v-if="showCancelButton" 
          class="cancel-btn" 
          @click="handleCancel"
        >
          {{ cancelButtonText }}
        </button>
        <button 
          v-if="showConfirmButton" 
          class="confirm-btn" 
          @click="handleConfirm"
          :disabled="confirmButtonDisabled"
        >
          {{ confirmButtonText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue';

const props = defineProps({
  // 是否显示模态框
  show: {
    type: Boolean,
    default: false
  },
  // 模态框标题
  title: {
    type: String,
    default: '提示'
  },
  // 模态框大小
  size: {
    type: String,
    default: 'medium',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
  },
  // 是否显示底部按钮
  showFooter: {
    type: Boolean,
    default: true
  },
  // 是否显示取消按钮
  showCancelButton: {
    type: Boolean,
    default: true
  },
  // 是否显示确认按钮
  showConfirmButton: {
    type: Boolean,
    default: true
  },
  // 取消按钮文本
  cancelButtonText: {
    type: String,
    default: '取消'
  },
  // 确认按钮文本
  confirmButtonText: {
    type: String,
    default: '确定'
  },
  // 确认按钮是否禁用
  confirmButtonDisabled: {
    type: Boolean,
    default: false
  },
  // 点击遮罩层是否关闭模态框
  closeOnOverlayClick: {
    type: Boolean,
    default: true
  },
  // 是否是管理员发送的消息
  isAdminMessage: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['close', 'cancel', 'confirm']);

// 处理关闭按钮点击
const handleClose = () => {
  emit('close');
};

// 处理取消按钮点击
const handleCancel = () => {
  emit('cancel');
};

// 处理确认按钮点击
const handleConfirm = () => {
  emit('confirm');
};

// 处理遮罩层点击
const handleOverlayClick = () => {
  if (props.closeOnOverlayClick) {
    emit('close');
  }
};
</script>

<style scoped>
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(3px);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.modal-content {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* 模态框大小 */
.modal-content.small {
  max-width: 400px;
}

.modal-content.medium {
  max-width: 600px;
}

.modal-content.large {
  max-width: 800px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #ebeef5;
}

.modal-header h3 {
  font-size: 20px;
  color: #303133;
  margin: 0;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #909399;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.3s;
}

.close-btn:hover {
  background-color: #f5f7fa;
  color: #606266;
}

.modal-body {
  padding: 24px;
  color: #606266;
  font-size: 16px;
  line-height: 1.6;
  position: relative;
}

.admin-message-tag {
  position: absolute;
  bottom: 8px;
  right: 16px;
  font-size: 12px;
  color: #909399;
  background-color: #f5f7fa;
  padding: 4px 8px;
  border-radius: 12px;
  font-weight: 500;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #ebeef5;
  background-color: #fafafa;
  border-radius: 0 0 8px 8px;
}

.modal-footer button {
  padding: 10px 24px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
  min-width: 80px;
}

.cancel-btn {
  background-color: #f5f7fa;
  color: #606266;
  border: 1px solid #dcdfe6;
}

.cancel-btn:hover {
  background-color: #ecf5ff;
  border-color: #c6e2ff;
  color: #409eff;
}

.confirm-btn {
  background-color: #409eff;
  color: white;
}

.confirm-btn:hover:not(:disabled) {
  background-color: #66b1ff;
}

.confirm-btn:disabled {
  background-color: #c6e2ff;
  cursor: not-allowed;
  opacity: 0.6;
}

/* 深色模式 */
.dark-mode .modal-content {
  background-color: #3a3a3a;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.3);
}

.dark-mode .modal-header {
  border-bottom-color: #4a4a4a;
}

.dark-mode .modal-header h3 {
  color: #ffffff;
}

.dark-mode .modal-body {
  color: #c0c4cc;
}

.dark-mode .admin-message-tag {
  color: #909399;
  background-color: #4a4a4a;
}

.dark-mode .modal-footer {
  background-color: #4a4a4a;
  border-top-color: #5a5a5a;
}

.dark-mode .cancel-btn {
  background-color: #4a4a4a;
  color: #c0c4cc;
  border-color: #5a5a5a;
}

.dark-mode .cancel-btn:hover {
  background-color: #5a5a5a;
  border-color: #66b1ff;
  color: #66b1ff;
}

.dark-mode .confirm-btn {
  background-color: #66b1ff;
}

.dark-mode .confirm-btn:hover:not(:disabled) {
  background-color: #8cc3ff;
}

.dark-mode .confirm-btn:disabled {
  background-color: #5a5a5a;
  color: #909399;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .modal-content {
    margin: 10px;
  }
  
  .modal-header,
  .modal-body,
  .modal-footer {
    padding: 16px;
  }
  
  .modal-footer {
    flex-direction: column-reverse;
  }
  
  .modal-footer button {
    width: 100%;
  }
}
</style>