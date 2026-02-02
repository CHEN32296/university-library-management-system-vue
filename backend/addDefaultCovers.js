const { Book } = require('./models');
const { sequelize } = require('./config/database');

async function addDefaultCovers() {
  try {
    // 同步数据库模型
    await sequelize.sync();
    
    // 获取所有图书
    const books = await Book.findAll();
    
    // 为没有封面的图书添加默认封面
    for (let book of books) {
      if (!book.coverImage) {
        book.coverImage = `https://via.placeholder.com/80x120?text=${encodeURIComponent(book.title)}`;
        await book.save();
      }
    }
    
    console.log('已为所有图书添加默认封面图片');
  } catch (error) {
    console.error('添加默认封面失败:', error.message);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行函数
addDefaultCovers();