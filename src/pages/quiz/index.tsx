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
  const [gameStatus, setGameStatus] = useState<'playing' | 'success' | 'failed' | 'choosing'>('playing')
  const [timeLeft, setTimeLeft] = useState(6)
  const [characterY, setCharacterY] = useState(100)
  const [characterX, setCharacterX] = useState(50)
  const [backgroundPosition, setBackgroundPosition] = useState(0)
  const [obstacleScale, setObstacleScale] = useState(1)
  const timerRef = useRef<NodeJS.Timeout>()
  const animationRef = useRef<NodeJS.Timeout>()

  useLoad(() => {
    startGame()
  })

  // 背景滚动动画
  useEffect(() => {
    if (gameStatus === 'playing') {
      animationRef.current = setInterval(() => {
        setBackgroundPosition(prev => (prev + 5) % 100)
        setObstacleScale(prev => {
          if (prev < 1.5) {
            return prev + 0.02
          }
          return prev
        })
      }, 50)
    }

    return () => {
      if (animationRef.current) {
        clearInterval(animationRef.current)
      }
    }
  }, [gameStatus])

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
        setCharacterY(100)
        setCharacterX(50)
        setObstacleScale(1)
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
    await submitAnswer('A')
  }

  // 选择路径
  const selectPath = async (path: 'left' | 'right') => {
    if (gameStatus !== 'playing') return

    setGameStatus('choosing')
    const targetX = path === 'left' ? 25 : 75

    // 小人移动动画
    setCharacterX(targetX)
    await new Promise(resolve => setTimeout(resolve, 500))

    // 向上冲刺
    setCharacterY(0)
    await new Promise(resolve => setTimeout(resolve, 800))

    // 提交答案
    const answer = path === 'left' ? 'A' : 'B'
    await submitAnswer(answer)
  }

  // 提交答案
  const submitAnswer = async (answer: 'A' | 'B') => {
    if (!sessionId || !questions[currentIndex]) {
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
          setGameStatus('failed')
          setTimeout(() => {
            navigateToResult(result)
          }, 1500)
          return
        }

        if (result.isFinished) {
          setGameStatus('success')
          setTimeout(() => {
            navigateToResult(result)
          }, 1500)
        } else {
          // 下一题
          setCharacterY(100)
          setCharacterX(50)
          setObstacleScale(1)
          setCurrentIndex(result.currentScore)
          setTimeLeft(6)
          setGameStatus('playing')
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
      <View className="min-h-screen bg-gradient-to-b from-sky-400 via-blue-500 to-purple-600 flex items-center justify-center">
        <Text className="text-white text-3xl font-bold animate-pulse">🏎️ 加载赛道...</Text>
      </View>
    )
  }

  if (questions.length === 0) {
    return (
      <View className="min-h-screen bg-gradient-to-b from-sky-400 via-blue-500 to-purple-600 flex flex-col items-center justify-center px-4">
        <Text className="text-white text-2xl mb-6">🏁 暂无赛道</Text>
        <View
          className="bg-white text-blue-600 px-8 py-4 rounded-full text-xl font-bold shadow-2xl"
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
    <View className="min-h-screen bg-gradient-to-b from-sky-400 via-blue-500 to-purple-600 overflow-hidden relative">
      {/* 滚动背景 */}
      <View
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(to bottom, transparent 49%, rgba(255,255,255,0.3) 50%, transparent 51%),
            linear-gradient(to bottom, transparent 49%, rgba(255,255,255,0.3) 50%, transparent 51%)
          `,
          backgroundSize: '50px 50px, 100px 100px',
          backgroundPosition: `0 ${backgroundPosition}px, 25px ${backgroundPosition}px`,
          animation: 'scroll 1s linear infinite'
        }}
      />

      {/* 头部 */}
      <View className="relative z-10 bg-white/90 backdrop-blur-sm px-4 py-3 flex items-center justify-between shadow-xl">
        <View className="flex items-center">
          <ArrowLeft size={24} color="#3b82f6" onClick={() => Taro.navigateBack()} />
          <Text className="ml-3 text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {categoryName}
          </Text>
        </View>
        <View className="flex items-center space-x-3">
          <View className="bg-yellow-100 px-3 py-1 rounded-full">
            <Trophy size={18} color="#f59e0b" />
            <Text className="ml-1 text-lg font-bold text-yellow-700">{score}</Text>
          </View>
        </View>
      </View>

      {/* 游戏区域 */}
      <View className="relative z-10 h-full">
        {/* 问题显示区域 */}
        <View className="bg-white/95 backdrop-blur-sm mx-4 mt-4 rounded-3xl p-5 shadow-2xl border-4 border-blue-300">
          <View className="flex items-center justify-between mb-2">
            <View className="bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-bold">
              第 {currentIndex + 1} 关
            </View>
            <View className={`text-2xl font-bold ${timeLeft <= 3 ? 'text-red-500 animate-pulse' : 'text-blue-600'}`}>
              ⏱️ {timeLeft}s
            </View>
          </View>
          <Text className="text-xl font-bold text-gray-800 leading-relaxed text-center">
            {currentQuestion.question}
          </Text>
        </View>

        {/* 赛道区域 */}
        <View className="relative mt-4 mx-4 h-96 bg-gradient-to-b from-gray-700 to-gray-900 rounded-3xl overflow-hidden shadow-2xl border-4 border-yellow-400">
          {/* 赛道背景 */}
          <View
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, #374151 0%, #1f2937 50%, #374151 100%)`,
              backgroundSize: '100% 200px',
              backgroundPosition: `0 ${backgroundPosition}px`
            }}
          />

          {/* 赛道线条 */}
          <View className="absolute left-1/2 top-0 bottom-0 w-1 border-l-4 border-dashed border-yellow-400 transform -translate-x-1/2 opacity-50" />

          {/* 路径分叉 */}
          <View className="absolute top-20 left-0 right-0 flex justify-center space-x-8">
            {/* 左路径 */}
            <View
              className="relative w-32 h-48 bg-gradient-to-b from-gray-600 to-gray-800 rounded-2xl border-4 border-green-400 flex flex-col items-center justify-center shadow-lg hover:scale-105 transition-transform active:scale-95"
              onClick={() => selectPath('left')}
            >
              <View className="absolute inset-0 flex items-center justify-center">
                <Text className="text-6xl" style={{ transform: `scale(${obstacleScale})` }}>
                  🪨
                </Text>
              </View>
              <View className="relative z-10 bg-green-500 text-white px-3 py-2 rounded-xl text-center mt-32">
                <Text className="text-sm font-bold">A</Text>
                <Text className="text-xs mt-1 block">{currentQuestion.optionA}</Text>
              </View>
            </View>

            {/* 右路径 */}
            <View
              className="relative w-32 h-48 bg-gradient-to-b from-gray-600 to-gray-800 rounded-2xl border-4 border-purple-400 flex flex-col items-center justify-center shadow-lg hover:scale-105 transition-transform active:scale-95"
              onClick={() => selectPath('right')}
            >
              <View className="absolute inset-0 flex items-center justify-center">
                <Text className="text-6xl" style={{ transform: `scale(${obstacleScale})` }}>
                  🧱
                </Text>
              </View>
              <View className="relative z-10 bg-purple-500 text-white px-3 py-2 rounded-xl text-center mt-32">
                <Text className="text-sm font-bold">B</Text>
                <Text className="text-xs mt-1 block">{currentQuestion.optionB}</Text>
              </View>
            </View>
          </View>

          {/* 赛车小人 */}
          <View
            className="absolute transition-all duration-500 z-20"
            style={{
              left: `${characterX}%`,
              top: `${characterY}%`,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <View className="relative">
              <Text className="text-7xl">
                {gameStatus === 'failed' ? '💥' : gameStatus === 'success' ? '🏆' : '🏎️'}
              </Text>
              {/* 尾焰效果 */}
              {gameStatus === 'playing' && (
                <View className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
                  <View className="w-2 h-3 bg-orange-500 rounded-full animate-ping" />
                  <View className="w-2 h-3 bg-yellow-500 rounded-full animate-ping" style={{ animationDelay: '0.1s' }} />
                  <View className="w-2 h-3 bg-red-500 rounded-full animate-ping" style={{ animationDelay: '0.2s' }} />
                </View>
              )}
            </View>
          </View>

          {/* 速度线 */}
          {gameStatus === 'playing' && (
            <View className="absolute inset-0 pointer-events-none">
              {[...Array(8)].map((_, i) => (
                <View
                  key={i}
                  className="absolute left-1/2 w-1 h-8 bg-white/30 transform -translate-x-1/2"
                  style={{
                    top: `${(i * 15 + backgroundPosition) % 100}%`,
                    animation: `move ${1 + Math.random()}s linear infinite`
                  }}
                />
              ))}
            </View>
          )}
        </View>

        {/* 进度条 */}
        <View className="mx-4 mt-4 bg-white/90 backdrop-blur-sm rounded-2xl p-4 shadow-xl">
          <View className="flex items-center justify-between mb-2">
            <Text className="font-bold text-gray-700">🏁 进度</Text>
            <Text className="text-sm font-bold text-blue-600">{Math.round(progress)}%</Text>
          </View>
          <View className="bg-gray-200 rounded-full h-3 overflow-hidden">
            <View
              className="h-full bg-gradient-to-r from-green-400 via-blue-500 to-purple-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </View>
        </View>
      </View>

      {/* 失败动画 */}
      {gameStatus === 'failed' && (
        <View className="fixed inset-0 bg-red-500/95 flex items-center justify-center z-50 animate-pulse">
          <View className="text-center">
            <Text className="text-9xl">💥</Text>
            <Text className="text-white text-4xl font-bold mt-6">撞车了！</Text>
            <Text className="text-white text-xl mt-3">选错了，下次小心哦！</Text>
          </View>
        </View>
      )}

      {/* 成功动画 */}
      {gameStatus === 'success' && (
        <View className="fixed inset-0 bg-yellow-500/95 flex items-center justify-center z-50">
          <View className="text-center">
            <Text className="text-9xl animate-bounce">🏆</Text>
            <Text className="text-white text-4xl font-bold mt-6">通关成功！</Text>
            <Text className="text-white text-xl mt-3">你是最棒的赛车手！</Text>
          </View>
        </View>
      )}
    </View>
  )
}
