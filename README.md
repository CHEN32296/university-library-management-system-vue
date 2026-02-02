
## 技术栈

- **前端**: HTML5、CSS3、JavaScript、Vue.j# 大学图书馆管理系统

## 项目概述

大学图书馆管理系统是一个基于前后端分离架构的现代化图书馆管理平台，支持学生、教师和管理员三种角色，提供图书管理、借阅管理、读者服务等核心功能。
s 3、Vue Router
- **后端**: Node.js、Express、Sequelize ORM
- **数据库**: SQLite（开发环境）、MySQL（生产环境可选）
- **其他**: JWT认证、ECharts可视化、二维码支持

## 项目结构

```
├── frontend/           # 前端项目
│   ├── public/         # 静态资源
│   ├── src/            # 源代码
│   │   ├── assets/     # 资源文件
│   │   ├── components/ # 组件
│   │   ├── views/      # 页面
│   │   ├── router/     # 路由
│   │   ├── store/      # 状态管理
│   │   ├── utils/      # 工具函数
│   │   ├── api/        # API请求
│   │   ├── App.vue     # 根组件
│   │   ├── main.js     # 入口文件
│   │   └── style.css   # 全局样式
│   ├── index.html      # HTML模板
│   ├── vite.config.js  # Vite配置
│   └── package.json    # 前端依赖
├── backend/            # 后端项目
│   ├── config/         # 配置文件
│   ├── controllers/    # 控制器
│   ├── middleware/     # 中间件
│   ├── models/         # 数据模型
│   ├── routes/         # 路由
│   ├── utils/          # 工具函数
│   ├── uploads/        # 上传文件
│   ├── app.js          # 后端入口
│   ├── library.db      # SQLite数据库
│   └── package.json    # 后端依赖
└── README.md           # 项目说明
```

## 功能模块

### 1. 用户管理模块
- 用户注册/登录（学生/教师/管理员）
- 个人信息管理
- 基于角色的访问控制(RBAC)

### 2. 图书管理模块
- 图书检索（关键字搜索、多条件筛选）
- 图书信息管理（添加、编辑、删除、分类）
- 图书详情展示

### 3. 借阅管理模块
- 借书功能（扫码/手动输入）
- 还书功能（自动计算逾期费用）
- 续借功能（限1次）
- 借阅记录查询

### 4. 读者服务模块
- 个人中心（当前借阅、逾期提醒）
- 图书预约
- 图书推荐
- 意见反馈

### 5. 管理员后台模块
- 数据统计（借阅量、热门图书、读者活跃度）
- 系统管理（用户管理、规则设置）
- 公告管理

### 6. 系统特色功能
- 响应式设计
- 可视化数据看板
- 二维码支持
- 黑暗模式
- 离线缓存

## 快速开始

### 后端启动

1. 进入后端目录
```bash
cd backend
```

2. 安装依赖
```bash
npm install
```

3. 启动开发服务器
```bash
npm run dev
```

后端服务将运行在 `http://localhost:3001`

### 前端启动

1. 进入前端目录
```bash
cd frontend
```

2. 安装依赖
```bash
npm install
```

3. 启动开发服务器
```bash
npm run dev
```

前端服务将运行在 `http://localhost:3000`

## API接口

### 公共接口
- `GET /api/health` - 健康检查

### 用户管理
- `POST /api/users/register` - 用户注册
- `POST /api/users/login` - 用户登录
- `GET /api/users/profile` - 获取个人信息
- `PUT /api/users/profile` - 更新个人信息
- `PUT /api/users/change-password` - 修改密码

### 图书管理
- `GET /api/books/search` - 图书搜索
- `GET /api/books/popular` - 热门图书
- `GET /api/books/:id` - 图书详情
- `GET /api/books/categories` - 图书分类

### 借阅管理
- `POST /api/borrow/borrow` - 借书
- `POST /api/borrow/return` - 还书
- `POST /api/borrow/renew/:borrowRecordId` - 续借
- `GET /api/borrow/history` - 借阅历史
- `GET /api/borrow/current` - 当前借阅
- `POST /api/borrow/reserve` - 预约图书
- `GET /api/borrow/reservations` - 预约记录

### 管理员接口
- `GET /api/admin/dashboard` - 仪表盘数据
- `GET /api/admin/statistics/borrow` - 借阅统计
- `GET /api/admin/users` - 用户管理
- `GET /api/admin/categories` - 分类管理
- `GET /api/admin/borrow-records` - 借阅记录管理

## 环境变量

后端环境变量配置（.env文件）：

```
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=password
DB_NAME=library

# JWT配置
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d

# 服务器配置
PORT=3001
NODE_ENV=development

# 上传配置
UPLOAD_PATH=./uploads

# 逾期费率（每天）
OVERDUE_RATE=0.5

# 借阅规则
MAX_BORROW_DAYS=30
MAX_BORROW_COUNT=5
MAX_RENEW_TIMES=1
```

## 开发说明

1. 本项目使用前后端分离架构，前端通过API与后端通信
2. 开发环境使用SQLite数据库，无需额外安装数据库服务
3. 生产环境建议使用MySQL数据库
4. 所有API接口均需要JWT认证（除登录、注册、健康检查外）
5. 基于角色的访问控制，不同角色拥有不同的权限

## 测试账号

- **管理员**: admin/admin123
- **教师**: teacher/teacher123
- **学生**: student/student123

## 构建与部署

### 前端构建

```bash
cd frontend
npm run build
```

构建产物将生成在 `dist/` 目录

### 后端构建

```bash
cd backend
npm install --production
```

## 许可证

MIT

## 作者

大学图书馆管理系统开发团队
