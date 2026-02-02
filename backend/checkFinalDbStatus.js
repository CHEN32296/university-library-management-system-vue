const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 检查最终的数据库状态
async function checkFinalDbStatus() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 获取数据库统计信息
    const [totalBooks] = await sequelize.query('SELECT COUNT(*) as count FROM books;', { type: sequelize.QueryTypes.SELECT });
    const [totalBorrows] = await sequelize.query('SELECT COUNT(*) as count FROM borrowRecords;', { type: sequelize.QueryTypes.SELECT });
    const [totalUsers] = await sequelize.query('SELECT COUNT(*) as count FROM users;', { type: sequelize.QueryTypes.SELECT });
    const [totalCategories] = await sequelize.query('SELECT COUNT(*) as count FROM bookCategories;', { type: sequelize.QueryTypes.SELECT });

    console.log('\n最终数据库统计信息：');
    console.log(`- 图书总数：${totalBooks.count}`);
    console.log(`- 借阅记录总数：${totalBorrows.count}`);
    console.log(`- 用户总数：${totalUsers.count}`);
    console.log(`- 图书分类总数：${totalCategories.count}`);

    // 获取借阅记录状态分布
    const borrowStatus = await sequelize.query(
      'SELECT status, COUNT(*) as count FROM borrowRecords GROUP BY status;', 
      { type: sequelize.QueryTypes.SELECT }
    );
    
    console.log('\n借阅记录状态分布：');
    borrowStatus.forEach(status => {
      console.log(`  - ${status.status}：${status.count} 条`);
    });

    // 获取热门图书（借阅次数最多的5本）
    const popularBooks = await sequelize.query(
      `SELECT b.title, COUNT(br.bookId) as borrowCount 
       FROM borrowRecords br 
       JOIN books b ON br.bookId = b.id 
       GROUP BY br.bookId 
       ORDER BY borrowCount DESC 
       LIMIT 5;`, 
      { type: sequelize.QueryTypes.SELECT }
    );
    
    console.log('\n热门图书（借阅次数最多的5本）：');
    popularBooks.forEach((book, index) => {
      console.log(`  ${index + 1}. ${book.title}：${book.borrowCount} 次借阅`);
    });

    // 获取今日借阅记录
    const today = new Date().toISOString().split('T')[0];
    const [todayBorrows] = await sequelize.query(
      `SELECT COUNT(*) as count FROM borrowRecords WHERE DATE(borrowDate) = '${today}';`, 
      { type: sequelize.QueryTypes.SELECT }
    );
    
    console.log(`\n今日借阅记录：${todayBorrows.count} 条`);

  } catch (error) {
    console.error('检查最终数据库状态失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行检查
checkFinalDbStatus();
