const { sequelize } = require('./config/database');
const logger = require('./config/logger');

// 修复所有表中缺少的deletedAt列
const fixDeletedAtColumns = async () => {
  try {
    logger.info('开始修复数据库表中缺少的deletedAt列...');
    
    // 获取所有表名
    const tables = await sequelize.query("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'", {
      type: sequelize.QueryTypes.SELECT
    });
    
    for (const table of tables) {
      const tableName = table.name;
      logger.info(`检查表 ${tableName}...`);
      
      // 检查表中是否已存在deletedAt列
      const columns = await sequelize.query(`PRAGMA table_info(${tableName})`, {
        type: sequelize.QueryTypes.SELECT
      });
      
      const hasDeletedAt = columns.some(col => col.name === 'deletedAt');
      
      if (hasDeletedAt) {
        logger.info(`表 ${tableName} 已存在deletedAt列，跳过`);
      } else {
        logger.info(`正在为表 ${tableName} 添加deletedAt列...`);
        await sequelize.query(`ALTER TABLE ${tableName} ADD COLUMN deletedAt DATETIME`);
        logger.info(`表 ${tableName} 已成功添加deletedAt列`);
      }
    }
    
    logger.info('所有表的deletedAt列修复完成！');
    process.exit(0);
  } catch (error) {
    logger.error('修复数据库列失败:', error.message);
    logger.error(error.stack);
    process.exit(1);
  }
};

// 执行修复
fixDeletedAtColumns();