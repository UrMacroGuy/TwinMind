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
    'font-medium text-white ' +
    'active:scale-[0.97]',
  secondary:
    'bg-transparent border border-white/[0.12] text-white/60 ' +
    'hover:border-white/[0.18] hover:text-white/80 ' +
    'transition-all duration-150',
  ghost:
    'text-white/40 hover:text-white/70 hover:bg-white/[0.04] transition-all duration-150',
  danger:
    'bg-transparent border border-red-900/50 text-red-400/70 ' +
    'hover:bg-red-950/40 hover:border-red-900/70 hover:text-red-300 transition-all duration-150'
}

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-[12px] rounded-[8px] gap-1.5',
  md: 'px-4 py-2 text-[13px] rounded-[8px] gap-2',
  lg: 'px-5 py-2.5 text-[13px] rounded-[8px] gap-2.5'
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

  const primaryStyle = variant === 'primary' ? {
    background: '#0071e3',
  } : {}

  return (
    <motion.button
      ref={ref}
      whileHover={isDisabled ? {} : { scale: variant === 'primary' ? 1.018 : 1.008, y: -0.5 }}
      whileTap={isDisabled ? {} : { scale: 0.97, y: 0 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      disabled={isDisabled}
      style={primaryStyle}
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
