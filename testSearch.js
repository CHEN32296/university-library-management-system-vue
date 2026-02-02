const axios = require('axios');

async function testBookSearch() {
  try {
    console.log('测试图书搜索API...');
    const response = await axios.get('http://localhost:3002/api/books/search', {
      params: {
        keyword: 'JavaScript',
        page: 1,
        limit: 10
      }
    });
    
    console.log('\nAPI响应:', {
      status: response.status,
      statusText: response.statusText,
      data: response.data
    });
    
    if (response.data && response.data.books) {
      console.log(`\n搜索结果: ${response.data.books.length} 条书籍`);
      response.data.books.forEach((book, index) => {
        console.log(`${index + 1}. ${book.title} by ${book.author} (ISBN: ${book.isbn})`);
      });
    } else {
      console.log('\n没有找到书籍数据');
    }
    
    return response.data;
  } catch (error) {
    console.error('\nAPI测试失败:', {
      error: error.message,
      response: error.response ? {
        status: error.response.status,
        data: error.response.data
      } : null
    });
    return null;
  }
}

// 执行测试
testBookSearch()
  .then(() => {
    console.log('\n测试完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n测试异常:', error);
    process.exit(1);
  });
