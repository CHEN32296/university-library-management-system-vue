const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function create8Books() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始创建8种图书 ===');
    
    // 1. 删除当前所有图书
    console.log('1. 删除当前所有图书...');
    await Book.destroy({ where: {} });
    console.log('   已删除当前所有图书');
    
    // 2. 查找所有分类
    console.log('2. 查找所有分类...');
    const categories = await BookCategory.findAll();
    console.log(`   找到 ${categories.length} 个分类`);
    
    // 3. 创建8种图书，每种5本（显示为一条记录）
    console.log('3. 创建8种图书...');
    const booksToCreate = [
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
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
        status: 'available',
        language: '中文'
      }
    ];
    
    // 4. 批量创建图书
    console.log(`   准备创建 ${booksToCreate.length} 种图书...`);
    const createdBooks = await Book.bulkCreate(booksToCreate);
    console.log(`   成功创建 ${createdBooks.length} 种图书`);
    
    // 5. 验证结果
    console.log('4. 验证创建结果...');
    const finalBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category', attributes: ['name'] }],
      attributes: ['id', 'isbn', 'title', 'author', 'totalCopies', 'availableCopies', 'categoryId']
    });
    
    console.log('\n=== 创建结果 ===');
    console.log(`最终图书数量: ${finalBooks.length} 种`);
    
    console.log('\n图书详情:');
    finalBooks.forEach(book => {
      console.log(`- ${book.title} (${book.author}) - ISBN: ${book.isbn} - 分类: ${book.category?.name} - 总馆藏: ${book.totalCopies} 本 - 可借: ${book.availableCopies} 本`);
    });
    
    // 6. 统计总数
    const stats = await Book.findAll({
      attributes: [
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalBookTypes'],
        [sequelize.fn('SUM', sequelize.col('totalCopies')), 'totalCopies'],
        [sequelize.fn('SUM', sequelize.col('availableCopies')), 'totalAvailableCopies']
      ]
    });
    
    const totalStats = stats[0].dataValues;
    console.log('\n=== 统计信息 ===');
    console.log(`图书种类数: ${totalStats.totalBookTypes} 种`);
    console.log(`总馆藏量: ${totalStats.totalCopies} 本`);
    console.log(`总可借数量: ${totalStats.totalAvailableCopies} 本`);
    
    await sequelize.close();
    console.log('\n=== 创建8种图书完成 ===');
  } catch (error) {
    console.error('创建8种图书出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

create8Books();