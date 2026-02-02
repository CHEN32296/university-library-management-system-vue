const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BookCategory = sequelize.define('BookCategory', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  parentId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'bookCategories',
      key: 'id'
    }
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updatedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    onUpdate: DataTypes.NOW
  }
}, {
  tableName: 'bookCategories',
  timestamps: true,
  indexes: [
    // 为频繁查询的字段添加索引
    { name: 'idx_book_categories_name', fields: ['name'], unique: true },
    { name: 'idx_book_categories_parent_id', fields: ['parentId'] }
  ]
});

// 自关联
BookCategory.belongsTo(BookCategory, { as: 'parent', foreignKey: 'parentId' });
BookCategory.hasMany(BookCategory, { as: 'children', foreignKey: 'parentId' });

module.exports = BookCategory;