const { sequelize } = require('../config/database');
const { Book } = require('../models');

async function updateBookCopies() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始修改图书副本数量 ===');
    
    // 1. 查看当前图书数量
    const currentBooks = await Book.findAll({
      attributes: ['id', 'title', 'totalCopies', 'availableCopies'],
      limit: 5 // 只查看前5本
    });
    
    console.log('当前前5本图书的副本数量:');
    currentBooks.forEach(book => {
      console.log(`- ${book.title}: Total: ${book.totalCopies}, Available: ${book.availableCopies}`);
    });
    
    // 2. 批量修改所有图书的副本数量为5
    console.log('\n2. 批量修改所有图书的副本数量...');
    const updateResult = await Book.update(
      { 
        totalCopies: 5, 
        availableCopies: 5 
      },
      { where: {} } // 空条件表示修改所有图书
    );
    
    console.log(`   成功修改了 ${updateResult[0]} 本图书的副本数量`);
    
    // 3. 验证修改结果
    console.log('\n3. 验证修改结果...');
    const updatedBooks = await Book.findAll({
      attributes: ['id', 'title', 'totalCopies', 'availableCopies'],
      limit: 5 // 只查看前5本
    });
    
    console.log('修改后前5本图书的副本数量:');
    updatedBooks.forEach(book => {
      console.log(`- ${book.title}: Total: ${book.totalCopies}, Available: ${book.availableCopies}`);
    });
    
    // 4. 统计修改后的总数
    const finalStats = await Book.findAll({
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalBooks'],
        [sequelize.fn('SUM', sequelize.col('totalCopies')), 'totalCopies'],
        [sequelize.fn('SUM', sequelize.col('availableCopies')), 'totalAvailableCopies']
      ]
    });
    
    const stats = finalStats[0].dataValues;
    console.log('\n=== 修改结果统计 ===');
    console.log(`图书总数: ${stats.totalBooks} 本`);
    console.log(`总馆藏量: ${stats.totalCopies} 本`);
    console.log(`总可借数量: ${stats.totalAvailableCopies} 本`);
    
    await sequelize.close();
    console.log('\n=== 图书副本数量修改完成 ===');
  } catch (error) {
    console.error('修改图书副本数量出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

updateBookCopies();