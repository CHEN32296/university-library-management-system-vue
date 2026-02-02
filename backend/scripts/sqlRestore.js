const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function sqlRestore() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始SQL恢复图书数据 ===');
    
    // 1. 使用原始SQL直接清空books表并重置ID
    console.log('1. 使用SQL直接清空books表...');
    await sequelize.query('DELETE FROM books;', { type: sequelize.QueryTypes.DELETE });
    await sequelize.query('DELETE FROM sqlite_sequence WHERE name = \'books\';', { type: sequelize.QueryTypes.DELETE });
    console.log('   ✅ 成功清空books表');
    
    // 2. 验证清空结果
    console.log('2. 验证清空结果...');
    const [countResult] = await sequelize.query('SELECT COUNT(*) as count FROM books;', { type: sequelize.QueryTypes.SELECT });
    console.log(`   表中剩余记录: ${countResult.count}`);
    
    // 3. 查找所有分类
    console.log('3. 查找所有分类...');
    const categories = await BookCategory.findAll();
    console.log(`   找到 ${categories.length} 个分类`);
    
    // 4. 准备原始图书数据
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
    
    // 5. 逐个创建图书
    console.log('4. 逐个创建图书...');
    let createdCount = 0;
    
    for (let i = 0; i < originalBooks.length; i++) {
      const book = originalBooks[i];
      try {
        // 使用原始SQL插入数据
        const [result] = await sequelize.query(
          `INSERT INTO books (
            title, author, isbn, publisher, publishYear, coverImage, 
            totalCopies, availableCopies, categoryId, status, language,
            createdAt, updatedAt
          ) VALUES (
            :title, :author, :isbn, :publisher, :publishYear, :coverImage, 
            :totalCopies, :availableCopies, :categoryId, :status, :language,
            NOW(), NOW()
          )`,
          {
            replacements: {
              ...book,
              language: book.language || '中文'
            },
            type: sequelize.QueryTypes.INSERT
          }
        );
        
        console.log(`   ✅ 成功创建图书 ${i+1}/${originalBooks.length}: ${book.title} (ISBN: ${book.isbn})`);
        createdCount++;
      } catch (error) {
        console.log(`   ❌ 创建图书 ${i+1}/${originalBooks.length} 失败: ${book.title} (ISBN: ${book.isbn})`);
        console.log(`      错误: ${error.name}: ${error.message}`);
        break;
      }
    }
    
    // 6. 验证最终结果
    console.log('\n5. 验证最终结果...');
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
    console.log('\n=== SQL恢复完成 ===');
  } catch (error) {
    console.error('SQL恢复过程出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

sqlRestore();