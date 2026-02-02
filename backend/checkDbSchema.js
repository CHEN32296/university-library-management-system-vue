const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 检查数据库结构
async function checkDbSchema() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 获取数据库表结构
    const tables = await sequelize.query("SELECT name FROM sqlite_master WHERE type='table';", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\n数据库表列表：');
    tables.forEach(table => console.log(`  - ${table.name}`));

    // 获取Books表的列结构
    const bookColumns = await sequelize.query("PRAGMA table_info(Books);", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\nBooks表列结构：');
    bookColumns.forEach(column => {
      console.log(`  - ${column.name} (${column.type}, ${column.pk ? '主键' : ''})`);
    });

    // 获取BorrowRecords表的列结构
    const borrowColumns = await sequelize.query("PRAGMA table_info(BorrowRecords);", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\nBorrowRecords表列结构：');
    borrowColumns.forEach(column => {
      console.log(`  - ${column.name} (${column.type}, ${column.pk ? '主键' : ''})`);
    });

    // 获取Users表的列结构
    const userColumns = await sequelize.query("PRAGMA table_info(Users);", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\nUsers表列结构：');
    userColumns.forEach(column => {
      console.log(`  - ${column.name} (${column.type}, ${column.pk ? '主键' : ''})`);
    });

    // 获取BookCategories表的列结构
    const categoryColumns = await sequelize.query("PRAGMA table_info(BookCategories);", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\nBookCategories表列结构：');
    categoryColumns.forEach(column => {
      console.log(`  - ${column.name} (${column.type}, ${column.pk ? '主键' : ''})`);
    });
    
    // 获取Seats表的列结构
    const seatColumns = await sequelize.query("PRAGMA table_info(seats);", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\nSeats表列结构：');
    seatColumns.forEach(column => {
      console.log(`  - ${column.name} (${column.type}, ${column.pk ? '主键' : ''})`);
    });
    
    // 获取Seats表的索引信息
    const seatIndexes = await sequelize.query("PRAGMA index_list(seats);", { type: sequelize.QueryTypes.SELECT });
    
    console.log('\nSeats表索引信息：');
    for (const index of seatIndexes) {
      console.log(`  - ${index.name} (${index.unique ? '唯一' : '普通'}, ${index.origin})`);
      // 获取索引的具体信息
      const indexInfo = await sequelize.query(`PRAGMA index_info(${index.name});`, { type: sequelize.QueryTypes.SELECT });
      for (const col of indexInfo) {
        console.log(`    - 列: ${col.name}`);
      }
    }

  } catch (error) {
    console.error('检查数据库结构失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行检查
checkDbSchema();
