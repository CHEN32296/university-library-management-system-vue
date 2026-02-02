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
    
    console.log('API响应:', {
      status: response.status,
      data: response.data
    });
    
    return response.data;
  } catch (error) {
    console.error('API测试失败:', {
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
    console.log('测试完成');
    process.exit(0);
  })
  .catch((error) => {
    console.error('测试异常:', error);
    process.exit(1);
  });
