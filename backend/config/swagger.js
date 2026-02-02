/**
 * Swagger文档配置
 */

const swaggerJsdoc = require('swagger-jsdoc');

// Swagger配置选项
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: '大学图书馆管理系统API',
      version: '1.0.0',
      description: '大学图书馆管理系统的RESTful API文档',
      contact: {
        name: '图书馆管理系统开发团队',
        email: 'info@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: '开发服务器'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        Book: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: '图书ID'
            },
            title: {
              type: 'string',
              description: '图书标题'
            },
            author: {
              type: 'string',
              description: '图书作者'
            },
            isbn: {
              type: 'string',
              description: 'ISBN号'
            },
            publisher: {
              type: 'string',
              description: '出版社'
            },
            publishYear: {
              type: 'integer',
              description: '出版年份'
            },
            coverImage: {
              type: 'string',
              description: '封面图片URL'
            },
            description: {
              type: 'string',
              description: '图书简介'
            },
            totalCopies: {
              type: 'integer',
              description: '总馆藏数量'
            },
            availableCopies: {
              type: 'integer',
              description: '可借数量'
            },
            location: {
              type: 'string',
              description: '馆藏位置'
            },
            language: {
              type: 'string',
              description: '语言'
            },
            pages: {
              type: 'integer',
              description: '页数'
            },
            price: {
              type: 'number',
              description: '价格'
            },
            categoryId: {
              type: 'integer',
              description: '分类ID'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: '创建时间'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: '更新时间'
            }
          }
        },
        BookCategory: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: '分类ID'
            },
            name: {
              type: 'string',
              description: '分类名称'
            },
            parentId: {
              type: 'integer',
              description: '父分类ID'
            },
            children: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/BookCategory'
              },
              description: '子分类列表'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: '创建时间'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: '更新时间'
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: '用户ID'
            },
            username: {
              type: 'string',
              description: '用户名'
            },
            email: {
              type: 'string',
              format: 'email',
              description: '邮箱'
            },
            phone: {
              type: 'string',
              description: '手机号'
            },
            role: {
              type: 'string',
              enum: ['user', 'admin', 'teacher'],
              description: '角色'
            },
            status: {
              type: 'string',
              enum: ['active', 'inactive', 'banned'],
              description: '状态'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: '创建时间'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: '更新时间'
            }
          }
        },
        BorrowRecord: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: '借阅记录ID'
            },
            userId: {
              type: 'integer',
              description: '用户ID'
            },
            bookId: {
              type: 'integer',
              description: '图书ID'
            },
            borrowDate: {
              type: 'string',
              format: 'date-time',
              description: '借阅日期'
            },
            dueDate: {
              type: 'string',
              format: 'date-time',
              description: '应还日期'
            },
            returnDate: {
              type: 'string',
              format: 'date-time',
              description: '实际归还日期'
            },
            status: {
              type: 'string',
              enum: ['borrowed', 'returned', 'overdue', 'renewed', 'returning'],
              description: '状态'
            },
            isOverdue: {
              type: 'boolean',
              description: '是否逾期'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: '创建时间'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: '更新时间'
            }
          }
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              description: '请求是否成功'
            },
            message: {
              type: 'string',
              description: '响应消息'
            },
            data: {
              type: 'object',
              description: '响应数据'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: '响应时间戳'
            },
            status: {
              type: 'integer',
              description: 'HTTP状态码'
            }
          }
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              description: '请求是否成功'
            },
            message: {
              type: 'string',
              description: '响应消息'
            },
            data: {
              type: 'object',
              properties: {
                items: {
                  type: 'array',
                  description: '数据列表'
                },
                pagination: {
                  type: 'object',
                  properties: {
                    total: {
                      type: 'integer',
                      description: '总记录数'
                    },
                    page: {
                      type: 'integer',
                      description: '当前页码'
                    },
                    limit: {
                      type: 'integer',
                      description: '每页记录数'
                    },
                    pages: {
                      type: 'integer',
                      description: '总页数'
                    }
                  }
                }
              }
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: '响应时间戳'
            },
            status: {
              type: 'integer',
              description: 'HTTP状态码'
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: [
    './routes/*.js',
    './app.js'
  ]
};

// 生成Swagger规范
const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
