import { View, Text } from '@tarojs/components'
import Taro, { useLoad, useRouter } from '@tarojs/taro'
import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, Trophy } from 'lucide-react-taro'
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
  const [gameStatus, setGameStatus] = useState<'playing' | 'success' | 'failed'>('playing')
  const [timeLeft, setTimeLeft] = useState(6)
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false)
  const timerRef = useRef<NodeJS.Timeout>()

  useLoad(() => {
    startGame()
  })

  // 倒计时逻辑
  useEffect(() => {
    if (gameStatus === 'playing' && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft(timeLeft - 1)
      }, 1000)
    } else if (timeLeft === 0 && gameStatus === 'playing') {
      handleTimeout()
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [timeLeft, gameStatus])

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
        setTimeLeft(6)
        setGameStatus('playing')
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

  // 超时处理
  const handleTimeout = async () => {
    setGameStatus('failed')
    await submitAnswer('A') // 提交任意答案触发游戏结束
  }

  // 提交答案
  const submitAnswer = async (answer: 'A' | 'B') => {
    if (gameStatus !== 'playing' || !sessionId || !questions[currentIndex]) {
      return
    }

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

        if (!result.correct) {
          // 答错
          setGameStatus('failed')
          setTimeout(() => {
            navigateToResult(result)
          }, 1500)
          return
        }

        if (result.isFinished) {
          // 游戏完成
          setGameStatus('success')
          setTimeout(() => {
            navigateToResult(result)
          }, 1500)
        } else {
          // 答对，进入下一题
          setShowSuccessAnimation(true)
          setTimeout(() => {
            setShowSuccessAnimation(false)
            setCurrentIndex(result.currentScore)
            setTimeLeft(6)
          }, 1000)
        }
      }
    } catch (error: any) {
      console.error('提交答案失败:', error)
    }
  }

  // 跳转到结果页面
  const navigateToResult = (result: any) => {
    if (result.ranking) {
      Taro.redirectTo({
        url: `/pages/quiz/result?score=${result.currentScore}&totalQuestions=${result.totalQuestions}&bestScore=${result.ranking.bestScore}&beatPercentage=${result.ranking.beatPercentage}&totalUsers=${result.ranking.totalUsers}`
      })
    } else {
      Taro.redirectTo({
        url: `/pages/quiz/result?score=${score}&totalQuestions=${questions.length}&bestScore=${score}&beatPercentage=0&totalUsers=0`
      })
    }
  }

  if (loading) {
    return (
      <View className="min-h-full bg-gradient-to-b from-purple-400 via-pink-300 to-yellow-300 flex items-center justify-center">
        <Text className="text-white text-2xl font-bold animate-bounce">🎮 加载中...</Text>
      </View>
    )
  }

  if (questions.length === 0) {
    return (
      <View className="min-h-full bg-gradient-to-b from-purple-400 via-pink-300 to-yellow-300 flex flex-col items-center justify-center px-4">
        <Text className="text-white text-xl mb-4">📭 该分类下暂无题目</Text>
        <View
          className="bg-white text-purple-600 px-6 py-3 rounded-full shadow-lg font-bold"
          onClick={() => Taro.navigateBack()}
        >
          返回
        </View>
      </View>
    )
  }

  const currentQuestion = questions[currentIndex]
  const progress = ((currentIndex + 1) / questions.length) * 100

  return (
    <View className="min-h-full bg-gradient-to-b from-purple-400 via-pink-300 to-yellow-300 overflow-hidden">
      {/* 头部 */}
      <View className="bg-white/90 backdrop-blur-sm px-4 py-3 flex items-center justify-between shadow-lg">
        <View className="flex items-center">
          <ArrowLeft size={24} color="#7c3aed" onClick={() => Taro.navigateBack()} />
          <Text className="ml-3 text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            {categoryName}
          </Text>
        </View>
        <View className="flex items-center bg-yellow-100 px-3 py-1 rounded-full">
          <Trophy size={20} color="#f59e0b" />
          <Text className="ml-1 text-lg font-bold text-yellow-700">{score} ⭐</Text>
        </View>
      </View>

      {/* 游戏区域 */}
      <View className="px-4 mt-4">
        {/* 路径和小人 */}
        <View className="bg-white/80 backdrop-blur-sm rounded-3xl p-4 shadow-xl mb-4">
          {/* 进度路径 */}
          <View className="bg-gray-200 rounded-full h-4 overflow-hidden mb-2">
            <View
              className="h-full transition-all duration-500 bg-gradient-to-r from-green-400 via-blue-500 to-purple-600"
              style={{ width: `${progress}%` }}
            />
          </View>

          {/* 小人和路径 */}
          <View className="relative bg-gradient-to-r from-green-100 to-blue-100 rounded-2xl p-4 min-h-32">
            {/* 路径装饰 */}
            <View className="absolute inset-0 flex items-center justify-around opacity-30">
              {[...Array(5)].map((_, i) => (
                <View key={i} className="w-3 h-3 bg-purple-400 rounded-full" />
              ))}
            </View>

            {/* 卡通小人 */}
            <View
              className={`absolute transition-all duration-500 ${showSuccessAnimation ? 'animate-bounce' : ''}`}
              style={{
                left: `${progress}%`,
                top: '50%',
                transform: 'translate(-50%, -50%)'
              }}
            >
              <View className="text-5xl">
                {gameStatus === 'failed' ? '😵' : gameStatus === 'success' ? '🎉' : '🏃'}
              </View>
            </View>

            {/* 阻碍物（当前题目位置） */}
            <View
              className="absolute right-4 top-1/2 transform -translate-y-1/2 transition-all duration-500"
              style={{
                opacity: showSuccessAnimation ? 0 : 1,
                transform: showSuccessAnimation ? 'translateY(-50%) scale(0)' : 'translateY(-50%) scale(1)'
              }}
            >
              <View className="text-4xl animate-pulse">🧱</View>
            </View>
          </View>

          {/* 题目信息 */}
          <View className="mt-3 text-center">
            <Text className="text-sm font-semibold text-purple-700">
              第 {currentIndex + 1} 关 / 共 {questions.length} 关
            </Text>
          </View>
        </View>

        {/* 倒计时 */}
        <View className="bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-xl mb-4">
          <View className="flex items-center justify-between mb-2">
            <Text className="font-bold text-gray-700">⏱️ 时间</Text>
            <Text className={`text-2xl font-bold ${timeLeft <= 3 ? 'text-red-500 animate-pulse' : 'text-purple-600'}`}>
              {timeLeft}s
            </Text>
          </View>
          <View className="bg-gray-200 rounded-full h-3 overflow-hidden">
            <View
              className={`h-full transition-all duration-100 ${
                timeLeft <= 2 ? 'bg-red-500' : timeLeft <= 4 ? 'bg-yellow-500' : 'bg-gradient-to-r from-green-400 to-blue-500'
              }`}
              style={{ width: `${(timeLeft / 6) * 100}%` }}
            />
          </View>
        </View>

        {/* 题目卡片 */}
        {gameStatus === 'playing' && (
          <View className="bg-white rounded-3xl p-6 shadow-xl mb-4 border-4 border-purple-200">
            <View className="flex items-center mb-3">
              <View className="bg-purple-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                题目
              </View>
              <View className="ml-2 flex-1 h-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-50" />
            </View>
            <Text className="text-xl font-bold text-gray-800 leading-relaxed text-center py-2">
              {currentQuestion.question}
            </Text>
          </View>
        )}

        {/* 答案选项 */}
        {gameStatus === 'playing' && (
          <View className="space-y-3">
            <View
              className="bg-white rounded-2xl p-5 shadow-xl border-4 border-green-300 hover:border-green-500 transition-all active:scale-95"
              onClick={() => submitAnswer('A')}
            >
              <View className="flex items-center justify-between">
                <View className="flex items-center flex-1">
                  <View className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                    <Text className="text-2xl font-bold text-white">A</Text>
                  </View>
                  <Text className="text-lg font-semibold text-gray-800 flex-1">
                    {currentQuestion.optionA}
                  </Text>
                </View>
                <View className="text-2xl">✨</View>
              </View>
            </View>

            <View
              className="bg-white rounded-2xl p-5 shadow-xl border-4 border-blue-300 hover:border-blue-500 transition-all active:scale-95"
              onClick={() => submitAnswer('B')}
            >
              <View className="flex items-center justify-between">
                <View className="flex items-center flex-1">
                  <View className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                    <Text className="text-2xl font-bold text-white">B</Text>
                  </View>
                  <Text className="text-lg font-semibold text-gray-800 flex-1">
                    {currentQuestion.optionB}
                  </Text>
                </View>
                <View className="text-2xl">💎</View>
              </View>
            </View>
          </View>
        )}

        {/* 成功动画 */}
        {showSuccessAnimation && (
          <View className="fixed inset-0 bg-green-500/90 flex items-center justify-center z-50 animate-pulse">
            <View className="text-center">
              <Text className="text-8xl animate-bounce">🎉</Text>
              <Text className="text-white text-3xl font-bold mt-4">太棒了！</Text>
              <Text className="text-white text-xl mt-2">继续前进！</Text>
            </View>
          </View>
        )}

        {/* 失败动画 */}
        {gameStatus === 'failed' && (
          <View className="fixed inset-0 bg-red-500/90 flex items-center justify-center z-50">
            <View className="text-center">
              <Text className="text-8xl">😵</Text>
              <Text className="text-white text-3xl font-bold mt-4">挑战失败！</Text>
              <Text className="text-white text-xl mt-2">不要灰心，再试一次！</Text>
            </View>
          </View>
        )}

        {/* 完成动画 */}
        {gameStatus === 'success' && (
          <View className="fixed inset-0 bg-yellow-500/90 flex items-center justify-center z-50">
            <View className="text-center">
              <Text className="text-8xl animate-bounce">🏆</Text>
              <Text className="text-white text-3xl font-bold mt-4">通关成功！</Text>
              <Text className="text-white text-xl mt-2">你太厉害了！</Text>
            </View>
          </View>
        )}
      </View>
    </View>
  )
}
