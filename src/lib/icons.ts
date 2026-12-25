import {
  Award, Bell, Bot, Brain, Briefcase, Building2, Calendar, Camera, Check, Clock, Cloud, Code2, Coffee, Cpu, CreditCard,
  Database, Download, Flame, Gift, GitBranch, Globe, Heart, Home, Key, Laptop, Lightbulb, Link, Lock, Mail, MapPin,
  MessageCircle, Monitor, Moon, Music, Package, Percent, Phone, Play, Rocket, Search, Send, Server, Settings, Share2,
  Shield, ShoppingCart, Smartphone, Sparkles, Star, Sun, Tag, Target, Terminal, ThumbsUp, TrendingUp, Truck, Upload,
  User, Users, Wallet, Wand2, Wifi, Workflow, X, Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** The icon library: name, component and Hebrew search words. */
export const ICONS: Record<string, [LucideIcon, string]> = {
  rocket: [Rocket, 'טיל השקה סטארטאפ'], zap: [Zap, 'ברק מהיר חשמל'], sparkles: [Sparkles, 'ניצוצות קסם ai'],
  bot: [Bot, 'בוט רובוט ai'], brain: [Brain, 'מוח בינה מלאכותית ai'], wand: [Wand2, 'שרביט קסם אוטומציה'],
  workflow: [Workflow, 'תהליך אוטומציה זרימה'], code: [Code2, 'קוד פיתוח'], terminal: [Terminal, 'טרמינל קוד'],
  git: [GitBranch, 'גיט ענף קוד'], database: [Database, 'מסד נתונים דאטה'], server: [Server, 'שרת'],
  cloud: [Cloud, 'ענן'], cpu: [Cpu, 'מעבד שבב'], smartphone: [Smartphone, 'טלפון נייד אפליקציה'],
  laptop: [Laptop, 'מחשב נייד'], monitor: [Monitor, 'מסך מחשב'], wifi: [Wifi, 'רשת אינטרנט'],
  globe: [Globe, 'עולם אתר אינטרנט'], link: [Link, 'קישור'], lock: [Lock, 'מנעול אבטחה'],
  shield: [Shield, 'מגן אבטחה'], key: [Key, 'מפתח'], search: [Search, 'חיפוש'], settings: [Settings, 'הגדרות'],
  check: [Check, 'וי סימון אישור'], x: [X, 'איקס סגירה'], star: [Star, 'כוכב'], heart: [Heart, 'לב אהבה'],
  thumbs: [ThumbsUp, 'לייק אגודל'], award: [Award, 'פרס מדליה'], target: [Target, 'מטרה יעד'],
  trending: [TrendingUp, 'צמיחה גרף עלייה'], percent: [Percent, 'אחוז הנחה'], tag: [Tag, 'תג מחיר'],
  gift: [Gift, 'מתנה'], lightbulb: [Lightbulb, 'רעיון נורה'], flame: [Flame, 'אש חם'],
  phone: [Phone, 'טלפון'], mail: [Mail, 'מייל דואר'], message: [MessageCircle, 'הודעה צאט וואטסאפ'],
  send: [Send, 'שליחה'], share: [Share2, 'שיתוף'], bell: [Bell, 'פעמון התראה'], mappin: [MapPin, 'מיקום כתובת'],
  clock: [Clock, 'שעון זמן'], calendar: [Calendar, 'לוח שנה תאריך'], user: [User, 'משתמש אדם'],
  users: [Users, 'צוות אנשים'], briefcase: [Briefcase, 'תיק עסקים'], building: [Building2, 'בניין משרד'],
  home: [Home, 'בית'], cart: [ShoppingCart, 'עגלה קניות'], card: [CreditCard, 'כרטיס אשראי תשלום'],
  wallet: [Wallet, 'ארנק כסף'], truck: [Truck, 'משלוח משאית'], package: [Package, 'חבילה מוצר'],
  download: [Download, 'הורדה'], upload: [Upload, 'העלאה'], play: [Play, 'נגן וידאו'], camera: [Camera, 'מצלמה'],
  music: [Music, 'מוזיקה'], coffee: [Coffee, 'קפה'], sun: [Sun, 'שמש'], moon: [Moon, 'ירח לילה'],
}
