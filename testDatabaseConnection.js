const path = require('path');

// 添加backend目录到模块搜索路径
process.env.NODE_PATH = `${process.env.NODE_PATH || ''};${path.join(__dirname, 'backend', 'node_modules')}`;
require('module').Module._initPaths();

// 现在可以导入backend目录中的模块了
const { Sequelize } = require('sequelize');
require('dotenv').config({ path: path.join(__dirname, 'backend', '.env') });

// 导入日志配置
const logger = require('./backend/config/logger');

// 数据库日志格式化函数
const dbLogger = (sql, timing) => {
  if (process.env.NODE_ENV === 'development') {
    logger.debug(`[DB] ${sql} (${timing}ms)`);
  }
};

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
// 临时修改：强制使用MySQL进行测试
const useMysql = dbDialect === 'mysql' && isMysqlAvailable;

console.log('=== 调试信息 ===');
console.log(`process.env.DB_DIALECT: ${process.env.DB_DIALECT}`);
console.log(`dbDialect: ${dbDialect}`);
console.log(`isMysqlAvailable: ${isMysqlAvailable}`);
console.log(`useMysql: ${useMysql}`);
console.log(`mysqlError: ${mysqlError}`);

// 根据环境变量和依赖情况选择数据库配置
let sequelize;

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
    storage: path.join(__dirname, './backend/library.db'),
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
async function testDbConnection() {
  console.log('\n=== 测试数据库连接 ===');
  console.log(`当前环境: ${process.env.NODE_ENV}`);
  console.log(`数据库方言: ${sequelize.getDialect()}`);
  
  if (sequelize.getDialect() === 'mysql') {
    console.log(`数据库配置:`);
    console.log(`  主机: ${sequelize.config.host}`);
    console.log(`  端口: ${sequelize.config.port}`);
    console.log(`  用户名: ${sequelize.config.username}`);
    console.log(`  数据库名: ${sequelize.config.database}`);
    console.log(`  时区: ${sequelize.config.dialectOptions.timezone}`);
  } else if (sequelize.getDialect() === 'sqlite') {
    console.log(`SQLite存储路径: ${sequelize.config.storage}`);
  }
  
  console.log('\n正在测试连接...');
  
  try {
    // 添加超时处理，避免连接卡住
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('数据库连接超时')), 10000);
    });
    
    await Promise.race([sequelize.authenticate(), timeoutPromise]);
    console.log('✅ 数据库连接测试成功！');
    
    // 打印更多数据库信息
    const dialect = sequelize.getDialect();
    console.log(`\n数据库详细信息:`);
    console.log(`  方言: ${dialect}`);
    
    // 根据不同数据库方言执行不同的查询
    if (dialect === 'mysql') {
      // MySQL数据库
      const versionResult = await sequelize.query('SELECT VERSION() as version');
      console.log(`  版本: ${versionResult[0][0].version}`);
      
      // 测试简单查询
      console.log('\n正在测试简单查询...');
      const result = await sequelize.query('SELECT 1 + 1 as result');
      console.log(`✅ 查询测试成功: 1 + 1 = ${result[0][0].result}`);
    } else if (dialect === 'sqlite') {
      // SQLite数据库
      const versionResult = await sequelize.query('SELECT sqlite_version() as version');
      console.log(`  版本: ${versionResult[0][0].version}`);
      
      // 测试简单查询
      console.log('\n正在测试简单查询...');
      const result = await sequelize.query('SELECT 1 + 1 as result');
      console.log(`✅ 查询测试成功: 1 + 1 = ${result[0][0].result}`);
    }
    
    console.log(`  连接状态: 已连接`);
    
    return true;
  } catch (error) {
    console.error('❌ 数据库连接测试失败:', error.message);
    console.error('错误详情:', error);
    
    // 给出友好的错误提示
    if (sequelize.getDialect() === 'mysql') {
      console.log('\n🔧 可能的解决方案:');
      console.log('   1. 确保MySQL服务已经启动');
      console.log('   2. 检查MySQL用户名和密码是否正确');
      console.log('   3. 确保指定的数据库存在');
      console.log('   4. 检查MySQL服务是否允许远程连接');
      console.log('   5. 尝试将DB_DIALECT设置为sqlite进行开发测试');
    }
    
    return false;
  }
}

// 执行测试
if (require.main === module) {
  testDbConnection().then((success) => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = { testDbConnection, sequelize };
