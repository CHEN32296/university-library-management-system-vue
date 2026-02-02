// 简化版数据库连接测试脚本，不依赖其他模块
const { Sequelize } = require('sequelize');
require('dotenv').config();

// 创建Sequelize实例
const sequelize = new Sequelize({
  dialect: process.env.DB_DIALECT || 'sqlite',
  storage: process.env.DB_DIALECT === 'sqlite' ? process.env.SQLITE_STORAGE || './library.sqlite' : undefined,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dialectOptions: process.env.DB_DIALECT === 'mysql' ? {
    timezone: process.env.DB_TIMEZONE || '+08:00',
    charset: 'utf8mb4',
    supportBigNumbers: true,
    bigNumberStrings: true
  } : undefined
});

// 测试连接函数
async function testConnection() {
  console.log('=== 简化版数据库连接测试 ===');
  console.log(`数据库方言: ${sequelize.getDialect()}`);
  
  if (sequelize.getDialect() === 'mysql') {
    console.log(`数据库配置:`);
    console.log(`  主机: ${sequelize.config.host}`);
    console.log(`  端口: ${sequelize.config.port}`);
    console.log(`  用户名: ${sequelize.config.username}`);
    console.log(`  数据库名: ${sequelize.config.database}`);
  } else if (sequelize.getDialect() === 'sqlite') {
    console.log(`SQLite存储路径: ${sequelize.config.storage}`);
  }
  
  console.log('\n正在测试连接...');
  
  try {
    await sequelize.authenticate();
    console.log('✅ 数据库连接成功！');
    
    // 测试简单查询
    const [result] = await sequelize.query('SELECT 1 + 1 as result');
    console.log(`✅ 简单查询成功: 1 + 1 = ${result[0].result}`);
    
    return true;
  } catch (error) {
    console.error('❌ 数据库连接失败:', error.message);
    return false;
  } finally {
    await sequelize.close();
  }
}

// 执行测试
testConnection().then(success => {
  process.exit(success ? 0 : 1);
});