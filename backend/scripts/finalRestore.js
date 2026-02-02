const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function finalRestore() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始最终恢复图书数据 ===');
    
    // 1. 删除当前所有图书
    console.log('1. 删除当前所有图书...');
    const deleteResult = await Book.destroy({ where: {} });
    console.log(`   删除了 ${deleteResult} 本图书`);
    
    // 2. 验证删除结果
    console.log('2. 验证删除结果...');
    const remainingBooks = await Book.findAll();
    console.log(`   删除后剩余图书数量: ${remainingBooks.length}`);
    
    // 3. 检查数据库中是否真的没有数据
    console.log('3. 检查数据库中是否真的没有数据...');
    const [rawCount] = await sequelize.query('SELECT COUNT(*) as count FROM books;');
    console.log(`   数据库原始记录数: ${rawCount[0].count}`);
    
    // 4. 查找所有分类
    console.log('4. 查找所有分类...');
    const categories = await BookCategory.findAll();
    console.log(`   找到 ${categories.length} 个分类`);
    
    // 5. 创建8本原始图书，使用不同的ISBN前缀
    console.log('5. 创建8本原始图书...');
    
    // 只创建8本图书，每个分类一本，每本5个副本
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
    
    // 6. 检查ISBN是否已存在
    console.log('6. 检查ISBN是否已存在...');
    for (const book of booksToCreate) {
      const existingBook = await Book.findOne({ where: { isbn: book.isbn } });
      if (existingBook) {
        console.log(`   ⚠️ ISBN ${book.isbn} 已存在于数据库中`);
      } else {
        console.log(`   ✅ ISBN ${book.isbn} 不存在，可以使用`);
      }
    }
    
    // 7. 创建设图书
    console.log('\n7. 创建图书...');
    let createdCount = 0;
    
    for (const book of booksToCreate) {
      try {
        // 先检查是否存在
        const existingBook = await Book.findOne({ where: { isbn: book.isbn } });
        if (existingBook) {
          console.log(`   ⚠️ 跳过已存在的图书: ${book.title} (ISBN: ${book.isbn})`);
          continue;
        }
        
        await Book.create(book);
        console.log(`   ✅ 成功创建图书: ${book.title} (ISBN: ${book.isbn})`);
        createdCount++;
      } catch (error) {
        console.log(`   ❌ 创建图书失败: ${book.title} (ISBN: ${book.isbn})`);
        console.log(`      错误: ${error.name}: ${error.message}`);
        if (error.errors) {
          error.errors.forEach(err => {
            console.log(`      - ${err.path}: ${err.message}`);
          });
        }
        // 继续创建其他图书
      }
    }
    
    // 8. 验证最终结果
    console.log('\n8. 验证最终结果...');
    const finalBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category', attributes: ['name'] }]
    });
    
    console.log('\n=== 恢复结果 ===');
    console.log(`总计成功创建: ${createdCount} 本图书`);
    console.log(`最终图书数量: ${finalBooks.length} 本`);
    
    if (finalBooks.length > 0) {
      console.log('\n创建的图书详情:');
      finalBooks.forEach(book => {
        console.log(`- ${book.title} (${book.isbn}) - ${book.category?.name} - ${book.totalCopies} 册`);
      });
    }
    
    await sequelize.close();
    console.log('\n=== 最终恢复完成 ===');
  } catch (error) {
    console.error('最终恢复过程出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

finalRestore();