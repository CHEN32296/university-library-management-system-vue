<template>
  <div class="error-log-container">
    <div class="error-log-header">
      <h3>错误日志</h3>
      <button @click="clearLogs" class="clear-btn">清除日志</button>
    </div>
    
    <div class="error-log-content">
      <div v-if="errorLogs.length === 0" class="empty-logs">
        <p>暂无错误日志</p>
      </div>
      
      <div v-else class="logs-list">
        <div 
          v-for="(log, index) in errorLogs" 
          :key="index" 
          class="log-item"
        >
          <div class="log-header">
            <span class="log-timestamp">{{ formatTime(log.timestamp) }}</span>
            <span class="log-level">{{ log.level }}</span>
          </div>
          
          <div class="log-message">{{ log.message }}</div>
          
          <div v-if="log.details" class="log-details">
            <button 
              @click="log.showDetails = !log.showDetails" 
              class="toggle-details-btn"
            >
              {{ log.showDetails ? '收起详情' : '查看详情' }}
            </button>
            
            <div v-if="log.showDetails" class="details-content">
              <pre>{{ JSON.stringify(log.details, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

// 错误日志列表
const errorLogs = ref([]);

// 格式化时间
const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleString();
};

// 清除日志
const clearLogs = () => {
  errorLogs.value = [];
  localStorage.removeItem('errorLogs');
};

// 从本地存储加载日志
const loadLogs = () => {
  const savedLogs = localStorage.getItem('errorLogs');
  if (savedLogs) {
    try {
      errorLogs.value = JSON.parse(savedLogs);
    } catch (e) {
      console.error('解析错误日志失败:', e);
      localStorage.removeItem('errorLogs');
    }
  }
};

// 保存日志到本地存储
const saveLogs = () => {
  localStorage.setItem('errorLogs', JSON.stringify(errorLogs.value));
};

// 监听全局错误
const handleGlobalError = (err, instance, info) => {
  const log = {
    timestamp: Date.now(),
    level: 'ERROR',
    message: err.message || '未知错误',
    details: {
      error: err.toString(),
      component: instance?.$options.name,
      info: info,
      stack: err.stack
    },
    showDetails: false
  };
  
  errorLogs.value.unshift(log);
  // 限制日志数量
  if (errorLogs.value.length > 50) {
    errorLogs.value = errorLogs.value.slice(0, 50);
  }
  
  saveLogs();
};

// 监听未处理的 Promise 错误
const handleUnhandledRejection = (event) => {
  const log = {
    timestamp: Date.now(),
    level: 'ERROR',
    message: event.reason?.message || '未处理的 Promise 错误',
    details: {
      reason: event.reason?.toString(),
      promise: event.promise.toString()
    },
    showDetails: false
  };
  
  errorLogs.value.unshift(log);
  if (errorLogs.value.length > 50) {
    errorLogs.value = errorLogs.value.slice(0, 50);
  }
  
  saveLogs();
};

// 挂载时初始化
onMounted(() => {
  loadLogs();
  
  // 添加事件监听
  window.addEventListener('globalError', handleGlobalError);
  window.addEventListener('unhandledrejection', handleUnhandledRejection);
});

// 卸载时清理
onBeforeUnmount(() => {
  window.removeEventListener('globalError', handleGlobalError);
  window.removeEventListener('unhandledrejection', handleUnhandledRejection);
});
</script>

<style scoped>
.error-log-container {
  position: fixed;
  top: 20px;
  right: 20px;
  width: 400px;
  max-height: 600px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  overflow: hidden;
}

.error-log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background-color: #f56c6c;
  color: white;
}

.error-log-header h3 {
  margin: 0;
  font-size: 16px;
}

.clear-btn {
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid white;
  color: white;
  padding: 5px 10px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background-color 0.3s;
}

.clear-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.error-log-content {
  max-height: calc(600px - 60px);
  overflow-y: auto;
}

.empty-logs {
  padding: 20px;
  text-align: center;
  color: #909399;
}

.logs-list {
  padding: 10px;
}

.log-item {
  margin-bottom: 10px;
  padding: 10px;
  background-color: #f8f9fa;
  border-radius: 4px;
  border-left: 4px solid #f56c6c;
}

.log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;
}

.log-timestamp {
  font-size: 12px;
  color: #909399;
}

.log-level {
  font-size: 12px;
  font-weight: bold;
  color: #f56c6c;
}

.log-message {
  font-size: 14px;
  color: #303133;
  margin-bottom: 5px;
  word-break: break-word;
}

.log-details {
  margin-top: 5px;
}

.toggle-details-btn {
  background: none;
  border: none;
  color: #409eff;
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.toggle-details-btn:hover {
  text-decoration: underline;
}

.details-content {
  margin-top: 5px;
  padding: 10px;
  background: white;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
  max-height: 200px;
  overflow-y: auto;
}

.details-content pre {
  margin: 0;
  font-size: 12px;
  color: #606266;
  white-space: pre-wrap;
}

/* 深色模式适配 */
.dark-mode .error-log-container {
  background: #2c2c2c;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
}

.dark-mode .error-log-header {
  background-color: #f78989;
}

.dark-mode .log-item {
  background-color: #3a3a3a;
  border-left-color: #f78989;
}

.dark-mode .log-message {
  color: #ffffff;
}

.dark-mode .log-timestamp {
  color: #c0c4cc;
}

.dark-mode .log-level {
  color: #f78989;
}

.dark-mode .details-content {
  background: #4a4a4a;
  border-color: #5a5a5a;
}

.dark-mode .details-content pre {
  color: #c0c4cc;
}

.dark-mode .empty-logs {
  color: #c0c4cc;
}
</style>