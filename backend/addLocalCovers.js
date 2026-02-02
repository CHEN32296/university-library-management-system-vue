const { Book } = require('./models');

/**
 * 为所有书籍添加本地封面图片
 * 将书籍封面图片路径更新为本地public/book-covers文件夹中的图片
 */
async function addLocalCovers() {
  try {
    console.log('开始为书籍添加本地封面图片...');
    
    // 获取所有书籍
    const books = await Book.findAll();
    
    if (books.length === 0) {
      console.log('没有找到任何书籍');
      return;
    }
    
    console.log(`找到 ${books.length} 本图书`);
    
    // 本地封面图片列表
    const localCovers = [
      '/book-covers/book1.jpg',
      '/book-covers/book2.jpg',
      '/book-covers/book3.jpg',
      '/book-covers/book4.jpg',
      '/book-covers/book5.jpg',
      '/book-covers/book6.jpg',
      '/book-covers/book7.jpg',
      '/book-covers/book8.jpg'
    ];
    
    // 为每本书分配一个本地封面图片
    let updateCount = 0;
    for (let i = 0; i < books.length; i++) {
      const book = books[i];
      const coverIndex = i % localCovers.length;
      
      // 更新封面图片路径
      await book.update({
        coverImage: localCovers[coverIndex]
      });
      
      updateCount++;
      console.log(`已更新第 ${updateCount} 本图书封面: ${book.title} -> ${localCovers[coverIndex]}`);
    }
    
    console.log(`\n✅ 成功为 ${updateCount} 本图书添加本地封面图片`);
    console.log('封面图片路径已更新为: /book-covers/book[1-8].jpg');
    
  } catch (error) {
    console.error('添加本地封面图片失败:', error);
    process.exit(1);
  }
}

// 执行脚本
addLocalCovers().then(() => {
  process.exit(0);
});
