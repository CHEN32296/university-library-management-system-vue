const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function checkBooks() {
  try {
    await sequelize.sync();
    
    console.log('=== 检查当前图书数据 ===');
    const books = await Book.findAll({
      attributes: ['id', 'isbn', 'title', 'categoryId', 'totalCopies', 'availableCopies'],
      order: [['id', 'ASC']]
    });
    
    console.log(`当前共有 ${books.length} 本图书：`);
    books.forEach(book => {
      console.log(`ID: ${book.id}, ISBN: ${book.isbn}, Title: ${book.title}, Category: ${book.categoryId}, Total Copies: ${book.totalCopies}, Available Copies: ${book.availableCopies}`);
    });
    
    console.log('\n=== 检查当前分类数据 ===');
    const categories = await BookCategory.findAll({
      attributes: ['id', 'name'],
      order: [['id', 'ASC']]
    });
    
    console.log(`当前共有 ${categories.length} 个分类：`);
    categories.forEach(category => {
      console.log(`ID: ${category.id}, Name: ${category.name}`);
    });
    
    await sequelize.close();
  } catch (error) {
    console.error('检查数据出错：', error.message);
    console.error('错误堆栈：', error.stack);
    await sequelize.close();
  }
}

checkBooks();