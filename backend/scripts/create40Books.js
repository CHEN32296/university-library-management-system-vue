const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function create40Books() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始创建40本图书 ===');
    
    // 1. 删除当前所有图书
    console.log('1. 删除当前所有图书...');
    await Book.destroy({ where: {} });
    console.log('   已删除当前所有图书');
    
    // 2. 查找所有分类
    console.log('2. 查找所有分类...');
    const categories = await BookCategory.findAll();
    console.log(`   找到 ${categories.length} 个分类`);
    
    // 3. 定义8种图书的基本信息
    const bookTemplates = [
      {
        title: '从0手写x86计算机操作系统',
        author: '李述铜',
        baseIsbn: '9787302544561',
        publisher: '清华大学出版社',
        publishYear: 2020,
        coverImage: '/book-covers/book1.jpg',
        categoryId: categories.find(c => c.name === '思想政治类').id,
        status: 'available'
      },
      {
        title: 'Python编程入门与实践（微视频版）',
        author: '席亮, 毕津滔, 马俊',
        baseIsbn: '9787302532222',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book2.jpg',
        categoryId: categories.find(c => c.name === '经济管理类').id,
        status: 'available'
      },
      {
        title: 'MATLAB从入门到实践（第2版）',
        author: '梁普选',
        baseIsbn: '9787302537326',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book3.jpg',
        categoryId: categories.find(c => c.name === '文史哲类').id,
        status: 'available'
      },
      {
        title: 'Unity开发入门与实践（微课视频版）',
        author: '张亮',
        baseIsbn: '9787302532239',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book4.jpg',
        categoryId: categories.find(c => c.name === '教育学习类').id,
        status: 'available'
      },
      {
        title: 'AI+Java编程入门',
        author: '王辰飞',
        baseIsbn: '9787302532246',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book5.jpg',
        categoryId: categories.find(c => c.name === '艺术体育类').id,
        status: 'available'
      },
      {
        title: '零基础案例学Java编程实践365例',
        author: '王翠萍',
        baseIsbn: '9787302532253',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book6.jpg',
        categoryId: categories.find(c => c.name === '理工科技类').id,
        status: 'available'
      },
      {
        title: 'JavaScript修炼之路',
        author: '张云鹏, 戚爱武',
        baseIsbn: '9787302532260',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book7.jpg',
        categoryId: categories.find(c => c.name === '工程技术类').id,
        status: 'available'
      },
      {
        title: 'SQL Server运维之道',
        author: '林勇桦',
        baseIsbn: '9787302532277',
        publisher: '清华大学出版社',
        publishYear: 2019,
        coverImage: '/book-covers/book8.jpg',
        categoryId: categories.find(c => c.name === '医药生活类').id,
        status: 'available'
      }
    ];
    
    // 4. 创建40本图书（每种5本）
    console.log('3. 创建40本图书...');
    const booksToCreate = [];
    
    for (const template of bookTemplates) {
      for (let i = 1; i <= 5; i++) {
        booksToCreate.push({
          title: template.title,
          author: template.author,
          isbn: `${template.baseIsbn}-${i}`, // 为每本图书生成唯一ISBN
          publisher: template.publisher,
          publishYear: template.publishYear,
          coverImage: template.coverImage,
          totalCopies: 1,
          availableCopies: 1,
          categoryId: template.categoryId,
          status: template.status,
          language: '中文'
        });
      }
    }
    
    // 5. 批量创建图书
    console.log(`   准备创建 ${booksToCreate.length} 本图书...`);
    const createdBooks = await Book.bulkCreate(booksToCreate);
    console.log(`   成功创建 ${createdBooks.length} 本图书`);
    
    // 6. 验证结果
    console.log('4. 验证创建结果...');
    const finalBooks = await Book.findAll({
      attributes: ['id', 'isbn', 'title', 'categoryId', 'totalCopies', 'availableCopies'],
      include: [{ model: BookCategory, as: 'category', attributes: ['name'] }]
    });
    
    console.log('\n=== 创建结果 ===');
    console.log(`最终图书数量: ${finalBooks.length} 本`);
    
    // 按分类统计
    console.log('\n按分类统计:');
    const categoryStats = {};
    finalBooks.forEach(book => {
      const categoryName = book.category?.name || '未分类';
      if (!categoryStats[categoryName]) {
        categoryStats[categoryName] = 0;
      }
      categoryStats[categoryName]++;
    });
    
    for (const [category, count] of Object.entries(categoryStats)) {
      console.log(`- ${category}: ${count} 本`);
    }
    
    // 按图书类型统计
    console.log('\n按图书类型统计:');
    const bookTypeStats = {};
    finalBooks.forEach(book => {
      if (!bookTypeStats[book.title]) {
        bookTypeStats[book.title] = 0;
      }
      bookTypeStats[book.title]++;
    });
    
    for (const [title, count] of Object.entries(bookTypeStats)) {
      console.log(`- ${title}: ${count} 本`);
    }
    
    await sequelize.close();
    console.log('\n=== 创建40本图书完成 ===');
  } catch (error) {
    console.error('创建40本图书出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

create40Books();