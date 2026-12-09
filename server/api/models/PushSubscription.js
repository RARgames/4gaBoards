module.exports = {
  attributes: {
    endpoint: {
      type: 'string',
      required: true,
      unique: true,
      columnName: 'endpoint',
    },
    p256dh: {
      type: 'string',
      required: true,
      columnName: 'p_256_dh',
    },
    auth: {
      type: 'string',
      required: true,
      columnName: 'auth',
    },
    userAgent: {
      type: 'string',
      allowNull: true,
      columnName: 'user_agent',
    },
    isMobile: {
      type: 'boolean',
      defaultsTo: false,
      columnName: 'is_mobile',
    },
    userId: {
      model: 'User',
      required: true,
      columnName: 'user_id',
    },
  },

  tableName: 'push_subscription',
};
