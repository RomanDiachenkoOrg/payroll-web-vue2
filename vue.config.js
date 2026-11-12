const { defineConfig } = require('@vue/cli-service')

const API_TARGET = process.env.VUE_APP_API_TARGET || 'http://localhost:3000'

module.exports = defineConfig({
  transpileDependencies: false,
  lintOnSave: false,
  productionSourceMap: false,
  devServer: {
    port: 8080,
    historyApiFallback: true,
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true
      }
    }
  },
  chainWebpack: config => {
    config.plugin('html').tap(args => {
      args[0].title = 'Acme Payroll'
      return args
    })
  }
})
