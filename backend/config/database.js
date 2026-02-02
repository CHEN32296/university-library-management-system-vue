const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

// 导入日志配置
const logger = require('./logger');

// 数据库日志格式化函数
const dbLogger = (sql, timing) => {
  if (process.env.NODE_ENV === 'development') {
    logger.debug(`[DB] ${sql} (${timing}ms)`);
  }
};

// 根据环境变量和依赖情况选择数据库配置
let sequelize;

// 检查mysql2包是否可用
let isMysqlAvailable = false;
let mysqlError = null;

try {
  require('mysql2');
  isMysqlAvailable = true;
} catch (error) {
  mysqlError = error.message;
  logger.warn('⚠️ mysql2包未安装，将回退到SQLite模式');
  logger.warn('错误信息:', mysqlError);
}

// 配置数据库连接
const isDevelopment = process.env.NODE_ENV === 'development';
const dbDialect = process.env.DB_DIALECT || 'sqlite';
const useMysql = !isDevelopment && dbDialect === 'mysql' && isMysqlAvailable;

if (useMysql) {
  // 生产环境使用MySQL
  logger.info('🔌 正在使用MySQL数据库');
  sequelize = new Sequelize({
    dialect: 'mysql',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '3306'),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    logging: dbLogger,
    benchmark: true,
    pool: {
      max: 50,     // 最大连接数
      min: 5,      // 最小连接数，确保有足够的连接可用
      acquire: 60000, // 获取连接超时时间，延长到1分钟
      idle: 30000,   // 连接空闲超时时间，延长到30秒
      evict: 60000,  // 每1分钟检查并移除空闲连接
      handleDisconnects: true, // 自动处理连接断开
      validate: {
        retry: {
          match: [/SequelizeConnectionError/, /SequelizeConnectionRefusedError/, /SequelizeHostNotFoundError/, /SequelizeHostNotReachableError/, /SequelizeInvalidConnectionError/],
          max: 3 // 连接失败时重试3次
        }
      }
    },
    dialectOptions: {
      charset: 'utf8mb4',
      timezone: process.env.DB_TIMEZONE || '+08:00',
      // 启用连接复用和心跳检测
      keepAlive: true,
      enableKeepAlive: true,
      keepAliveInitialDelay: 30000 // 30秒发送一次心跳
    },
    retry: {
      max: 5, // 查询重试次数
      match: [/SequelizeDatabaseError/, /SequelizeTimeoutError/]
    },
    define: {
      timestamps: true,
      paranoid: true,
      underscored: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci'
    }
  });
} else {
  // 开发环境或mysql2不可用时使用SQLite
  logger.info('🔌 正在使用SQLite数据库');
  if (!isMysqlAvailable) {
    logger.info('ℹ️ 原因:', mysqlError || '开发环境默认使用SQLite');
  }
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, '../library.db'),
    logging: dbLogger,
    benchmark: true, // 启用查询时间测量
    // SQLite连接池配置
    pool: {
      max: 10,     // SQLite最大连接数
      min: 1,      // 最小连接数
      acquire: 30000, // 获取连接超时时间
      idle: 10000   // 连接空闲超时时间
    },
    retry: {
      max: 3, // 查询重试次数
      match: [/SequelizeDatabaseError/, /SequelizeTimeoutError/]
    },
    define: {
      timestamps: true,
      paranoid: true,
      underscored: false,
      charset: 'utf8mb4',
      collate: 'utf8mb4_general_ci'
    }
  });
}

// 测试数据库连接
const testConnection = async () => {
  try {
    // 添加超时处理，避免连接卡住
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('数据库连接超时')), 10000);
    });
    
    await Promise.race([sequelize.authenticate(), timeoutPromise]);
    logger.info('数据库连接成功！');
  } catch (error) {
    logger.error('数据库连接失败:', error.message);
    logger.warn('⚠️ 数据库连接失败，尝试继续启动服务器...');
    // 不再强制退出，允许服务器继续启动
  }
};

module.exports = {
  sequelize,
  testConnection
};