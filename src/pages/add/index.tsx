import { View, Text, Button, Picker, Textarea, Input } from '@tarojs/components'
import { useState } from 'react'
import Taro, { useLoad } from '@tarojs/taro'
import { Network } from '@/network'
import { Wand, Plus } from 'lucide-react-taro'

const CATEGORIES = ['生活', '工作', '学习', '休闲', '社交']
const PRIORITIES = ['高', '中', '低']

export default function AddPage() {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('工作')
  const [priority, setPriority] = useState('中')
  const [deadlineDate, setDeadlineDate] = useState('')
  const [deadlineTime, setDeadlineTime] = useState('18:00')
  const [naturalLanguageInput, setNaturalLanguageInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState<'form' | 'natural'>('form')

  useLoad(() => {
    // 设置默认截止时间为明天下午6点
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const year = tomorrow.getFullYear()
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0')
    const day = String(tomorrow.getDate()).padStart(2, '0')
    setDeadlineDate(`${year}-${month}-${day}`)
  })

  // 获取完整的截止时间字符串
  const getDeadlineString = () => {
    if (!deadlineDate) return ''
    return `${deadlineDate}T${deadlineTime}:00`
  }

  // 提交表单
  const handleSubmit = async () => {
    if (!title.trim()) {
      Taro.showToast({
        title: '请输入待办事项',
        icon: 'none'
      })
      return
    }

    if (!deadlineDate) {
      Taro.showToast({
        title: '请选择截止时间',
        icon: 'none'
      })
      return
    }

    setIsLoading(true)

    try {
      const userId = Taro.getStorageSync('userId')
      const res = await Network.request({
        url: '/api/todos',
        method: 'POST',
        header: {
          'x-user-id': userId,
        },
        data: {
          title: title.trim(),
          category,
          deadline: new Date(getDeadlineString()).toISOString(),
          priority
        }
      })

      console.log('创建待办响应:', res.data)

      // 检查后端返回的状态码
      if (res.data.code !== 200) {
        throw new Error(res.data.msg || '创建失败')
      }

      Taro.showToast({
        title: '添加成功',
        icon: 'success'
      })

      // 清空表单
      setTitle('')
      setCategory('工作')
      setPriority('中')
      setDeadlineDate('')
      setDeadlineTime('18:00')

      // 跳转到待办列表页
      setTimeout(() => {
        Taro.switchTab({
          url: '/pages/index/index'
        })
      }, 1500)
    } catch (error) {
      console.error('创建待办失败:', error)

      // 降级处理：使用本地存储
      try {
        const userId = Taro.getStorageSync('userId')
        console.log('准备保存到本地存储，userId:', userId)

        if (userId) {
          const newTodo = {
            id: `local_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            user_id: userId,
            title: title.trim(),
            category,
            deadline: new Date(getDeadlineString()).toISOString(),
            priority,
            completed: false,
            created_at: new Date().toISOString(),
            remind_sent_at: null,
          }

          // 保存到本地存储
          let localTodos = Taro.getStorageSync('localTodos') || []
          console.log('保存前的本地待办数量:', localTodos.length)

          localTodos.push(newTodo)
          Taro.setStorageSync('localTodos', localTodos)

          console.log('待办事项已保存到本地存储:', newTodo)
          console.log('保存后的本地待办数量:', localTodos.length)

          // 验证保存是否成功
          const verifyTodos = Taro.getStorageSync('localTodos') || []
          console.log('验证：当前本地待办数量:', verifyTodos.length)

          Taro.showToast({
            title: '已保存到本地',
            icon: 'success'
          })

          // 清空表单
          setTitle('')
          setCategory('工作')
          setPriority('中')
          setDeadlineDate('')
          setDeadlineTime('18:00')

          // 跳转到待办列表页
          setTimeout(() => {
            Taro.switchTab({
              url: '/pages/index/index'
            })
          }, 1500)
        } else {
          throw new Error('用户未登录')
        }
      } catch (localError) {
        console.error('本地保存失败:', localError)
        Taro.showToast({
          title: '添加失败',
          icon: 'none'
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 自然语言解析
  const handleNaturalLanguageSubmit = async () => {
    if (!naturalLanguageInput.trim()) {
      Taro.showToast({
        title: '请输入待办事项',
        icon: 'none'
      })
      return
    }

    setIsLoading(true)

    try {
      const res = await Network.request({
        url: '/api/todos/parse',
        method: 'POST',
        data: {
          text: naturalLanguageInput.trim()
        }
      })

      console.log('自然语言解析响应:', res.data)

      if (res.data.code === 200) {
        const parsed = res.data.data
        // 自动填充表单
        setTitle(parsed.title)
        setCategory(parsed.category)
        setPriority(parsed.priority)
        if (parsed.deadline) {
          const date = new Date(parsed.deadline)
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, '0')
          const day = String(date.getDate()).padStart(2, '0')
          const hours = String(date.getHours()).padStart(2, '0')
          const minutes = String(date.getMinutes()).padStart(2, '0')
          setDeadlineDate(`${year}-${month}-${day}`)
          setDeadlineTime(`${hours}:${minutes}`)
        }

        // 切换到表单模式
        setMode('form')

        Taro.showToast({
          title: '解析成功',
          icon: 'success'
        })
      } else {
        Taro.showToast({
          title: res.data.msg || '解析失败',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('自然语言解析失败:', error)
      Taro.showToast({
        title: '解析失败',
        icon: 'none'
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <View className="flex flex-col h-full bg-gray-50">
      {/* 顶部切换 */}
      <View className="bg-white px-4 py-4 shadow-sm">
        <View className="flex bg-gray-100 rounded-lg p-1">
          <View
            className={`flex-1 py-2 text-center rounded-md transition-all ${
              mode === 'form' ? 'bg-white shadow-sm' : ''
            }`}
            onClick={() => setMode('form')}
          >
            <Text className={`text-sm font-medium ${mode === 'form' ? 'text-gray-900' : 'text-gray-500'}`}>
              表单输入
            </Text>
          </View>
          <View
            className={`flex-1 py-2 text-center rounded-md transition-all ${
              mode === 'natural' ? 'bg-white shadow-sm' : ''
            }`}
            onClick={() => setMode('natural')}
          >
            <View className="flex items-center justify-center gap-1">
              <Wand size={14} color={mode === 'natural' ? '#111827' : '#6b7280'} />
              <Text className={`text-sm font-medium ${mode === 'natural' ? 'text-gray-900' : 'text-gray-500'}`}>
                自然语言
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 表单模式 */}
      {mode === 'form' && (
        <View className="flex-1 px-4 py-4 overflow-auto">
          {/* 待办事项 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">待办事项</Text>
            <View className="bg-gray-50 rounded-xl px-4 py-3">
              <Input
                className="w-full bg-transparent text-base text-gray-900"
                placeholder="请输入待办事项"
                placeholderClass="text-gray-400"
                value={title}
                onInput={(e) => setTitle(e.detail.value)}
              />
            </View>
          </View>

          {/* 分类 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">分类</Text>
            <View className="grid grid-cols-5 gap-2">
              {CATEGORIES.map((item) => (
                <View
                  key={item}
                  className={`py-2 rounded-lg text-center text-xs ${
                    category === item
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-50 text-gray-500'
                  }`}
                  onClick={() => setCategory(item)}
                >
                  <Text className="block">{item}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 优先级 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">优先级</Text>
            <View className="flex gap-2">
              {PRIORITIES.map((item) => (
                <View
                  key={item}
                  className={`flex-1 py-2 rounded-lg text-center text-sm ${
                    priority === item
                      ? item === '高'
                        ? 'bg-red-50 text-red-500'
                        : item === '中'
                        ? 'bg-orange-50 text-orange-500'
                        : 'bg-green-50 text-green-500'
                      : 'bg-gray-50 text-gray-500'
                  }`}
                  onClick={() => setPriority(item)}
                >
                  <Text className="block">{item}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 截止时间 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">截止时间</Text>
            <View className="flex gap-2">
              {/* 日期选择 */}
              <View className="flex-1 bg-gray-50 rounded-xl px-4 py-3">
                <Picker
                  mode="date"
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.detail.value)}
                >
                  <View className="flex items-center justify-between">
                    <Text className="text-sm text-gray-400">日期</Text>
                    <Text className="text-sm text-gray-900">{deadlineDate}</Text>
                  </View>
                </Picker>
              </View>
              {/* 时间选择 */}
              <View className="w-32 bg-gray-50 rounded-xl px-4 py-3">
                <Picker
                  mode="time"
                  value={deadlineTime}
                  onChange={(e) => setDeadlineTime(e.detail.value)}
                >
                  <View className="flex items-center justify-between">
                    <Text className="text-sm text-gray-400">时间</Text>
                    <Text className="text-sm text-gray-900">{deadlineTime}</Text>
                  </View>
                </Picker>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* 自然语言模式 */}
      {mode === 'natural' && (
        <View className="flex-1 px-4 py-4 overflow-auto">
          <View className="mb-4">
            <Text className="block text-sm text-gray-500 mb-2">输入待办事项</Text>
            <View className="bg-gray-50 rounded-2xl p-4">
              <Textarea
                style={{ width: '100%', minHeight: '120px', backgroundColor: 'transparent' }}
                placeholder="例如：明天下午3点前完成工作汇报，高优先级"
                placeholderClass="text-gray-400"
                maxlength={200}
                value={naturalLanguageInput}
                onInput={(e) => setNaturalLanguageInput(e.detail.value)}
              />
              <Text className="text-xs text-gray-400 mt-2 text-right">
                {naturalLanguageInput.length}/200
              </Text>
            </View>
          </View>

          <View className="bg-blue-50 rounded-xl p-4 mb-4">
            <Text className="block text-sm text-blue-500 mb-2">💡 使用提示</Text>
            <Text className="block text-xs text-blue-600 leading-relaxed">
              • 可直接描述待办事项，AI会自动提取信息{'\n'}
              • 示例：&ldquo;明天下午5点完成工作报告，高优先级，工作分类&rdquo;{'\n'}
              • 示例：&ldquo;后天晚上10点前提交作业，中优先级，学习分类&rdquo;
            </Text>
          </View>
        </View>
      )}

      {/* 底部按钮 */}
      <View className="bg-white px-4 py-4 border-t border-gray-100">
        <Button
          className="w-full bg-blue-500 text-white rounded-xl py-3 font-medium flex items-center justify-center gap-2"
          disabled={isLoading}
          onClick={mode === 'form' ? handleSubmit : handleNaturalLanguageSubmit}
        >
          <Plus size={18} color="white" />
          <Text className="text-white">
            {mode === 'form' ? (isLoading ? '添加中...' : '添加待办') : (isLoading ? '解析中...' : '智能解析')}
          </Text>
        </Button>
      </View>
    </View>
  )
}
