const { Book } = require('./models');

async function checkBooks() {
  try {
    console.log('检查当前图书数据...');
    
    // 获取所有图书
    const allBooks = await Book.findAll();
    console.log(`当前共有 ${allBooks.length} 本图书`);
    
    // 打印每本图书的详细信息
    for (const book of allBooks) {
      console.log('\n图书详情:');
      console.log(`ID: ${book.id}`);
      console.log(`书名: ${book.title}`);
      console.log(`作者: ${book.author}`);
      console.log(`出版社: ${book.publisher}`);
      console.log(`出版年份: ${book.publishYear}`);
      console.log(`ISBN: ${book.isbn}`);
      console.log(`封面图片: ${book.coverImage}`);
      console.log(`总馆藏: ${book.totalCopies}`);
      console.log(`可借数量: ${book.availableCopies}`);
    }
    
  } catch (error) {
    console.error('检查图书数据失败:', error);
  } finally {
    process.exit();
  }
}

// 执行检查操作
checkBooks();
