import React, { useState, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Star,
  Zap,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import useLanguageStore from '../store/useLanguageStore';

// 1. CẤU HÌNH DANH SÁCH BANNER FULL OPTION (9 SẢN PHẨM)
const SLIDES = [
  // 1. Spotify
  {
    id: 1,
    title: 'Spotify Premium',
    subtitle: { vi: 'NGHE NHẠC KHÔNG GIỚI HẠN', en: 'UNLIMITED MUSIC STREAMING' },
    desc: {
      vi: 'Nâng cấp chính chủ, bảo hành trọn đời. Tận hưởng âm nhạc chất lượng cao không quảng cáo.',
      en: 'Official account upgrade with lifetime warranty. Enjoy high-quality ad-free music.',
    },
    price: { vi: 'Chỉ từ 35k/tháng', en: 'From 35k VND/mo' },
    color: 'from-emerald-950 via-green-950 to-black',
    highlightColor: 'text-emerald-200',
    btnColor: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-emerald-500/40',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1766673506/spotify_qe10by.png',
    url: '/product/spotify-premium',
    features: {
      vi: ['Không quảng cáo', 'Nghe Offline', 'Âm thanh 320kbps'],
      en: ['Ad-free', 'Offline listening', '320kbps Audio'],
    },
  },
  // 2. Netflix
  {
    id: 2,
    title: 'Netflix Ultra HD',
    subtitle: { vi: 'RẠP PHIM TẠI GIA', en: 'HOME CINEMA EXPERIENCE' },
    desc: {
      vi: 'Xem phim 4K HDR sắc nét. Tài khoản dùng riêng, không chung đụng, hỗ trợ mọi thiết bị.',
      en: 'Crisp 4K HDR streaming. Private profile, no sharing conflicts, works on all devices.',
    },
    price: { vi: 'Giảm 67% hôm nay', en: '67% Off Today' },
    color: 'from-red-950 via-rose-950 to-black',
    highlightColor: 'text-red-300',
    btnColor: 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1767000120/netflixpremium_uwk2y5.webp',
    url: '/product/netflix-premium',
    features: {
      vi: ['Chất lượng 4K HDR', 'Profile riêng', 'Việt Sub chuẩn'],
      en: ['4K HDR Quality', 'Private Profile', 'Full Subtitles'],
    },
  },
  // 3. ChatGPT
  {
    id: 3,
    title: 'ChatGPT Plus (GPT-4o)',
    subtitle: { vi: 'TRỢ LÝ AI SỐ 1 THẾ GIỚI', en: '#1 AI ASSISTANT WORLDWIDE' },
    desc: {
      vi: 'Mở khóa sức mạnh GPT-4o, DALL-E 3. Tăng tốc công việc của bạn gấp 10 lần với AI.',
      en: 'Unlock GPT-4o and DALL-E 3. Boost your daily productivity 10x with AI.',
    },
    price: { vi: 'Chỉ 140k/tháng', en: 'Only 140k VND/mo' },
    color: 'from-emerald-950 via-teal-950 to-black',
    highlightColor: 'text-teal-200',
    btnColor: 'bg-teal-400 hover:bg-teal-300 text-slate-950 shadow-teal-500/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1766673043/vtv-key-products/qbrup4dilo4zppo9dnuz.png',
    url: '/product/chatgpt-plus',
    features: {
      vi: ['Model GPT-4o', 'Vẽ tranh DALL-E 3', 'Phân tích dữ liệu'],
      en: ['GPT-4o Model', 'DALL-E 3 Image Gen', 'Data Analysis'],
    },
  },
  // 4. Office 365
  {
    id: 4,
    title: 'Office 365 Family',
    subtitle: { vi: 'GIẢI PHÁP VĂN PHÒNG', en: 'COMPLETE OFFICE SUITE' },
    desc: {
      vi: 'Full bộ Office bản quyền (Word, Excel, PowerPoint) + 1TB OneDrive lưu trữ an toàn.',
      en: 'Genuine Word, Excel, PowerPoint + 1TB OneDrive cloud storage.',
    },
    price: { vi: 'Chỉ 45k/tháng', en: 'Only 45k VND/mo' },
    color: 'from-orange-950 via-red-950 to-black',
    highlightColor: 'text-orange-200',
    btnColor:
      'bg-orange-500 hover:bg-orange-400 text-white shadow-orange-500/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1766673865/familyoffice_yefir8.png',
    url: '/product/office-365',
    features: {
      vi: ['1TB OneDrive', 'Chia sẻ 5 thiết bị', 'Bản quyền mới nhất'],
      en: ['1TB OneDrive', 'Up to 5 Devices', 'Latest License'],
    },
  },
  // 5. Windows 11
  {
    id: 5,
    title: 'Windows 11 Pro',
    subtitle: { vi: 'HIỆU SUẤT & BẢO MẬT', en: 'PERFORMANCE & SECURITY' },
    desc: {
      vi: 'Hệ điều hành hiện đại nhất. Giao diện mượt mà, bảo mật BitLocker, tối ưu cho Gaming và Work.',
      en: 'Modern OS with BitLocker security, smooth UI, optimized for Gaming and Work.',
    },
    price: { vi: 'Chỉ 150k/key vĩnh viễn', en: '150k VND / Lifetime Key' },
    color: 'from-blue-900 via-sky-950 to-black',
    highlightColor: 'text-sky-200',
    btnColor: 'bg-sky-500 hover:bg-sky-400 text-white shadow-sky-500/50',
    image:
      'https://keyoff.net/wp-content/uploads/2021/10/Key-Windows-11-gia-re.jpg',
    url: '/product/windows-11-pro',
    features: {
      vi: ['Key vĩnh viễn', 'Update chính hãng', 'Kích hoạt Online'],
      en: ['Lifetime Key', 'Official Updates', 'Online Activation'],
    },
  },
  // 6. Envato
  {
    id: 6,
    title: 'Envato Elements',
    subtitle: { vi: 'KHO TÀI NGUYÊN VÔ TẬN', en: 'UNLIMITED CREATIVE ASSETS' },
    desc: {
      vi: 'Tải xuống không giới hạn hơn 6 triệu tài nguyên: Theme Web, Video Template, Nhạc, Đồ họa 3D.',
      en: 'Unlimited downloads from 6M+ assets: Web Themes, Video Templates, Audio & 3D.',
    },
    price: { vi: 'Chỉ 150k/tháng', en: 'Only 150k VND/mo' },
    color: 'from-lime-950 via-green-950 to-black',
    highlightColor: 'text-lime-200',
    btnColor: 'bg-lime-400 hover:bg-lime-300 text-slate-950 shadow-lime-500/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1766676218/evanto_eqqg80.png',
    url: '/product/envato-elements-premium',
    features: {
      vi: ['Download Unlimited', 'Giấy phép thương mại', 'Update hàng ngày'],
      en: ['Unlimited Downloads', 'Commercial License', 'Daily Updates'],
    },
  },
  // 7. CapCut
  {
    id: 7,
    title: 'CapCut Pro',
    subtitle: { vi: 'DỰNG VIDEO CHUYÊN NGHIỆP', en: 'PRO VIDEO EDITING' },
    desc: {
      vi: 'Mở khóa full tính năng AI: Xóa phông, làm nét, phụ đề tự động. Đồng bộ PC & Mobile.',
      en: 'Unlock all AI tools: background removal, auto-captions, cloud sync on PC & Mobile.',
    },
    price: { vi: 'Chỉ 350k/năm', en: 'Only 350k VND/yr' },
    color: 'from-gray-900 via-slate-900 to-black',
    highlightColor: 'text-cyan-200',
    btnColor: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-cyan-500/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1766675822/capcut_mfyyni.png',
    url: '/product/capcut-pro-full',
    features: {
      vi: ['Xóa logo', 'Hiệu ứng VIP', 'AI Smart Features'],
      en: ['No Watermark', 'VIP Effects', 'AI Smart Features'],
    },
  },
  // 8. Adobe
  {
    id: 8,
    title: 'Adobe All Apps',
    subtitle: { vi: 'SÁNG TẠO KHÔNG GIỚI HẠN', en: 'CREATE WITHOUT LIMITS' },
    desc: {
      vi: 'Trọn bộ 20+ App bản quyền: Photoshop, Illustrator, Premiere... Kèm 100GB Cloud & AI Firefly.',
      en: 'Full 20+ Creative Cloud apps (Photoshop, Illustrator, Premiere...) + 100GB Cloud & Firefly AI.',
    },
    price: { vi: 'Tiết kiệm 68%', en: 'Save 68%' },
    color: 'from-purple-950 via-fuchsia-950 to-black',
    highlightColor: 'text-fuchsia-200',
    btnColor:
      'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-fuchsia-600/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1767000637/ADOBE_pobkrt.png',
    url: '/product/adobe-all-apps',
    features: {
      vi: ['20+ Ứng dụng', 'AI Generative Fill', '100GB Cloud'],
      en: ['20+ Apps Included', 'AI Generative Fill', '100GB Cloud'],
    },
  },
  // 9. Gemini
  {
    id: 9,
    title: 'Gemini Advanced',
    subtitle: { vi: 'ĐỈNH CAO AI CỦA GOOGLE', en: 'GOOGLE ADVANCED AI' },
    desc: {
      vi: 'Sử dụng model Ultra 1.0 mạnh nhất. Tích hợp sâu vào Google Docs, Gmail. Tặng 2TB Google One.',
      en: 'Powered by Google Gemini Pro/Ultra, integrated into Docs & Gmail with 2TB Google One.',
    },
    price: { vi: 'Chỉ 90k/tháng', en: 'Only 90k VND/mo' },
    color: 'from-blue-950 via-indigo-950 to-black',
    highlightColor: 'text-blue-200',
    btnColor: 'bg-blue-500 hover:bg-blue-400 text-white shadow-blue-500/50',
    image:
      'https://res.cloudinary.com/diap7lvcv/image/upload/v1766673121/google-gemini-icon_o6inzu.png',
    url: '/product/gemini-advanced',
    features: {
      vi: ['Model Ultra 1.0', 'Tặng 2TB Storage', 'Tích hợp Workspace'],
      en: ['Top Gemini Model', '2TB Google One', 'Workspace Integration'],
    },
  },
];

const Banner = () => {
  const [current, setCurrent] = useState(0);
  const { t, language } = useLanguageStore();
  const lang = language === 'en' ? 'en' : 'vi';
  const slide = SLIDES[current];

  const nextSlide = () => {
    setCurrent((prev) => (prev === SLIDES.length - 1 ? 0 : prev + 1));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      nextSlide();
    }, 8000);
    return () => clearInterval(timer);
  }, [current]);

  const prevSlide = () => {
    setCurrent((prev) => (prev === 0 ? SLIDES.length - 1 : prev - 1));
  };

  return (
    <div className="container mx-auto px-4 mt-6">
      <div className="relative h-[450px] md:h-[500px] rounded-3xl overflow-hidden shadow-2xl border border-white/10 group bg-black">
        <AnimatePresence mode="wait">
          <motion.div
            key={SLIDES[current].id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className={`absolute inset-0 bg-gradient-to-br ${SLIDES[current].color} flex items-center`}
          >
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(#ffffff 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            ></div>
            <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-white/5 blur-[120px] rounded-full pointer-events-none animate-pulse"></div>

            <div className="container mx-auto px-6 md:px-16 grid grid-cols-1 md:grid-cols-2 items-center relative z-10 gap-8">
              {/* --- CỘT TRÁI: NỘI DUNG CHỮ --- */}
              <div className="space-y-6 text-center md:text-left">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 shadow-sm"
                >
                  <Star
                    size={14}
                    className="text-yellow-400 fill-yellow-400 animate-spin-slow"
                  />
                  <span
                    className={`text-xs font-bold uppercase tracking-widest ${slide.highlightColor}`}
                  >
                    {slide.subtitle[lang]}
                  </span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-3xl md:text-5xl lg:text-6xl font-black text-white leading-tight drop-shadow-lg"
                >
                  {slide.title}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-slate-100 text-sm md:text-lg max-w-lg mx-auto md:mx-0 leading-relaxed line-clamp-2 md:line-clamp-3"
                >
                  {slide.desc[lang]}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="flex flex-wrap justify-center md:justify-start gap-3"
                >
                  {slide.features[lang].map((feat, idx) => (
                    <span
                      key={idx}
                      className="flex items-center gap-1.5 text-xs text-slate-100 bg-black/45 px-2.5 py-1 rounded border border-white/15 whitespace-nowrap"
                    >
                      <ShieldCheck size={12} className="text-emerald-300" />{' '}
                      {feat}
                    </span>
                  ))}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="flex flex-col md:flex-row items-center gap-4 sm:gap-5 pt-3 sm:pt-4 pb-12 md:pb-0"
                >
                  <Link
                    to={slide.url}
                    className={`${slide.btnColor} px-8 py-4 rounded-xl font-bold shadow-lg transform hover:scale-105 active:scale-95 transition-all flex items-center gap-2 group/btn`}
                  >
                    {t('buyNow')}{' '}
                    <ArrowRight
                      size={20}
                      className="group-hover/btn:translate-x-1 transition-transform"
                    />
                  </Link>

                  <div className="text-center md:text-left">
                    <p className="text-slate-200 text-xs font-medium uppercase">
                      {t('specialPrice')}
                    </p>
                    <p className="text-white font-bold text-xl md:text-2xl">
                      {slide.price[lang]}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* --- CỘT PHẢI: HÌNH ẢNH 3D (ĐÃ BO TRÒN GÓC) --- */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8, x: 50, rotate: 10 }}
                animate={{ opacity: 1, scale: 1, x: 0, rotate: 0 }}
                transition={{ delay: 0.4, type: 'spring', stiffness: 100 }}
                className="hidden md:flex justify-center items-center relative"
              >
                {/* Vòng tròn nền */}
                <div className="absolute inset-0 bg-white/5 rounded-full blur-3xl transform scale-90"></div>

                {/* Ảnh sản phẩm */}
                <div className="relative z-10 w-64 h-64 md:w-80 md:h-80 lg:w-96 lg:h-96">
                  <img
                    src={SLIDES[current].image}
                    alt={SLIDES[current].title}
                    className="w-full h-full object-cover rounded-3xl shadow-2xl drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)] transform hover:scale-105 transition-transform duration-500 ease-out border-4 border-white/10"
                  />

                  {/* Floating Badge */}
                  <motion.div
                    animate={{ y: [0, -15, 0] }}
                    transition={{
                      repeat: Infinity,
                      duration: 4,
                      ease: 'easeInOut',
                    }}
                    className="absolute -top-4 -right-4 bg-white/10 backdrop-blur-md border border-white/20 p-3 rounded-2xl shadow-xl flex items-center gap-2"
                  >
                    <Zap
                      size={20}
                      className="text-yellow-400 fill-yellow-400"
                    />
                    <div>
                      <p className="text-[10px] text-gray-300 font-bold uppercase">
                        {t('bestSeller')}
                      </p>
                      <p className="text-white font-bold text-xs">{t('topOne')}</p>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        <button
          onClick={prevSlide}
          className="absolute z-20 left-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/50 text-white p-3 rounded-full backdrop-blur-md border border-white/10 transition opacity-0 group-hover:opacity-100 hover:scale-110"
        >
          <ChevronLeft size={24} />
        </button>
        <button
          onClick={nextSlide}
          className="absolute z-20 right-4 top-1/2 -translate-y-1/2 bg-black/20 hover:bg-black/50 text-white p-3 rounded-full backdrop-blur-md border border-white/10 transition opacity-0 group-hover:opacity-100 hover:scale-110"
        >
          <ChevronRight size={24} />
        </button>

        <div className="absolute z-20 bottom-2.5 sm:bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 p-1.5 sm:p-2 bg-black/40 backdrop-blur-md rounded-full border border-white/10 overflow-x-auto max-w-[90%] hide-scrollbar">
          {SLIDES.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrent(index)}
              className={`h-2 rounded-full transition-all duration-300 flex-shrink-0 ${
                current === index
                  ? 'w-8 bg-white'
                  : 'w-2 bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Banner;
