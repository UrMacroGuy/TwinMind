import { motion } from 'framer-motion'
import { useTwinStore } from '@store/twinStore'
import { useMemoryStore } from '@store/memoryStore'

export default function TodayPage() {
  const profile = useTwinStore(s => s.profile)
  const memories = useMemoryStore(s => s.memories)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto my-12 p-16 bg-[#fdfdfc] text-gray-800 shadow-2xl rounded-sm min-h-[900px] font-serif border border-gray-200"
    >
      <header className="mb-16 border-b-2 border-gray-800 pb-8">
        <h1 className="text-5xl font-bold tracking-tight">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </h1>
        {profile && <p className="text-gray-500 mt-4 text-lg">Reflection • {Math.round(profile.confidence * 100)}% clarity</p>}
      </header>

      <div className="space-y-16">
        <section>
          <h2 className="text-2xl font-bold mb-6 text-gray-400 uppercase tracking-widest">Reflection</h2>
          <div className="min-h-[150px] border-b border-gray-300 pb-2">
            {memories.length > 0 ? (
               <p className="text-xl leading-relaxed text-gray-800">{memories[0].content}</p>
            ) : (
               <p className="text-2xl text-gray-300 italic">What's on your mind today?</p>
            )}
          </div>
        </section>

        {/* Add other sections similarly... */}
      </div>
    </motion.div>
  )
}
