import { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { JournalPage } from './JournalPage'
import { Spine } from './Spine'

interface Props {
  leftContent: ReactNode
  rightContent: ReactNode
  leftRunningHead?: string
  rightRunningHead?: string
  leftPageNumber?: string | number
  rightPageNumber?: string | number
}

export function JournalSpread({
  leftContent,
  rightContent,
  leftRunningHead,
  rightRunningHead,
  leftPageNumber,
  rightPageNumber,
}: Props) {
  return (
    /*
     * Outer wrapper: adds the cover/binding shadow that sits around the
     * entire spread — like the board covers of a hardback extending slightly
     * beyond the page block.
     */
    <motion.div
      className="relative"
      style={{
        width: 'min(900px, calc(100% - 40px))',
        height: 'min(640px, calc(100vh - 140px))',
      }}
      initial={{ opacity: 0, y: 28, scale: 0.978, rotateX: 2 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4, scale: 1.003, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
    >
      {/* Cover boards — thin strips above and below the page block */}
      <div
        className="absolute left-0 right-0 rounded-sm"
        style={{
          top: -3,
          height: 3,
          background: 'linear-gradient(to right, #0E0904 0%, #241508 30%, #2E1C0C 50%, #241508 70%, #0E0904 100%)',
          boxShadow: '0 -1px 4px rgba(0,0,0,0.4)',
          zIndex: 2,
        }}
      />
      <div
        className="absolute left-0 right-0 rounded-sm"
        style={{
          bottom: -3,
          height: 3,
          background: 'linear-gradient(to right, #0E0904 0%, #241508 30%, #2E1C0C 50%, #241508 70%, #0E0904 100%)',
          boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
          zIndex: 2,
        }}
      />

      {/* Main page block */}
      <motion.div
        className="flex h-full overflow-hidden"
        style={{
          borderRadius: 1,
          boxShadow: [
            '0 2px 3px rgba(0,0,0,0.52)',
            '0 8px 22px rgba(0,0,0,0.60)',
            '0 22px 55px rgba(0,0,0,0.58)',
            '0 55px 100px rgba(0,0,0,0.40)',
            '0 0 0 1px rgba(0,0,0,0.28)',
          ].join(', '),
        }}
        whileHover={{
          boxShadow: [
            '0 4px 6px rgba(0,0,0,0.55)',
            '0 14px 32px rgba(0,0,0,0.65)',
            '0 32px 70px rgba(0,0,0,0.62)',
            '0 70px 120px rgba(0,0,0,0.45)',
            '0 0 0 1px rgba(0,0,0,0.30)',
          ].join(', '),
          transition: { duration: 0.35 },
        }}
      >
        {/* Left (verso) page */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <JournalPage side="left" runningHead={leftRunningHead} pageNumber={leftPageNumber}>
            {leftContent}
          </JournalPage>
        </div>

        {/* Centre spine */}
        <Spine />

        {/* Right (recto) page */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <JournalPage side="right" runningHead={rightRunningHead} pageNumber={rightPageNumber}>
            {rightContent}
          </JournalPage>
        </div>
      </motion.div>
    </motion.div>
  )
}
