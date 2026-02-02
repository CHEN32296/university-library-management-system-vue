const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// 导入数据库配置
const { sequelize, testConnection } = require('./config/database');

// 导入Redis配置
const { redisClient, connectRedis } = require('./config/redis');

// 导入请求限流中间件
const rateLimit = require('express-rate-limit');

// 导入Gzip压缩中间件
const compression = require('compression');

// 导入日志配置
const logger = require('./config/logger');

// 导入模型
const models = require('./models');

// 导入路由
const userRoutes = require('./routes/userRoutes');
const bookRoutes = require('./routes/bookRoutes');
const borrowRoutes = require('./routes/borrowRoutes');
const adminRoutes = require('./routes/adminRoutes');
const seatRoutes = require('./routes/seatRoutes');

// 创建Express应用
const app = express();

// 配置中间件
app.use(cors());
app.use(compression()); // 启用Gzip压缩
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 导入并使用请求合并中间件，用于提高高并发下的性能
const requestBatchingMiddleware = require('./middleware/requestBatchingMiddleware');
app.use(requestBatchingMiddleware());

// 导入并使用响应处理中间件
const { responseHandler } = require('./middleware/responseHandler');
app.use(responseHandler);

// 添加请求限流中间件
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 1000, // 每个IP最大请求数
  standardHeaders: true, // 启用标准的限流响应头
  legacyHeaders: false, // 禁用旧版的X-RateLimit-*响应头
  message: {
    status: 'error',
    message: '请求过于频繁，请稍后重试',
    retryAfter: 900 // 重试时间（秒）
  },
  // 跳过健康检查API
  skip: (req) => req.path === '/api/health'
});

// 为API路由添加限流
app.use('/api/', apiLimiter);

// 配置静态文件服务
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/book-covers', express.static(path.join(__dirname, 'uploads', 'book-covers')));

// 健康检查路由
app.get('/api/health', async (req, res) => {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    
    // 测试Redis连接状态
    let redisStatus = 'disconnected';
    let redisError = null;
    try {
      if (redisClient && redisClient.isOpen) {
        await redisClient.ping();
        redisStatus = 'connected';
      }
    } catch (redisErr) {
      redisError = redisErr.message;
    }
    
    // 获取系统状态
    const systemStatus = {
      database: {
        status: 'connected',
        dialect: sequelize.getDialect(),
        storage: sequelize.config.storage
      },
      redis: {
        status: redisStatus,
        error: redisError
      },
      system: {
        nodeVersion: process.version,
        memoryUsage: process.memoryUsage(),
        uptime: process.uptime(),
        platform: process.platform,
        architecture: process.arch,
        cpuUsage: process.cpuUsage()
      },
      environment: process.env.NODE_ENV || 'development'
    };
    
    // 使用统一的成功响应格式
    res.success(systemStatus, '大学图书馆管理系统API运行正常');
  } catch (error) {
    // 测试Redis连接状态
    let redisStatus = 'disconnected';
    let redisError = null;
    try {
      if (redisClient && redisClient.isOpen) {
        await redisClient.ping();
        redisStatus = 'connected';
      }
    } catch (redisErr) {
      redisError = redisErr.message;
    }
    
    // 使用统一的错误响应格式
    res.error('系统健康检查失败', 500, {
      database: {
        status: 'disconnected',
        error: error.message
      },
      redis: {
        status: redisStatus,
        error: redisError
      },
      system: {
        nodeVersion: process.version,
        memoryUsage: process.memoryUsage(),
        uptime: process.uptime(),
        platform: process.platform,
        architecture: process.arch
      },
      environment: process.env.NODE_ENV || 'development'
    });
  }
});

// 配置API路由
app.use('/api/users', userRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/borrow', borrowRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/seats', seatRoutes);

// 集成Swagger文档
const swaggerSpec = require('./config/swagger');
const swaggerUi = require('swagger-ui-express');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// 请求日志中间件
app.use((req, res, next) => {
  const start = Date.now();
  const { method, url, headers, body } = req;
  
  // 记录请求开始
  logger.debug(`${method} ${url} 开始处理`);
  
  // 监听响应结束
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${method} ${url} ${res.statusCode} ${duration}ms`);
  });
  
  next();
});

// 错误处理中间件
app.use((err, req, res, next) => {
  // 记录详细错误日志，包括堆栈信息
  logger.error('服务器内部错误', {
    method: req.method,
    url: req.url,
    headers: req.headers,
    body: req.body,
    error: err.message,
    stack: err.stack
  });
  
  // 构建错误响应，根据环境决定是否包含敏感信息
  const errorResponse = {
    message: '服务器内部错误',
    // 在开发环境可以返回更多调试信息
    ...(process.env.NODE_ENV === 'development' ? {
      error: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method
    } : {})
  };
  
  // 使用统一的错误响应格式
  res.error(errorResponse.message, 500);
});

// 404处理
app.use((req, res) => {
  logger.warn(`资源未找到: ${req.method} ${req.url}`);
  res.status(404).json({ message: '请求的资源不存在' });
});

// 导入定时任务服务
const { initializeCronJobs } = require('./services/cronJobs');

// 同步数据库并启动服务器
const startServer = async () => {
  try {
    // 测试数据库连接
    await testConnection();
    
    // 连接Redis缓存
    await connectRedis();
    
    // 同步数据库模型 - 使用保守模式，只创建不存在的表
    await sequelize.sync({ force: false });
    logger.info('数据库模型同步完成');
    
    // 初始化定时任务
    initializeCronJobs();
    
    // 启动服务器
    const PORT = process.env.PORT || 3001;
    app.listen(PORT, () => {
      logger.info(`服务器运行在 http://localhost:${PORT}`);
      logger.info(`API文档地址: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    logger.error('启动服务器失败:', error.message);
    process.exit(1);
  }
}

// 启动服务器
startServer();