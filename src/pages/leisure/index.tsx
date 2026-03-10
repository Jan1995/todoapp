import { View, Text } from '@tarojs/components'
import Taro, { useLoad } from '@tarojs/taro'
import { useState } from 'react'
import { Calculator, Scroll, BookOpen, Lightbulb, Trophy, ArrowRight } from 'lucide-react-taro'
import { Network } from '@/network'

interface CategoryInfo {
  key: string
  name: string
  icon: string
  bestScore?: number
}

interface CategoryWithIcon extends CategoryInfo {
  iconComponent: any
}

const categories: CategoryWithIcon[] = [
  {
    key: 'math',
    name: '数学王子',
    icon: 'Calculator',
    iconComponent: Calculator
  },
  {
    key: 'history',
    name: '历史大神',
    icon: 'Scroll',
    iconComponent: Scroll
  },
  {
    key: 'literature',
    name: '文艺青年',
    icon: 'BookOpen',
    iconComponent: BookOpen
  },
  {
    key: 'trivia',
    name: '趣味百科',
    icon: 'Lightbulb',
    iconComponent: Lightbulb
  }
]

export default function LeisurePage() {
  const [categoryBestScores, setCategoryBestScores] = useState<Record<string, number>>({})

  useLoad(() => {
    loadBestScores()
  })

  // 加载各分类的最好成绩
  const loadBestScores = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      return
    }

    try {
      const scores: Record<string, number> = {}

      for (const category of categories) {
        try {
          const res = await Network.request({
            url: '/api/quiz/best-score',
            method: 'GET',
            data: {
              userId,
              category: category.key
            }
          })

          if (res.data.code === 200) {
            scores[category.key] = res.data.data.score
          }
        } catch (error) {
          console.error(`加载${category.name}最好成绩失败:`, error)
          scores[category.key] = 0
        }
      }

      setCategoryBestScores(scores)
    } catch (error) {
      console.error('加载最好成绩失败:', error)
    }
  }

  // 选择分类开始游戏
  const handleCategorySelect = (category: CategoryWithIcon) => {
    Taro.navigateTo({
      url: `/pages/quiz/index?category=${category.key}&name=${encodeURIComponent(category.name)}`
    })
  }

  return (
    <View className="min-h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-gradient-to-r from-blue-500 to-purple-600 pt-12 pb-8 px-6">
        <Text className="block text-2xl font-bold text-white mb-2">知识闯关</Text>
        <Text className="block text-sm text-white/80">
          挑战自己，看看你能闯过多少关！
        </Text>
      </View>

      {/* 分类列表 */}
      <View className="px-4 -mt-4">
        {categories.map((category) => {
          const IconComponent = category.iconComponent
          const bestScore = categoryBestScores[category.key] || 0

          return (
            <View
              key={category.key}
              className="bg-white rounded-2xl p-4 mb-3 shadow-sm flex items-center justify-between active:shadow-md transition-shadow"
              onClick={() => handleCategorySelect(category)}
            >
              <View className="flex items-center flex-1">
                <View className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mr-4">
                  <IconComponent size={24} color="#3b82f6" />
                </View>
                <View className="flex-1">
                  <Text className="block text-base font-semibold text-gray-900 mb-1">
                    {category.name}
                  </Text>
                  {bestScore > 0 ? (
                    <View className="flex items-center">
                      <Trophy size={14} color="#f59e0b" />
                      <Text className="text-xs text-gray-500 ml-1">
                        最好成绩：{bestScore}题
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-xs text-gray-400">尚未开始挑战</Text>
                  )}
                </View>
              </View>
              <ArrowRight size={20} color="#9ca3af" />
            </View>
          )
        })}
      </View>

      {/* 提示信息 */}
      <View className="px-4 mt-6">
        <View className="bg-blue-50 rounded-xl p-4">
          <Text className="block text-sm text-blue-800 font-medium mb-2">
            📮 游戏规则
          </Text>
          <View className="space-y-2">
            <Text className="block text-xs text-blue-700">
              • 每局10道题，左右滑动或点击选择答案
            </Text>
            <Text className="block text-xs text-blue-700">
              • 答错可使用一次复活卡（观看广告）
            </Text>
            <Text className="block text-xs text-blue-700">
              • 完成后查看成绩排名，打败更多用户
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}
