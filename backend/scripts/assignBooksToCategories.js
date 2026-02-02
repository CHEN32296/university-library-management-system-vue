// 导入数据库配置和模型
const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

// 将8本书随机分配到8个分类中
const assignBooksToCategories = async () => {
  try {
    console.log('开始将图书分配到分类...');
    
    // 测试数据库连接
    await sequelize.authenticate();
    
    // 获取所有分类
    const categories = await BookCategory.findAll({
      attributes: ['id']
    });
    
    console.log(`找到 ${categories.length} 个分类`);
    
    // 如果分类不足8个，获取所有分类
    const categoriesToUse = categories.length < 8 ? categories : categories.sort(() => 0.5 - Math.random()).slice(0, 8);
    
    // 获取所有图书
    const books = await Book.findAll();
    
    console.log(`找到 ${books.length} 本书`);
    
    // 只处理前8本书
    const booksToUpdate = books.slice(0, 8);
    
    // 为每本书分配一个随机分类
    for (let i = 0; i < booksToUpdate.length; i++) {
      const book = booksToUpdate[i];
      // 循环使用分类，确保每本书都有分类
      const category = categoriesToUse[i % categoriesToUse.length];
      
      await book.update({
        categoryId: category.id
      });
      
      console.log(`图书 ${book.title} 已分配到分类 ${category.id}`);
    }
    
    console.log('图书分类分配完成');
  } catch (error) {
    console.error('分配图书分类时出错:', error);
  } finally {
    process.exit();
  }
};

assignBooksToCategories();