<template>
  <div v-if="show && message" class="message-notification">
    <div class="message-content">
      <div class="message-header">
        <h3>{{ message.title }}</h3>
        <span class="message-time">{{ formatTime(message.createdAt) }}</span>
      </div>
      <div class="message-body">
        <p>{{ message.content }}</p>
      </div>
      <div class="message-footer">
        <button 
          class="confirm-btn" 
          @click="handleConfirm" 
          :disabled="!canConfirm"
        >
          {{ canConfirm ? '确认' : `确认 (${countdown}s)` }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';

const props = defineProps({
  message: {
    type: Object,
    required: true,
    default: () => ({
      title: '',
      content: '',
      createdAt: new Date()
    })
  },
  show: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['confirm']);

const countdown = ref(3);
const canConfirm = computed(() => countdown.value <= 0);
let timer = null;

// 格式化时间
const formatTime = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleString();
};

// 开始倒计时
const startCountdown = () => {
  countdown.value = 3;
  if (timer) {
    clearInterval(timer);
  }
  timer = setInterval(() => {
    countdown.value--;
    if (countdown.value <= 0) {
      clearInterval(timer);
      timer = null;
    }
  }, 1000);
};

// 处理确认
const handleConfirm = () => {
  if (canConfirm.value) {
    emit('confirm');
  }
};

// 监听show变化
watch(() => props.show, (newVal) => {
  if (newVal) {
    startCountdown();
  } else {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }
});

onMounted(() => {
  if (props.show) {
    startCountdown();
  }
});

onUnmounted(() => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
});
</script>

<style scoped>
.message-notification {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  animation: fadeIn 0.3s ease;
  backdrop-filter: blur(5px);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.message-content {
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.25);
  width: 100%;
  max-width: 550px;
  max-height: 80vh;
  overflow-y: auto;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 24px 16px;
  border-bottom: 1px solid #f0f0f0;
}

.message-header h3 {
  margin: 0;
  font-size: 20px;
  color: #303133;
  font-weight: 600;
}

.message-time {
  font-size: 14px;
  color: #909399;
  font-weight: 400;
}

.message-body {
  padding: 24px;
  color: #606266;
  line-height: 1.7;
  font-size: 15px;
}

.message-footer {
  padding: 16px 24px 24px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.confirm-btn {
  padding: 10px 24px;
  background-color: #409eff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.3s;
  min-width: 100px;
  text-align: center;
}

.confirm-btn:hover:not(:disabled) {
  background-color: #66b1ff;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.3);
}

.confirm-btn:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 1px 4px rgba(64, 158, 255, 0.3);
}

.confirm-btn:disabled {
  background-color: #c6e2ff;
  cursor: not-allowed;
  opacity: 0.7;
  transform: none;
  box-shadow: none;
}

/* 深色模式 */
.dark-mode .message-content {
  background-color: #3a3a3a;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  border: 1px solid #4a4a4a;
}

.dark-mode .message-header {
  border-bottom-color: #4a4a4a;
}

.dark-mode .message-header h3 {
  color: #ffffff;
}

.dark-mode .message-time {
  color: #c0c4cc;
}

.dark-mode .message-body {
  color: #c0c4cc;
}

.dark-mode .message-footer {
  border-top-color: #4a4a4a;
}

.dark-mode .confirm-btn {
  background-color: #66b1ff;
}

.dark-mode .confirm-btn:hover:not(:disabled) {
  background-color: #8cc3ff;
  box-shadow: 0 2px 8px rgba(102, 177, 255, 0.3);
}

.dark-mode .confirm-btn:disabled {
  background-color: #4a4a4a;
  border: 1px solid #5a5a5a;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .message-content {
    margin: 20px;
    max-width: calc(100% - 40px);
  }
  
  .message-header {
    padding: 20px 20px 12px;
  }
  
  .message-header h3 {
    font-size: 18px;
  }
  
  .message-body {
    padding: 20px;
    font-size: 14px;
  }
  
  .message-footer {
    padding: 12px 20px 20px;
  }
  
  .confirm-btn {
    padding: 8px 20px;
    font-size: 14px;
    min-width: 90px;
  }
}

@media (max-width: 480px) {
  .message-content {
    margin: 16px;
    max-width: calc(100% - 32px);
  }
  
  .message-header {
    padding: 16px 16px 10px;
  }
  
  .message-header h3 {
    font-size: 16px;
  }
  
  .message-body {
    padding: 16px;
    font-size: 13px;
  }
  
  .message-footer {
    padding: 10px 16px 16px;
  }
  
  .confirm-btn {
    padding: 6px 16px;
    font-size: 13px;
    min-width: 80px;
  }
}
</style>

<style scoped>
/* 确保消息通知总是在最上层 */
.message-notification {
  z-index: 9999;
}

/* 滚动条样式 */
.message-content::-webkit-scrollbar {
  width: 6px;
}

.message-content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.message-content::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.message-content::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.dark-mode .message-content::-webkit-scrollbar-track {
  background: #4a4a4a;
}

.dark-mode .message-content::-webkit-scrollbar-thumb {
  background: #666;
}

.dark-mode .message-content::-webkit-scrollbar-thumb:hover {
  background: #888;
}
</style>