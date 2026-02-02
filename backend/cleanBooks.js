const { Book } = require('./models');

// 定义需要保留的图书信息
const booksToKeep = [
  {
    title: '从0手写x86计算机操作系统',
    author: '李述铜',
    publisher: '清华大学出版社',
    publishYear: 2024
  },
  {
    title: 'Python编程入门与实践（微视频版）',
    author: '席亮 毕津滔 马俊',
    publisher: '清华大学出版社',
    publishYear: 2024
  },
  {
    title: 'MATLAB从入门到实践（第2版）',
    author: '刘培玉',
    publisher: '清华大学出版社',
    publishYear: 2024
  },
  {
    title: 'Unity开发入门与实践（微课视频版）',
    author: '张尧',
    publisher: '清华大学出版社',
    publishYear: 2024
  },
  {
    title: 'AI+Java编程入门',
    author: '王辰飞',
    publisher: '清华大学出版社',
    publishYear: 2024
  }
];

async function cleanBooks() {
  try {
    console.log('开始清理图书数据...');
    
    // 获取所有图书
    const allBooks = await Book.findAll();
    console.log(`当前共有 ${allBooks.length} 本图书`);
    
    // 遍历所有图书，删除不符合要求的图书
    let deletedCount = 0;
    let keptCount = 0;
    
    for (const book of allBooks) {
      // 检查图书是否在保留列表中
      const shouldKeep = booksToKeep.some(keepBook => 
        keepBook.title === book.title &&
        keepBook.author === book.author &&
        keepBook.publisher === book.publisher &&
        keepBook.publishYear === book.publishYear
      );
      
      if (shouldKeep) {
        keptCount++;
        console.log(`保留图书: ${book.title}`);
      } else {
        await book.destroy();
        deletedCount++;
        console.log(`删除图书: ${book.title}`);
      }
    }
    
    console.log(`清理完成！保留了 ${keptCount} 本图书，删除了 ${deletedCount} 本图书。`);
  } catch (error) {
    console.error('清理图书数据失败:', error);
  } finally {
    process.exit();
  }
}

// 执行清理操作
cleanBooks();
