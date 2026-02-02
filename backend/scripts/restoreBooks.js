const { sequelize } = require('../config/database');
const { Book } = require('../models');

async function restoreBooks() {
  try {
    await sequelize.sync();
    
    console.log('=== 开始恢复图书数据 ===');
    
    // 删除当前所有图书
    await Book.destroy({ where: {} });
    console.log('已删除当前所有图书');
    
    // 创建16本图书，恢复到之前的状态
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
        categoryId: 'e8b809c0-ce1a-4ad0-a53b-431c26bcaa93', // 思想政治类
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
        categoryId: 'a1ac3350-ea3f-4010-bcfe-92569369939b', // 经济管理类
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
        categoryId: 'ce732226-30f6-49db-ba0c-cd8c96e61412', // 文史哲类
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
        categoryId: '9fc03593-0539-4dff-b3f8-a950152bed28', // 教育学习类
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
        categoryId: '8b5f2843-a5e8-468a-b4a2-1004665cb3ac', // 艺术体育类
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
        categoryId: '626cf5d4-7627-48a0-bf93-54faf3b4e6a1', // 理工科技类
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
        categoryId: '7139589a-1a44-47e7-96d6-7bb3685e8ced', // 工程技术类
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
        categoryId: '9a026314-e321-4a95-81af-dae348b02f38', // 医药生活类
        status: 'available'
      },
      {
        title: 'JavaScript高级程序设计',
        author: 'Nicholas C. Zakas',
        isbn: '9787115546081',
        publisher: '人民邮电出版社',
        publishYear: 2020,
        coverImage: 'https://via.placeholder.com/128x192?text=JavaScript高级程序设计',
        totalCopies: 5,
        availableCopies: 5,
        categoryId: 'e8b809c0-ce1a-4ad0-a53b-431c26bcaa93', // 思想政治类
        status: 'available'
      },
      {
        title: 'Python编程：从入门到实践',
        author: 'Eric Matthes',
        isbn: '9787115428028',
        publisher: '人民邮电出版社',
        publishYear: 2016,
        coverImage: 'https://via.placeholder.com/128x192?text=Python编程',
        totalCopies: 4,
        availableCopies: 4,
        categoryId: 'a1ac3350-ea3f-4010-bcfe-92569369939b', // 经济管理类
        status: 'available'
      },
      {
        title: '算法导论',
        author: 'Thomas H. Cormen',
        isbn: '9787111407010',
        publisher: '机械工业出版社',
        publishYear: 2013,
        coverImage: 'https://via.placeholder.com/128x192?text=算法导论',
        totalCopies: 3,
        availableCopies: 3,
        categoryId: 'ce732226-30f6-49db-ba0c-cd8c96e61412', // 文史哲类
        status: 'available'
      },
      {
        title: '设计模式：可复用面向对象软件的基础',
        author: 'Erich Gamma',
        isbn: '9787111421900',
        publisher: '机械工业出版社',
        publishYear: 2013,
        coverImage: 'https://via.placeholder.com/128x192?text=设计模式',
        totalCopies: 2,
        availableCopies: 2,
        categoryId: '9fc03593-0539-4dff-b3f8-a950152bed28', // 教育学习类
        status: 'available'
      },
      {
        title: '深入理解计算机系统',
        author: 'Randal E. Bryant',
        isbn: '9787111544937',
        publisher: '机械工业出版社',
        publishYear: 2016,
        coverImage: 'https://via.placeholder.com/128x192?text=深入理解计算机系统',
        totalCopies: 3,
        availableCopies: 3,
        categoryId: '8b5f2843-a5e8-468a-b4a2-1004665cb3ac', // 艺术体育类
        status: 'available'
      },
      {
        title: '流畅的Python',
        author: 'Luciano Ramalho',
        isbn: '9787115460242',
        publisher: '人民邮电出版社',
        publishYear: 2017,
        coverImage: 'https://via.placeholder.com/128x192?text=流畅的Python',
        totalCopies: 4,
        availableCopies: 4,
        categoryId: '626cf5d4-7627-48a0-bf93-54faf3b4e6a1', // 理工科技类
        status: 'available'
      },
      {
        title: 'React设计模式与最佳实践',
        author: 'Michele Bertoli',
        isbn: '9787115461416',
        publisher: '人民邮电出版社',
        publishYear: 2019,
        coverImage: 'https://via.placeholder.com/128x192?text=React设计模式',
        totalCopies: 3,
        availableCopies: 3,
        categoryId: '7139589a-1a44-47e7-96d6-7bb3685e8ced', // 工程技术类
        status: 'available'
      },
      {
        title: 'Vue.js设计与实现',
        author: '霍春阳',
        isbn: '9787115596100',
        publisher: '人民邮电出版社',
        publishYear: 2022,
        coverImage: 'https://via.placeholder.com/128x192?text=Vue.js设计与实现',
        totalCopies: 3,
        availableCopies: 3,
        categoryId: '9a026314-e321-4a95-81af-dae348b02f38', // 医药生活类
        status: 'available'
      }
    ];
    
    // 创建图书
    await Book.bulkCreate(booksToCreate);
    console.log('已创建16本图书，恢复到之前的状态');
    
    // 验证恢复结果
    const restoredBooks = await Book.findAll();
    console.log('恢复后图书数量:', restoredBooks.length);
    
    await sequelize.close();
    console.log('=== 图书数据恢复完成 ===');
  } catch (error) {
    console.error('恢复图书数据出错:', error.message);
    console.error('错误堆栈:', error.stack);
    await sequelize.close();
  }
}

restoreBooks();
