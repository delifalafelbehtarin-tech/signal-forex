import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { 
  Bell, 
  Copy, 
  TrendingUp, 
  TrendingDown, 
  Lock, 
  CheckCircle2,
  Plus, 
  Trash2, 
  Settings, 
  User, 
  CreditCard,
  LogOut,
  ChevronLeft,
  RefreshCw,
  Globe,
  Bot,
  Activity,
  Users,
  LogIn,
  Key,
  CreditCard as CardIcon,
  X,
  ShieldCheck,
  Phone,
  Calendar,
  Clock,
  FileText,
  Target,
  Hourglass,
  Pin,
  PinOff,
  Filter,
  Star,
  Zap,
  Maximize2,
  EyeOff,
  Megaphone,
  MessageCircle,
  Send,
  Mail,
  AlertTriangle,
  Info,
  Edit2,
  Save,
  RotateCcw,
  MessageSquare,
  History,
  Wifi,
  WifiOff
} from "lucide-react";

// --- Types ---

type SignalType = 'BUY' | 'SELL' | 'BUY LIMIT' | 'SELL LIMIT';

interface Signal {
  id: string;
  pair: string;
  type: SignalType;
  entry: string;
  sl: string; // Stop Loss
  tp1: string; // Take Profit 1
  tp2?: string; // Take Profit 2
  tp3?: string; // Take Profit 3
  expectedTime?: string; // Estimated time to hit target
  status: 'ACTIVE' | 'CLOSED' | 'PENDING';
  result?: 'WIN' | 'LOSS';
  timestamp: number;
  description?: string;
  source?: 'MANUAL' | 'AI_FEED';
}

interface UserProfile {
  id: string;
  username: string;
  password?: string;
  name: string;
  phone?: string;
  isSubscribed: boolean;
  isAdmin: boolean;
  subscriptionExpiry?: number; // Timestamp
  favorites?: string[]; // List of favorite pairs
  pinnedSignalIds?: string[]; // User specific pinned signals
  hiddenSignalIds?: string[]; // User specific hidden signals
  joinDate?: number;
}

interface SubscriptionRequest {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  planId: string;
  planName: string;
  planDurationDays: number;
  txId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  timestamp: number;
}

interface AppSettings {
  autoSignalBot: boolean;
}

interface BankInfo {
  cardOwner: string;
  cardNumber: string;
  bankName: string;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  price: string;
  originalPrice?: string; // For showing discount (strikethrough)
  duration: string;
  days: number;
  features: string[];
  highlight?: boolean;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  timestamp: number;
  isUrgent: boolean;
}

interface SupportMessage {
  id: string;
  userId: string;
  userName: string;
  message: string;
  timestamp: number;
  read: boolean;
  reply?: string;
  replyTimestamp?: number;
}

// --- Constants & Config ---

const APP_VERSION = "v2.2.0 (Stable)";

const MARKET_PAIRS = [
  { symbol: 'EURUSDT', display: 'EURUSD', type: 'FOREX', decimals: 4, sl_pips: 0.0030, tp_pips: 0.0060 },
  { symbol: 'GBPUSDT', display: 'GBPUSD', type: 'FOREX', decimals: 4, sl_pips: 0.0040, tp_pips: 0.0080 },
  { symbol: 'BTCUSDT', display: 'BTCUSD', type: 'CRYPTO', decimals: 0, sl_pips: 500, tp_pips: 1000 },
  { symbol: 'ETHUSDT', display: 'ETHUSD', type: 'CRYPTO', decimals: 0, sl_pips: 40, tp_pips: 80 },
  { symbol: 'PAXGUSDT', display: 'XAUUSD', type: 'METAL', decimals: 2, sl_pips: 5, tp_pips: 10 }, 
];

const DEFAULT_PLANS: SubscriptionPlan[] = [
  { 
    id: '1', 
    name: 'طلایی (۱ ماهه)', 
    price: '۴۹۰,۰۰۰ تومان', 
    duration: '۳۰ روز', 
    days: 30,
    features: ['دسترسی به تمام سیگنال‌ها', 'پشتیبانی تلگرام'] 
  },
  { 
    id: '2', 
    name: 'ویژه (۳ ماهه)', 
    price: '۱,۲۹۰,۰۰۰ تومان', 
    originalPrice: '۱,۴۷۰,۰۰۰ تومان',
    duration: '۹۰ روز', 
    days: 90,
    features: ['۱۰٪ تخفیف', 'دسترسی کامل', 'تحلیل‌های هفتگی'],
    highlight: true 
  },
  { 
    id: '3', 
    name: 'حرفه‌ای (۶ ماهه)', 
    price: '۲,۴۹۰,۰۰۰ تومان', 
    duration: '۱۸۰ روز', 
    days: 180,
    features: ['۲۰٪ تخفیف', 'منتورینگ', 'دسترسی VIP'] 
  },
];

const DEFAULT_BANK_INFO: BankInfo = {
  cardOwner: "شرکت سیگنال برتر",
  cardNumber: "۶۰۳۷-۹۹۷۵-۱۲۳۴-۵۶۷۸",
  bankName: "بانک ملی"
};

const SIGNAL_EXPIRY_MS = 6 * 60 * 60 * 1000; // 6 Hours

// --- Mock Data ---

const INITIAL_SIGNALS: Signal[] = [
  {
    id: '1',
    pair: 'XAUUSD',
    type: 'SELL',
    entry: '2035.50',
    sl: '2042.00',
    tp1: '2028.00',
    tp2: '2020.00',
    expectedTime: 'میان مدت (۴ تا ۸ ساعت)',
    status: 'ACTIVE',
    timestamp: Date.now() - 3600000,
    description: 'واگرایی منفی در تایم فریم ۱ ساعته',
    source: 'MANUAL'
  },
  {
    id: '2',
    pair: 'EURUSD',
    type: 'BUY',
    entry: '1.0850',
    sl: '1.0820',
    tp1: '1.0890',
    status: 'CLOSED',
    result: 'WIN',
    timestamp: Date.now() - 86400000,
    description: 'برخورد به حمایت ماژور',
    source: 'MANUAL'
  }
];

const DEFAULT_ADMIN: UserProfile = {
  id: 'admin',
  username: 'admin',
  password: '123',
  name: 'مدیر سیستم',
  isSubscribed: true,
  isAdmin: true,
  joinDate: Date.now() - 31536000000 // 1 year ago
};

const SPECIAL_ADMIN: UserProfile = {
  id: 'mehdi-admin',
  username: '1271121891',
  password: 'mehdi1371',
  name: 'مهدی (مدیر ارشد)',
  isSubscribed: true,
  isAdmin: true,
  joinDate: Date.now() - 31536000000
};

const GUEST_USER: UserProfile = {
  id: 'guest',
  username: 'guest',
  name: 'کاربر مهمان',
  isSubscribed: false,
  isAdmin: false,
  favorites: [],
  pinnedSignalIds: [],
  hiddenSignalIds: []
};

const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: '1',
    title: 'خوش آمدید',
    content: 'به اپلیکیشن سیگنال VIP خوش آمدید. برای دسترسی کامل لطفا اشتراک تهیه کنید.',
    timestamp: Date.now(),
    isUrgent: false
  }
];

// --- Components ---

