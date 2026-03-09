export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '添加待办'
    })
  : { navigationBarTitleText: '添加待办' }
