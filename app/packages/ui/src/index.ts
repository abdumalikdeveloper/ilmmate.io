// ═════════════════════════════════════════════════════════════
// @ilmmate/ui — public surface
// ═════════════════════════════════════════════════════════════

// ─── Phase 1 components ───
export { Button, buttonVariants, type ButtonProps } from './components/button'
export { Input, Textarea, type InputProps, type TextareaProps } from './components/input'
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  type CardProps,
} from './components/card'
export { Badge, Tag, type BadgeProps, type TagProps } from './components/badge'
export { Avatar, type AvatarProps } from './components/avatar'
export { AuraRing, type AuraRingProps } from './components/aura-ring'
export { NurCounter, formatNur, type NurCounterProps } from './components/nur-counter'
export {
  SunriseProgress,
  type SunriseProgressProps,
} from './components/sunrise-progress'
export {
  Skeleton,
  SkeletonParagraph,
  type SkeletonProps,
} from './components/skeleton'
export {
  RateLimitBanner,
  type RateLimitBannerProps,
} from './components/rate-limit-banner'

// ─── Phase 3 components ───
export { Label, type LabelProps } from './components/label'
export { Checkbox, type CheckboxProps } from './components/checkbox'
export { RadioGroup, RadioItem } from './components/radio-group'
export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
} from './components/select'
export { Tabs, TabsList, TabsTrigger, TabsContent } from './components/tabs'
export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogClose,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from './components/dialog'
export { Toaster, toast, type ToasterProps } from './components/toast'
export {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  useFormField,
  type FormProps,
} from './components/form'
export { AuthCard, AuthPage, type AuthCardProps } from './components/auth-card'
export { Stepper, type StepperProps } from './components/stepper'
export { OptionCard, type OptionCardProps } from './components/option-card'
export {
  PasswordStrength,
  type PasswordStrengthProps,
} from './components/password-strength'

// ─── Icons ───
export {
  SunriseIcon,
  AuraIcon,
  SparkIcon,
  PathIcon,
  ConstellationIcon,
  CardIcon,
  BookIcon,
  TelegramIcon,
  GoogleIcon,
} from './icons/brand'

// ─── Lib ───
export { cn } from './lib/cn'
export { auraColorVar, AURA_OPTIONS, AURA_LABELS_UZ, type Aura } from './lib/aura'

// ─── i18n ───
export { uz, type UzStrings } from './i18n/uz'
