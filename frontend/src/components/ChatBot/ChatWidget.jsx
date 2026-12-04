import React, { useState, useRef, useEffect } from 'react';
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Sparkles,
  ShoppingBag,
  RefreshCcw,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import axiosClient from '../../store/axiosClient';
import useAuthStore from '../../store/useAuthStore';
import useCartStore from '../../store/useCartStore';
import useLanguageStore from '../../store/useLanguageStore';

const ChatWidget = () => {
  const { t } = useLanguageStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  // Text hiển thị khi AI đang trả lời
  const [loadingText, setLoadingText] = useState('Đang phản hồi...');

  const { isAuthenticated } = useAuthStore();
  const prevAuthRef = useRef(isAuthenticated);
  const [isVisible, setIsVisible] = useState(false);

  // Message chào mặc định
  const welcomeMessage = {
    id: 'welcome',
    content:
      'Chào bạn! Tôi là trợ lý ảo AI của PDTKEY. Tôi có thể giúp bạn tìm key bản quyền hoặc giải đáp thắc mắc nào?',
    sender: 'bot',
    timestamp: new Date(),
  };

  const [messages, setMessages] = useState([welcomeMessage]);
  const messagesEndRef = useRef(null);

  // 1. Animation Logic
  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      if (!sessionId) {
        initializeSession();
      }
    } else {
      const timer = setTimeout(() => setIsVisible(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // 2. Logic Reset khi Logout (User A -> User B)
  useEffect(() => {
    if (prevAuthRef.current === true && isAuthenticated === false) {
      handleResetSession(false);
    }
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated]);

  // 3. Initialize Session
  const initializeSession = async () => {
    try {
      const storedSessionId = localStorage.getItem('chat_session_id');

      if (storedSessionId) {
        try {
          const res = await axiosClient.get(`/chat/history/${storedSessionId}`);
          setSessionId(parseInt(storedSessionId));

          if (res && res.length > 0) {
            const historyMessages = res.map((msg) => ({
              id: msg.id.toString(),
              content: msg.content,
              sender: msg.role === 'user' ? 'user' : 'bot',
              timestamp: new Date(msg.createdAt),
              products: [],
            }));
            setMessages(historyMessages);
          }
          return;
        } catch {
          console.warn('Session expired or not found, creating new one...');
        }
      }
      createNewSession();
    } catch (error) {
      console.error('Error initializing chat session:', error);
    }
  };

  const createNewSession = async () => {
    try {
      const res = await axiosClient.post('/chat/session');
      const newSessionId = res.sessionId;
      setSessionId(newSessionId);
      localStorage.setItem('chat_session_id', newSessionId);
    } catch (error) {
      console.error('Failed to create session', error);
    }
  };

  // --- LOGIC RESET SESSION (Đã sửa loading text) ---
  const handleResetSession = async (shouldCreateNew = true) => {
    setSessionId(null);
    localStorage.removeItem('chat_session_id');
    setMessages([welcomeMessage]);

    if (shouldCreateNew && isOpen) {
      // Set text riêng cho việc Reset
      setLoadingText('Xin chờ xíu nhaa...');
      setIsLoading(true);

      // Giả lập delay một chút cho mượt (nếu API quá nhanh)
      await new Promise((r) => setTimeout(r, 500));
      await createNewSession();

      setIsLoading(false);
      // Trả lại text mặc định
      setLoadingText('Đang phản hồi...');
    }
  };

  // 4. Auto-scroll
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isVisible, isLoading]);

  // 5. Handle Send Message
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!inputValue.trim()) return;

    let currentSessionId = sessionId;
    if (!currentSessionId) {
      const res = await axiosClient.post('/chat/session');
      currentSessionId = res.sessionId;
      setSessionId(currentSessionId);
      localStorage.setItem('chat_session_id', currentSessionId);
    }

    const userMessage = {
      id: Date.now().toString(),
      content: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');

    // Set text mặc định khi chat
    setLoadingText('Đang phản hồi...');
    setIsLoading(true);

    try {
      const response = await axiosClient.post('/chat/send', {
        sessionId: currentSessionId,
        content: userMessage.content,
      });

      const data = response;
      const botMessage = {
        id: data.message.id.toString(),
        content: data.message.content,
        sender: 'bot',
        timestamp: new Date(),
        products: data.products || [],
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error('Chat Error:', error);
      const errorMessage = {
        id: Date.now().toString(),
        content: 'Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại sau.',
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Sub-component Product Card
  const ChatProductCard = ({ product }) => {
    const addToCart = useCartStore((state) => state.addToCart);

    const handleAddToCart = () => {
      if (product.variants && product.variants.length > 0) {
        addToCart(product);
        alert(`Đã thêm "${product.name}" vào giỏ hàng!`);
      } else {
        alert('Sản phẩm này hiện chưa có sẵn để thêm vào giỏ.');
      }
    };

    return (
      <div className="min-w-[160px] w-[160px] bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col shadow-md mr-3 snap-start">
        <div className="h-24 w-full bg-slate-100 dark:bg-slate-900 relative">
          <img
            src={product.thumbnail || 'https://via.placeholder.com/150'}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-2 flex flex-col flex-1">
          <h4 className="text-slate-900 dark:text-white text-xs font-bold line-clamp-2 mb-1">
            {product.name}
          </h4>
          <div className="mt-auto">
            <p className="text-emerald-600 dark:text-vtv-green text-xs font-bold">
              {product.variants?.[0]?.price?.toLocaleString()
                ? `${product.variants[0].price.toLocaleString()}đ`
                : 'Hết hàng'}
            </p>
            <div className="mt-2 flex items-center gap-1.5 w-full">
              <Link
                to={`/product/${product.slug || product.id}`}
                className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white text-[10px] font-semibold py-1.5 rounded transition"
              >
                Xem
              </Link>
              <button
                onClick={handleAddToCart}
                disabled={!product.variants || product.variants.length === 0}
                className="flex-1 flex items-center justify-center gap-1 bg-vtv-green hover:bg-green-400 text-black text-[10px] font-semibold py-1.5 rounded transition disabled:bg-slate-600 disabled:cursor-not-allowed"
                title="Thêm vào giỏ hàng"
              >
                <ShoppingBag size={12} />
                <span>Thêm</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex items-end font-sans pointer-events-none">
      {/* Dùng flex-row-reverse để đảo vị trí: 
          Nút bấm (phần tử đầu tiên trong code) sẽ nằm bên trái.
          Khung chat (phần tử thứ hai) sẽ nằm bên phải.
      */}
      <div className="flex flex-row-reverse items-end gap-3 sm:gap-4 relative pointer-events-none">
        {/* Nút X to / Mở Chat */}
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? t('closeChat') : t('openAiChat')}
          className={`
            pointer-events-auto w-12 h-12 sm:w-14 sm:h-14 rounded-full shadow-2xl flex items-center justify-center 
            text-black transition-all duration-300 transform hover:scale-110 active:scale-95
            border-2 border-vtv-dark flex-shrink-0 z-50
            ${isOpen ? 'bg-slate-700 text-white rotate-90' : 'bg-vtv-green hover:bg-green-400 animate-bounce-slow'}
          `}
        >
          {isOpen ? <X size={22} className="sm:w-6 sm:h-6" /> : <MessageCircle size={24} className="sm:w-7 sm:h-7" />}
        </button>

        {/* Cửa sổ Chat */}
        <div
          className={`
                fixed inset-x-3 bottom-20 max-h-[calc(100vh-6rem)] h-[75vh] 
                sm:static sm:inset-auto
                ${isExpanded ? 'sm:w-[800px] sm:h-[85vh]' : 'sm:w-[420px] sm:h-[600px]'}
                bg-white dark:bg-vtv-card border border-slate-200 dark:border-slate-700 
                rounded-2xl shadow-2xl flex flex-col overflow-hidden 
                transition-all duration-300 ease-out origin-bottom-right
                ${isOpen ? 'pointer-events-auto opacity-100 scale-100 translate-y-0 sm:translate-x-0 visible' : 'opacity-0 scale-90 translate-y-4 sm:translate-x-10 pointer-events-none invisible absolute'}
            `}
        >
          {/* Header */}
          <div className="bg-slate-50/95 dark:bg-vtv-dark/95 backdrop-blur-md p-4 border-b border-slate-200 dark:border-vtv-green/30 flex justify-between items-center shadow-sm">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center border border-emerald-500/40 dark:border-vtv-green/50 overflow-hidden">
                  <img
                    src="/Fairy.gif"
                    alt="AI Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-vtv-green rounded-full border-2 border-white dark:border-vtv-dark animate-pulse"></div>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Trợ Lý AI - FAIRY
                </h3>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-vtv-green animate-pulse"></span>
                  <p className="text-xs text-slate-500 dark:text-gray-300 font-medium">
                    Sẵn sàng hỗ trợ
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? 'Thu nhỏ' : 'Phóng to'}
                className="text-slate-500 dark:text-gray-400 hover:text-emerald-600 dark:hover:text-vtv-green hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-full p-2 transition-colors"
              >
                {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
              </button>
              <button
                onClick={() => handleResetSession(true)}
                title="Tạo cuộc trò chuyện mới"
                className="text-slate-500 dark:text-gray-400 hover:text-emerald-600 dark:hover:text-vtv-green hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-full p-2 transition-colors"
              >
                <RefreshCcw size={18} />
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-full p-2 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* List tin nhắn */}
          <div className="flex-1 p-4 overflow-y-auto bg-slate-50 dark:bg-[#0B1221] flex flex-col space-y-4 custom-scrollbar">
            {messages.map((msg, index) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id || index}
                  className={`flex flex-col w-full ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl text-sm shadow-sm ${
                      isUser
                        ? 'bg-vtv-green text-black font-medium rounded-tr-none'
                        : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-gray-100 rounded-tl-none border border-slate-200 dark:border-slate-600'
                    }`}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  </div>

                  {!isUser && msg.products && msg.products.length > 0 && (
                    <div className="mt-3 w-full max-w-[95%]">
                      <div className="flex items-center gap-2 mb-2">
                        <ShoppingBag size={12} className="text-emerald-600 dark:text-vtv-green" />
                        <span className="text-[10px] text-slate-500 dark:text-gray-400 uppercase font-bold">
                          Gợi ý cho bạn
                        </span>
                      </div>
                      <div className="flex overflow-x-auto pb-2 snap-x scrollbar-hide">
                        {msg.products.map((product) => (
                          <ChatProductCard key={product.id} product={product} />
                        ))}
                      </div>
                    </div>
                  )}

                  <span
                    className={`text-[10px] mt-1 ${isUser ? 'text-slate-400 dark:text-gray-500 mr-1' : 'text-slate-400 dark:text-gray-500 ml-1'}`}
                  >
                    {msg.timestamp
                      ? new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </span>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-700 p-3 rounded-2xl rounded-tl-none flex items-center space-x-2 border border-slate-200 dark:border-slate-600">
                  <Loader2 size={16} className="animate-spin text-emerald-600 dark:text-vtv-green" />
                  <span className="text-slate-500 dark:text-gray-400 text-xs">{loadingText}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-white dark:bg-vtv-card border-t border-slate-200 dark:border-slate-700 flex items-center space-x-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Hỏi về sản phẩm..."
              className="flex-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-vtv-green focus:ring-1 focus:ring-vtv-green transition placeholder-slate-400 dark:placeholder-gray-500"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className={`p-3 rounded-xl transition-all shadow-lg flex-shrink-0 flex items-center justify-center ${
                isLoading || !inputValue.trim()
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-gray-500 cursor-not-allowed'
                  : 'bg-vtv-green text-black hover:bg-green-400'
              }`}
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Send size={20} />
              )}
            </button>
          </form>

          <div className="bg-slate-50 dark:bg-vtv-card py-1 text-center border-t border-slate-200 dark:border-slate-800">
            <p className="text-[10px] text-slate-500 dark:text-gray-500">
              Powered by PDT AI System
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatWidget;
