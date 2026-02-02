const { sequelize } = require('../config/database');
const { Book, BookCategory } = require('../models');

async function robustRestore() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始健壮恢复8种图书 ===');
    
    // 1. 使用原始SQL彻底清空books表
    console.log('1. 使用原始SQL清空books表...');
    await sequelize.query('DELETE FROM books;', { type: sequelize.QueryTypes.DELETE });
    console.log('   ✅ 已使用SQL清空books表');
    
    // 2. 验证删除结果
    console.log('2. 验证删除结果...');
    const [rawCount] = await sequelize.query('SELECT COUNT(*) as count FROM books;');
    const countAfterDelete = rawCount[0].count;
    console.log(`   SQL查询显示表中剩余记录: ${countAfterDelete}`);
    
    // 使用Sequelize查询验证
    const sequelizeCount = await Book.count();
    console.log(`   Sequelize查询显示表中剩余记录: ${sequelizeCount}`);
    
    if (countAfterDelete !== 0 || sequelizeCount !== 0) {
      console.error('❌ 删除不彻底，尝试强制重置');
      // 尝试重新删除
      await Book.destroy({ where: {}, force: true });
      const finalCount = await Book.count();
      console.log(`   强制删除后记录数: ${finalCount}`);
      if (finalCount !== 0) {
        throw new Error('无法彻底清空books表');
      }
    }
    
    // 3. 查找所有分类
    console.log('3. 查找所有分类...');
    const categories = await BookCategory.findAll();
    console.log(`   找到 ${categories.length} 个分类`);
    
    // 4. 准备8种图书数据
    const bookTemplates = [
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
    
    // 3. 逐个创建图书
    console.log('3. 逐个创建8种图书...');
    let createdCount = 0;
    
    for (let i = 0; i < bookTemplates.length; i++) {
      const book = bookTemplates[i];
      console.log(`   正在创建图书 ${i+1}/8: ${book.title}...`);
      
      try {
        // 先检查ISBN是否已存在
        const existing = await Book.findOne({ where: { isbn: book.isbn } });
        if (existing) {
          console.log(`   ⚠️ ISBN ${book.isbn} 已存在，跳过`);
          continue;
        }
        
        // 创建图书
        await Book.create(book);
        console.log(`   ✅ 成功创建图书 ${i+1}/8: ${book.title}`);
        createdCount++;
      } catch (error) {
        console.log(`   ❌ 创建图书 ${i+1}/8 失败: ${book.title}`);
        console.log(`      错误: ${error.name}: ${error.message}`);
        if (error.errors) {
          error.errors.forEach(err => {
            console.log(`      - ${err.path}: ${err.message}`);
          });
        }
        // 继续创建下一本
      }
    }
    
    // 4. 最终验证
    console.log('\n4. 最终验证结果...');
    const finalBooks = await Book.findAll({
      include: [{ model: BookCategory, as: 'category', attributes: ['name'] }]
    });
    
    console.log('\n=== 最终恢复结果 ===');
    console.log(`成功创建 ${createdCount} 种图书`);
    console.log(`最终图书数量: ${finalBooks.length} 种`);
    
    if (finalBooks.length > 0) {
      console.log('\n图书详情:');
      finalBooks.forEach(book => {
        console.log(`- ${book.title} (${book.author}) - ISBN: ${book.isbn} - 分类: ${book.category?.name} - 总馆藏: ${book.totalCopies} 本 - 可借: ${book.availableCopies} 本`);
      });
    }
    
    await sequelize.close();
    console.log('\n=== 健壮恢复完成 ===');
  } catch (error) {
    console.error('健壮恢复过程出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

robustRestore();