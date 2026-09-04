import { useEffect, useState, useRef } from 'react';
import { Home, User, Layers, Briefcase, Mail, Cpu, Menu, X } from 'lucide-react';

export default function FloatingNav() {
  const [activeSection, setActiveSection] = useState('home');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isAtTop, setIsAtTop] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);

  const [highlightStyle, setHighlightStyle] = useState({ left: 0, width: 0, opacity: 0 });

  const navItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'about', icon: User, label: 'About' },
    { id: 'experience', icon: Briefcase, label: 'Experience' },
    { id: 'projects', icon: Layers, label: 'What I have built' },
    { id: 'skills', icon: Cpu, label: 'Tech Stack' },
    { id: 'contact', icon: Mail, label: 'Contact' },
  ];

  // Entry animation
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Scroll spy
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Hide on scroll down, show on scroll up
      if (currentScrollY > lastScrollY + 20 && currentScrollY > 100) {
        setNavVisible(false);
      } else if (currentScrollY < lastScrollY - 20 || currentScrollY < 100) {
        setNavVisible(true);
      }
      setLastScrollY(currentScrollY);
      setIsAtTop(currentScrollY < 100);

      // Spy on sections
      let current = '';
      for (const item of navItems) {
        const section = document.getElementById(item.id);
        if (section) {
          const rect = section.getBoundingClientRect();
          if (rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2) {
            current = item.id;
          }
        }
      }
      if (current && current !== activeSection) {
        setActiveSection(current);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY, activeSection, navItems]);

  // Update morphing highlight
  useEffect(() => {
    const targetIndex = hoveredIndex !== null ? hoveredIndex : navItems.findIndex(i => i.id === activeSection);
    const targetElement = itemsRef.current[targetIndex];

    if (targetElement && containerRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const targetRect = targetElement.getBoundingClientRect();

      setHighlightStyle({
        left: targetRect.left - containerRect.left,
        width: targetRect.width,
        opacity: targetIndex !== -1 ? 1 : 0
      });
    } else {
      setHighlightStyle(prev => ({ ...prev, opacity: 0 }));
    }
  }, [hoveredIndex, activeSection, navItems]);

  const scrollToSection = (id: string) => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      window.history.pushState(null, '', '/');
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]
        ${isVisible ? 'opacity-100 translate-y-0' : '-translate-y-24 opacity-0 scale-95 pointer-events-none'}`}
    >
      <div
        ref={containerRef}
        className="relative flex items-center p-1.5 sm:p-2 rounded-full
        bg-[#080810]/80 backdrop-blur-2xl border border-white/10 
        shadow-[0_8px_32px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.05),inset_0_-1px_1px_rgba(255,255,255,0.02)]
        overflow-hidden group"
      >
        {/* Subtle animated background glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 opacity-50 blur-xl pointer-events-none" />

        {/* Shimmer effect */}
        <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent skew-x-12 animate-[shimmer_8s_infinite_2s] pointer-events-none" />

        {/* Morphing Highlight */}
        {!isCollapsed && (
          <div
            className="absolute top-1.5 sm:top-2 bottom-1.5 sm:bottom-2 rounded-full bg-white/10 border border-white/10 shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-all duration-400 ease-[cubic-bezier(0.25,1,0.5,1)]"
            style={{
              left: `${highlightStyle.left}px`,
              width: `${highlightStyle.width}px`,
              opacity: highlightStyle.opacity
            }}
          />
        )}

        {/* Nav Items */}
        <div className="relative flex items-center gap-1 sm:gap-1.5 z-10" onMouseLeave={() => setHoveredIndex(null)}>
          {!isCollapsed && navItems.map((item, index) => {
            const isActive = activeSection === item.id;
            const isHovered = hoveredIndex === index;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                ref={el => { itemsRef.current[index] = el; }}
                onClick={() => scrollToSection(item.id)}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseMove={(e) => {
                  if (itemsRef.current[index]) {
                    const rect = itemsRef.current[index]!.getBoundingClientRect();
                    const x = (e.clientX - rect.left - rect.width / 2) * 0.35;
                    const y = (e.clientY - rect.top - rect.height / 2) * 0.35;
                    itemsRef.current[index]!.style.transform = `translate(${x}px, ${y}px) scale(1.15)`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (itemsRef.current[index]) {
                    itemsRef.current[index]!.style.transform = '';
                  }
                }}
                className={`relative flex items-center justify-center h-[44px] w-[44px] sm:h-[48px] sm:w-[48px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer
                  ${isActive || isHovered ? 'text-white' : 'text-gray-400 hover:text-gray-200'}`}
                aria-label={item.label}
              >
                <Icon
                  strokeWidth={isActive || isHovered ? 2.5 : 2}
                  size={20}
                  className={`transition-all duration-300 ${isActive ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]' : ''}`}
                />
              </button>
            );
          })}

          {/* Divider */}
          {!isCollapsed && (
            <div className="w-[1px] h-6 bg-white/10 mx-1 sm:mx-2 rounded-full pointer-events-none" />
          )}

          {/* Collapse/Expand Button */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            onMouseEnter={() => setHoveredIndex(navItems.length)}
            onMouseMove={(e) => {
              const idx = navItems.length;
              if (itemsRef.current[idx]) {
                const rect = itemsRef.current[idx]!.getBoundingClientRect();
                const x = (e.clientX - rect.left - rect.width / 2) * 0.35;
                const y = (e.clientY - rect.top - rect.height / 2) * 0.35;
                itemsRef.current[idx]!.style.transform = `translate(${x}px, ${y}px) scale(1.15)`;
              }
            }}
            onMouseLeave={(e) => {
              const idx = navItems.length;
              if (itemsRef.current[idx]) {
                itemsRef.current[idx]!.style.transform = '';
              }
            }}
            ref={el => { itemsRef.current[navItems.length] = el; }}
            className={`relative flex items-center justify-center h-[44px] w-[44px] sm:h-[48px] sm:w-[48px] rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer
              ${hoveredIndex === navItems.length ? 'text-white' : 'text-gray-400 hover:text-gray-200'}`}
            aria-label={isCollapsed ? "Expand Menu" : "Collapse Menu"}
          >
            {isCollapsed ? (
              <Menu strokeWidth={hoveredIndex === navItems.length ? 2.5 : 2} size={20} className="transition-all duration-300" />
            ) : (
              <X strokeWidth={hoveredIndex === navItems.length ? 2.5 : 2} size={20} className="transition-all duration-300" />
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%) skewX(12deg); }
          15% { transform: translateX(200%) skewX(12deg); }
          100% { transform: translateX(200%) skewX(12deg); }
        }
      `}</style>
    </div>
  );
}
