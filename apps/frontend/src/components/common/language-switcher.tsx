'use client';

import * as React from 'react';
import { usePathname, useRouter } from '@/i18n/routing';
import { useLocale } from 'next-intl';
import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';

const localeLabels: Record<string, string> = {
  uz: "O'z",
  ru: 'Ру',
  en: 'En',
};

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const switchLocale = (newLocale: string) => {
    router.replace(pathname, { locale: newLocale as 'uz' | 'ru' | 'en' });
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        title="Switch language"
      >
        <Globe className="h-4 w-4" />
      </Button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-32 rounded-md border bg-popover p-1 shadow-md z-50">
          {Object.entries(localeLabels).map(([key, label]) => (
            <button
              key={key}
              onClick={() => switchLocale(key)}
              className={`w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent ${
                locale === key ? 'bg-accent font-medium' : ''
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
