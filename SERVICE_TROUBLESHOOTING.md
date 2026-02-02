# 服务不可用故障排除指南

## 一、问题分析

服务不可用通常是由以下原因导致的：

1. **服务未启动** - 后端或前端服务没有正常启动
2. **端口被占用** - 服务端口被其他程序占用
3. **依赖未安装** - 项目依赖没有正确安装
4. **配置错误** - 环境变量或配置文件设置错误
5. **权限问题** - 程序没有足够的权限运行
6. **代码错误** - 代码中存在语法或逻辑错误

## 二、故障排除步骤

### 1. 检查服务状态

#### 检查后端服务（端口3001）
```bash
# 检查端口3001是否被占用
netstat -ano | findstr :3001

# 如果有输出，查看占用端口的进程
# 例如：TCP    0.0.0.0:3001           0.0.0.0:0              LISTENING       12345
# 进程ID为12345

# 查看进程详情
tasklist | findstr 12345
```

#### 检查前端服务（端口5173）
```bash
# 检查端口5173是否被占用
netstat -ano | findstr :5173
```

### 2. 检查依赖安装情况

#### 检查后端依赖
```bash
# 进入后端目录
cd backend

# 检查node_modules目录是否存在
if not exist "node_modules" echo "后端依赖未安装"

# 检查package-lock.json文件是否存在
if not exist "package-lock.json" echo "后端package-lock.json不存在"
```

#### 检查前端依赖
```bash
# 进入前端目录
cd ..\frontend

# 检查node_modules目录是否存在
if not exist "node_modules" echo "前端依赖未安装"

# 检查package-lock.json文件是否存在
if not exist "package-lock.json" echo "前端package-lock.json不存在"
```

### 3. 检查配置文件

#### 检查后端配置
```bash
# 进入后端目录
cd ..\backend

# 检查.env文件是否存在
if not exist ".env" echo ".env文件不存在，使用默认配置"

# 查看.env文件内容
type .env
```

#### 检查前端配置
```bash
# 进入前端目录
cd ..\frontend

# 检查vite.config.js文件
cat vite.config.js
```

### 4. 尝试手动启动服务

#### 启动后端服务
```bash
# 进入后端目录
cd ..\backend

# 尝试启动服务
node app.js
```

#### 启动前端服务
```bash
# 进入前端目录
cd ..\frontend

# 尝试启动服务
npm run dev
```

## 三、常见问题解决方案

### 1. 依赖未安装

**问题症状**：启动服务时提示"Cannot find module 'xxx'"

**解决方案**：
```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ..\frontend
npm install
```

### 2. 端口被占用

**问题症状**：启动服务时提示"Error: listen EADDRINUSE: address already in use :::3001"

**解决方案**：
```bash
# 查找占用端口的进程
netstat -ano | findstr :3001

# 终止占用端口的进程
taskkill /PID <进程ID> /F
```

### 3. 代码错误

**问题症状**：启动服务时提示语法错误或其他代码错误

**解决方案**：
```bash
# 检查代码语法
node -c app.js

# 查看详细错误信息，修复代码中的错误
```

### 4. 权限问题

**问题症状**：启动服务时提示权限错误

**解决方案**：
- 以管理员身份运行命令提示符
- 检查文件和目录权限

### 5. 环境变量问题

**问题症状**：服务无法连接到数据库或Redis

**解决方案**：
```bash
# 检查.env文件中的配置
cat .env

# 根据实际情况修改配置，例如：
# DB_HOST=localhost
# DB_PORT=3306
# DB_USER=root
# DB_PASSWORD=password
# DB_NAME=library
```

## 四、快速恢复方案

### 方案一：使用简化版后端服务

如果完整的后端服务无法启动，可以使用简化版后端服务进行测试：

```bash
# 回到项目根目录
cd ..

# 启动简化版后端服务
node simpleBackend.js
```

### 方案二：使用静态前端资源

如果前端开发服务器无法启动，可以直接访问构建好的静态资源：

1. 进入前端目录：`cd frontend`
2. 构建前端项目：`npm run build`
3. 启动本地静态服务器：
   ```bash
   # 使用Python启动静态服务器
   python -m http.server 8080 --directory dist
   
   # 或使用Node.js的http-server
   npx http-server dist -p 8080
   ```
4. 访问：http://localhost:8080

## 五、预防措施

1. **定期备份配置文件** - 确保.env等配置文件有备份
2. **使用版本控制** - 确保代码在Git等版本控制系统中
3. **编写启动脚本** - 创建自动化启动脚本，减少人为错误
4. **监控服务状态** - 使用监控工具监控服务运行状态
5. **定期更新依赖** - 定期更新项目依赖，修复已知漏洞

## 六、联系方式

如果以上方案都无法解决问题，请提供以下信息，以便进一步分析：

1. 操作系统版本
2. Node.js版本
3. npm版本
4. 完整的错误日志
5. 服务启动命令
6. 项目目录结构

## 七、附录

### 常用命令

#### 检查Node.js和npm版本
```bash
node -v
npm -v
```

#### 检查当前目录
```bash
dir
```

#### 查看日志文件
```bash
# 查看后端日志（如果有）
tail -n 100 logs/app.log

# 查看前端构建日志
npm run build > build.log 2>&1
tail -n 100 build.log
```

#### 检查磁盘空间
```bash
df -h
```

#### 检查内存使用情况
```bash
free -m
```

---

通过以上步骤，您应该能够解决大多数服务不可用的问题。如果问题仍然存在，请参考详细的错误日志，定位具体问题。