import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Layers,
  Map,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  PhoneCall,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";

// Same icon names the original used via <i data-lucide="...">.
const ICONS = {
  "arrow-right": ArrowRight,
  "check-circle-2": CheckCircle2,
  "chevron-down": ChevronDown,
  clock: Clock,
  "credit-card": CreditCard,
  layers: Layers,
  map: Map,
  "map-pin": MapPin,
  menu: Menu,
  "message-circle": MessageCircle,
  navigation: Navigation,
  "phone-call": PhoneCall,
  plus: Plus,
  search: Search,
  "shopping-bag": ShoppingBag,
  "sliders-horizontal": SlidersHorizontal,
  sparkles: Sparkles,
  upload: Upload,
  close: X,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const Cmp = ICONS[name];
  return <Cmp className={className} aria-hidden="true" />;
}
