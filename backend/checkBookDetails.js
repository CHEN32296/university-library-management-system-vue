const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// 创建数据库连接
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'library.db'),
  logging: false
});

// 检查图书详情
async function checkBookDetails() {
  try {
    // 连接到数据库
    await sequelize.authenticate();
    console.log('数据库连接成功！');

    // 使用原始查询获取所有图书数据，避免模型定义问题
    const allBooks = await sequelize.query('SELECT * FROM books;', { type: sequelize.QueryTypes.SELECT });
    
    console.log('\n所有图书详情：');
    allBooks.forEach((book, index) => {
      console.log(`\n图书 ${index + 1}:`);
      console.log(`  ID: ${book.id}`);
      console.log(`  标题: ${book.title}`);
      console.log(`  作者: ${book.author}`);
      console.log(`  ISBN: ${book.isbn}`);
      console.log(`  出版社: ${book.publisher}`);
      console.log(`  出版年份: ${book.publishYear}`);
      console.log(`  封面图片: ${book.coverImage}`);
      console.log(`  分类ID: ${book.categoryId}`);
      console.log(`  总副本: ${book.totalCopies}`);
      console.log(`  可用副本: ${book.availableCopies}`);
      console.log(`  位置: ${book.location}`);
      console.log(`  语言: ${book.language}`);
      console.log(`  页数: ${book.pages}`);
      console.log(`  价格: ${book.price}`);
      console.log(`  状态: ${book.status}`);
    });

  } catch (error) {
    console.error('检查图书详情失败:', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行检查
checkBookDetails();
