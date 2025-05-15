const path = require('path');

module.exports = {
  // ... other webpack configurations
  module: {
    rules: [
      {
        test: /\.html$/,
        use: 'raw-loader'
      }
      // ... other rules
    ]
  }
}; 