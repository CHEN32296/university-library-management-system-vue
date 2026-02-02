const express = require('express');
const cors = require('cors');
const { Sequelize } = require('sequelize');
const path = require('path');

// 创建Express应用
const app = express();

// 配置中间件
app.use(cors());
app.use(express.json());

// 数据库配置
let sequelize;
const dbDialect = process.env.DB_DIALECT || 'sqlite';

// 检查mysql2是否可用
let isMysqlAvailable = false;
try {
  require('mysql2');
  isMysqlAvailable = true;
} catch (error) {
  console.log('⚠️ mysql2包不可用，将使用SQLite');
}

if (dbDialect === 'mysql' && isMysqlAvailable) {
  // MySQL配置
  console.log('📦 使用MySQL数据库');
  sequelize = new Sequelize({
    dialect: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'library',
    logging: console.log,
    benchmark: true
  });
} else {
  // SQLite配置
  console.log('📦 使用SQLite数据库');
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'backend/library.db'),
    logging: console.log,
    benchmark: true
  });
}

// 健康检查API
app.get('/api/health', async (req, res) => {
  try {
    // 测试数据库连接
    await sequelize.authenticate();
    
    const result = {
      status: 'success',
      message: '大学图书馆管理系统API运行正常',
      data: {
        database: {
          status: 'connected',
          dialect: sequelize.getDialect(),
          storage: sequelize.config.storage
        },
        redis: {
          status: 'disconnected',
          message: '简化版服务器未配置Redis'
        },
        system: {
          nodeVersion: process.version,
          platform: process.platform,
          environment: process.env.NODE_ENV || 'development'
        }
      }
    };
    
    res.status(200).json(result);
  } catch (error) {
    const result = {
      status: 'error',
      message: '系统健康检查失败',
      data: {
        database: {
          status: 'disconnected',
          error: error.message
        },
        redis: {
          status: 'disconnected',
          message: '简化版服务器未配置Redis'
        },
        system: {
          nodeVersion: process.version,
          platform: process.platform,
          environment: process.env.NODE_ENV || 'development'
        }
      }
    };
    
    res.status(500).json(result);
  }
});

// 图书API测试端点
app.get('/api/books', async (req, res) => {
  try {
    // 检查数据库连接
    await sequelize.authenticate();
    
    // 检查books表是否存在
    const [results] = await sequelize.query("SELECT name FROM sqlite_master WHERE type='table' AND name='books'");
    
    if (results.length > 0) {
      // 查询图书数据（如果表存在）
      const [books] = await sequelize.query('SELECT * FROM books LIMIT 5');
      
      res.status(200).json({
        status: 'success',
        message: '获取图书列表成功',
        data: books,
        total: books.length
      });
    } else {
      // 表不存在，返回空列表
      res.status(200).json({
        status: 'success',
        message: '图书表不存在，返回空列表',
        data: [],
        total: 0
      });
    }
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: '获取图书列表失败',
      error: error.message
    });
  }
});

// 404处理
app.use((req, res) => {
  res.status(404).json({ 
    status: 'error',
    message: '请求的资源不存在'
  });
});

// 启动服务器
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 简化版后端服务器已启动`);
  console.log(`📡 服务器地址: http://localhost:${PORT}`);
  console.log(`🔍 健康检查API: http://localhost:${PORT}/api/health`);
  console.log(`📚 图书测试API: http://localhost:${PORT}/api/books`);
  console.log('\n💡 测试说明:');
  console.log('   1. 访问 /api/health 检查数据库连接状态');
  console.log('   2. 访问 /api/books 获取图书列表（如果表存在）');
  console.log('   3. 使用 node apiConnectionTest.js 运行API连接测试\n');
});