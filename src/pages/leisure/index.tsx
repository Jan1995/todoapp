import { View, Text } from '@tarojs/components'
import { Lightbulb } from 'lucide-react-taro'

export default function LeisurePage() {
  return (
    <View className="min-h-full bg-gray-50 flex flex-col items-center justify-center">
      <View className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-4">
        <Lightbulb size={48} color="#3b82f6" />
      </View>
      <Text className="block text-xl font-bold text-gray-900 mb-2">
        休闲时光
      </Text>
      <Text className="block text-sm text-gray-500 text-center px-8">
        这里是休闲放松的地方
      </Text>
      <Text className="block text-sm text-gray-400 mt-2">
        更多功能开发中...
      </Text>
    </View>
  )
}
