const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function restoreAllBooks() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始恢复图书数据 ===');
    
    // 删除当前所有图书
    await Book.destroy({ where: {} });
    console.log('已删除当前所有图书');
    
    // 查找所有分类
    const categories = await BookCategory.findAll();
    console.log(`找到 ${categories.length} 个分类`);
    
    // 只恢复原始的8本图书，每个分类一本，每本5个副本
    const originalBooks = [
      {
        title: '从0手写x86计算机操作系统',
        author: '李述铜',
        isbn: '9787302544561',
        publisher: '清华大学出版社',
        publishYear: 2020,
        coverImage: '/book-covers/book1.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '思想政治类').id,
        status: 'available'
      },
      {
        title: 'Python编程入门与实践（微视频版）',
        author: '席亮, 毕津滔, 马俊',
        isbn: '9787302532222',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book2.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '经济管理类').id,
        status: 'available'
      },
      {
        title: 'MATLAB从入门到实践（第2版）',
        author: '梁普选',
        isbn: '9787302537326',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book3.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '文史哲类').id,
        status: 'available'
      },
      {
        title: 'Unity开发入门与实践（微课视频版）',
        author: '张亮',
        isbn: '9787302532239',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book4.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '教育学习类').id,
        status: 'available'
      },
      {
        title: 'AI+Java编程入门',
        author: '王辰飞',
        isbn: '9787302532246',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book5.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '艺术体育类').id,
        status: 'available'
      },
      {
        title: '零基础案例学Java编程实践365例',
        author: '王翠萍',
        isbn: '9787302532253',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book6.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '理工科技类').id,
        status: 'available'
      },
      {
        title: 'JavaScript修炼之路',
        author: '张云鹏, 戚爱武',
        isbn: '9787302532260',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book7.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '工程技术类').id,
        status: 'available'
      },
      {
        title: 'SQL Server运维之道',
        author: '林勇桦',
        isbn: '9787302532277',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book8.jpg',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: categories.find(c => c.name === '医药生活类').id,
        status: 'available'
      }
    ];
    
    // 创建设图书
    try {
      const createdBooks = await Book.bulkCreate(originalBooks);
      console.log(`成功创建 ${createdBooks.length} 本原始图书`);
    } catch (error) {
      console.error('创建图书出错:', error.name);
      console.error('错误信息:', error.message);
      if (error.errors) {
        console.error('详细错误列表:');
        error.errors.forEach((err, index) => {
          console.error(`${index + 1}. ${err.path}: ${err.message}`);
        });
      }
      throw error;
    }
    
    // 验证恢复结果
    const restoredBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category', attributes: ['name'] }]
    });
    console.log('\n=== 恢复后图书详情 ===');
    console.log(`恢复后图书数量: ${restoredBooks.length}`);
    restoredBooks.forEach(book => {
      console.log(`ID: ${book.id}, ISBN: ${book.isbn}, Title: ${book.title}, Category: ${book.category?.name}, Total Copies: ${book.totalCopies}`);
    });
    
    await sequelize.close();
    console.log('\n=== 图书数据恢复完成 ===');
  } catch (error) {
    console.error('恢复图书数据出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

restoreAllBooks();
