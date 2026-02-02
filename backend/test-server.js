const express = require('express');
const cors = require('cors');
const compression = require('compression');

const app = express();

// 配置中间件
app.use(cors());
app.use(compression());
app.use(express.json());

// 简单的健康检查路由
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: '服务器运行正常',
    timestamp: new Date().toISOString()
  });
});

// 简单的图书路由
app.get('/api/books', (req, res) => {
  res.json({
    books: [
      {
        id: 1,
        title: '测试图书',
        author: '测试作者',
        availableCopies: 5
      }
    ],
    total: 1
  });
});

// 启动服务器
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
