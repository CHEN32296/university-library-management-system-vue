<template>
  <footer class="footer">
    <div class="container">
      <p>&copy; 2026 大学图书馆管理系统. All rights reserved.</p>
      <p class="custom-footer">信息工程学院——计算机2341班——陈晨</p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  background-color: #303133;
  color: #ffffff;
  padding: 30px 0;
  margin-top: auto;
  width: 100%;
}

.footer .container {
  max-width: 1200px;
  margin: 0 auto;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.footer p {
  margin: 8px 0;
  color: #909399;
  font-size: 14px;
}

.footer .custom-footer {
  color: #409eff;
}

/* 深色模式 */
.dark-mode .footer {
  background-color: #1f2329;
  border-top-color: #2c3035;
}

.dark-mode .footer p {
  color: #8c939d;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .footer {
    padding: 20px 0;
  }
  
  .footer p {
    font-size: 12px;
  }
}
</style>