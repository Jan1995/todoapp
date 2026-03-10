import { View, Text, Button } from '@tarojs/components'
import Taro, { useLoad, useRouter } from '@tarojs/taro'
import { useState } from 'react'
import { ArrowLeft, Trophy, X, Play } from 'lucide-react-taro'
import { Network } from '@/network'

interface Question {
  id: string
  question: string
  optionA: string
  optionB: string
}

export default function QuizPage() {
  const router = useRouter()
  const [category] = useState(router.params.category || 'math')
  const [categoryName] = useState(decodeURIComponent(router.params.name || '知识闯关'))

  const [sessionId, setSessionId] = useState('')
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showReviveModal, setShowReviveModal] = useState(false)
  const [watchingAd, setWatchingAd] = useState(false)

  useLoad(() => {
    startGame()
  })

  // 开始游戏
  const startGame = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({
        title: '请先登录',
        icon: 'none'
      })
      setTimeout(() => {
        Taro.switchTab({ url: '/pages/profile/index' })
      }, 1500)
      return
    }

    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/quiz/start',
        method: 'POST',
        data: {
          userId,
          category,
          questionCount: 10
        }
      })

      if (res.data.code === 200) {
        setSessionId(res.data.data.sessionId)
        setQuestions(res.data.data.questions)
        setCurrentIndex(0)
        setScore(0)
      } else {
        throw new Error(res.data.msg || '游戏启动失败')
      }
    } catch (error: any) {
      console.error('启动游戏失败:', error)
      Taro.showToast({
        title: error.message || '游戏启动失败',
        icon: 'none'
      })
      setTimeout(() => {
        Taro.navigateBack()
      }, 1500)
    } finally {
      setLoading(false)
    }
  }

  // 提交答案
  const submitAnswer = async (answer: 'A' | 'B') => {
    if (submitting || !sessionId || !questions[currentIndex]) {
      return
    }

    setSubmitting(true)
    try {
      const res = await Network.request({
        url: '/api/quiz/answer',
        method: 'POST',
        data: {
          sessionId,
          questionId: questions[currentIndex].id,
          answer
        }
      })

      if (res.data.code === 200) {
        const result = res.data.data

        setScore(result.currentScore)

        if (result.isFinished) {
          // 游戏结束
          if (result.ranking) {
            // 跳转到结果页面
            Taro.redirectTo({
              url: `/pages/quiz/result?score=${result.currentScore}&totalQuestions=${result.totalQuestions}&bestScore=${result.ranking.bestScore}&beatPercentage=${result.ranking.beatPercentage}&totalUsers=${result.ranking.totalUsers}`
            })
          } else {
            // 显示错误提示
            throw new Error('游戏数据异常')
          }
        } else if (!result.correct && result.canRevive) {
          // 答错但可以复活
          setShowReviveModal(true)
        } else {
          // 继续下一题
          setCurrentIndex(result.currentScore) // currentScore 等于已答对的题数
        }
      } else {
        throw new Error(res.data.msg || '提交失败')
      }
    } catch (error: any) {
      console.error('提交答案失败:', error)
      Taro.showToast({
        title: error.message || '提交失败',
        icon: 'none'
      })
    } finally {
      setSubmitting(false)
    }
  }

  // 使用复活卡
  const handleRevive = async () => {
    setWatchingAd(true)

    // 模拟观看广告（3秒）
    setTimeout(async () => {
      try {
        const res = await Network.request({
          url: '/api/quiz/revive',
          method: 'POST',
          data: {
            sessionId
          }
        })

        if (res.data.code === 200) {
          setShowReviveModal(false)
          Taro.showToast({
            title: '复活成功！',
            icon: 'success'
          })
        } else {
          throw new Error(res.data.msg || '复活失败')
        }
      } catch (error: any) {
        console.error('复活失败:', error)
        Taro.showToast({
          title: error.message || '复活失败',
          icon: 'none'
        })
      } finally {
        setWatchingAd(false)
      }
    }, 3000)
  }

  // 放弃复活
  const handleGiveUp = async () => {
    try {
      const res = await Network.request({
        url: '/api/quiz/ranking',
        method: 'GET',
        data: {
          userId: Taro.getStorageSync('userId'),
          category,
          currentScore: score
        }
      })

      if (res.data.code === 200) {
        const ranking = res.data.data
        Taro.redirectTo({
          url: `/pages/quiz/result?score=${score}&totalQuestions=${questions.length}&bestScore=${ranking.bestScore}&beatPercentage=${ranking.beatPercentage}&totalUsers=${ranking.totalUsers}`
        })
      }
    } catch (error) {
      console.error('获取排名失败:', error)
      // 即使失败也跳转
      Taro.redirectTo({
        url: `/pages/quiz/result?score=${score}&totalQuestions=${questions.length}&bestScore=${score}&beatPercentage=0&totalUsers=0`
      })
    }
  }

  if (loading) {
    return (
      <View className="min-h-full bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">加载中...</Text>
      </View>
    )
  }

  if (questions.length === 0) {
    return (
      <View className="min-h-full bg-gray-50 flex flex-col items-center justify-center px-4">
        <Text className="text-lg text-gray-600 mb-4">该分类下暂无题目</Text>
        <Button onClick={() => Taro.navigateBack()} className="bg-blue-500 text-white">
          返回
        </Button>
      </View>
    )
  }

  const currentQuestion = questions[currentIndex]

  return (
    <View className="min-h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-white px-4 py-3 flex items-center justify-between shadow-sm">
        <View className="flex items-center">
          <ArrowLeft size={20} color="#6b7280" onClick={() => Taro.navigateBack()} />
          <Text className="ml-3 text-base font-semibold text-gray-900">
            {categoryName}
          </Text>
        </View>
        <View className="flex items-center">
          <Trophy size={20} color="#f59e0b" />
          <Text className="ml-1 text-base font-bold text-gray-900">
            {score}
          </Text>
        </View>
      </View>

      {/* 进度条 */}
      <View className="px-4 py-3">
        <View className="bg-gray-200 rounded-full h-2 overflow-hidden">
          <View
            className="bg-blue-500 h-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </View>
        <Text className="text-xs text-gray-500 mt-2 text-center">
          第 {currentIndex + 1} 题 / 共 {questions.length} 题
        </Text>
      </View>

      {/* 题目内容 */}
      <View className="px-4 mt-6">
        <View className="bg-white rounded-2xl p-6 shadow-sm mb-4">
          <Text className="text-lg font-medium text-gray-900 leading-relaxed">
            {currentQuestion.question}
          </Text>
        </View>

        {/* 选项 */}
        <View className="space-y-3">
          <View
            className={`bg-white rounded-2xl p-5 shadow-sm flex items-center justify-between ${
              submitting ? 'opacity-50' : ''
            }`}
            onClick={() => submitAnswer('A')}
          >
            <View className="flex items-center flex-1">
              <View className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center mr-4">
                <Text className="text-lg font-bold text-blue-600">A</Text>
              </View>
              <Text className="text-base text-gray-900 flex-1">
                {currentQuestion.optionA}
              </Text>
            </View>
          </View>

          <View
            className={`bg-white rounded-2xl p-5 shadow-sm flex items-center justify-between ${
              submitting ? 'opacity-50' : ''
            }`}
            onClick={() => submitAnswer('B')}
          >
            <View className="flex items-center flex-1">
              <View className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center mr-4">
                <Text className="text-lg font-bold text-purple-600">B</Text>
              </View>
              <Text className="text-base text-gray-900 flex-1">
                {currentQuestion.optionB}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* 复活弹窗 */}
      {showReviveModal && (
        <View className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <View className="bg-white rounded-3xl p-6 mx-4 w-full max-w-sm">
            <View className="text-center mb-6">
              <View className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <X size={32} color="#ef4444" />
              </View>
              <Text className="block text-xl font-bold text-gray-900 mb-2">
                回答错误
              </Text>
              <Text className="text-sm text-gray-600">
                不要灰心，你可以使用复活卡继续挑战！
              </Text>
            </View>

            <View className="space-y-3">
              {!watchingAd ? (
                <>
                  <Button
                    className="w-full bg-blue-500 text-white rounded-xl py-3"
                    onClick={handleRevive}
                  >
                    <View className="flex items-center justify-center">
                      <Play size={18} color="#ffffff" />
                      <Text className="ml-2">观看广告复活</Text>
                    </View>
                  </Button>
                  <Button
                    className="w-full bg-gray-100 text-gray-700 rounded-xl py-3"
                    onClick={handleGiveUp}
                  >
                    查看结果
                  </Button>
                </>
              ) : (
                <View className="bg-gray-100 rounded-xl py-8 text-center">
                  <Text className="text-gray-700 mb-2">观看广告中...</Text>
                  <View className="flex items-center justify-center space-x-1">
                    {[0, 1, 2].map((i) => (
                      <View
                        key={i}
                        className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"
                        style={{ animationDelay: `${i * 0.2}s` }}
                      />
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
