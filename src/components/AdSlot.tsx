import { useEffect, useRef } from 'react';
import { useStore } from '../lib/store';

// एडमिन द्वारा डाला गया AdSense/बैनर कोड — केवल तभी जब Settings में चालू हो
export default function AdSlot() {
  const { settings, hasPass } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const show = settings.show_ads && settings.ad_html && !hasPass;

  useEffect(() => {
    if (!show || !ref.current) return;
    ref.current.innerHTML = settings.ad_html;
    ref.current.querySelectorAll('script').forEach((old) => {
      const s = document.createElement('script');
      [...old.attributes].forEach((a) => s.setAttribute(a.name, a.value));
      s.text = old.text;
      old.replaceWith(s);
    });
  }, [show, settings.ad_html]);

  if (!show) return null;
  return <div ref={ref} className="w-full overflow-hidden rounded-2xl" />;
}
