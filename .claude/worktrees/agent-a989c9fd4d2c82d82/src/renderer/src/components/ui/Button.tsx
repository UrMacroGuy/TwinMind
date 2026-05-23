import { forwardRef, ButtonHTMLAttributes, ReactNode } from 'react'
import { motion } from 'framer-motion'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
  children?: ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-white text-[#080808] font-medium shadow-btn-primary ' +
    'hover:bg-gray-50 hover:shadow-btn-primary-hover ' +
    'active:scale-[0.97] active:shadow-none',
  secondary:
    'bg-white/[0.04] border border-white/[0.08] text-white/58 ' +
    'hover:bg-white/[0.07] hover:border-white/[0.13] hover:text-white/78 ' +
    'shadow-inset-top-sm',
  ghost:
    'text-white/40 hover:text-white/70 hover:bg-white/[0.04]',
  danger:
    'bg-red-950/50 border border-red-900/40 text-red-300/80 ' +
    'hover:bg-red-900/50 hover:border-red-900/60 hover:text-red-300'
}

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-[13px] rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-[13px] rounded-xl gap-2.5'
}

const Spinner = () => (
  <svg
    className="h-3.5 w-3.5 animate-spin"
    viewBox="0 0 24 24"
    fill="none"
    strokeWidth="2.5"
    stroke="currentColor"
  >
    <path
      strokeLinecap="round"
      d="M12 2a10 10 0 1 0 10 10"
      strokeOpacity="0.3"
    />
    <path
      strokeLinecap="round"
      d="M12 2a10 10 0 0 1 10 10"
    />
  </svg>
)

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...props
}, ref) => {
  const isDisabled = disabled || loading

  return (
    <motion.button
      ref={ref}
      whileHover={isDisabled ? {} : { scale: variant === 'primary' ? 1.018 : 1.008, y: -0.5 }}
      whileTap={isDisabled ? {} : { scale: 0.97, y: 0 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center
        transition-all duration-150
        disabled:opacity-30 disabled:saturate-0 disabled:cursor-not-allowed disabled:pointer-events-none
        no-drag select-none
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      {...(props as React.ComponentProps<typeof motion.button>)}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </motion.button>
  )
})

Button.displayName = 'Button'
export default Button