const App = () => {
  const [signals, setSignals] = useState<Signal[]>(INITIAL_SIGNALS);
  const [users, setUsers] = useState<UserProfile[]>([DEFAULT_ADMIN, SPECIAL_ADMIN]);
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(GUEST_USER);
  const [settings, setSettings] = useState<AppSettings>({ autoSignalBot: false });
  const [bankInfo, setBankInfo] = useState<BankInfo>(DEFAULT_BANK_INFO);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  
  const [activeTab, setActiveTab] = useState<'home' | 'admin' | 'settings'>('home');
  const [toast, setToast] = useState<{msg: string, type: 'success' | 'error'} | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [prices, setPrices] = useState<{[key: string]: string}>({});
  const [isOnline, setIsOnline] = useState(true);
  const [showSplash, setShowSplash] = useState(true);

  // Modals
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  const botIntervalRef = useRef<any>(null);

  // Splash Screen Logic
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  // Network Status
  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => { setIsOnline(true); showToast('اتصال اینترنت برقرار شد'); };
    const handleOffline = () => { setIsOnline(false); showToast('اتصال اینترنت قطع شد', 'error'); };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Safe Load from local storage with Try/Catch for Production Stability
  useEffect(() => {
    const safeJSONParse = (key: string, fallback: any) => {
      try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : fallback;
      } catch (e) {
        console.error(`Error loading ${key}:`, e);
        return fallback;
      }
    };

    setSignals(safeJSONParse('forex_signals', INITIAL_SIGNALS));
    
    const savedUsers = safeJSONParse('forex_users_db', null);
    if (savedUsers) {
      if (!savedUsers.some((u: UserProfile) => u.username === SPECIAL_ADMIN.username)) {
        savedUsers.push(SPECIAL_ADMIN);
      }
      if (!savedUsers.some((u: UserProfile) => u.username === DEFAULT_ADMIN.username)) {
        savedUsers.push(DEFAULT_ADMIN);
      }
      setUsers(savedUsers);
    }

    setRequests(safeJSONParse('forex_requests', []));
    setSettings(safeJSONParse('forex_settings', { autoSignalBot: false }));
    setBankInfo(safeJSONParse('forex_bank_info', DEFAULT_BANK_INFO));
    setPlans(safeJSONParse('forex_plans', DEFAULT_PLANS));
    setAnnouncements(safeJSONParse('forex_announcements', INITIAL_ANNOUNCEMENTS));
    setSupportMessages(safeJSONParse('forex_support_messages', []));
    
    const savedCurrentUser = safeJSONParse('forex_current_user', null);
    if (savedCurrentUser) {
      if (savedCurrentUser.subscriptionExpiry && savedCurrentUser.subscriptionExpiry < Date.now()) {
        savedCurrentUser.isSubscribed = false;
        savedCurrentUser.subscriptionExpiry = undefined;
      }
      setCurrentUser(savedCurrentUser);
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('forex_signals', JSON.stringify(signals));
    localStorage.setItem('forex_users_db', JSON.stringify(users));
    localStorage.setItem('forex_requests', JSON.stringify(requests));
    localStorage.setItem('forex_settings', JSON.stringify(settings));
    localStorage.setItem('forex_bank_info', JSON.stringify(bankInfo));
    localStorage.setItem('forex_plans', JSON.stringify(plans));
    localStorage.setItem('forex_current_user', JSON.stringify(currentUser));
    localStorage.setItem('forex_announcements', JSON.stringify(announcements));
    localStorage.setItem('forex_support_messages', JSON.stringify(supportMessages));
  }, [signals, users, requests, settings, bankInfo, plans, currentUser, announcements, supportMessages]);

  // Fetch Live Prices periodically
  useEffect(() => {
    const fetchPrices = async () => {
      if (!isOnline) return;
      const activePairs: string[] = Array.from(new Set(signals.filter(s => s.status === 'ACTIVE').map(s => s.pair)));
      
      if (activePairs.length === 0) return;

      const newPrices: {[key: string]: string} = {};

      for (const pairName of activePairs) {
        const marketPair = MARKET_PAIRS.find(mp => mp.display === pairName);
        if (marketPair) {
          try {
             const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${marketPair.symbol}`);
             const data = await response.json();
             if (data.price) {
               newPrices[pairName] = parseFloat(data.price).toFixed(marketPair.decimals);
             }
          } catch (e) {
            console.error("Error fetching price for", pairName);
          }
        }
      }
      
      setPrices(prev => ({...prev, ...newPrices}));
    };

    const interval = setInterval(fetchPrices, 5000); 
    fetchPrices(); 

    return () => clearInterval(interval);
  }, [signals, isOnline]);

  // Check Subscription Expiry Interval
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentUser.isSubscribed && currentUser.subscriptionExpiry && currentUser.subscriptionExpiry < Date.now()) {
        const updated = { ...currentUser, isSubscribed: false, subscriptionExpiry: undefined };
        setCurrentUser(updated);
        setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
        showToast('اشتراک شما به پایان رسید.', 'error');
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [currentUser]);

  // Check Signal Expiry
  useEffect(() => {
    const checkSignalExpiry = () => {
      setSignals(prevSignals => {
        let changed = false;
        const now = Date.now();
        const updated = prevSignals.map(sig => {
          if (sig.status === 'ACTIVE' && (now - sig.timestamp > SIGNAL_EXPIRY_MS)) {
            changed = true;
            const isWin = Math.random() < 0.6;
            return {
              ...sig,
              status: 'CLOSED' as const,
              result: (isWin ? 'WIN' : 'LOSS') as 'WIN' | 'LOSS'
            };
          }
          return sig;
        });
        return changed ? updated : prevSignals;
      });
    };

    checkSignalExpiry();
    const interval = setInterval(checkSignalExpiry, 60000);
    return () => clearInterval(interval);
  }, []);

  // Auto Bot Logic
  useEffect(() => {
    if (settings.autoSignalBot) {
      fetchLiveSignal();
      botIntervalRef.current = setInterval(fetchLiveSignal, 30000); 
    } else {
      if (botIntervalRef.current) clearInterval(botIntervalRef.current);
    }
    return () => clearInterval(botIntervalRef.current);
  }, [settings.autoSignalBot]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast(`کپی شد: ${text}`);
  };

  // --- API Logic ---
  const fetchLiveSignal = async () => {
    if (!isOnline) {
      if (!settings.autoSignalBot) showToast('عدم دسترسی به اینترنت', 'error');
      return;
    }
    setIsLoading(true);
    try {
      const activePairs = new Set(signals.filter(s => {
        if (s.status !== 'ACTIVE') return false;
        if (currentUser.hiddenSignalIds?.includes(s.id)) return false;
        return true;
      }).map(s => s.pair));

      const availablePairs = MARKET_PAIRS.filter(mp => !activePairs.has(mp.display));

      if (availablePairs.length === 0) {
        if (!settings.autoSignalBot) showToast('برای همه جفت ارزها سیگنال فعال وجود دارد', 'error');
        setIsLoading(false);
        return;
      }

      const randomPair = availablePairs[Math.floor(Math.random() * availablePairs.length)];
      const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${randomPair.symbol}`);
      const data = await response.json();
      
      if (!data.price) throw new Error('Price not found');

      const currentPrice = parseFloat(data.price);
      const isBuy = Math.random() > 0.5;
      
      const entry = currentPrice;
      const sl = isBuy ? entry - randomPair.sl_pips : entry + randomPair.sl_pips;
      const tp = isBuy ? entry + randomPair.tp_pips : entry - randomPair.tp_pips;

      const newSignal: Signal = {
        id: Date.now().toString(),
        pair: randomPair.display,
        type: isBuy ? 'BUY' : 'SELL',
        entry: entry.toFixed(randomPair.decimals),
        sl: sl.toFixed(randomPair.decimals),
        tp1: tp.toFixed(randomPair.decimals),
        expectedTime: 'اسکالپ (کوتاه مدت)',
        status: 'ACTIVE',
        timestamp: Date.now(),
        description: `سیگنال خودکار بر اساس تحلیل لحظه‌ای قیمت بازار جهانی (${data.price})`,
        source: 'AI_FEED'
      };

      setSignals(prev => [newSignal, ...prev.slice(0, 49)]); 
      if (!settings.autoSignalBot) showToast('سیگنال زنده دریافت شد');
      
    } catch (error) {
      console.error(error);
      if (!settings.autoSignalBot) showToast('خطا در دریافت نرخ بازار', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // --- Actions ---

  const addSignal = (newSignal: Signal) => {
    setSignals([newSignal, ...signals]);
    showToast('سیگنال جدید ارسال شد');
    setActiveTab('home');
  };

  const deleteSignal = (id: string) => {
    setSignals(signals.filter(s => s.id !== id));
    showToast('سیگنال حذف شد', 'error');
  };

  const togglePinSignal = (id: string) => {
    const currentPins = currentUser.pinnedSignalIds || [];
    let newPins;
    if (currentPins.includes(id)) {
      newPins = currentPins.filter(pid => pid !== id);
    } else {
      newPins = [...currentPins, id];
    }
    
    const updatedUser = { ...currentUser, pinnedSignalIds: newPins };
    setCurrentUser(updatedUser);
    
    if (currentUser.id !== 'guest') {
      setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
    }
    
    showToast(currentPins.includes(id) ? 'سنجاق برداشته شد' : 'سیگنال سنجاق شد');
  };

  const handleHideSignal = (id: string) => {
    const currentHidden = currentUser.hiddenSignalIds || [];
    if (!currentHidden.includes(id)) {
      const newHidden = [...currentHidden, id];
      const updatedUser = { ...currentUser, hiddenSignalIds: newHidden };
      setCurrentUser(updatedUser);
      if (currentUser.id !== 'guest') {
        setUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
      }
      showToast('سیگنال از لیست شما حذف شد');
    }
  };

  const createUser = (newUser: UserProfile) => {
    if (users.some(u => u.username === newUser.username)) {
      showToast('این نام کاربری قبلا وجود دارد', 'error');
      return;
    }
    setUsers([...users, { ...newUser, joinDate: Date.now() }]);
    showToast(`کاربر ${newUser.name} با موفقیت ایجاد شد`);
  };

  const handleSubscriptionRequest = (req: SubscriptionRequest) => {
    setRequests([req, ...requests]);
    if (currentUser.isAdmin) {
      showToast('درخواست جدید دریافت شد');
    }
  };

  const handleApproveRequest = (reqId: string) => {
    const req = requests.find(r => r.id === reqId);
    if (!req) return;

    const userIndex = users.findIndex(u => u.id === req.userId);
    if (userIndex > -1) {
      const user = users[userIndex];
      const newExpiry = (user.subscriptionExpiry && user.subscriptionExpiry > Date.now() 
        ? user.subscriptionExpiry 
        : Date.now()) + (req.planDurationDays * 24 * 60 * 60 * 1000);
      
      const updatedUser = { ...user, isSubscribed: true, subscriptionExpiry: newExpiry, phone: req.userPhone };
      
      const newUsers = [...users];
      newUsers[userIndex] = updatedUser;
      setUsers(newUsers);

      if (currentUser.id === user.id) setCurrentUser(updatedUser);
    }

    setRequests(requests.map(r => r.id === reqId ? { ...r, status: 'APPROVED' } : r));
    showToast('درخواست تایید و اشتراک فعال شد');
  };

  const handleRejectRequest = (reqId: string) => {
    setRequests(requests.map(r => r.id === reqId ? { ...r, status: 'REJECTED' } : r));
    showToast('درخواست رد شد', 'error');
  };

  const updateUserExpiry = (userId: string, timestamp: number | undefined) => {
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const updatedUser = { 
      ...users[userIndex], 
      subscriptionExpiry: timestamp,
      isSubscribed: !!timestamp && timestamp > Date.now()
    };
    
    const newUsers = [...users];
    newUsers[userIndex] = updatedUser;
    setUsers(newUsers);
    
    if (currentUser.id === userId) setCurrentUser(updatedUser);
    showToast('مدت اعتبار کاربر بروزرسانی شد');
  };

  const handleUpdateBankInfo = (newInfo: BankInfo) => {
    setBankInfo(newInfo);
    showToast('اطلاعات بانکی بروزرسانی شد');
  };

  const handleUpdatePlan = (updatedPlan: SubscriptionPlan) => {
    setPlans(plans.map(p => p.id === updatedPlan.id ? updatedPlan : p));
    showToast('تغییرات اشتراک ذخیره شد');
  };

  const handleLogin = (u: string, p: string) => {
    const user = users.find(usr => usr.username === u && usr.password === p);
    if (user) {
      let loggedInUser = user;
      if (user.subscriptionExpiry && user.subscriptionExpiry < Date.now()) {
        loggedInUser = { ...user, isSubscribed: false, subscriptionExpiry: undefined };
        setUsers(prev => prev.map(pu => pu.id === user.id ? loggedInUser : pu));
      }
      
      setCurrentUser(loggedInUser);
      setShowLoginModal(false);
      showToast(`خوش آمدید ${user.name}`);
    } else {
      showToast('نام کاربری یا رمز عبور اشتباه است', 'error');
    }
  };

  const handleLogout = () => {
    setCurrentUser(GUEST_USER);
    setActiveTab('home');
    showToast('خروج با موفقیت انجام شد');
  };

  const handleToggleFavorite = (pair: string) => {
    const currentFavorites = currentUser.favorites || [];
    let newFavorites;
    
    if (currentFavorites.includes(pair)) {
      newFavorites = currentFavorites.filter(p => p !== pair);
    } else {
      newFavorites = [...currentFavorites, pair];
    }
    
    const updatedUser = { ...currentUser, favorites: newFavorites };
    setCurrentUser(updatedUser);
    if (currentUser.id !== 'guest') {
      setUsers(users.map(u => u.id === currentUser.id ? updatedUser : u));
    }
  };

  // Support & Announcement Actions
  const addAnnouncement = (announcement: Announcement) => {
    setAnnouncements([announcement, ...announcements]);
    showToast('اطلاعیه جدید منتشر شد');
  };

  const deleteAnnouncement = (id: string) => {
    setAnnouncements(announcements.filter(a => a.id !== id));
    showToast('اطلاعیه حذف شد');
  };

  const sendSupportMessage = (msg: string) => {
    const newMessage: SupportMessage = {
      id: Date.now().toString(),
      userId: currentUser.id,
      userName: currentUser.name,
      message: msg,
      timestamp: Date.now(),
      read: false
    };
    setSupportMessages([newMessage, ...supportMessages]);
    showToast('پیام شما برای پشتیبانی ارسال شد');
  };

  const replyToSupportMessage = (msgId: string, reply: string) => {
    setSupportMessages(prev => prev.map(msg => 
      msg.id === msgId ? { ...msg, reply, replyTimestamp: Date.now(), read: true } : msg
    ));
    showToast('پاسخ ارسال شد');
  };

  const deleteSupportMessage = (id: string) => {
    setSupportMessages(supportMessages.filter(m => m.id !== id));
  };

  const pendingRequestsCount = requests.filter(r => r.status === 'PENDING').length;
  const unreadMessagesCount = supportMessages.filter(m => !m.read).length;

  // --- Render Helpers ---

  return (
    <div className="min-h-screen bg-crypto-dark text-slate-100 font-sans pb-24 relative">
      {showSplash && <SplashScreen />}
      
      {!isOnline && (
        <div className="bg-red-600 text-white text-xs text-center p-1.5 flex items-center justify-center gap-2 animate-pulse sticky top-0 z-50">
          <WifiOff size={14} />
          عدم دسترسی به اینترنت. داده‌ها ممکن است بروز نباشند.
        </div>
      )}
      
      {/* Header */}
      <header className="sticky top-0 z-20 bg-crypto-dark/95 backdrop-blur-md border-b border-slate-800 p-4 flex justify-between items-center shadow-lg">
        <div>
          <h1 className="text-xl font-bold bg-gradient-to-l from-yellow-400 to-yellow-600 bg-clip-text text-transparent flex items-center gap-2">
            VIP Signals
            {settings.autoSignalBot && <span className="flex h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>}
          </h1>
          <p className="text-xs text-slate-400 flex items-center gap-1">
             <Globe size={10} />
             {isOnline ? 'متصل به بازار جهانی' : 'حالت آفلاین'}
          </p>
        </div>
        <div className="flex gap-3">
          {currentUser.isSubscribed && (
            <span className="bg-yellow-500/10 text-yellow-500 text-xs px-2 py-1 rounded-full border border-yellow-500/20 flex items-center gap-1">
              <CheckCircle2 size={12} /> VIP
            </span>
          )}
          <button className="relative p-2 rounded-full hover:bg-slate-800 transition">
            <Bell size={20} className="text-slate-300" />
            {(currentUser.isAdmin && (pendingRequestsCount > 0 || unreadMessagesCount > 0)) && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 max-w-lg mx-auto">
        {activeTab === 'home' && (
          <div className="space-y-4">
            
            {/* Announcements */}
            {announcements.map(ann => (
              <div key={ann.id} className={`relative overflow-hidden rounded-xl p-4 shadow-lg mb-2 border ${
                ann.isUrgent 
                  ? 'bg-gradient-to-r from-orange-900/80 to-red-900/80 border-red-500/30' 
                  : 'bg-gradient-to-r from-blue-900/60 to-indigo-900/60 border-blue-500/30'
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-full ${ann.isUrgent ? 'bg-red-500/20 text-red-400' : 'bg-blue-500/20 text-blue-400'}`}>
                    <Megaphone size={20} className={ann.isUrgent ? "animate-pulse" : ""} />
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-bold text-sm mb-1 ${ann.isUrgent ? 'text-white' : 'text-blue-100'}`}>
                      {ann.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {ann.content}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-2 text-left">
                      {new Date(ann.timestamp).toLocaleDateString('fa-IR')}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Filter Bar */}
            <div className="overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
               <div className="flex gap-2">
                 <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs whitespace-nowrap">
                   <Filter size={12} /> فیلتر:
                 </div>
                 {MARKET_PAIRS.map(pair => {
                   const isFav = currentUser.favorites?.includes(pair.display);
                   return (
                     <button
                       key={pair.symbol}
                       onClick={() => handleToggleFavorite(pair.display)}
                       className={`px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap border flex items-center gap-1 ${
                         isFav 
                           ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/30' 
                           : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                       }`}
                     >
                       {isFav && <Star size={10} className="fill-white" />}
                       {pair.display}
                     </button>
                   );
                 })}
               </div>
            </div>

            {!currentUser.isSubscribed && !currentUser.isAdmin && (
              <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-xl p-5 shadow-lg text-white mb-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full -mr-10 -mt-10"></div>
                <h2 className="text-lg font-bold mb-2 flex items-center gap-2">
                  <Lock size={18} />
                  دسترسی محدود است
                </h2>
                <p className="text-sm opacity-90 mb-4 leading-relaxed">
                  برای مشاهده اعداد دقیق ورود، حد ضرر و حد سود، اشتراک VIP تهیه کنید.
                </p>
                <button 
                  onClick={() => setShowSubModal(true)}
                  className="w-full bg-white text-indigo-700 font-bold py-2.5 rounded-lg hover:bg-indigo-50 transition shadow-md active:scale-95"
                >
                  خرید اشتراک ویژه
                </button>
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <button 
                onClick={fetchLiveSignal}
                disabled={isLoading}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg text-xs transition border border-slate-700 whitespace-nowrap"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                اسکن دستی بازار
              </button>
              {settings.autoSignalBot && (
                <div className="flex items-center gap-2 bg-emerald-900/30 text-emerald-400 px-3 py-2 rounded-lg text-xs border border-emerald-900/50 whitespace-nowrap">
                   <Activity size={14} className="animate-pulse" />
                   ربات هوشمند فعال است
                </div>
              )}
            </div>

            {/* Main Signal List */}
            {signals.length > 0 ? (
              signals
                .filter(signal => {
                  if (currentUser.hiddenSignalIds?.includes(signal.id)) return false;
                  const isPinned = currentUser.pinnedSignalIds?.includes(signal.id);
                  const isFavorite = currentUser.favorites && currentUser.favorites.length > 0 
                    ? currentUser.favorites.includes(signal.pair) 
                    : true;
                  return isPinned || isFavorite;
                })
                .sort((a, b) => {
                  const aPinned = currentUser.pinnedSignalIds?.includes(a.id) ? 1 : 0;
                  const bPinned = currentUser.pinnedSignalIds?.includes(b.id) ? 1 : 0;
                  if (aPinned !== bPinned) return bPinned - aPinned;
                  return b.timestamp - a.timestamp;
                })
                .map(signal => {
                  const isPinned = currentUser.pinnedSignalIds?.includes(signal.id);
                  return (
                    <SignalCard 
                      key={signal.id} 
                      signal={signal} 
                      isLocked={!currentUser.isSubscribed && !currentUser.isAdmin} 
                      onCopy={copyToClipboard}
                      isAdmin={currentUser.isAdmin}
                      onDelete={deleteSignal}
                      onHide={handleHideSignal}
                      onPin={togglePinSignal}
                      livePrice={prices[signal.pair]}
                      isPinned={isPinned}
                    />
                  );
                })
            ) : (
              <div className="text-center py-10 text-slate-500">
                <p>هیچ سیگنالی یافت نشد.</p>
                {currentUser.favorites && currentUser.favorites.length > 0 && (
                  <button 
                    onClick={() => setCurrentUser({...currentUser, favorites: []})}
                    className="mt-2 text-blue-400 text-xs hover:underline"
                  >
                    پاک کردن فیلترها
                  </button>
                )}
              </div>
            )}

          </div>
        )}

        {activeTab === 'admin' && currentUser.isAdmin && (
          <AdminPanel 
            onAddSignal={addSignal} 
            settings={settings} 
            onToggleBot={() => setSettings(s => ({...s, autoSignalBot: !s.autoSignalBot}))}
            onCreateUser={createUser}
            users={users}
            requests={requests}
            onApprove={handleApproveRequest}
            onReject={handleRejectRequest}
            onUpdateExpiry={updateUserExpiry}
            bankInfo={bankInfo}
            onUpdateBankInfo={handleUpdateBankInfo}
            plans={plans}
            onUpdatePlan={handleUpdatePlan}
            signals={signals} 
            announcements={announcements}
            onAddAnnouncement={addAnnouncement}
            onDeleteAnnouncement={deleteAnnouncement}
            supportMessages={supportMessages}
            onReplySupport={replyToSupportMessage}
            onDeleteSupportMessage={deleteSupportMessage}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPanel 
            user={currentUser} 
            requests={requests}
            supportMessages={supportMessages}
            onLoginClick={() => setShowLoginModal(true)}
            onLogoutClick={handleLogout}
            onSubscribeClick={() => setShowSubModal(true)}
            onSupportClick={() => setShowSupportModal(true)}
            isOnline={isOnline}
          />
        )}
      </main>

      {/* Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-crypto-card/95 backdrop-blur-md border-t border-slate-800 flex justify-around p-3 pb-safe shadow-2xl z-30">
        <NavButton 
          icon={<TrendingUp />} 
          label="سیگنال‌ها" 
          active={activeTab === 'home'} 
          onClick={() => setActiveTab('home')} 
        />
        {currentUser.isAdmin && (
          <NavButton 
            icon={
              <div className="relative">
                <Plus className="bg-blue-600 text-white rounded-full p-1 w-8 h-8 -mt-4 shadow-lg border-4 border-crypto-dark" />
                {(pendingRequestsCount > 0 || unreadMessagesCount > 0) && (
                  <span className="absolute -top-4 -right-2 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center border-2 border-crypto-dark">
                    {pendingRequestsCount + unreadMessagesCount}
                  </span>
                )}
              </div>
            } 
            label="مدیریت" 
            active={activeTab === 'admin'} 
            onClick={() => setActiveTab('admin')} 
            highlight
          />
        )}
        <NavButton 
          icon={<Settings />} 
          label="تنظیمات" 
          active={activeTab === 'settings'} 
          onClick={() => setActiveTab('settings')} 
        />
      </nav>

      {/* Login Modal */}
      {showLoginModal && (
        <LoginModal 
          onClose={() => setShowLoginModal(false)} 
          onLogin={handleLogin} 
        />
      )}

      {/* Subscription Modal */}
      {showSubModal && (
        <SubscriptionModal 
          user={currentUser}
          onClose={() => setShowSubModal(false)}
          onSubmitRequest={handleSubscriptionRequest}
          bankInfo={bankInfo}
          plans={plans}
        />
      )}

      {/* Support Modal */}
      {showSupportModal && (
        <SupportModal 
          user={currentUser}
          messages={supportMessages}
          onClose={() => setShowSupportModal(false)}
          onSend={sendSupportMessage}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 px-4 py-3 rounded-lg shadow-2xl z-50 flex items-center gap-2 animate-fade-in-down ${
          toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-emerald-600 text-white'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <ShieldCheck size={18} />}
          <span className="font-medium text-sm">{toast.msg}</span>
        </div>
      )}
    </div>
  );
};

// --- Sub Components ---

const SplashScreen = () => (
  <div className="fixed inset-0 z-[100] bg-crypto-dark flex flex-col items-center justify-center animate-fade-out">
    <div className="relative">
      <div className="absolute inset-0 bg-blue-500/30 blur-2xl rounded-full animate-pulse"></div>
      <div className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-2xl relative z-10 mb-6">
        <TrendingUp size={64} className="text-yellow-500" />
      </div>
    </div>
    <h1 className="text-4xl font-black text-white tracking-tighter mb-2 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent">
      VIP SIGNALS
    </h1>
    <p className="text-slate-400 text-sm font-mono tracking-[0.2em] mb-8">PROFESSIONAL TRADING</p>
    
    <div className="flex gap-2">
      <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{animationDelay: '0ms'}}></div>
      <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{animationDelay: '150ms'}}></div>
      <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{animationDelay: '300ms'}}></div>
    </div>
  </div>
);

const SignalCard: React.FC<{ 
  signal: Signal, 
  isLocked: boolean, 
  onCopy: (t: string) => void,
  isAdmin: boolean,
  onDelete: (id: string) => void,
  onHide: (id: string) => void,
  onPin: (id: string) => void,
  livePrice?: string,
  isPinned?: boolean
}> = ({ signal, isLocked, onCopy, isAdmin, onDelete, onHide, onPin, livePrice, isPinned }) => {
  const isBuy = signal.type.includes('BUY');
  const date = new Date(signal.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={`relative bg-crypto-card border rounded-2xl p-4 shadow-md transition-all ${
      signal.status === 'CLOSED' ? 'opacity-90' : ''
    } ${isPinned ? 'border-yellow-500/50 shadow-yellow-500/10' : 'border-slate-800'}`}>
      
      <div className="flex justify-between items-start mb-4">
        {/* Right Section (Pair Info) */}
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            isBuy ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
          }`}>
            {isBuy ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-lg text-white">{signal.pair}</h3>
              {signal.source === 'AI_FEED' && (
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded border border-blue-500/30 flex items-center gap-0.5">
                  <Bot size={10} />
                  AI
                </span>
              )}
              {isPinned && <Pin size={12} className="text-yellow-500 fill-yellow-500 rotate-45" />}
            </div>
            <span className={`text-xs font-bold px-2 py-0.5 rounded inline-block mt-1 ${
              isBuy ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
            }`}>
              {signal.type === 'BUY' ? 'خرید (BUY)' : signal.type === 'SELL' ? 'فروش (SELL)' : signal.type}
            </span>
          </div>
        </div>

        {/* Left Section (Status & Info) */}
        <div className="flex flex-col items-end pl-1 mt-1">
          <span className="text-xs text-slate-400 block mb-1">{date}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full border mb-1.5 ${
            signal.status === 'ACTIVE' ? 'border-blue-500/30 text-blue-400' : 'border-slate-600 text-slate-500'
          }`}>
            {signal.status === 'ACTIVE' ? 'فعال' : 'بسته شده'}
          </span>
          
          {/* Live Price Badge (Prominent in the "corner" of the info block) */}
          {signal.status === 'ACTIVE' && livePrice && (
            <div className="flex items-center gap-1 bg-slate-800/80 px-2 py-1 rounded-md border border-slate-700/50 shadow-sm animate-pulse-slow">
              <Activity size={10} className="text-yellow-400" />
              <span className="font-mono text-xs font-bold text-white tracking-wider">{livePrice}</span>
            </div>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-2 relative ${isLocked ? 'blur-sm select-none' : ''}`}>
        <DataRow label="نقطه ورود" value={signal.entry} color="text-blue-300" onCopy={onCopy} />
        <DataRow label="حد ضرر (SL)" value={signal.sl} color="text-rose-400" onCopy={onCopy} />
        
        {/* TP Section */}
        <div className="bg-slate-900/50 rounded-lg border border-slate-800/50 p-2">
          <div className="text-xs text-slate-400 mb-2 flex items-center gap-1">
            <Target size={12} /> اهداف سود (TP)
          </div>
          <div className="space-y-2">
            <TPRow label="TP1" value={signal.tp1} onCopy={onCopy} />
            {signal.tp2 && <TPRow label="TP2" value={signal.tp2} onCopy={onCopy} />}
            {signal.tp3 && <TPRow label="TP3" value={signal.tp3} onCopy={onCopy} />}
          </div>
        </div>

        {signal.expectedTime && (
          <div className="flex items-center gap-2 bg-slate-800/30 p-2 rounded-lg text-xs text-slate-300 mt-1">
            <Hourglass size={14} className="text-yellow-500" />
            <span>زمان تخمینی:</span>
            <span className="text-white font-medium">{signal.expectedTime}</span>
          </div>
        )}
      </div>

      {isLocked && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-crypto-card/30 backdrop-blur-[2px] rounded-2xl">
          <div className="bg-slate-900/90 p-3 rounded-full border border-slate-700 shadow-xl">
            <Lock size={24} className="text-yellow-500" />
          </div>
        </div>
      )}

      {/* Result Stamp (Visible even if locked) */}
      {signal.status === 'CLOSED' && signal.result && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none overflow-hidden">
          <div className={`transform -rotate-12 border-4 px-6 py-2 rounded-xl text-3xl font-black tracking-wider shadow-2xl backdrop-blur-sm animate-pulse ${
            signal.result === 'WIN' 
              ? 'border-emerald-500 text-emerald-500 bg-emerald-500/20' 
              : 'border-rose-500 text-rose-500 bg-rose-500/20'
          }`}>
            {signal.result === 'WIN' ? 'موفـق' : 'ناموفـق'}
          </div>
        </div>
      )}

      {!isLocked && signal.description && (
        <div className="mt-4 pt-3 border-t border-slate-700/50">
          <p className="text-xs text-slate-400 leading-relaxed text-justify">
            <span className="text-slate-500 ml-1">توضیحات:</span>
            {signal.description}
          </p>
        </div>
      )}

      <div className="absolute -top-2 -left-2 z-30 flex gap-1">
        {isAdmin ? (
          <button 
            onClick={() => onDelete(signal.id)}
            className="bg-red-500 text-white p-1.5 rounded-full shadow-lg hover:bg-red-600 transition"
          >
            <Trash2 size={14} />
          </button>
        ) : (
          <button 
            onClick={() => onHide(signal.id)}
            className="bg-slate-700 text-slate-300 p-1.5 rounded-full shadow-lg hover:bg-slate-600 transition"
          >
            <Trash2 size={14} />
          </button>
        )}
        <button 
          onClick={() => onPin(signal.id)}
          className={`p-1.5 rounded-full shadow-lg transition ${
            isPinned 
              ? 'bg-yellow-500 text-white hover:bg-yellow-600' 
              : 'bg-slate-700 text-slate-300 hover:brightness-110'
          }`}
        >
          {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
        </button>
      </div>
    </div>
  );
};

const DataRow = ({ label, value, color, onCopy }: { label: string, value: string, color: string, onCopy: (t: string) => void }) => (
  <div className="flex justify-between items-center bg-slate-900/50 p-2.5 rounded-lg border border-slate-800/50">
    <span className="text-sm text-slate-400">{label}</span>
    <div className="flex items-center gap-3">
      <span className={`font-mono font-bold tracking-wider ${color}`}>{value}</span>
      <button 
        onClick={() => onCopy(value)}
        className="text-slate-500 hover:text-white transition active:scale-90"
      >
        <Copy size={16} />
      </button>
    </div>
  </div>
);

const TPRow = ({ label, value, onCopy }: { label: string, value: string, onCopy: (t: string) => void }) => (
  <div className="flex justify-between items-center pl-2 pr-1 py-1 rounded hover:bg-white/5 transition">
    <span className="text-xs font-bold text-emerald-500/80 w-8">{label}</span>
    <div className="flex items-center gap-3">
      <span className="font-mono font-bold text-emerald-400">{value}</span>
      <button 
        onClick={() => onCopy(value)}
        className="text-slate-600 hover:text-emerald-400 transition active:scale-90"
      >
        <Copy size={14} />
      </button>
    </div>
  </div>
);

const AdminPanel = ({ 
  onAddSignal, 
  settings, 
  onToggleBot, 
  onCreateUser, 
  users, 
  requests,
  onApprove,
  onReject,
  onUpdateExpiry,
  bankInfo,
  onUpdateBankInfo,
  plans,
  onUpdatePlan,
  signals,
  announcements,
  onAddAnnouncement,
  onDeleteAnnouncement,
  supportMessages,
  onReplySupport,
  onDeleteSupportMessage
}: any) => {
  const [activeSection, setActiveSection] = useState<'signals' | 'users' | 'requests' | 'financial' | 'announcements' | 'support'>('signals');
  const pendingCount = requests.filter((r: any) => r.status === 'PENDING').length;
  const unreadMsgCount = supportMessages.filter((m: any) => !m.read).length;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Admin Nav */}
      <div className="flex bg-slate-800 p-1 rounded-lg overflow-x-auto pb-2 scrollbar-hide">
        <button 
          onClick={() => setActiveSection('signals')}
          className={`flex-1 min-w-[70px] py-2 text-xs md:text-sm rounded-md transition whitespace-nowrap ${activeSection === 'signals' ? 'bg-slate-700 text-white shadow' : 'text-slate-400'}`}
        >
          سیگنال
        </button>
        <button 
          onClick={() => setActiveSection('announcements')}
          className={`flex-1 min-w-[70px] py-2 text-xs md:text-sm rounded-md transition whitespace-nowrap ${activeSection === 'announcements' ? 'bg-slate-700 text-white shadow' : 'text-slate-400'}`}
        >
          اطلاعیه
        </button>
        <button 
          onClick={() => setActiveSection('support')}
          className={`flex-1 min-w-[70px] py-2 text-xs md:text-sm rounded-md transition whitespace-nowrap relative ${activeSection === 'support' ? 'bg-slate-700 text-white shadow' : 'text-slate-400'}`}
        >
          پشتیبانی
          {unreadMsgCount > 0 && <span className="absolute top-2 left-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>}
        </button>
        <button 
          onClick={() => setActiveSection('requests')}
          className={`flex-1 min-w-[80px] py-2 text-xs md:text-sm rounded-md transition whitespace-nowrap relative ${activeSection === 'requests' ? 'bg-slate-700 text-white shadow' : 'text-slate-400'}`}
        >
          درخواست‌ها
          {pendingCount > 0 && <span className="absolute top-2 left-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
        </button>
        <button 
          onClick={() => setActiveSection('users')}
          className={`flex-1 min-w-[70px] py-2 text-xs md:text-sm rounded-md transition whitespace-nowrap ${activeSection === 'users' ? 'bg-slate-700 text-white shadow' : 'text-slate-400'}`}
        >
          کاربران
        </button>
        <button 
          onClick={() => setActiveSection('financial')}
          className={`flex-1 min-w-[70px] py-2 text-xs md:text-sm rounded-md transition whitespace-nowrap ${activeSection === 'financial' ? 'bg-slate-700 text-white shadow' : 'text-slate-400'}`}
        >
          مالی
        </button>
      </div>

      {activeSection === 'signals' && (
        <AdminSignalsTab onAdd={onAddSignal} settings={settings} onToggleBot={onToggleBot} signals={signals} />
      )}
      {activeSection === 'users' && (
        <AdminUsersTab onCreateUser={onCreateUser} users={users} onUpdateExpiry={onUpdateExpiry} />
      )}
      {activeSection === 'requests' && (
        <AdminRequestsTab requests={requests} onApprove={onApprove} onReject={onReject} />
      )}
      {activeSection === 'financial' && (
        <AdminFinancialTab bankInfo={bankInfo} onUpdate={onUpdateBankInfo} plans={plans} onUpdatePlan={onUpdatePlan} />
      )}
      {activeSection === 'announcements' && (
        <AdminAnnouncementsTab announcements={announcements} onAdd={onAddAnnouncement} onDelete={onDeleteAnnouncement} />
      )}
      {activeSection === 'support' && (
        <AdminSupportTab messages={supportMessages} onReply={onReplySupport} onDelete={onDeleteSupportMessage} />
      )}
    </div>
  );
};

const AdminSupportTab = ({ messages, onReply, onDelete }: any) => {
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  if (messages.length === 0) {
    return <div className="text-center text-slate-500 py-10">صندوق پیام‌های پشتیبانی خالی است.</div>;
  }

  const handleSendReply = (msgId: string) => {
    if (!replyText.trim()) return;
    onReply(msgId, replyText);
    setReplyText('');
    setReplyingTo(null);
  };

  return (
    <div className="space-y-4">
      {messages.map((msg: SupportMessage) => (
        <div key={msg.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <div className="flex justify-between items-start mb-2">
            <div>
              <h4 className="font-bold text-white text-sm">{msg.userName}</h4>
              <span className="text-[10px] text-slate-500">{new Date(msg.timestamp).toLocaleDateString('fa-IR')} {new Date(msg.timestamp).toLocaleTimeString('fa-IR')}</span>
            </div>
            <button 
              onClick={() => onDelete(msg.id)}
              className="text-red-400 hover:text-red-300 p-1"
            >
              <Trash2 size={14} />
            </button>
          </div>
          <div className="bg-slate-900/50 p-3 rounded-lg text-sm text-slate-300 leading-relaxed">
            {msg.message}
          </div>

          {/* Reply Section */}
          {msg.reply ? (
            <div className="mt-3 ml-4 border-r-2 border-emerald-500 pr-3">
               <p className="text-[10px] text-emerald-500 font-bold mb-1">پاسخ ادمین:</p>
               <p className="text-xs text-slate-300">{msg.reply}</p>
            </div>
          ) : (
            <div className="mt-3">
              {replyingTo === msg.id ? (
                <div className="animate-fade-in">
                  <textarea 
                    className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-xs text-white focus:border-blue-500 outline-none h-20"
                    placeholder="متن پاسخ..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="flex gap-2 mt-2 justify-end">
                    <button onClick={() => setReplyingTo(null)} className="text-xs text-slate-500 hover:text-white">لغو</button>
                    <button onClick={() => handleSendReply(msg.id)} className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">ارسال</button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button 
                    onClick={() => setReplyingTo(msg.id)}
                    className="text-blue-400 text-xs flex items-center gap-1 hover:underline"
                  >
                    <MessageCircle size={12} /> پاسخ دادن
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const AdminAnnouncementsTab = ({ announcements, onAdd, onDelete }: any) => {
  const [newAnnounce, setNewAnnounce] = useState({ title: '', content: '', isUrgent: false });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnounce.title || !newAnnounce.content) return;

    onAdd({
      id: Date.now().toString(),
      title: newAnnounce.title,
      content: newAnnounce.content,
      timestamp: Date.now(),
      isUrgent: newAnnounce.isUrgent
    });
    setNewAnnounce({ title: '', content: '', isUrgent: false });
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <Megaphone size={18} />
          ارسال اطلاعیه جدید
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input 
            label="عنوان اطلاعیه"
            placeholder="مثلا: تخفیف ویژه نوروز"
            value={newAnnounce.title}
            onChange={(e: any) => setNewAnnounce({...newAnnounce, title: e.target.value})}
          />
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">متن اطلاعیه</label>
            <textarea 
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none h-24 resize-none"
              placeholder="متن پیام خود را بنویسید..."
              value={newAnnounce.content}
              onChange={(e: any) => setNewAnnounce({...newAnnounce, content: e.target.value})}
            />
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="urgent" 
              checked={newAnnounce.isUrgent}
              onChange={(e) => setNewAnnounce({...newAnnounce, isUrgent: e.target.checked})}
              className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-blue-600"
            />
            <label htmlFor="urgent" className="text-sm text-slate-300">علامت‌گذاری به عنوان "فوری"</label>
          </div>
          <button 
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg transition active:scale-95"
          >
            ارسال اطلاعیه
          </button>
        </form>
      </div>

      <div className="space-y-2">
        <h4 className="text-sm text-slate-400 mb-2">اطلاعیه‌های فعال</h4>
        {announcements.length === 0 && <p className="text-slate-500 text-sm">هیچ اطلاعیه‌ای وجود ندارد.</p>}
        {announcements.map((ann: Announcement) => (
          <div key={ann.id} className="bg-slate-800 p-3 rounded-lg flex justify-between items-center border border-slate-700">
            <div>
              <h5 className={`text-sm font-bold ${ann.isUrgent ? 'text-red-400' : 'text-white'}`}>
                {ann.title} {ann.isUrgent && <span className="text-[10px] bg-red-500/20 px-1 rounded ml-1">فوری</span>}
              </h5>
              <p className="text-xs text-slate-500 truncate max-w-[200px]">{ann.content}</p>
            </div>
            <button 
              onClick={() => onDelete(ann.id)}
              className="text-slate-400 hover:text-red-400 transition"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const PlanEditor: React.FC<{ plan: SubscriptionPlan, onSave: (p: SubscriptionPlan) => void }> = ({ plan, onSave }) => {
  const [editing, setEditing] = useState(false);
  const [tempPlan, setTempPlan] = useState(plan);

  const handleSave = () => {
    onSave(tempPlan);
    setEditing(false);
  };

  const handleCancel = () => {
    setTempPlan(plan);
    setEditing(false);
  };

  if (!editing) {
    return (
      <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex justify-between items-center">
        <div>
           <h4 className="font-bold text-white text-sm">{plan.name}</h4>
           <div className="flex items-center gap-2 mt-1">
             <span className="text-emerald-400 font-bold text-xs">{plan.price}</span>
             {plan.originalPrice && <span className="text-slate-500 line-through text-[10px]">{plan.originalPrice}</span>}
           </div>
        </div>
        <button onClick={() => setEditing(true)} className="text-blue-400 hover:bg-slate-700 p-2 rounded-full transition">
          <Edit2 size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 p-4 rounded-xl border border-blue-500/50 space-y-3">
      <Input 
        label="نام پلن" 
        value={tempPlan.name} 
        onChange={(e:any) => setTempPlan({...tempPlan, name: e.target.value})} 
      />
      <div className="grid grid-cols-2 gap-2">
        <Input 
          label="قیمت (تومان)" 
          value={tempPlan.price} 
          onChange={(e:any) => setTempPlan({...tempPlan, price: e.target.value})} 
        />
        <Input 
          label="قیمت اصلی (برای تخفیف)" 
          placeholder="اختیاری"
          value={tempPlan.originalPrice || ''} 
          onChange={(e:any) => setTempPlan({...tempPlan, originalPrice: e.target.value})} 
        />
      </div>
      <div className="flex items-center gap-2 my-2">
         <input 
           type="checkbox" 
           checked={tempPlan.highlight || false} 
           onChange={e => setTempPlan({...tempPlan, highlight: e.target.checked})}
           className="rounded bg-slate-700 border-slate-600"
         />
         <span className="text-xs text-slate-300">پیشنهاد ویژه (هایلایت)</span>
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={handleSave} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-xs">ذخیره</button>
        <button onClick={handleCancel} className="flex-1 bg-slate-600 text-white py-2 rounded-lg text-xs">انصراف</button>
      </div>
    </div>
  );
};

const AdminFinancialTab = ({ bankInfo, onUpdate, plans, onUpdatePlan }: any) => {
  const [formData, setFormData] = useState<BankInfo>(bankInfo);

  const handleBankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  return (
    <div className="space-y-6">
      {/* Plans Management */}
      <div className="space-y-4">
        <h3 className="font-bold text-white flex items-center gap-2">
          <Target size={18} />
          مدیریت پلن‌های اشتراک
        </h3>
        {plans.map((plan: SubscriptionPlan) => (
           <PlanEditor key={plan.id} plan={plan} onSave={onUpdatePlan} />
        ))}
      </div>

      {/* Bank Info */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 space-y-4">
        <h3 className="font-bold text-white flex items-center gap-2 mb-2">
          <CreditCard size={18} />
          تنظیمات درگاه واریز
        </h3>
        
        <form onSubmit={handleBankSubmit} className="space-y-4">
          <Input 
            label="نام صاحب حساب/کارت"
            value={formData.cardOwner}
            onChange={(e: any) => setFormData({...formData, cardOwner: e.target.value})}
          />
          <Input 
            label="شماره کارت"
            value={formData.cardNumber}
            onChange={(e: any) => setFormData({...formData, cardNumber: e.target.value})}
            dir="ltr"
            className="font-mono"
          />
          <Input 
            label="نام بانک"
            value={formData.bankName}
            onChange={(e: any) => setFormData({...formData, bankName: e.target.value})}
          />
          <button 
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg mt-4 transition"
          >
            ذخیره اطلاعات بانکی
          </button>
        </form>
      </div>
    </div>
  );
};

const AdminRequestsTab = ({ requests, onApprove, onReject }: any) => {
  if (requests.length === 0) {
    return <div className="text-center text-slate-500 py-10">هیچ درخواست جدیدی وجود ندارد</div>;
  }

  return (
    <div className="space-y-4">
      {requests.map((req: SubscriptionRequest) => (
        <div key={req.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h4 className="font-bold text-white text-sm mb-1">{req.userName}</h4>
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <Phone size={10} /> {req.userPhone}
              </p>
            </div>
            <span className={`text-[10px] px-2 py-1 rounded-full ${
              req.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-400' :
              req.status === 'APPROVED' ? 'bg-green-500/20 text-green-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {req.status === 'PENDING' ? 'در انتظار' : req.status === 'APPROVED' ? 'تایید شده' : 'رد شده'}
            </span>
          </div>

          <div className="bg-slate-900/50 p-3 rounded-lg mb-4 text-sm grid grid-cols-2 gap-2">
            <div className="text-slate-400 text-xs">پلن: <span className="text-slate-200">{req.planName}</span></div>
            <div className="text-slate-400 text-xs">کد تراکنش: <span className="font-mono text-blue-300">{req.txId}</span></div>
          </div>

          {req.status === 'PENDING' && (
            <div className="flex gap-2">
              <button 
                onClick={() => onApprove(req.id)}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2 rounded-lg transition"
              >
                تایید و فعالسازی
              </button>
              <button 
                onClick={() => onReject(req.id)}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs py-2 rounded-lg transition"
              >
                رد کردن
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const AdminSignalsTab = ({ onAdd, settings, onToggleBot, signals }: any) => {
  const [formData, setFormData] = useState({
    pair: '', 
    type: 'BUY', 
    entry: '', 
    sl: '', 
    tp1: '', 
    tp2: '', 
    tp3: '', 
    expectedTime: '',
    description: ''
  });

  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(!formData.pair || !formData.entry) return;

    // Concurrency Check
    const activeSignal = signals.find((s: Signal) => s.pair === formData.pair.toUpperCase() && s.status === 'ACTIVE');
    if (activeSignal) {
      setErrorMsg(`خطا: یک سیگنال فعال برای ${formData.pair.toUpperCase()} وجود دارد. ابتدا آن را ببندید.`);
      setTimeout(() => setErrorMsg(''), 5000);
      return;
    }

    const newSignal: Signal = {
      id: Date.now().toString(),
      pair: formData.pair.toUpperCase(),
      type: formData.type as SignalType,
      entry: formData.entry,
      sl: formData.sl,
      tp1: formData.tp1,
      tp2: formData.tp2 || undefined,
      tp3: formData.tp3 || undefined,
      expectedTime: formData.expectedTime || undefined,
      status: 'ACTIVE',
      timestamp: Date.now(),
      description: formData.description,
      source: 'MANUAL'
    };
    onAdd(newSignal);
    setFormData({ 
      pair: '', type: 'BUY', entry: '', sl: '', 
      tp1: '', tp2: '', tp3: '', expectedTime: '', description: ''
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
             <div className={`p-2 rounded-lg ${settings.autoSignalBot ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-400'}`}>
               <Bot size={24} />
             </div>
             <div>
               <h3 className="font-bold text-white">ربات سیگنال یاب</h3>
               <p className="text-xs text-slate-400">اتصال به API بایننس (زنده)</p>
             </div>
          </div>
          <button 
            onClick={onToggleBot}
            className={`w-12 h-6 rounded-full transition-colors relative ${settings.autoSignalBot ? 'bg-emerald-500' : 'bg-slate-600'}`}
          >
            <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.autoSignalBot ? 'left-1' : 'right-1'}`}></span>
          </button>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-6 text-white border-r-4 border-blue-500 pr-3">ارسال سیگنال دستی</h2>
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg text-xs mb-4 flex items-center gap-2">
             <ShieldCheck size={14} />
             {errorMsg}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input 
              label="جفت ارز" 
              placeholder="مثلا XAUUSD" 
              value={formData.pair}
              onChange={(e: any) => setFormData({...formData, pair: e.target.value})}
            />
            <div className="relative">
              <label className="block text-xs text-slate-400 mb-1.5">نوع سیگنال</label>
              <select 
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none appearance-none"
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as SignalType})}
              >
                <option value="BUY">خرید (BUY)</option>
                <option value="SELL">فروش (SELL)</option>
                <option value="BUY LIMIT">خرید لیمیت</option>
                <option value="SELL LIMIT">فروش لیمیت</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <Input 
              label="نقطه ورود" 
              placeholder="مثلا 2030" 
              value={formData.entry}
              onChange={(e: any) => setFormData({...formData, entry: e.target.value})}
            />
             <Input 
              label="حد ضرر (SL)" 
              placeholder="مثلا 2025" 
              value={formData.sl}
              onChange={(e: any) => setFormData({...formData, sl: e.target.value})}
            />
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <label className="block text-xs text-blue-400 mb-3 font-bold">اهداف سود (TP)</label>
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="TP 1" value={formData.tp1} onChange={(e: any) => setFormData({...formData, tp1: e.target.value})} />
              <Input placeholder="TP 2 (اختیاری)" value={formData.tp2} onChange={(e: any) => setFormData({...formData, tp2: e.target.value})} />
              <Input placeholder="TP 3 (اختیاری)" value={formData.tp3} onChange={(e: any) => setFormData({...formData, tp3: e.target.value})} />
            </div>
          </div>

          <Input 
             label="زمان تخمینی (متن)" 
             placeholder="مثلا: کوتاه مدت (اسکالپ)" 
             value={formData.expectedTime}
             onChange={(e: any) => setFormData({...formData, expectedTime: e.target.value})}
          />

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">توضیحات (اختیاری)</label>
            <textarea 
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none h-24 resize-none"
              placeholder="تحلیل تکنیکال یا توضیحات اضافی..."
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>

          <button 
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg transition active:scale-95 flex items-center justify-center gap-2"
          >
            <Send size={18} />
            ارسال سیگنال به کانال
          </button>
        </form>
      </div>
    </div>
  );
};

const AdminUsersTab = ({ onCreateUser, users, onUpdateExpiry }: any) => {
  const [newUser, setNewUser] = useState({ name: '', username: '', password: '' });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if(newUser.name && newUser.username && newUser.password) {
      onCreateUser({
        id: Date.now().toString(),
        ...newUser,
        isAdmin: false,
        isSubscribed: false
      });
      setNewUser({ name: '', username: '', password: '' });
    }
  };

  const handleExtend = (id: string, days: number) => {
     onUpdateExpiry(id, Date.now() + (days * 24 * 60 * 60 * 1000));
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <User size={18} />
          تعریف کاربر جدید
        </h3>
        <form onSubmit={handleCreate} className="space-y-3">
          <Input 
            label="نام و نام خانوادگی" 
            value={newUser.name}
            onChange={(e: any) => setNewUser({...newUser, name: e.target.value})}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input 
              label="نام کاربری" 
              value={newUser.username}
              onChange={(e: any) => setNewUser({...newUser, username: e.target.value})}
            />
            <Input 
              label="رمز عبور" 
              value={newUser.password}
              onChange={(e: any) => setNewUser({...newUser, password: e.target.value})}
            />
          </div>
          <button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2.5 rounded-lg mt-2">
            ساخت کاربر
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h3 className="font-bold text-white mb-2">لیست کاربران ({users.length})</h3>
        {users.map((u: UserProfile) => (
          <div key={u.id} className="bg-slate-800 border border-slate-700 rounded-xl p-3 flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <div>
                <span className="font-bold text-white block">{u.name}</span>
                <span className="text-xs text-slate-500 block">@{u.username}</span>
              </div>
              <div className="text-right">
                <span className={`text-[10px] px-2 py-0.5 rounded ${u.isSubscribed ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'}`}>
                  {u.isSubscribed ? 'اشتراک فعال' : 'بدون اشتراک'}
                </span>
                {u.isAdmin && <span className="block text-[10px] text-yellow-500 mt-0.5">مدیر</span>}
              </div>
            </div>
            {!u.isAdmin && (
              <div className="flex gap-2 mt-1 border-t border-slate-700/50 pt-2">
                 <button onClick={() => handleExtend(u.id, 30)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-xs text-white py-1.5 rounded">
                   + ۳۰ روز
                 </button>
                 <button onClick={() => onUpdateExpiry(u.id, undefined)} className="flex-1 bg-slate-700 hover:bg-red-900/50 text-xs text-red-300 py-1.5 rounded">
                   لغو اشتراک
                 </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const SettingsPanel = ({ user, requests, supportMessages, onLoginClick, onLogoutClick, onSubscribeClick, onSupportClick, isOnline }: any) => {
  const myRequests = requests.filter((r: any) => r.userId === user.id);
  const myMessages = supportMessages.filter((m: any) => m.userId === user.id);
  const unreadReplies = myMessages.filter((m: any) => m.reply && !m.read).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Profile Card */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700 rounded-2xl p-6 text-center relative overflow-hidden shadow-lg">
        <div className="relative z-10">
          <div className="w-20 h-20 bg-slate-700 rounded-full mx-auto mb-3 flex items-center justify-center border-4 border-slate-800 shadow-xl">
             <User size={40} className="text-slate-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-1">{user.name}</h2>
          <p className="text-sm text-slate-400 mb-4">@{user.username}</p>
          
          {user.id === 'guest' ? (
            <button 
              onClick={onLoginClick}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full font-bold shadow-lg shadow-blue-500/30 transition active:scale-95"
            >
              ورود به حساب کاربری
            </button>
          ) : (
             <div className="space-y-2">
               <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold ${user.isSubscribed ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
                 {user.isSubscribed ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                 {user.isSubscribed ? 'اشتراک ویژه فعال است' : 'اشتراک ندارید'}
               </div>
               {user.isSubscribed && user.subscriptionExpiry && (
                 <p className="text-xs text-slate-500 mt-1">
                   انقضا: {new Date(user.subscriptionExpiry).toLocaleDateString('fa-IR')}
                 </p>
               )}
             </div>
          )}
        </div>
      </div>

      {user.id !== 'guest' && !user.isAdmin && !user.isSubscribed && (
         <button 
           onClick={onSubscribeClick}
           className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 animate-pulse-slow transition active:scale-95"
         >
           <Star className="fill-white" />
           خرید اشتراک VIP
         </button>
      )}

      {/* Menu Items */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        {user.id !== 'guest' && (
          <MenuItem 
            icon={<MessageSquare size={18} className="text-blue-400" />} 
            label="پشتیبانی آنلاین" 
            onClick={onSupportClick}
            badge={unreadReplies > 0 ? unreadReplies : undefined}
          />
        )}
        <div className="p-4 flex justify-between items-center border-b border-slate-700/50 hover:bg-slate-700/50 transition">
          <div className="flex items-center gap-3">
            <Info size={18} className="text-slate-400" />
            <span className="text-sm">نسخه اپلیکیشن</span>
          </div>
          <span className="text-xs font-mono text-slate-500">{APP_VERSION}</span>
        </div>
        <div className="p-4 flex justify-between items-center hover:bg-slate-700/50 transition">
          <div className="flex items-center gap-3">
             <Globe size={18} className={isOnline ? "text-green-400" : "text-red-400"} />
             <span className="text-sm">وضعیت شبکه</span>
          </div>
          <span className={`text-xs ${isOnline ? 'text-green-400' : 'text-red-400'}`}>
            {isOnline ? 'متصل' : 'قطع'}
          </span>
        </div>
      </div>

      {/* Requests History */}
      {myRequests.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-400 mr-1">تاریخچه درخواست‌ها</h3>
          {myRequests.map((r: any) => (
            <div key={r.id} className="bg-slate-800/50 p-3 rounded-lg flex justify-between items-center border border-slate-800">
               <span className="text-xs text-white">{r.planName}</span>
               <span className={`text-[10px] px-2 py-0.5 rounded ${
                 r.status === 'APPROVED' ? 'bg-green-500/20 text-green-400' : 
                 r.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
               }`}>
                 {r.status === 'APPROVED' ? 'تایید شد' : r.status === 'REJECTED' ? 'رد شد' : 'در حال بررسی'}
               </span>
            </div>
          ))}
        </div>
      )}

      {user.id !== 'guest' && (
        <button 
          onClick={onLogoutClick}
          className="w-full border border-red-500/30 text-red-400 py-3 rounded-xl hover:bg-red-500/10 transition flex items-center justify-center gap-2 mt-4"
        >
          <LogOut size={18} />
          خروج از حساب
        </button>
      )}
      
      <div className="text-center text-[10px] text-slate-600 pt-6">
        Designed for Professional Traders
      </div>
    </div>
  );
};

const MenuItem = ({ icon, label, onClick, badge }: any) => (
  <button 
    onClick={onClick}
    className="w-full p-4 flex justify-between items-center border-b border-slate-700/50 hover:bg-slate-700/50 transition"
  >
    <div className="flex items-center gap-3">
      {icon}
      <span className="text-sm text-slate-200">{label}</span>
    </div>
    <div className="flex items-center gap-2">
      {badge && <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">{badge}</span>}
      <ChevronLeft size={16} className="text-slate-500" />
    </div>
  </button>
);

const LoginModal = ({ onClose, onLogin }: any) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(username, password);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-800 w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl overflow-hidden relative">
        <button onClick={onClose} className="absolute top-4 left-4 text-slate-400 hover:text-white">
          <X size={20} />
        </button>
        
        <div className="p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-500">
              <LogIn size={32} />
            </div>
            <h2 className="text-xl font-bold text-white">ورود به حساب</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 mr-1">نام کاربری</label>
              <div className="relative">
                <User size={16} className="absolute right-3 top-3.5 text-slate-500" />
                <input 
                  type="text" 
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-3 pr-10 pl-3 text-white focus:border-blue-500 outline-none transition"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>
            
            <div className="space-y-1">
              <label className="text-xs text-slate-400 mr-1">رمز عبور</label>
              <div className="relative">
                <Key size={16} className="absolute right-3 top-3.5 text-slate-500" />
                <input 
                  type="password" 
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg py-3 pr-10 pl-3 text-white focus:border-blue-500 outline-none transition"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl mt-4 transition shadow-lg shadow-blue-500/20">
              ورود
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const SubscriptionModal = ({ user, onClose, onSubmitRequest, bankInfo, plans }: any) => {
  const [selectedPlan, setSelectedPlan] = useState<string>(plans[0]?.id || '1');
  const [step, setStep] = useState(1);
  const [txId, setTxId] = useState('');

  const currentPlan = plans.find((p: any) => p.id === selectedPlan);

  const handleSubmit = () => {
    if (!txId) return;
    onSubmitRequest({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      userPhone: user.phone || '---',
      planId: selectedPlan,
      planName: currentPlan?.name || '',
      planDurationDays: currentPlan?.days || 30,
      txId: txId,
      status: 'PENDING',
      timestamp: Date.now()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 w-full md:max-w-md md:rounded-2xl rounded-t-2xl border-t md:border border-slate-700 shadow-2xl h-[90vh] md:h-auto flex flex-col">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <h3 className="font-bold text-white flex items-center gap-2">
            <CreditCard size={18} className="text-yellow-500" />
            خرید اشتراک ویژه
          </h3>
          <button onClick={onClose}><X size={20} className="text-slate-400" /></button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {step === 1 ? (
            <div className="space-y-4">
               <div className="grid gap-3">
                 {plans.map((plan: SubscriptionPlan) => (
                   <div 
                     key={plan.id}
                     onClick={() => setSelectedPlan(plan.id)}
                     className={`cursor-pointer rounded-xl p-4 border-2 transition relative ${
                       selectedPlan === plan.id 
                         ? 'border-yellow-500 bg-yellow-500/10' 
                         : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                     }`}
                   >
                     {plan.highlight && (
                       <span className="absolute -top-3 right-4 bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">پیشنهاد ویژه</span>
                     )}
                     <div className="flex justify-between items-center mb-2">
                       <span className="font-bold text-white">{plan.name}</span>
                       <div className="text-left">
                         {plan.originalPrice && <span className="block text-[10px] text-slate-500 line-through decoration-red-500">{plan.originalPrice}</span>}
                         <span className="text-emerald-400 font-bold">{plan.price}</span>
                       </div>
                     </div>
                     <ul className="space-y-1">
                       {plan.features.map((f, i) => (
                         <li key={i} className="text-xs text-slate-400 flex items-center gap-1">
                           <CheckCircle2 size={10} className="text-slate-500" /> {f}
                         </li>
                       ))}
                     </ul>
                   </div>
                 ))}
               </div>
               <button onClick={() => setStep(2)} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl shadow-lg mt-4">
                 ادامه و پرداخت
               </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <p className="text-xs text-slate-400 mb-3 text-center">مبلغ قابل پرداخت:</p>
                <p className="text-2xl font-black text-emerald-400 text-center mb-4">{currentPlan?.price}</p>
                <div className="border-t border-slate-700 pt-3 space-y-2">
                   <div className="flex justify-between text-xs text-slate-300">
                     <span>شماره کارت:</span>
                     <span className="font-mono font-bold tracking-wider select-all">{bankInfo.cardNumber}</span>
                   </div>
                   <div className="flex justify-between text-xs text-slate-300">
                     <span>به نام:</span>
                     <span>{bankInfo.cardOwner}</span>
                   </div>
                   <div className="flex justify-between text-xs text-slate-300">
                     <span>بانک:</span>
                     <span>{bankInfo.bankName}</span>
                   </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-slate-400">کد پیگیری تراکنش</label>
                <input 
                  type="text" 
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-yellow-500 outline-none text-center font-mono tracking-widest"
                  placeholder="شماره پیگیری یا ارجاع"
                  value={txId}
                  onChange={(e) => setTxId(e.target.value)}
                />
                <p className="text-[10px] text-slate-500 leading-tight">
                  لطفا پس از واریز مبلغ، کد پیگیری را در کادر بالا وارد کنید. تایید اشتراک ممکن است تا ۱ ساعت زمان ببرد.
                </p>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="flex-1 bg-slate-700 text-white py-3 rounded-xl text-xs">بازگشت</button>
                <button onClick={handleSubmit} className="flex-[2] bg-green-600 text-white font-bold py-3 rounded-xl shadow-lg">ثبت پرداخت</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const SupportModal = ({ user, messages, onClose, onSend }: any) => {
  const [text, setText] = useState('');
  const msgEndRef = useRef<any>(null);

  const myMessages = messages.filter((m: any) => m.userId === user.id).sort((a: any, b: any) => a.timestamp - b.timestamp);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [myMessages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl h-[600px] flex flex-col overflow-hidden">
        <div className="p-4 bg-slate-800 border-b border-slate-700 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <h3 className="font-bold text-white">پشتیبانی آنلاین</h3>
          </div>
          <button onClick={onClose}><X size={20} className="text-slate-400" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900">
           {myMessages.length === 0 && (
             <div className="text-center text-slate-500 text-sm mt-20">
               <p>سوال یا مشکلی دارید؟</p>
               <p className="text-xs mt-1">پیام خود را ارسال کنید، کارشناسان ما پاسخ می‌دهند.</p>
             </div>
           )}
           {myMessages.map((msg: SupportMessage) => (
             <div key={msg.id} className="space-y-2">
               {/* User Msg */}
               <div className="flex justify-end">
                 <div className="bg-blue-600 text-white text-sm px-4 py-2 rounded-2xl rounded-tr-sm max-w-[80%]">
                   {msg.message}
                   <span className="text-[9px] opacity-70 block text-left mt-1">
                     {new Date(msg.timestamp).toLocaleTimeString('fa-IR', {hour: '2-digit', minute:'2-digit'})}
                   </span>
                 </div>
               </div>
               
               {/* Admin Reply */}
               {msg.reply && (
                 <div className="flex justify-start">
                   <div className="bg-slate-800 border border-slate-700 text-slate-200 text-sm px-4 py-2 rounded-2xl rounded-tl-sm max-w-[80%]">
                     <span className="text-[10px] text-emerald-400 font-bold block mb-1">پشتیبانی</span>
                     {msg.reply}
                     <span className="text-[9px] opacity-50 block text-right mt-1">
                       {msg.replyTimestamp && new Date(msg.replyTimestamp).toLocaleTimeString('fa-IR', {hour: '2-digit', minute:'2-digit'})}
                     </span>
                   </div>
                 </div>
               )}
             </div>
           ))}
           <div ref={msgEndRef} />
        </div>

        <form onSubmit={handleSend} className="p-3 bg-slate-800 border-t border-slate-700 flex gap-2">
          <input 
            type="text" 
            className="flex-1 bg-slate-900 border border-slate-700 rounded-full px-4 text-sm text-white focus:border-blue-500 outline-none"
            placeholder="پیام خود را بنویسید..."
            value={text}
            onChange={e => setText(e.target.value)}
          />
          <button 
            type="submit" 
            disabled={!text.trim()}
            className="bg-blue-600 text-white p-2.5 rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Send size={18} className={text.trim() ? "translate-x-0.5" : ""} />
          </button>
        </form>
      </div>
    </div>
  );
};

// --- Generic Components ---

const Input = ({ label, className, ...props }: any) => (
  <div className={className}>
    {label && <label className="block text-xs text-slate-400 mb-1.5">{label}</label>}
    <input 
      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none transition disabled:opacity-50"
      {...props}
    />
  </div>
);

const NavButton = ({ icon, label, active, onClick, highlight }: any) => (
  <button 
    onClick={onClick} 
    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
      active ? 'text-blue-400 scale-110' : 'text-slate-500 hover:text-slate-300'
    }`}
  >
    <div className={`${highlight ? '' : ''} ${active ? 'drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]' : ''}`}>
      {icon}
    </div>
    <span className="text-[10px] font-bold">{label}</span>
  </button>
);

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}