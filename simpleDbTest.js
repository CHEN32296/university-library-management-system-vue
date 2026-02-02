const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config();

// 简化版数据库连接测试
async function simpleTest() {
  console.log('=== 简化版数据库连接测试 ===');
  
  let sequelize;
  let dbDialect = process.env.DB_DIALECT || 'sqlite';
  
  console.log(`数据库方言: ${dbDialect}`);
  
  // 检查mysql2是否可用
  let isMysqlAvailable = false;
  try {
    require('mysql2');
    isMysqlAvailable = true;
  } catch (error) {
    console.log('⚠️ mysql2包不可用，将使用SQLite');
    dbDialect = 'sqlite';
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
  
  console.log('\n正在测试数据库连接...');
  
  try {
    await sequelize.authenticate();
    console.log('✅ 数据库连接测试成功！');
    
    // 测试简单查询
    console.log('\n正在测试简单查询...');
    const result = await sequelize.query('SELECT 1 + 1 as result');
    console.log(`✅ 查询测试成功: 1 + 1 = ${result[0][0].result}`);
    
    return true;
  } catch (error) {
    console.error('❌ 数据库连接测试失败:', error.message);
    return false;
  } finally {
    // 关闭连接
    if (sequelize) {
      await sequelize.close();
    }
  }
}

// 执行测试
simpleTest().then((success) => {
  process.exit(success ? 0 : 1);
});