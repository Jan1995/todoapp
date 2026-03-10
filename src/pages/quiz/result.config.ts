export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '成绩结果' })
  : { navigationBarTitleText: '成绩结果' }
