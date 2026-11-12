module.exports = {
  testEnvironment: 'jsdom',
  moduleFileExtensions: ['js', 'json', 'vue'],
  transform: {
    '^.+\.vue$': '@vue/vue2-jest',
    '^.+\.js$': 'babel-jest'
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\.(css|less|scss)$': '<rootDir>/tests/unit/__mocks__/styleMock.js'
  },
  testMatch: ['<rootDir>/tests/unit/**/*.spec.js'],
  collectCoverageFrom: ['src/**/*.{js,vue}', '!src/main.js']
}
