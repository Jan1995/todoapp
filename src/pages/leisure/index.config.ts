export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '知识闯关' })
  : { navigationBarTitleText: '知识闯关' }
