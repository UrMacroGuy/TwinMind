import { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes, ReactNode, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'


interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  icon?: ReactNode
  error?: string
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  label, hint, icon, error, className = '', onFocus, onBlur, ...props
}, ref) => {
  const [focused, setFocused] = useState(false)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <motion.label
          className="text-[11px] text-white/35 font-medium"
          animate={{ color: focused ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.35)' }}
          transition={{ duration: 0.15 }}
        >
          {label}
        </motion.label>
      )}
      <div className="relative group">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25 pointer-events-none transition-colors duration-150 group-focus-within:text-white/42">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          onFocus={e => { setFocused(true); onFocus?.(e) }}
          onBlur={e => { setFocused(false); onBlur?.(e) }}
          className={`
            w-full bg-white/[0.04] border rounded-[8px]
            text-[13px] text-white/80 placeholder:text-white/22
            transition-all duration-150
            focus:outline-none
            ${icon ? 'pl-9' : 'pl-3'} pr-3 py-2
            ${error
              ? 'border-red-800/60 focus:border-red-700/80'
              : 'border-white/[0.08] focus:border-[#0071e3]/50'
            }
            ${focused && !error ? 'shadow-[0_0_0_3px_rgba(0,113,227,0.22)]' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
      <AnimatePresence mode="wait">
        {error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="text-[11px] text-red-400/80"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[11px] text-white/22"
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
})
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label, hint, error, className = '', onFocus, onBlur, ...props
}, ref) => {
  const [focused, setFocused] = useState(false)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <motion.label
          className="text-[11px] font-medium"
          animate={{ color: focused ? 'rgba(255,255,255,0.58)' : 'rgba(255,255,255,0.35)' }}
          transition={{ duration: 0.15 }}
        >
          {label}
        </motion.label>
      )}
      <div className="relative">
        <textarea
          ref={ref}
          onFocus={e => { setFocused(true); onFocus?.(e) }}
          onBlur={e => { setFocused(false); onBlur?.(e) }}
          className={`
            w-full bg-white/[0.04] border rounded-[8px]
            text-[13px] text-white/80 placeholder:text-white/22
            transition-all duration-150 resize-none
            focus:outline-none
            px-3 py-2.5
            ${error
              ? 'border-red-800/60 focus:border-red-700/80'
              : 'border-white/[0.08] focus:border-[#0071e3]/50'
            }
            ${focused && !error ? 'shadow-[0_0_0_3px_rgba(0,113,227,0.22)]' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
      <AnimatePresence mode="wait">
        {error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="text-[11px] text-red-400/80"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[11px] text-white/22"
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
})
Textarea.displayName = 'Textarea'
