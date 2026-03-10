import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad, useRouter } from '@tarojs/taro'
import { useState } from 'react'
import { Trophy, TrendingUp, Users, RefreshCw, ArrowRight } from 'lucide-react-taro'

export default function QuizResultPage() {
  const router = useRouter()

  const [score] = useState(parseInt(router.params.score || '0'))
  const [totalQuestions] = useState(parseInt(router.params.totalQuestions || '10'))
  const [bestScore] = useState(parseInt(router.params.bestScore || '0'))
  const [beatPercentage] = useState(parseInt(router.params.beatPercentage || '0'))
  const [totalUsers] = useState(parseInt(router.params.totalUsers || '0'))

  const percentage = Math.floor((score / totalQuestions) * 100)

  useLoad(() => {
    // 震动反馈
    Taro.vibrateShort({
      type: 'light'
    })
  })

  // 再来一局
  const handlePlayAgain = () => {
    Taro.navigateBack()
  }

  // 返回分类列表
  const handleBackToCategories = () => {
    Taro.navigateBack({ delta: 2 })
  }

  // 获取评价文案
  const getComment = () => {
    if (percentage >= 90) return '太棒了！你是知识达人！'
    if (percentage >= 70) return '很不错！继续加油！'
    if (percentage >= 50) return '还可以！再接再厉！'
    return '别灰心，下次会更好！'
  }

  return (
    <View className="min-h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-gradient-to-br from-blue-500 to-purple-600 pt-12 pb-16 px-6 text-center">
        <View className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Trophy size={40} color="#ffffff" />
        </View>
        <Text className="text-2xl font-bold text-white mb-2">
          {score} / {totalQuestions}
        </Text>
        <Text className="text-sm text-white/80">
          本次成绩
        </Text>
      </View>

      {/* 结果卡片 */}
      <View className="px-4 -mt-8">
        <View className="bg-white rounded-2xl p-6 shadow-sm mb-4">
          <Text className="text-lg font-medium text-gray-900 text-center mb-4">
            {getComment()}
          </Text>

          {/* 正确率 */}
          <View className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 mb-4">
            <View className="flex items-center justify-between">
              <Text className="text-sm text-gray-600">正确率</Text>
              <Text className="text-2xl font-bold text-blue-600">
                {percentage}%
              </Text>
            </View>
            <View className="bg-gray-200 rounded-full h-2 mt-2 overflow-hidden">
              <View
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-full"
                style={{ width: `${percentage}%` }}
              />
            </View>
          </View>

          {/* 最好成绩 */}
          <View className="flex items-center justify-between py-3 border-b border-gray-100">
            <View className="flex items-center">
              <Trophy size={20} color="#f59e0b" />
              <Text className="ml-2 text-sm text-gray-600">最好成绩</Text>
            </View>
            <Text className="text-lg font-semibold text-gray-900">
              {bestScore} 题
            </Text>
          </View>

          {/* 排名 */}
          {totalUsers > 0 && (
            <View className="flex items-center justify-between py-3 pt-4">
              <View className="flex items-center">
                <TrendingUp size={20} color="#10b981" />
                <Text className="ml-2 text-sm text-gray-600">打败用户</Text>
              </View>
              <Text className="text-lg font-semibold text-green-600">
                {beatPercentage}%
              </Text>
            </View>
          )}

          {/* 参与人数 */}
          {totalUsers > 0 && (
            <View className="flex items-center justify-between py-3 border-t border-gray-100 mt-2">
              <View className="flex items-center">
                <Users size={20} color="#6b7280" />
                <Text className="ml-2 text-sm text-gray-600">参与用户</Text>
              </View>
              <Text className="text-base text-gray-900">
                {totalUsers} 人
              </Text>
            </View>
          )}
        </View>

        {/* 操作按钮 */}
        <View className="space-y-3">
          <Button
            className="w-full bg-blue-500 text-white rounded-xl py-4"
            onClick={handlePlayAgain}
          >
            <View className="flex items-center justify-center">
              <RefreshCw size={20} color="#ffffff" />
              <Text className="ml-2">再来一局</Text>
            </View>
          </Button>

          <Button
            className="w-full bg-white text-gray-700 rounded-xl py-4"
            onClick={handleBackToCategories}
          >
            <View className="flex items-center justify-center">
              <ArrowRight size={20} color="#6b7280" className="rotate-180" />
              <Text className="ml-2">返回分类</Text>
            </View>
          </Button>
        </View>
      </View>

      {/* 提示信息 */}
      <View className="px-4 mt-6">
        <View className="bg-blue-50 rounded-xl p-4">
          <Text className="block text-sm text-blue-800 font-medium mb-2">
            💡 小提示
          </Text>
          <Text className="block text-xs text-blue-700">
            每日挑战可以提升排名，快来成为知识达人吧！
          </Text>
        </View>
      </View>
    </View>
  )
}
