# 大学图书馆管理系统 - 测试与运行指南

## 一、环境准备

### 1. 安装Node.js
- 访问 [Node.js官网](https://nodejs.org/) 下载并安装最新的LTS版本
- 验证安装：打开命令行执行 `node -v` 和 `npm -v`，确保能正常显示版本号

### 2. 安装依赖

#### 后端依赖安装
```bash
# 进入后端目录
cd backend

# 安装依赖
npm install
```

#### 前端依赖安装
```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install
```

## 二、数据库连接测试

### 1. 配置数据库
- 在后端目录创建 `.env` 文件，根据需要配置数据库连接信息
- 示例配置：
  ```env
  NODE_ENV=development
  DB_DIALECT=sqlite
  # SQLite配置
  # MySQL配置（可选）
  # DB_HOST=localhost
  # DB_PORT=3306
  # DB_USER=root
  # DB_PASSWORD=your_password
  # DB_NAME=library
  ```

### 2. 运行数据库连接测试
```bash
# 回到项目根目录
cd ..

# 运行数据库连接测试
node testDatabaseConnection.js
```

### 3. 简化版数据库测试（备选方案）
如果遇到依赖问题，可以使用简化版测试脚本：
```bash
# 运行简化版数据库测试
node simpleDbTest.js
```

## 三、API连接测试

### 1. 启动后端服务器
```bash
# 进入后端目录
cd backend

# 启动后端服务器
npm start
# 或开发模式
npm run dev
```

### 2. 运行API连接测试
```bash
# 打开新的命令行窗口，回到项目根目录
cd ..

# 运行API连接测试
node apiConnectionTest.js
```

## 四、运行前端应用

### 1. 启动前端开发服务器
```bash
# 进入前端目录
cd frontend

# 启动前端开发服务器
npm run dev
```

### 2. 访问应用
- 打开浏览器，访问前端开发服务器地址（通常是 http://localhost:5173）
- 访问后端API健康检查：http://localhost:3001/api/health
- 访问API文档：http://localhost:3001/api-docs

## 五、测试结果说明

### 1. 数据库连接测试结果
- ✅ 数据库连接测试成功：表示数据库连接正常
- ❌ 数据库连接测试失败：
  - 检查数据库服务是否启动
  - 检查数据库连接配置是否正确
  - 检查数据库是否存在
  - 检查数据库用户权限

### 2. API连接测试结果
- ✅ API连接测试成功：表示API服务正常运行
- ❌ API连接测试失败：
  - 检查后端服务器是否启动
  - 检查端口是否被占用
  - 检查防火墙设置

## 六、常见问题及解决方案

### 1. 依赖安装失败
- 确保npm版本是最新的：`npm install -g npm`
- 尝试使用淘宝镜像：`npm config set registry https://registry.npmmirror.com`
- 清除npm缓存：`npm cache clean --force`

### 2. 端口被占用
- 修改配置文件中的端口号
- 或者关闭占用端口的进程

### 3. 数据库连接失败
- 确保数据库服务已启动
- 检查用户名和密码是否正确
- 检查数据库是否已创建
- 对于MySQL，确保用户有远程连接权限

### 4. Redis连接失败
- 检查Redis服务是否启动
- 检查Redis配置是否正确
- 如果不需要Redis，可以在配置中禁用

## 七、测试脚本说明

### 1. testDatabaseConnection.js
- 完整的数据库连接测试，包括MySQL和SQLite支持
- 输出数据库详细信息
- 测试简单查询

### 2. simpleDbTest.js
- 简化版数据库测试，不依赖winston等日志库
- 支持MySQL和SQLite自动切换

### 3. apiConnectionTest.js
- API连接测试，调用健康检查端点
- 测试数据库连接状态
- 测试Redis连接状态

### 4. simpleBackend.js
- 简化版后端服务器，用于快速测试
- 包含健康检查和图书API端点

## 八、项目结构说明

```
大学图书馆管理系统
├── backend/              # 后端代码
│   ├── config/           # 配置文件
│   ├── controllers/      # 控制器
│   ├── middleware/       # 中间件
│   ├── models/           # 数据模型
│   ├── routes/           # 路由
│   ├── services/         # 服务层
│   ├── uploads/          # 上传文件目录
│   ├── app.js            # 应用入口
│   └── package.json      # 后端依赖
├── frontend/             # 前端代码
│   ├── src/              # 源代码
│   ├── public/           # 静态资源
│   └── package.json      # 前端依赖
├── testDatabaseConnection.js  # 数据库连接测试
├── simpleDbTest.js       # 简化版数据库测试
├── apiConnectionTest.js  # API连接测试
└── simpleBackend.js      # 简化版后端服务器
```

## 九、性能优化建议

1. **数据库优化**
   - 为频繁查询的字段创建索引
   - 使用字段过滤，只查询需要的字段
   - 优化查询语句，避免复杂的JOIN操作

2. **缓存优化**
   - 使用Redis缓存热门数据
   - 实现合理的缓存失效策略
   - 使用多级缓存机制

3. **API优化**
   - 实现请求限流
   - 启用Gzip压缩
   - 使用标准化的响应格式

4. **前端优化**
   - 实现图片懒加载
   - 使用响应式图片
   - 实现组件懒加载
   - 使用防抖和节流优化用户交互

## 十、毕业设计展示建议

1. **展示顺序**
   - 项目背景和意义
   - 技术栈介绍
   - 系统架构设计
   - 核心功能演示
   - 性能优化展示
   - 测试结果展示
   - 总结与展望

2. **演示要点**
   - 健康检查API：展示系统状态
   - 图书查询功能：展示前端交互和后端响应
   - 性能监控：展示系统在高并发下的表现
   - 代码质量：展示优化后的代码结构

3. **注意事项**
   - 提前测试所有演示环节
   - 准备好备用方案
   - 熟悉项目代码和架构
   - 突出自己的优化点和创新点

---

通过以上步骤，您可以完成大学图书馆管理系统的测试和运行。如果遇到任何问题，请参考常见问题及解决方案，或查阅项目文档。